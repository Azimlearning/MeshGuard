# SOP: Socket.io Event Contracts

**Layer:** 1 — Architecture (Technical SOP)  
**Managed in:** `server.js`  
**Last Updated:** 2026-12-19

---

## Overview

All real-time communication in MeshGuard flows through a single Socket.io server hub (`server.js`). This document is the **canonical reference** for every event: its name, direction, payload shape, and who emits/receives it.

> ⚠️ **Rule:** Never add or rename a socket event without updating this SOP first.

Clients connect with `io()` (same origin). In development the Vite dev server (port 4000) proxies `/socket.io` to the backend on port 3001 (see `frontend/vite.config.js`).

| Event | Direction | Emitted by | Received by |
|---|---|---|---|
| `matrix_sync` | Server → connecting client | `server.js` | `Dashboard.jsx`, `MobileApp.jsx` |
| `trigger_sos` | Client → Server | `MobileApp.jsx` | `server.js` |
| `mesh_trace` | Server → all clients | `server.js` | `Dashboard.jsx`, `MobileApp.jsx` |
| `hospital_strain_update` | Server → all clients | `server.js` | `Dashboard.jsx` |
| `sos_error` | Server → sending client | `server.js` | `MobileApp.jsx` (the client that sent the invalid `trigger_sos`) |

---

## Event 1: `matrix_sync`

| Field | Value |
|---|---|
| **Direction** | Server → Single Client (on connect) |
| **Emitter** | `server.js`: `socket.emit('matrix_sync', ...)` |
| **Receiver** | `Dashboard.jsx`, `MobileApp.jsx` |
| **Trigger** | Automatically on `io.on('connection')` |

### Payload
```json
{
  "nodes": [
    { "id": "node_0", "lat": 3.141, "lng": 101.690, "isBase": false },
    { "id": "node_1", "lat": 3.152, "lng": 101.671, "isBase": false }
  ],
  "hospitals": [
    {
      "id": "hosp_hkl",
      "label": "Hospital Kuala Lumpur (HKL)",
      "lat": 3.1596,
      "lng": 101.6932,
      "capacity": 30,
      "effectiveLoad": 0,
      "strainRatio": 0,
      "status": "NORMAL",
      "minutesToCritical": null,
      "isBase": true,
      "isHospital": true
    }
  ]
}
```

| Field | Type | Description |
|---|---|---|
| `nodes` | `Node[]` | The 150 virtual citizen nodes (`node_0` … `node_149`). Shared by all clients; regenerated on server restart. |
| `hospitals` | `HospitalStrain[]` | Current strain snapshot for the 5 hospitals (same shape as `hospital_strain_update`). |

### Purpose
Gives each connecting client the full virtual swarm graph and hospital list so it can plot them on the map or display the peer count.

---

## Event 2: `trigger_sos`

| Field | Value |
|---|---|
| **Direction** | Client (Mobile) → Server |
| **Emitter** | `MobileApp.jsx`: `socket.emit('trigger_sos', ...)` |
| **Receiver** | `server.js`: `socket.on('trigger_sos', ...)` |
| **Trigger** | User taps the SOS broadcast button |

### Payload
```json
{
  "lat": 3.145,
  "lng": 101.690,
  "type": "FIRE"
}
```

| Field | Type | Required | Values |
|---|---|---|---|
| `lat` | `number` | Yes | Latitude of SOS origin; finite, between -90 and 90 |
| `lng` | `number` | Yes | Longitude of SOS origin; finite, between -180 and 180 |
| `type` | `string` | No | Emergency category. The mobile UI sends `"FIRE"`, `"TRAPPED"`, `"MEDICAL"`, `"FLOOD"`, or `"SOS"` if none is selected. Defaults to `"SOS"` when missing. Max 32 characters. |

### Validation
Payloads are checked by `validateSosPayload()` in `src/validation.js`. An invalid payload is ignored (no routing, no admission, no broadcast) and the sender receives an `sos_error` event.

### Server handling
The handler calls `processSos(nodes, payload)` in `src/sosService.js`. The same function runs in the hosted demo, so both behave alike. It:

1. Validates the payload with `validateSosPayload()`.
2. Calls `findBestHospital({ lat, lng })` (`src/strainModel.js`), which picks the nearest hospital that is not `CRITICAL` (falls back to the nearest hospital if all are critical).
3. Calls `admitSos(hospital.id)` to record the admission against that hospital's load.
4. Calls `computeRoute(nodes, { lat, lng }, hospital)` (`src/swarmEngine.js`) to build the relay trace.

The server then broadcasts `mesh_trace`, followed by `hospital_strain_update`.

---

## Event 3: `mesh_trace`

| Field | Value |
|---|---|
| **Direction** | Server → ALL Clients (broadcast) |
| **Emitter** | `server.js`: `io.emit('mesh_trace', ...)` |
| **Receiver** | `Dashboard.jsx`, `MobileApp.jsx` |
| **Trigger** | Computed after receiving a valid `trigger_sos` event |

### Payload
```json
{
  "origin": { "lat": 3.145, "lng": 101.690 },
  "type": "FIRE",
  "timestamp": "2026-03-06T10:00:00.000Z",
  "trace": [
    { "nodeId": "node_42",  "lat": 3.144,  "lng": 101.693,  "hopIndex": 0, "label": null },
    { "nodeId": "node_7",   "lat": 3.152,  "lng": 101.692,  "hopIndex": 1, "label": null },
    { "nodeId": "hosp_hkl", "lat": 3.1596, "lng": 101.6932, "hopIndex": 2, "label": "Hospital Kuala Lumpur (HKL)" }
  ],
  "targetHospital": {
    "id": "hosp_hkl",
    "label": "Hospital Kuala Lumpur (HKL)",
    "status": "NORMAL"
  }
}
```

| Field | Type | Description |
|---|---|---|
| `origin` | `{ lat, lng }` | SOS coordinates from the mobile trigger |
| `type` | `string` | Emergency category (`"SOS"` if none was given) |
| `timestamp` | `ISO string` | Server-side time of trace computation |
| `trace` | `Hop[]` | Ordered array of routing hops; always ends with the target hospital |
| `trace[n].nodeId` | `string` | Citizen node id, or the hospital id for the final hop |
| `trace[n].hopIndex` | `number` | Position in the route (0 = node nearest to the SOS) |
| `trace[n].label` | `string\|null` | Human-readable label (only the final hospital hop has one) |
| `targetHospital` | `{ id, label, status }` | Hospital chosen by the strain model, with its status at the time of routing |

---

## Event 4: `hospital_strain_update`

| Field | Value |
|---|---|
| **Direction** | Server → ALL Clients (broadcast) |
| **Emitter** | `server.js`: `io.emit('hospital_strain_update', ...)` |
| **Receiver** | `Dashboard.jsx` (Hospital Strain sidebar and hospital marker colours) |
| **Trigger** | Right after each `mesh_trace` broadcast |

### Payload
An array of `HospitalStrain` objects (see `getAllHospitalStrains()` in `src/strainModel.js`):

| Field | Type | Description |
|---|---|---|
| `id`, `label`, `lat`, `lng` | — | From `src/data/hospitals.js` |
| `capacity` | `number` | Emergency bed equivalents |
| `effectiveLoad` | `number` | Sum of time-decayed admissions (60 s half-life, 5 min window) |
| `strainRatio` | `number` | `effectiveLoad / capacity`, capped at 1 |
| `status` | `string` | `"NORMAL"` (< 0.6), `"WARNING"` (≥ 0.6), `"CRITICAL"` (≥ 0.9) |
| `minutesToCritical` | `number\|null` | Predicted minutes until the critical ratio; `0` if already there, `null` if there is no recent traffic |
| `isBase`, `isHospital` | `boolean` | Always `true` |

---

## Event 5: `sos_error`

| Field | Value |
|---|---|
| **Direction** | Server → Single Client (the sender) |
| **Emitter** | `server.js`: `socket.emit('sos_error', ...)` |
| **Receiver** | The client that sent the invalid `trigger_sos` |
| **Trigger** | `trigger_sos` payload fails validation |

### Payload
```json
{ "message": "lat must be a number between -90 and 90" }
```

The message comes from `validateSosPayload()`. Nothing is broadcast to other clients.

---

## REST Endpoints

| Method | Path | Response | Purpose |
|---|---|---|---|
| `GET` | `/status` | `{ status, timestamp }` | Health check for monitoring |
| `GET` | `/hospitals` | `HospitalStrain[]` | Current hospital strain snapshot (for direct polling) |

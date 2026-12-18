# MeshGuard — Product Requirements Document (PRD)

**Project Name:** MeshGuard (Edge-Triage)  
**Hackathon:** V-Hack 2026  
**Version:** 1.0  
**Date:** 2026-03-06  
**Status:** ✅ MVP Complete (project archived after V-HACK 2026)

> **Note:** Sections below were updated to match the final code: hospitals replaced the original single First Responder HQ node as routing targets, and routing became range-limited greedy geographic forwarding. See `architecture/` for the authoritative contracts.

---

## 1. North Star Objective

> Build a hybrid simulator demonstrating **decentralized swarm intelligence** — a visual proof-of-concept showing how citizen devices can route life-critical SOS signals through a self-organizing mesh network without centralized infrastructure.

---

## 2. Problem Statement

When natural disasters, power outages, or civil emergencies strike, centralized communication infrastructure (cell towers, the internet) is often the first to fail. Citizens cannot call for help. First responders are blind.

**MeshGuard** simulates a solution: a peer-to-peer mesh protocol where each citizen's device becomes a relay node, collectively routing distress signals to the nearest available hospital — even without the internet.

---

## 3. Target Users

| User | Role | Use Case |
|---|---|---|
| **Citizen (Mobile)** | Signal Broadcaster | Triggers SOS from a phone browser; selects emergency type |
| **First Responder (Dashboard)** | Operator | Monitors incoming SOS events on a live map with hop-by-hop routing trace |
| **Hackathon Judges** | Evaluators | Judges technical depth, UI quality, and real-world relevance |

---

## 4. Core Features

### 4.1 Mobile First Responder UI (`/mobile`)
- Dark-mode, PWA-inspired UI optimized for phone-sized screens
- Four emergency trigger categories: **Fire**, **Trapped**, **Medical**, **Flood** (defaults to `SOS` if none is selected)
- Giant pulsing **SOS broadcast** button
- Peer count displayed (simulated)
- Delivery confirmation card with the assigned hospital appears on successful trace receipt

### 4.2 Swarm Matrix Generation
- 150 virtual "citizen" nodes generated at startup around Kuala Lumpur city center (lat: 3.139, lng: 101.6869) within a ~6km radius
- 5 Kuala Lumpur **hospitals** (`src/data/hospitals.js`) act as the destinations; there is no separate base node
- Nodes persist across all client connections (singleton on server)

### 4.3 Decentralized Mesh Routing Engine
- Listens for `trigger_sos` Socket.io events from mobile clients
- Validates the payload (invalid payloads get an `sos_error` reply)
- Picks the target hospital with the strain model (nearest hospital that is not Critical)
- Runs **greedy geographic forwarding**: each hop goes to the unvisited neighbour within radio range (~1.6 km) that is closest to the hospital, as long as it makes progress
- Max 20 hops (TTL) to prevent infinite routing loops
- Returns a `mesh_trace` array: ordered list of `{ nodeId, lat, lng, hopIndex, label }` objects ending at the hospital
- Broadcasts `mesh_trace` to **all** connected clients simultaneously

### 4.4 Command Dashboard (`/dashboard`)
- Full-window CartoDB DarkMatter map tile (Leaflet)
- 150 blue citizen nodes plotted on Kuala Lumpur
- 5 hospital markers coloured by strain status, plus a Hospital Strain sidebar
- Animated `TraceAnimator` draws polyline hop-by-hop on trace receipt (200ms intervals)
- Live stats panel: Active Nodes / SOS Events / Total Hops
- MESH_FEED terminal log (JetBrains Mono) showing real-time events

---

## 5. Technical Constraints (TRL 3 Scope)

- **No cloud services required** — fully local demo (Node.js server + Vite frontend)
- **No real GPS/device discovery** — all nodes are simulated/virtual
- **No real P2P protocol** — Socket.io simulates the broadcast layer
- **No authentication** — open connections for demo purposes
- **Budget: $0** — use free map tiles (CartoDB), no paid APIs

---

## 6. Data Schema

### SOS Trigger Payload (`trigger_sos` event)
```json
{
  "lat": 3.145,
  "lng": 101.690,
  "type": "FIRE"
}
```

### Swarm Node Object
```json
{
  "id": "node_42",
  "lat": 3.142,
  "lng": 101.692,
  "isBase": false
}
```

### Mesh Trace Payload (`mesh_trace` event)
```json
{
  "origin": { "lat": 3.145, "lng": 101.690 },
  "type": "FIRE",
  "timestamp": "2026-03-06T10:00:00.000Z",
  "trace": [
    { "nodeId": "node_42", "lat": 3.142, "lng": 101.692, "hopIndex": 0, "label": null },
    { "nodeId": "node_7",  "lat": 3.150, "lng": 101.692, "hopIndex": 1, "label": null },
    { "nodeId": "hosp_hkl", "lat": 3.1596, "lng": 101.6932, "hopIndex": 2, "label": "Hospital Kuala Lumpur (HKL)" }
  ],
  "targetHospital": { "id": "hosp_hkl", "label": "Hospital Kuala Lumpur (HKL)", "status": "NORMAL" }
}
```

---

## 7. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Latency** | SOS → Full trace animation begins < 300ms |
| **Concurrency** | Multiple clients can watch the dashboard simultaneously |
| **Portability** | Mobile view must work on iPhone Safari via local network IP |
| **Aesthetics** | Cyberpunk dark-mode UI; premium feel for judge impressions |
| **Reliability** | Swarm is shared by all clients while the server runs; it is regenerated (randomly) on restart |

---

## 8. Out of Scope (v1.0)

- Real Bluetooth/WiFi direct device discovery
- Persistent SOS event history / database
- User authentication or device identity
- Real GPS geolocation from device
- Cloud deployment (demo is local-only)

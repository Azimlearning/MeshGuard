# SOP: Frontend Routing & Component Map

**Layer:** 1 — Architecture (Technical SOP)  
**Location:** `./frontend/src/`  
**Last Updated:** 2026-12-19

---

## Overview

The frontend is a **Vite + React** single-page application (SPA). It connects to the backend via `socket.io-client` and uses `React-Leaflet` for map rendering. Two main views are served under distinct URL routes.

---

## Route Map

| Path | Component | Description |
|---|---|---|
| `/` | `App.jsx` | Redirects to `/dashboard` |
| `/mobile` | `MobileApp.jsx` | Phone-optimized SOS trigger UI |
| `/dashboard` | `Dashboard.jsx` | Full-window command map with trace animation |

**Router:** React Router v7 (`<BrowserRouter>` + `<Routes>`)

---

## Component Hierarchy

```
App.jsx (Router root)
├── /mobile  → MobileApp.jsx
│     ├── Socket.io connection to backend
│     ├── Emergency type selector (4 buttons: Fire, Trapped, Medical, Flood)
│     ├── SOS broadcast button (giant pulse)
│     ├── Peer count display (simulated: random 3–10, capped by matrix_sync node count)
│     └── Delivery confirmation card + assigned hospital (after mesh_trace received)
│
└── /dashboard → Dashboard.jsx
      ├── Socket.io connection to backend
      ├── HospitalSidebar (strain bars, time-to-critical, divert warning)
      ├── MapContainer (React-Leaflet)
      │     ├── TileLayer (OpenStreetMap, or VITE_TILE_URL)
      │     ├── CircleMarker × 150 (citizen nodes, blue)
      │     ├── Marker × 5 (hospitals, coloured by strain status)
      │     ├── CircleMarker (SOS origin ping, red)
      │     └── TraceAnimator (dynamic component)
      │           └── Polyline (animated hop-by-hop, 200ms/hop)
      ├── Stats panel (Active Nodes / SOS Events / Total Hops)
      └── MESH_FEED terminal log (real-time event list, JetBrains Mono)
```

---

## Socket.io Client Setup

Both views get their socket from `createSocket()` in `frontend/src/lib/socket.js`:

```js
export function createSocket() {
  return DEMO ? createDemoSocket() : io();
}
```

- Normal build: `io()` connects to the page's own origin. Vite proxies `/socket.io` to http://localhost:3001, so a phone only needs to reach the Vite dev server on port 4000.
- Hosted demo (`VITE_DEMO=1`): `createDemoSocket()` in `frontend/src/demo/demoSocket.js` runs the SOS engine in the page and speaks the same events. Nothing is sent over the network.

---

## Key Events Handled in Frontend

| Component | Event | Action |
|---|---|---|
| `MobileApp.jsx` | `matrix_sync` | Update (simulated) peer display |
| `MobileApp.jsx` | `mesh_trace` | Show delivery confirmation card and assigned hospital |
| `MobileApp.jsx` | Button click | `socket.emit('trigger_sos', { lat, lng, type })` |
| `MobileApp.jsx` | `sos_error` | Show the rejection message, return the button to idle after 3 s |
| `Dashboard.jsx` | `matrix_sync` | Plot all 150 nodes and 5 hospitals on map |
| `Dashboard.jsx` | `mesh_trace` | Start `TraceAnimator`, update stats, append to MESH_FEED |
| `Dashboard.jsx` | `hospital_strain_update` | Refresh Hospital Strain sidebar and marker colours |

---

## TraceAnimator Logic

```
On mesh_trace received:
1. Reset previous trace polyline
2. For each hop in trace[] (in hopIndex order):
   a. Wait 200ms × hop position
   b. Append hop coordinates to active polyline
   c. Draw a cyan marker on the hop
3. The final hop is the target hospital (trace always ends there)
4. In parallel, Dashboard appends one MESH_FEED line per hop (280ms apart)

Only the most recent trace is drawn; a new mesh_trace replaces the previous one.
```

---

## Build & Dev Commands

```bash
# From ./frontend/

# Development (hot reload)
npm run dev                   # port 4000; `vite --host` exposes it on the network IP for phones

# Production build
npm run build

# Hosted-demo build (no backend; same code path as the Vercel deploy)
VITE_DEMO=1 npm run build

# Preview production build
npm run preview
```

---

## Environment Variables (Frontend)

| Variable | Default | Purpose |
|---|---|---|
| `VITE_DEMO` | unset | Set to `1` to build or run the hosted demo, which needs no backend |
| `VITE_TILE_URL` | OpenStreetMap tiles | Tile server URL for the map |

Outside the demo, the backend address is set by the proxy in `frontend/vite.config.js` (default `http://localhost:3001`).

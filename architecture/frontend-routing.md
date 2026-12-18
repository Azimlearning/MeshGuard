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
      │     ├── TileLayer (CartoDB DarkMatter)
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

Both views connect to the backend independently, using the page's own origin:

```js
import { io } from 'socket.io-client';
const socket = io(); // same origin; Vite proxies /socket.io to http://localhost:3001
```

The proxy is configured in `frontend/vite.config.js`, so a phone only needs to reach the Vite dev server on port 4000.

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

# Preview production build
npm run preview
```

---

## Environment Variables (Frontend)

None. The frontend has no `.env` settings; the backend address is set by the proxy in `frontend/vite.config.js` (default `http://localhost:3001`).

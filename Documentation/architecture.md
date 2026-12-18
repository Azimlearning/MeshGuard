# MeshGuard — System Architecture

**Version:** 1.1  
**Date:** 2026-12-19 (originally 2026-03-06)  
**Status:** ✅ MVP Implemented — project archived after V-HACK 2026

---

## 1. System Overview

MeshGuard is a **monorepo** composed of two independent processes communicating over Socket.io:

```
┌─────────────────────────────────────────────────────────┐
│                     MeshGuard Monorepo                   │
│                                                         │
│  ┌───────────────────┐     ┌──────────────────────────┐ │
│  │   Backend Server  │◄────►│   Frontend (Vite React)  │ │
│  │  Node.js/Express  │     │   Dashboard + Mobile UI  │ │
│  │   Socket.io Hub   │     │   React-Leaflet + Socket │ │
│  │   server.js       │     │   ./frontend/src/        │ │
│  │   Port: 3001      │     │   Port: 4000             │ │
│  └───────────────────┘     └──────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

In development the Vite dev server (port 4000) proxies `/socket.io` and `/status` to the backend (port 3001), so browsers only talk to port 4000.

---

## 2. A.N.T. 4-Layer Architecture

### Layer 1 — Architecture (`architecture/`)
Technical Standard Operating Procedures (SOPs). Each SOP documents the "why" and "how" for a subsystem. **Update SOPs before changing code.**

| SOP File | Covers |
|---|---|
| `architecture/swarm-engine.md` | Node generation, routing algorithm, radio range, TTL rules |
| `architecture/socket-events.md` | All Socket.io event contracts (input/output shapes) |
| `architecture/frontend-routing.md` | React Router routes, component hierarchy |
| `architecture/predictive-hospital-strain.md` | Hospital strain model and strain-aware routing design |

### Layer 2 — Navigation (Decision Making)
**`server.js`** acts as the routing/navigation layer:
- Receives incoming events (`trigger_sos`) and validates them (`src/validation.js`)
- Hands each SOS to `processSos()` in `src/sosService.js`, which validates it, picks the hospital, records the admission and builds the route with the Layer 3 tools
- The backend uses ES modules (`"type": "module"` in `package.json`)
- Broadcasts outputs to all clients (`mesh_trace`, `hospital_strain_update`)

### Layer 3 — Tools (`src/`)
Deterministic, atomic, testable modules. Covered by the unit tests in `test/` (`npm test`).

| File | Purpose |
|---|---|
| `src/swarmEngine.js` | `generateNodes(count, rng)` + `computeRoute(nodes, origin, target, { maxHops, radioRange })` + `distance(a, b)` |
| `src/strainModel.js` | `admitSos()`, `getAllHospitalStrains()`, `findBestHospital()`: decayed load, status, time-to-critical |
| `src/sosService.js` | `processSos()`: the shared SOS handler (validate, pick hospital, admit, route). Used by `server.js` and the hosted demo |
| `src/validation.js` | `validateSosPayload()` for incoming `trigger_sos` payloads |
| `src/data/hospitals.js` | The 5 Kuala Lumpur hospitals (coordinates + capacity) |

### Layer 4 — UI (`frontend/`)
React 19 + Vite app with two routes: `/mobile` (citizen SOS app) and `/dashboard` (command map).

---

## 3. Component Diagram

```
Phone Browser (Mobile Client)                 Laptop Browser (Dashboard Client)
        │                                               │
        │  WebSocket (socket.io-client)                 │  WebSocket (socket.io-client)
        │                                               │
        ▼                                               ▼
┌──────────────────────────────────────────────────────────────┐
│                    server.js (Node.js/Express)                 │
│                                                               │
│  io.on('connection')                                          │
│    │                                                          │
│    ├── emit('matrix_sync', { nodes, hospitals }) ──► new client│
│    │                                                          │
│    └── on('trigger_sos', payload)                             │
│          │                                                    │
│          ├── invalid ──► emit('sos_error', { message })       │
│          │                                                    │
│          └── processSos()  (src/sosService.js)                │
│                ├── findBestHospital() → admitSos()            │
│                ├── computeRoute()                             │
│                ├── io.emit('mesh_trace', ...)                 │
│                └── io.emit('hospital_strain_update', ...)     │
│                                                               │
│  GET /status     ──►  { status, timestamp }                   │
│  GET /hospitals  ──►  hospital strain snapshot                │
└──────────────────────────────────────────────────────────────┘
        ▲                                               ▲
        │  matrix_sync + mesh_trace events              │  + hospital_strain_update
        │                                               │
┌──────────────┐                              ┌──────────────────┐
│  MobileApp   │                              │   Dashboard.jsx  │
│  /mobile     │                              │   /dashboard     │
│  React       │                              │   React-Leaflet  │
└──────────────┘                              └──────────────────┘
```

---

## 4. Socket.io Event Contract

Full payload shapes: `architecture/socket-events.md`.

| Event Name | Direction | Payload | Description |
|---|---|---|---|
| `matrix_sync` | Server → connecting client | `{ nodes: Node[], hospitals: HospitalStrain[] }` | Emitted once on client connect; sends full swarm and hospitals |
| `trigger_sos` | Client (Mobile) → Server | `{ lat, lng, type? }` | Mobile user triggers emergency broadcast |
| `mesh_trace` | Server → All Clients | `{ origin, type, trace: Hop[], timestamp, targetHospital }` | Full routing trace broadcast to all watchers |
| `hospital_strain_update` | Server → All Clients | `HospitalStrain[]` | Updated strain snapshot after each SOS |
| `sos_error` | Server → sending client | `{ message }` | Sent when a `trigger_sos` payload is invalid |

---

## 5. Frontend Routing

| Route | Component | Purpose |
|---|---|---|
| `/` | `App.jsx` | Redirects to `/dashboard` |
| `/mobile` | `MobileApp.jsx` | Phone-optimized SOS trigger UI |
| `/dashboard` | `Dashboard.jsx` | Full-window command map |

**Router:** React Router v7 (`<BrowserRouter>` + `<Routes>`)  
**Map Library:** React-Leaflet + Leaflet.js  
**Map Tile:** OpenStreetMap (free, no API key). Set `VITE_TILE_URL` to use another tile server.

---

## 6. Swarm Engine Algorithm

**File:** `src/swarmEngine.js` (details: `architecture/swarm-engine.md`)

### `generateNodes(count = 150, rng = Math.random)`
- Generates `count` citizen nodes (`node_0` … `node_{count-1}`) at random angles and radii within `SPREAD_RADIUS = 0.06°` (~6.6 km) of KL city center (3.139, 101.6869)
- There is no base node; the 5 hospitals are the routing targets
- `rng` can be replaced with a seeded generator for deterministic tests

### `computeRoute(nodes, origin, target, { maxHops = 20, radioRange = 0.015 })`
Implements **greedy geographic forwarding** with a radio-range limit:
1. Find the node closest to the SOS `origin` → this is `current`
2. Loop until `maxHops` is reached:
   - Stop if `current` is within `radioRange` (~1.6 km) of the target hospital
   - Among unvisited nodes within `radioRange` of `current` that are strictly closer to the target, pick the one closest to the target
   - Stop if there is none (edge of the swarm / local minimum)
3. Append the target hospital as the final hop (the last node relays directly to it)
4. Returns ordered `Hop[]` array representing the routing path

Distances are Euclidean in degrees (`Math.hypot` of the lat/lng differences), not Haversine; that is accurate enough for comparing distances across one city.

---

## 7. Predictive Strain Model

**File:** `src/strainModel.js` (data: `src/data/hospitals.js`)

MeshGuard integrates real-world data to prevent medical bottlenecks.

### Hospital Data Source
- **Provider:** KKMNow / OpenDOSM
- **Scale:** 5 major hospitals in the Klang Valley: HKL, Ampang, Sungai Buloh, Kuala Lumpur Selatan (Pudu), Selayang
- **Metrics:** Capacity in emergency bed equivalents (simplified from DOSM data for the demo)

### Strain Calculation
The system uses an **Exponential Decay Algorithm** to calculate live load based on incoming SOS frequency:
- **Decay Factor:** `e^(−ln2 × age_ms / 60000)` (60s half-life for emergency events; admissions older than 5 minutes are dropped).
- **Strain Ratio:** `Σ(decay_factor_per_event) / hospital_capacity`. Status is `WARNING` at ≥ 0.6 and `CRITICAL` at ≥ 0.9.
- **Time-to-Critical:** `(0.9 × capacity − effective_load) / admissions_per_minute`, with the rate measured over the last 2 minutes.
- **Intelligent Rerouting:** `findBestHospital()` skips hospitals whose status is `CRITICAL` (strain ratio ≥ 0.9) and picks the nearest remaining one, so new SOS traces divert to the next nearest stable facility. If every hospital is critical, the nearest one is used.

---

## 8. Directory Structure

```text
vhack/
├── .gitignore
├── package.json                # Backend: express, socket.io, cors; scripts: app, test, check, dev:frontend
├── server.js                   # ⚙️ Layer 2: Navigation Hub (Socket.io + Express)
├── README.md
│
├── src/                        # ⚙️ Layer 3: Core Tools
│   ├── swarmEngine.js          #    Node generation + routing algorithm
│   ├── strainModel.js          #    Hospital strain prediction + hospital selection
│   ├── validation.js           #    trigger_sos payload validation
│   └── data/hospitals.js       #    KL hospital data
│
├── test/                       # node --test unit tests for src/
│
├── architecture/               # 🏗️ Layer 1: Technical SOPs
│   ├── swarm-engine.md         #    Swarm algorithm deep-dive
│   ├── socket-events.md        #    Event contract reference
│   ├── frontend-routing.md     #    Frontend component & route map
│   └── predictive-hospital-strain.md  # Strain model design
│
├── Documentation/              # 📋 This file, tech stack, guides, PRD, hackathon notes
│
├── .github/workflows/ci.yml    # CI: backend tests + frontend lint/build
│
└── frontend/                   # ✨ Layer 4: UI (Vite + React)
    ├── vite.config.js          #    Port 4000 + proxy to backend :3001
    ├── src/
    │   ├── App.jsx             #    Routes
    │   ├── main.jsx
    │   ├── index.css           #    Global styles / CSS custom properties
    │   └── pages/
    │       ├── MobileApp.jsx   #    /mobile route
    │       └── Dashboard.jsx   #    /dashboard route (TraceAnimator, HospitalSidebar inside)
    └── public/
```

---

## 9. Technology Stack

| Layer | Technology | Version | Reason |
|---|---|---|---|
| Backend Runtime | Node.js | 20+ (22 in `.nvmrc`) | Fast event loop, npm ecosystem. ES modules |
| Backend Framework | Express.js | ^5 | Lightweight HTTP + middleware |
| Real-time | Socket.io | ^4 | Reliable WS with auto-reconnect |
| Frontend Framework | React | ^19 | Component model, ecosystem |
| Frontend Build | Vite | ^7 | Fast HMR, zero-config |
| Routing | React Router | ^7 | `/mobile` and `/dashboard` views |
| Mapping | React-Leaflet / Leaflet | ^5/^1 | Free, open-source, offline-capable |
| Map Tiles | OpenStreetMap | CDN | No API key. Overridable with `VITE_TILE_URL` |
| Hosted demo | Vercel (static) | — | Frontend build with `VITE_DEMO=1`; the engine runs in the browser |
| CSS | Vanilla CSS | — | `index.css` custom properties + inline styles (no Tailwind) |
| Data | KKMNow / OpenDOSM | Static JS module | Official Malaysian Public Health data, simplified |
| Algorithm | Exponential Decay | — | Predictive strain modeling |
| Fonts | Inter + JetBrains Mono | Google Fonts | UI text + terminal aesthetic |
| Testing | `node --test`, ESLint | Built-in / ^9 | Backend unit tests, frontend lint |

---

## 10. Network Architecture (Local Demo)

```
┌──────────────────────────────────────────┐
│          Local Wi-Fi Network             │
│                                          │
│  Laptop (Dev Machine)                    │
│  ├── Backend:  http://localhost:3001     │
│  └── Frontend: http://localhost:4000     │
│                                          │
│  Phone (Same Wi-Fi)                      │
│  └── http://<laptop-LAN-IP>:4000/mobile  │
└──────────────────────────────────────────┘
```

**Cross-Origin:** Backend CORS is set to `origin: '*'` for demo. Restrict in production.

---

## 11. Self-Annealing Log

| Date | Issue | Fix Applied | SOP Updated |
|---|---|---|---|
| 2026-03-06 | Port 3000 conflict with system process | Changed backend port to 3001 | server.js + progress.md |
| 2026-03-06 | CartoDB tiles require no API key | Confirmed — no key needed | architecture.md |
| 2026-12-19 | Hosted demo needs the SOS handling in the browser too | Moved the SOS steps into `src/sosService.js` (`processSos`) and shared it with `server.js` | architecture.md, socket-events.md |
| 2026-12-19 | Map tiles hard-coded to CartoDB | Switched to OpenStreetMap, overridable with `VITE_TILE_URL` | architecture.md, frontend-routing.md, techstack.md |
| 2026-12-19 | Routing jumped to the globally nearest node each hop, ignoring range | Rewrote `computeRoute()` as greedy geographic forwarding with `RADIO_RANGE` | swarm-engine.md |
| 2026-12-19 | Hidden `base_0` node no longer used once hospitals became targets | Removed from `generateNodes()` | swarm-engine.md, socket-events.md |
| 2026-12-19 | `trigger_sos` payloads were not validated | Added `src/validation.js` + `sos_error` event | socket-events.md |

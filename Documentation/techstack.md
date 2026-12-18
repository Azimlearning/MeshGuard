# Tech Stack — MeshGuard

MeshGuard is a decentralized Edge-Triage platform designed for disaster resilience. Below is the breakdown of our 4-layer technical architecture and the technologies that power them.

## 1. Backend (The Brain)
- **Node.js**: Asynchronous runtime environment. The backend uses ES modules (`"type": "module"`).
- **Express.js**: Lightweight HTTP framework used for the status API and hospital data endpoints.
- **SOS handler** (`src/sosService.js`): `processSos()` validates an SOS, picks a hospital, records the admission and builds the route. The server and the hosted demo both call it.
- **Swarm Engine**: Our custom-built routing logic that simulates **greedy geographic forwarding**: each phone relays only to neighbours within radio range (~1.6 km) that are closer to the target hospital. It handles virtual node generation and hop-by-hop mesh trace calculation.

## 2. Real-Time Layer (The Brainstem)
- **Socket.io**: Enables instant, bidirectional synchronization between the mobile apps and the command dashboard. 
- **Broadcast Events**:
  - `matrix_sync`: Syncs the swarm node positions to new clients.
  - `mesh_trace`: Animates the hop-by-hop SOS signals across the city.
  - `hospital_strain_update`: Real-time updates on facility capacity and "Time-to-Critical" predictions.
- **Direct Events**: `trigger_sos` (phone → server) and `sos_error` (server → the phone that sent an invalid SOS).

## 3. Frontend (The User Face)
- **React 19 & Vite**: Modern framework and build tool for high-performance UI components.
- **Plain CSS + inline styles**: CSS custom properties in `index.css` drive our "Cyberpunk Dark Mode" aesthetic (no Tailwind).
- **React-Leaflet / Leaflet.js**: Handles the cartographic map layer. Tiles come from OpenStreetMap, and `VITE_TILE_URL` can point to another tile server.
- **Leaflet SVG layers**: The `TraceAnimator` draws Polylines and CircleMarkers hop by hop to show mesh hops.

## 4. Intelligence & Data
- **Real-World Hospital Data**: Sourced from **KKMNow** and **OpenDOSM** (Official Malaysian public health data). The demo uses 5 major Klang Valley hospitals with their coordinates and capacity in emergency bed equivalents, simplified from the official figures (`src/data/hospitals.js`).
- **Predictive Strain Model**: An **Exponential Decay Algorithm** that calculates real-time hospital occupancy. By ingesting official data as a baseline and layering live SOS broadcast frequency, the model predicts facility "Time-to-Critical" (TTC).
- **Intelligent Rerouting**: When the model identifies a hospital as "Critical" (Red), the mesh network automatically diverts the `mesh_trace` to the next nearest available facility, preventing medical bottlenecks during mass-casualty events.

---

### Key Differentiator
MeshGuard operates with **$0 API costs**. The map tiles (OpenStreetMap) and data sources are free or official government-provided datasets, making it an ideal "infrastructure-free" solution for emergency contexts.

---

## 🚀 Roadmap: From Prototype to Product
### 1. Current State (Functional MVP)
- **Infrastructure:** Centralized Node.js backend using **Socket.io** to simulate mesh connectivity.
- **Node Graph:** 150 virtual citizen nodes generated at startup to demonstrate swarm density.
- **Simulation:** Mesh routing is computed server-side, so every client sees the same trace. Node positions are random and regenerated on each server start.
- **Quality:** Backend unit tests (`npm test`, Node's built-in test runner) and frontend linting run in GitHub Actions CI.

### 2. Physical Deployment (Real Life)
- **True P2P:** Transition from Socket.io to **Bluetooth Low Energy (BLE)** and **Wi-Fi Direct**.
- **Edge Storage:** Local SQLite/IndexedDB for offline SOS history.
- **Hardware Agnostic:** Deployable as a PWA or native mobile app (React Native/Expo).

---

## 📱 Demo Implementation
### Demonstrating Pings
The platform uses the **Mesh Trace** animation on the Dashboard. When a signal is triggered, it visualizes the greedy hop-by-hop path across the city, providing a tangible view of the decentralized routing in action.

### Multiple Device SOS
The system supports concurrent emergencies. By opening the `/mobile` route on different physical devices or browser tabs, you can demonstrate simultaneous SOS broadcasts. Each event is routed to the most suitable medical facility based on live capacity. The Dashboard animates the most recent trace and logs every event in the MESH_FEED.

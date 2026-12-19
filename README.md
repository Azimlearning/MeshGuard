# ⬡ MeshGuard
> **"When the towers fall, the people become the network."**

MeshGuard is a proof-of-concept application built for the **V-HACK 2026 Hackathon**. It tackles the "First Responder of the Future" challenge by demonstrating a **Decentralized Swarm Intelligence Network**.

In disaster scenarios where traditional communication infrastructure (cell towers, Wi-Fi) is destroyed, MeshGuard enables citizen smartphones to form resilient peer-to-peer mesh networks. Citizens can broadcast SOS signals that actively hop from device to device until they reach the most suitable hospital.

> **Project status:** This was our entry for the V-HACK 2026 hackathon. The repository is archived and no longer maintained; it is kept as a reference. The mesh network is simulated server-side (see [Limitations](#limitations)).

## Hosted demo

Try it in your browser: **[meshguard-demo.vercel.app](https://meshguard-demo.vercel.app)**

The hosted demo is a static build that runs the same routing, strain model and validation code inside the page. The 150 phones, SOS locations and hospital load are simulated. See [demo/README.md](./demo/README.md) for details, including how to run it locally.

---

## 🏗️ System Architecture (A.N.T. Framework)

MeshGuard follows the **A.N.T. 4-Layer Architecture** (Architecture, Navigation, Tools, UI), ensuring a clear separation of concerns between decentralized logic and real-time visualization.

```mermaid
graph TD
    subgraph Layer4 ["Layer 4: UI (React + Vite)"]
        M["📱 Mobile App<br/>(/mobile)"]
        D["🖥️ Command Dashboard<br/>(/dashboard)"]
    end

    subgraph Layer2 ["Layer 2: Navigation (Node.js/Socket.io)"]
        HUB["⚙️ server.js<br/>Communication Hub"]
    end

    subgraph Layer3 ["Layer 3: Tools (Logic & Algorithms)"]
        SW["⚡ Swarm Engine<br/>Routing & Graph Gen"]
        SM["🏥 Strain Model<br/>Predictive Bed Capacity"]
    end

    subgraph Layer1 ["Layer 1: Architecture (SOPs)"]
        SOP["🏗️ Technical Docs<br/>/architecture/*.md"]
    end

    M -- "trigger_sos" --> HUB
    HUB -- "mesh_trace" --> D
    HUB -- "mesh_trace" --> M
    HUB -- "processSos()" --> SM
    HUB -- "computeRoute()" --> SW
    HUB -- "hospital_strain_update" --> D
    SOP -. "Governs Design" .-> Layer2
    SOP -. "Governs Design" .-> Layer3
```

### The 4 Layers of MeshGuard:

1.  **Layer 1 — Architecture (`architecture/`)**: The Technical SOPs. Every major system (Swarm, Sockets, Frontend) is documented here before implementation to maintain protocol integrity.
2.  **Layer 2 — Navigation (`server.js`)**: The "Air Traffic Control". It manages Socket.io connections, receives SOS signals, and broadcasts the results. The SOS handling itself lives in `src/sosService.js` (`processSos`), which is shared with the hosted demo.
3.  **Layer 3 — Tools (`src/`)**: Atomic, deterministic algorithms.
    *   **Swarm Engine** (`src/swarmEngine.js`): Simulates **greedy geographic forwarding** across 150 virtual citizen nodes. Each phone can only relay to neighbours within radio range (~1.6 km) that are closer to the target hospital.
    *   **Predictive Strain Model** (`src/strainModel.js`): Uses an **Exponential Decay Algorithm** to estimate live hospital load and time-to-critical. Hospital capacities (`src/data/hospitals.js`) are simplified from **KKMNow/OpenDOSM** public data.
4.  **Layer 4 — UI (`frontend/`)**: High-performance React interfaces.
    *   **Tactical Mobile App**: Focused, high-contrast UI for field stress.
    *   **Command Dashboard**: Cartographic visualization of swarm traces and live hospital bottlenecks.

---

## 🚀 Setup & Installation

You will need two separate terminal windows to run both the backend and frontend simultaneously. Run these commands from the **project root folder**.


**Prerequisites:**
- Node.js 20.19 or newer (22 recommended; see `.nvmrc`)
- A laptop (Command Center) and a smartphone (Citizen Device) on the **same Wi-Fi network / Personal Hotspot**.

### 0. Install dependencies (first time only)
```bash
npm install
cd frontend && npm install && cd ..
```

### 1. Start the Backend Brain (Terminal 1)
```bash
# Start the Node server using our shortcut
npm run app
```
*Expected output:*
```text
🌐 MeshGuard Backend running on http://localhost:3001
📡 150 virtual citizen nodes active in swarm matrix
🏥 5 hospitals online with strain prediction model
```
The backend port can be changed with the `PORT` environment variable (if you change it, update the proxy target in `frontend/vite.config.js` too). `CORS_ORIGIN` restricts the allowed origin; it defaults to `*` for the LAN demo.

### 2. Start the Frontend UI (Terminal 2)
```bash
# Start the Vite development server exposed to your local network
npm run dev:frontend
# or
cd frontend && npm run dev
```
*Expected output:* Vite prints a `Local:` and a `Network:` address on port 4000. Note the `Network:` IP address (e.g., `http://172.20.10.3:4000`). The UI works in any browser, but the `/mobile` view is designed for a phone screen (make sure both devices are on the same Wi-Fi network / Personal Hotspot). The Vite dev server proxies `/socket.io` and `/status` to the backend on port 3001, so the phone only needs to reach port 4000.

---

## 📱 Running the Live Demo (The Pitch)

This is the exact sequence to demonstrate the swarm routing "Wow" factor:

### Step A: Prepare the "Command Center" (Laptop Screen)
1. Go to `http://localhost:4000/dashboard`
2. *You should see a dark map filled with blue citizen nodes, five hospital markers and the Hospital Strain sidebar.*

### Step B: Prepare the "Citizen Device" (Your Smartphone)
1. Ensure your smartphone is connected to the same network as the laptop.
2. Open your mobile browser (Safari/Chrome).
3. Type the **Network IP address** followed by `:4000/mobile`.
   - *Example:* `http://172.20.10.3:4000/mobile`
4. *You should see the tactical Emergency Broadcast UI.*

### Step C: Execute the Swarm Protocol (Live Demo)
1. Tap the emergency type (e.g., 🔥 FIRE).
2. Tap the pulsing red **SOS Broadcast** button.
3. **The Effect:** A red sonar ring will ping the map, and a cyan line will visually "hop" through the swarm, dynamically rerouting to the best hospital based on **live strain data**.

---

## 📚 Deep Dives & Support Files

| Document | Purpose |
|---|---|
| [Documentation/techstack.md](./Documentation/techstack.md) | Technical architecture, data sources (KKMNow/OpenDOSM), and future roadmap. |
| [Documentation/demo_guideline.md](./Documentation/demo_guideline.md) | Step-by-step video submission guideline and key demo sequences. |
| [Documentation/architecture.md](./Documentation/architecture.md) | Full system design and socket event contracts. |
| [Documentation/user_guideline.md](./Documentation/user_guideline.md) | How to use the Command Dashboard and the Mobile Emergency App. |
| [architecture/](./architecture/) | Layer 1 technical SOPs: [swarm engine](./architecture/swarm-engine.md), [socket events](./architecture/socket-events.md), [frontend routing](./architecture/frontend-routing.md), [predictive hospital strain](./architecture/predictive-hospital-strain.md). |

The remaining files in `Documentation/` (`prd.md`, `plan.md`, `progress.md`, `ai_rules.md`, `submission_slides.md`) are planning and submission notes written during the hackathon. They are kept for history and may not match the final code.

---

## Testing

```bash
# Backend tests (Node's built-in test runner): swarm engine, strain model, SOS payload validation, socket server
npm test

# Frontend lint and production build
cd frontend && npm run lint && npm run build

# Or everything at once, from the project root
npm run check
```

GitHub Actions runs the same checks on every push and pull request (`.github/workflows/ci.yml`).

---

## Project Structure

```text
.
├── server.js               # Layer 2: Express + Socket.io hub (port 3001)
├── src/                    # Layer 3: core logic (shared by the server and the hosted demo)
│   ├── sosService.js       #   processSos: validate, pick hospital, admit, route
│   ├── swarmEngine.js      #   node generation + greedy geographic routing
│   ├── strainModel.js      #   hospital strain prediction + best-hospital selection
│   ├── validation.js       #   trigger_sos payload validation
│   └── data/hospitals.js   #   5 Kuala Lumpur hospitals (routing targets)
├── test/                   # node --test suites for the backend
├── frontend/               # Layer 4: React 19 + Vite app (port 4000)
│   ├── src/pages/          #   Dashboard.jsx (/dashboard), MobileApp.jsx (/mobile)
│   ├── src/lib/socket.js   #   picks the Socket.IO client or the hosted-demo engine
│   └── src/demo/           #   hosted demo: in-browser engine and onboarding tour
├── demo/                   # Hosted demo guide (demo/README.md)
├── vercel.json             # Vercel build settings for the hosted demo (deploy from the root)
├── .vercelignore           # Files left out of the Vercel upload
├── .github/workflows/      # CI: backend tests, frontend lint and builds
├── architecture/           # Layer 1: technical SOPs
└── Documentation/          # architecture overview, tech stack, guides, hackathon notes
```

---

## Limitations

- The mesh is **simulated**: phones talk to a central Socket.io server, and the 150 citizen nodes are virtual. There is no real Bluetooth or Wi-Fi Direct networking.
- The mobile app sends a random location near central Kuala Lumpur rather than the device's GPS position.
- Node positions are regenerated every time the server starts, and hospital load is kept in memory only.
- Routing distances are Euclidean distances in degrees, which is a good enough approximation over a city-sized area.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router, React-Leaflet (OpenStreetMap tiles, overridable with `VITE_TILE_URL`), plain CSS (`index.css` custom properties) and inline styles
- **Backend:** Node.js (ES modules), Express
- **Data Source:** **KKMNow / OpenDOSM** — Official Malaysian public health data (hospital capacities simplified for the demo)
- **Real-Time Integration:** Socket.io
- **Routing Engine:** Greedy geographic forwarding simulation with a radio-range limit and hop limit (TTL)
- **Intelligence:** Predictive Strain Model (Exponential Decay Algorithm)
- **Testing / CI:** Node's built-in test runner (`node --test`), ESLint, GitHub Actions

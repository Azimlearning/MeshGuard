<div align="center">

<img src="docs/readme/logo.svg" width="130" alt="MeshGuard logo">

# MeshGuard

**When the towers fall, the people become the network.**<br>
A simulation of an emergency mesh network: an SOS hops from phone to phone until it reaches the nearest hospital that still has room.

<p>
  <a href="https://meshguard-demo.vercel.app"><img src="https://img.shields.io/badge/Live_demo-meshguard--demo.vercel.app-0077b6?style=for-the-badge&logo=vercel&logoColor=white" alt="Live demo: meshguard-demo.vercel.app"></a>
  <a href="https://youtu.be/XSmny3k_0iM"><img src="https://img.shields.io/badge/Watch-24--second_video-ff0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch the 24-second video"></a>
  <a href="https://youtu.be/XSmny3k_0iM"><img src="https://img.shields.io/badge/Watch-video-ff0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch the video on YouTube"></a>
  <img src="https://img.shields.io/badge/V--HACK_2026-First_Responder_of_the_Future-c9184a?style=for-the-badge" alt="V-HACK 2026: First Responder of the Future">
  <img src="https://img.shields.io/badge/Backend_tests-40_passing-2ea44f?style=for-the-badge" alt="Backend tests: 40 passing">
</p>

<sub>built with</sub>

<p>
  <img src="https://img.shields.io/badge/React_19-20232a?style=flat&logo=react&logoColor=61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/Vite_7-646cff?style=flat&logo=vite&logoColor=white" alt="Vite 7">
  <img src="https://img.shields.io/badge/React_Router_7-ca4245?style=flat&logo=reactrouter&logoColor=white" alt="React Router 7">
  <img src="https://img.shields.io/badge/Leaflet-199900?style=flat&logo=leaflet&logoColor=white" alt="Leaflet">
  <img src="https://img.shields.io/badge/OpenStreetMap-7ebc6f?style=flat&logo=openstreetmap&logoColor=white" alt="OpenStreetMap">
</p>

<p>
  <img src="https://img.shields.io/badge/Node.js-5fa04e?style=flat&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express_5-000000?style=flat&logo=express&logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/Socket.IO_4-010101?style=flat&logo=socketdotio&logoColor=white" alt="Socket.IO 4">
</p>

<p>
  <img src="https://img.shields.io/badge/ESLint_9-4b32c3?style=flat&logo=eslint&logoColor=white" alt="ESLint 9">
  <img src="https://img.shields.io/badge/GitHub_Actions-2088ff?style=flat&logo=githubactions&logoColor=white" alt="GitHub Actions">
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white" alt="Vercel">
</p>

<sub>V-HACK 2026 · First Responder of the Future · Decentralised Swarm Intelligence</sub>

</div>

---

Disasters often take the phone network down just when people need it most. Citizens can't call for help, and responders can't see where help is needed. MeshGuard explores one answer: let the phones relay the message themselves. Each phone passes the SOS to a neighbour that is closer to a hospital, and a strain model steers calls away from hospitals that are close to full.

**Try it: [meshguard-demo.vercel.app](https://meshguard-demo.vercel.app)**. The project's own routing and strain code runs in your browser tab, with a short guided tour. The phones, SOS locations and hospital loads are simulated, and nothing is sent to a server or stored.

<p align="center">
  <a href="https://youtu.be/XSmny3k_0iM"><img src="docs/readme/video.jpg" width="640" alt="Watch the 24-second MeshGuard video on YouTube"></a><br>
  <sub>Watch the 24-second video on YouTube</sub>
</p>

**Watch it:** [MeshGuard on YouTube](https://youtu.be/XSmny3k_0iM)

<p align="center">
  <a href="https://youtu.be/XSmny3k_0iM"><img src="https://i.ytimg.com/vi/XSmny3k_0iM/maxresdefault.jpg" width="640" alt="Watch the MeshGuard video on YouTube"></a>
</p>

> This is a hackathon proof of concept, finished and no longer maintained. It is not for real emergencies: in Malaysia, call 999.

## Run it locally

You need Node.js 20.19 or newer (22 recommended). No accounts or API keys are needed.

```bash
git clone https://github.com/Azimlearning/MeshGuard.git && cd MeshGuard
npm install
npm --prefix frontend install
```

Then use two terminals, both in the project root:

```bash
npm run app            # terminal 1: backend on http://localhost:3001
npm run dev:frontend   # terminal 2: web app on http://localhost:4000
```

1. Open the dashboard on your laptop: **[localhost:4000/dashboard](http://localhost:4000/dashboard)**. The phone view is at [localhost:4000/mobile](http://localhost:4000/mobile).
2. To use a real phone, put it on the same Wi-Fi or hotspot and open the `Network:` address that Vite prints, followed by `/mobile` (for example `http://172.20.10.3:4000/mobile`).
3. Choose an emergency, press **SOS**, and watch the route cross the map on the laptop.

## What it does

| | |
|---|---|
| **One-tap SOS** | Choose Fire, Trapped, Medical or Flood and press the red button. The phone then shows how many hops the signal took and which hospital is taking the call. |
| **Phone-to-phone routing** | 150 virtual phones are spread over central Kuala Lumpur. Each one relays only to phones within about 1.6 km that are closer to the hospital, for at most 20 relays. |
| **Hospital strain prediction** | Each of five hospitals shows its load against its capacity and an estimate of when it will become critical. The load from each call halves every 60 seconds. |
| **Automatic diversion** | Calls go to the nearest hospital until it reaches 90% of capacity. New calls then go to the next nearest one that still has room. |
| **Command dashboard** | A live map draws each route as it happens, next to a hop-by-hop feed, running totals and the hospital strain panel. |

## Architecture

<p align="center">
  <img src="docs/readme/architecture.png" width="820" alt="Architecture: the phone and dashboard pages talk to server.js over Socket.IO. server.js calls sosService.js, which uses validation.js, strainModel.js with the hospital data, and swarmEngine.js. In the hosted demo, demoSocket.js replaces server.js in the browser.">
</p>

<details>
<summary>Diagram source (Mermaid)</summary>

```text
flowchart TB
    subgraph ui["frontend/ · React + Vite"]
        phone["/mobile<br/>citizen phone"]
        dash["/dashboard<br/>command centre"]
    end
    hub["server.js<br/>Express + Socket.IO<br/>port 3001"]
    demo["demoSocket.js<br/>hosted demo,<br/>in the browser"]
    subgraph core["src/ · shared core"]
        sos["sosService.js<br/>handles one SOS"]
        val["validation.js<br/>checks the payload"]
        strain["strainModel.js<br/>load and best hospital"]
        swarm["swarmEngine.js<br/>phones and routing"]
        data["data/hospitals.js<br/>5 KL hospitals"]
    end

    phone <-- "sends trigger_sos<br/>gets mesh_trace" --> hub
    hub -- "mesh_trace<br/>hospital_strain_update" --> dash
    hub --> sos
    demo -. "replaces server.js" .-> sos
    sos --> val
    sos --> strain
    sos --> swarm
    strain --> data
```

</details>

The server and the hosted demo call the same `processSos()` function, so both behave the same way. Every SOS payload is validated before it reaches the routing code, and a bad one gets an error back instead of crashing the server.

During the hackathon we organised the code as "A.N.T." layers: design notes (`architecture/`), navigation (`server.js`), tools (`src/`) and UI (`frontend/`).

## Honest limits

- **The mesh is simulated.** Run locally, the phones talk to one central server. There is no Bluetooth or Wi-Fi Direct, so this does not yet work without a network.
- **The last step can be unrealistic.** A route always ends at the hospital, even if the last phone is out of range. The outer hospitals (Ampang, Sungai Buloh and Selayang) lie outside the simulated swarm, so that final jump can be several kilometres.
- **The hospital data is simplified.** Locations are approximate and the capacities are simplified figures based on KKMNow and OpenDOSM public data, not a live feed. All load comes from SOS calls made in the app.
- **The strain model is untested against reality.** The 60-second half-life and the 90% limit were chosen for a demo.
- **No real GPS.** The phone sends a random location near central Kuala Lumpur.
- **Nothing is saved.** Phone positions and hospital loads reset when the server restarts.

## Tests

| What | Command |
|---|---|
| Backend: routing, strain model, validation, SOS handling and socket server | `npm test` |
| Frontend lint and production build | `npm --prefix frontend run lint && npm --prefix frontend run build` |
| Everything above | `npm run check` |

[GitHub Actions](.github/workflows/ci.yml) runs these checks, plus a build of the hosted demo, on every push to `main` and on pull requests.

## Settings

All of these are optional environment variables for running it locally.

| Setting | What it does |
|---|---|
| `PORT` | Backend port, default `3001`. If you change it, update the proxy in `frontend/vite.config.js` too. |
| `CORS_ORIGIN` | Origin allowed to connect to the backend, default `*`. |
| `VITE_TILE_URL` | Map tile server for the frontend, default OpenStreetMap. |

## Deployment

The live demo is a static Vercel build with no backend and no secrets. [`vercel.json`](vercel.json) holds the settings; run `vercel deploy --prod` from the project root to update it. In the hosted demo, separate devices do not see each other's SOS calls; run the project locally for that. Details are in [`demo/README.md`](demo/README.md).

## Repository layout

```text
server.js        Express + Socket.IO server
src/             routing, strain model, validation, SOS handling, hospital data
test/            backend tests (node --test)
frontend/        React app: /dashboard and /mobile
  src/demo/      hosted demo: in-browser engine and guided tour
architecture/    design notes for each part
Documentation/   guides, tech stack and hackathon notes
demo/            hosted demo guide
docs/readme/     logo and pictures for this README
```

## Documentation

| Doc | What's in it |
|---|---|
| [`Documentation/architecture.md`](Documentation/architecture.md) | System design and data flow |
| [`Documentation/techstack.md`](Documentation/techstack.md) | Tech stack and data sources |
| [`Documentation/user_guideline.md`](Documentation/user_guideline.md) | How to use the dashboard and the phone app |
| [`Documentation/demo_guideline.md`](Documentation/demo_guideline.md) | How to record and present the demo |
| [`architecture/swarm-engine.md`](architecture/swarm-engine.md) | How routing works |
| [`architecture/predictive-hospital-strain.md`](architecture/predictive-hospital-strain.md) | How the strain model works |
| [`architecture/socket-events.md`](architecture/socket-events.md) | Socket events and their payloads |
| [`architecture/frontend-routing.md`](architecture/frontend-routing.md) | Frontend pages and routes |

The other files in `Documentation/` are planning and submission notes from the hackathon. They are kept for history and may not match the final code.

## Where it could go next

None of this is built yet. The ideas come from the [tech stack notes](Documentation/techstack.md):

1. **Real phone-to-phone links** over Bluetooth Low Energy and Wi-Fi Direct instead of the simulation.
2. **SOS history kept on the phone**, so it survives without a connection.
3. **An installable app**, either as a web app or built with React Native.

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/readme/dashboard.jpg" alt="Command dashboard with an SOS route drawn across a map of Kuala Lumpur and the phone app beside it"><br><sub><b>Follow the signal.</b> An SOS from the phone on the right crosses the mesh to a hospital.</sub></td>
    <td width="50%"><img src="docs/readme/surge.jpg" alt="Command dashboard after a surge, with the Pudu hospital marked critical"><br><sub><b>Hospitals under strain.</b> After a surge of calls, Pudu is critical and new calls go to another hospital.</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/readme/phone.jpg" width="280" alt="Phone app with four emergency types and a red SOS button"><br><sub><b>Emergency broadcast.</b> Choose a type and press SOS.</sub></td>
    <td align="center" width="50%"><img src="docs/readme/phone-delivered.jpg" width="280" alt="Phone app showing that the signal was delivered, with the hop count and assigned hospital"><br><sub><b>Delivered.</b> The hop count and the hospital taking the call.</sub></td>
  </tr>
</table>

## Author

<table>
  <tr>
    <td align="center" width="220"><img src="docs/readme/author.png" width="140" alt="Fakhrul Azim Bin Ahmed Mardzukie"><br><b>Fakhrul Azim Bin Ahmed Mardzukie</b><br><sub><a href="https://github.com/Azimlearning">@Azimlearning</a></sub></td>
    <td>Built for <b>V-HACK 2026</b>.<br>The version submitted to the hackathon is kept under the <a href="https://github.com/Azimlearning/MeshGuard/tree/hackathon-submission"><code>hackathon-submission</code></a> tag.</td>
  </tr>
</table>

## Licence

`package.json` names the ISC licence, but no licence file has been added yet.

# MeshGuard Hosted Demo

A public, static version of MeshGuard that runs entirely in the visitor's browser. There is no backend, no database, no secrets, and nothing is stored.

## What is real and what is simulated

- **Real:** the routing, strain model and validation code. The demo imports the same modules the server uses: `src/swarmEngine.js` (greedy geographic forwarding), `src/strainModel.js` (decayed load, status, time-to-critical), `src/validation.js` and `src/sosService.js` (`processSos`, the shared SOS handler).
- **Simulated:** the 150 citizen phones and their positions, the SOS locations, and the hospital load. Load comes only from SOS calls sent in the tab, plus the surge helper in `frontend/src/demo/demoSocket.js`, which sends a burst of calls around one hospital. Hospital capacities are simplified figures, not live hospital data.

## What differs from the local version

Events stay inside one browser tab. The mobile view and the dashboard share one engine only when they are open in the same tab. A phone and a laptop on separate devices do not see each other. To show that, run the app locally (see the main README): the backend then relays events to every connected client.

## Run it locally

```bash
cd frontend
VITE_DEMO=1 npm run dev
```

PowerShell:

```powershell
cd frontend
$env:VITE_DEMO = "1"; npm run dev
```

Build the demo bundle:

```bash
VITE_DEMO=1 npm --prefix frontend run build
```

PowerShell:

```powershell
$env:VITE_DEMO = "1"; npm --prefix frontend run build
```

The output goes to `frontend/dist`. Without `VITE_DEMO=1`, the same code connects to the Socket.IO backend instead.

## Onboarding tour

The tour has three chapters:

1. Send an SOS
2. Follow the signal
3. Hospitals under strain

The onboarding is per browser. Replay it from the **Hosted demo** pill. Chapter text and steps are set in `frontend/src/demo/tourConfig.js`.

## Deployment (Vercel)

Deploy from the repository root as a Vercel project. The frontend imports `../src`, so the root must be the project root.

All settings are in `vercel.json`:

- Install: `npm --prefix frontend ci`
- Build: `VITE_DEMO=1 npm --prefix frontend run build`
- Output: `frontend/dist`
- Rewrite: unknown paths go to `index.html` (single-page app), except `assets/`, `onboarding/` and files with an extension
- Headers: `nosniff`, a strict referrer policy, `X-Frame-Options: DENY`, and a Permissions-Policy that turns off camera, microphone, geolocation, payment and USB

`.vercelignore` keeps the backend, tests and docs out of the upload. The project needs no environment variables.

Live demo: https://meshguard-demo.vercel.app

# MeshGuard Frontend

React 19 + Vite 7 client for MeshGuard. It talks to the Node backend over Socket.IO
and draws the map with react-leaflet.

## Routes

| Route        | What it is                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `/dashboard` | Command center: live swarm map, animated mesh routes, hospital strain sidebar, and event feed.  |
| `/mobile`    | Citizen SOS app: pick an emergency type and broadcast it through the mesh. Built for phones.    |

`/` redirects to `/dashboard`.

## Scripts

```bash
npm install
npm run dev      # Vite dev server on http://localhost:4000, exposed on the LAN (--host)
npm run build    # production build into dist/
npm run preview  # serve the production build locally
npm run lint     # ESLint
```

## Environment variables

| Variable       | Default             | Purpose                                                                       |
| -------------- | ------------------- | ----------------------------------------------------------------------------- |
| `VITE_DEMO`    | unset               | `1` builds or runs the hosted demo: no backend, the SOS engine runs in the page. |
| `VITE_TILE_URL`| OpenStreetMap tiles | Tile server URL for the map.                                                  |

## Hosted demo

`VITE_DEMO=1 npm run build` produces the static demo that is deployed to Vercel. `src/lib/socket.js` picks
`src/demo/demoSocket.js` in that build, which runs the shared engine in `../src` (`processSos`, routing,
strain model) inside the browser tab. See [`../demo/README.md`](../demo/README.md).

## Backend

The backend must be running on `localhost:3001` (start it from the repo root) unless you use `VITE_DEMO=1`. In development, Vite
proxies `/status` and `/socket.io` (including WebSockets) to it. See `vite.config.js`.

To try the mobile app on a phone, open `http://<your-computer-LAN-IP>:4000/mobile` on the same
network.

## Socket events

- Listens to: `matrix_sync`, `mesh_trace`, `hospital_strain_update`, `sos_error`
- Emits: `trigger_sos` with `{ lat, lng, type }`

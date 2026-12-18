import http from 'node:http';
import { pathToFileURL } from 'node:url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { HOSPITALS } from './src/data/hospitals.js';
import { processSos } from './src/sosService.js';
import { getAllHospitalStrains } from './src/strainModel.js';
import { generateNodes } from './src/swarmEngine.js';

const PORT = Number(process.env.PORT) || 3001;
// The demo runs on a LAN (phone + laptop), so any origin is allowed unless restricted.
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const NODE_COUNT = 150;

/**
 * Builds the HTTP + Socket.IO server without starting it, so tests can run it on any port.
 * @param {{ nodes?: Array, log?: (...args: unknown[]) => void }} [options]
 */
function createMeshGuardServer({ nodes = generateNodes(NODE_COUNT), log = console.log } = {}) {
  const app = express();
  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json());

  // Health check endpoint
  app.get('/status', (req, res) => {
    res.json({ status: 'MeshGuard Backend Online', timestamp: new Date().toISOString() });
  });

  // Hospital strain snapshot (for direct polling if needed)
  app.get('/hospitals', (req, res) => {
    res.json(getAllHospitalStrains());
  });

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: CORS_ORIGIN, methods: ['GET', 'POST'] },
  });

  io.on('connection', (socket) => {
    log(`[MeshGuard] User connected: ${socket.id}`);

    // Send swarm nodes and hospital data to the new client
    socket.emit('matrix_sync', { nodes, hospitals: getAllHospitalStrains() });

    // SOS raised from the mobile app
    socket.on('trigger_sos', (payload) => {
      const result = processSos(nodes, payload);
      if (!result.ok) {
        log(`[MeshGuard] Rejected SOS from ${socket.id}: ${result.error}`);
        socket.emit('sos_error', { message: result.error });
        return;
      }

      // Broadcast the trace and the updated strain to every connected client
      const { meshTrace, hospitals } = result;
      io.emit('mesh_trace', meshTrace);
      io.emit('hospital_strain_update', hospitals);

      const { type, trace, targetHospital } = meshTrace;
      log(
        `[MeshGuard] ${type} from ${socket.id} routed to ${targetHospital.label} (${targetHospital.status}) in ${trace.length - 1} hops`
      );
    });

    socket.on('disconnect', () => {
      log(`[MeshGuard] User disconnected: ${socket.id}`);
    });
  });

  return { app, server, io, nodes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { server, io, nodes } = createMeshGuardServer();

  server.listen(PORT, () => {
    console.log(`\n🌐 MeshGuard Backend running on http://localhost:${PORT}`);
    console.log(`📡 ${nodes.length} virtual citizen nodes active in swarm matrix`);
    console.log(`🏥 ${HOSPITALS.length} hospitals online with strain prediction model\n`);
  });

  // io.close() disconnects all sockets and also closes the underlying HTTP server
  const shutdown = () => io.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

export { createMeshGuardServer };

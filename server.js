const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { generateNodes, computeRoute } = require('./src/swarmEngine');
const { admitSos, getAllHospitalStrains, findBestHospital } = require('./src/strainModel');
const { validateSosPayload } = require('./src/validation');
const { HOSPITALS } = require('./src/data/hospitals');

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
      const result = validateSosPayload(payload);
      if (!result.ok) {
        log(`[MeshGuard] Rejected SOS from ${socket.id}: ${result.error}`);
        socket.emit('sos_error', { message: result.error });
        return;
      }
      const { lat, lng, type } = result.value;
      log(`[MeshGuard] SOS received from ${socket.id}:`, result.value);

      // Predictive model: pick the nearest hospital that is not critical
      const targetHospital = findBestHospital({ lat, lng });
      admitSos(targetHospital.id);

      // Relay the SOS through the swarm towards that hospital
      const trace = computeRoute(nodes, { lat, lng }, targetHospital);

      // Broadcast the trace and the updated strain to every connected client
      io.emit('mesh_trace', {
        origin: { lat, lng },
        type,
        trace,
        timestamp: new Date().toISOString(),
        targetHospital: {
          id: targetHospital.id,
          label: targetHospital.label,
          status: targetHospital.status,
        },
      });
      io.emit('hospital_strain_update', getAllHospitalStrains());

      log(
        `[MeshGuard] Routed to: ${targetHospital.label} (Strain: ${targetHospital.status}) | Trace: ${trace.length} hops`
      );
    });

    socket.on('disconnect', () => {
      log(`[MeshGuard] User disconnected: ${socket.id}`);
    });
  });

  return { app, server, io, nodes };
}

if (require.main === module) {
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

module.exports = { createMeshGuardServer };

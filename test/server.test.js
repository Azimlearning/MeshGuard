const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { io: connect } = require('socket.io-client');
const { createMeshGuardServer } = require('../server');
const { resetState } = require('../src/strainModel');
const { generateNodes } = require('../src/swarmEngine');
const { HOSPITALS } = require('../src/data/hospitals');

let server;
let io;
let url;

test.before(async () => {
  ({ server, io } = createMeshGuardServer({ nodes: generateNodes(50), log: () => {} }));
  server.listen(0);
  await once(server, 'listening');
  url = `http://localhost:${server.address().port}`;
});

test.after(() => new Promise((resolve) => io.close(resolve)));
test.beforeEach(() => resetState());

async function connectClient() {
  const client = connect(url, { transports: ['websocket'], forceNew: true });
  const [sync] = await once(client, 'matrix_sync');
  return { client, sync };
}

test('GET /status reports the backend online', async () => {
  const res = await fetch(`${url}/status`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'MeshGuard Backend Online');
});

test('GET /hospitals returns the strain snapshot', async () => {
  const body = await (await fetch(`${url}/hospitals`)).json();
  assert.equal(body.length, HOSPITALS.length);
});

test('new clients receive matrix_sync with nodes and hospitals', async () => {
  const { client, sync } = await connectClient();
  assert.equal(sync.nodes.length, 50);
  assert.equal(sync.hospitals.length, HOSPITALS.length);
  client.close();
});

test('trigger_sos broadcasts a mesh_trace and a strain update to every client', async () => {
  const { client: sender } = await connectClient();
  const { client: watcher } = await connectClient();

  const traceP = once(watcher, 'mesh_trace');
  const strainP = once(watcher, 'hospital_strain_update');
  sender.emit('trigger_sos', { lat: 3.15, lng: 101.69, type: 'FIRE' });

  const [[trace], [strains]] = await Promise.all([traceP, strainP]);
  assert.equal(trace.type, 'FIRE');
  assert.deepEqual(trace.origin, { lat: 3.15, lng: 101.69 });
  assert.equal(trace.trace.at(-1).nodeId, trace.targetHospital.id);
  assert.ok(strains.find((h) => h.id === trace.targetHospital.id).effectiveLoad > 0);

  sender.close();
  watcher.close();
});

test('an invalid trigger_sos gets sos_error and no broadcast', async () => {
  const { client } = await connectClient();
  let broadcast = false;
  client.on('mesh_trace', () => (broadcast = true));

  client.emit('trigger_sos', { lat: 'not a number' });
  const [err] = await once(client, 'sos_error');
  assert.match(err.message, /lat/);
  assert.equal(broadcast, false, 'an invalid SOS must not be broadcast');

  // The server must still be alive and serving valid requests afterwards
  client.emit('trigger_sos', { lat: 3.14, lng: 101.68 });
  await once(client, 'mesh_trace');
  client.close();
});

test('a null payload does not crash the server', async () => {
  const { client } = await connectClient();
  client.emit('trigger_sos', null);
  await once(client, 'sos_error');
  const res = await fetch(`${url}/status`);
  assert.equal(res.status, 200);
  client.close();
});

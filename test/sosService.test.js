import test from 'node:test';
import assert from 'node:assert/strict';
import { processSos } from '../src/sosService.js';
import { getEffectiveLoad, resetState } from '../src/strainModel.js';
import { generateNodes } from '../src/swarmEngine.js';
import { HOSPITALS } from '../src/data/hospitals.js';

const nodes = generateNodes(150);
const pudu = HOSPITALS.find((h) => h.id === 'hosp_pudu');

test.beforeEach(() => resetState());

test('processSos routes to the nearest hospital and records the admission', () => {
  const result = processSos(nodes, { lat: pudu.lat, lng: pudu.lng, type: 'FIRE' });
  assert.equal(result.ok, true);
  assert.equal(result.meshTrace.type, 'FIRE');
  assert.equal(result.meshTrace.targetHospital.id, pudu.id);
  assert.equal(result.meshTrace.trace.at(-1).nodeId, pudu.id);
  assert.ok(result.hospitals.find((h) => h.id === pudu.id).effectiveLoad > 0.9);
});

test('processSos rejects a bad payload without recording an admission', () => {
  const result = processSos(nodes, { lat: 'x', lng: 0 });
  assert.equal(result.ok, false);
  assert.ok(HOSPITALS.every((h) => getEffectiveLoad(h.id) === 0));
});

test('a surge fills the nearest hospital, then later SOS calls divert', () => {
  const targets = Array.from({ length: pudu.capacity + 3 }, () =>
    processSos(nodes, { lat: pudu.lat, lng: pudu.lng }).meshTrace.targetHospital.id
  );
  assert.equal(targets[0], pudu.id);
  assert.notEqual(targets.at(-1), pudu.id);
});

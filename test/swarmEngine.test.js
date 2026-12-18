const test = require('node:test');
const assert = require('node:assert/strict');
const { generateNodes, computeRoute, distance, CENTER, RADIO_RANGE } = require('../src/swarmEngine');

// Small deterministic PRNG (mulberry32) so routes are reproducible
function seeded(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOSPITAL = { id: 'hosp_test', label: 'Test Hospital', isHospital: true, lat: CENTER.lat + 0.04, lng: CENTER.lng + 0.03 };

test('generateNodes creates the requested number of citizen nodes with unique ids', () => {
  const nodes = generateNodes(150, seeded(1));
  assert.equal(nodes.length, 150);
  assert.equal(new Set(nodes.map((n) => n.id)).size, 150);
  assert.ok(nodes.every((n) => n.isBase === false));
});

test('generateNodes keeps every node inside the spread radius', () => {
  const nodes = generateNodes(500, seeded(2));
  for (const n of nodes) {
    assert.ok(distance(n, CENTER) <= 0.06 + 1e-9, `${n.id} is outside the swarm area`);
  }
});

test('generateNodes is deterministic for the same rng seed', () => {
  assert.deepEqual(generateNodes(20, seeded(3)), generateNodes(20, seeded(3)));
});

test('computeRoute starts at the node nearest the origin and ends at the target', () => {
  const nodes = generateNodes(150, seeded(4));
  const origin = { lat: CENTER.lat - 0.03, lng: CENTER.lng - 0.02 };
  const trace = computeRoute(nodes, origin, HOSPITAL);

  const nearest = nodes.reduce((a, b) => (distance(origin, b) < distance(origin, a) ? b : a));
  assert.equal(trace[0].nodeId, nearest.id);
  assert.equal(trace.at(-1).nodeId, HOSPITAL.id);
  assert.equal(trace.at(-1).label, HOSPITAL.label);
  assert.equal(trace.at(-1).isHospital, true);
  assert.ok(trace.slice(0, -1).every((h) => h.isHospital === false));
});

test('computeRoute only relays between nodes within radio range and always makes progress', () => {
  const nodes = generateNodes(150, seeded(5));
  const trace = computeRoute(nodes, { lat: CENTER.lat - 0.04, lng: CENTER.lng - 0.04 }, HOSPITAL);
  const relays = trace.slice(0, -1);

  for (let i = 1; i < relays.length; i++) {
    assert.ok(distance(relays[i - 1], relays[i]) <= RADIO_RANGE + 1e-12, `hop ${i} exceeds radio range`);
    assert.ok(distance(relays[i], HOSPITAL) < distance(relays[i - 1], HOSPITAL), `hop ${i} moved away from target`);
  }
  assert.deepEqual(trace.map((h) => h.hopIndex), trace.map((_, i) => i));
  assert.equal(new Set(relays.map((h) => h.nodeId)).size, relays.length, 'a node was visited twice');
});

test('computeRoute respects the hop limit (TTL)', () => {
  const nodes = generateNodes(150, seeded(6));
  const trace = computeRoute(nodes, { lat: CENTER.lat - 0.05, lng: CENTER.lng - 0.05 }, HOSPITAL, { maxHops: 3 });
  // origin node + at most 3 relays + target
  assert.ok(trace.length <= 5);
  assert.equal(trace.at(-1).nodeId, HOSPITAL.id);
});

test('computeRoute stops relaying once the target is within radio range', () => {
  const nodes = [
    { id: 'a', lat: 0, lng: 0 },
    { id: 'b', lat: 0, lng: 0.01 },
    { id: 'c', lat: 0, lng: 0.02 },
    { id: 'd', lat: 0, lng: 0.03 },
  ];
  const target = { id: 't', lat: 0, lng: 0.035 };
  const trace = computeRoute(nodes, { lat: 0, lng: 0 }, target, { radioRange: 0.012 });
  assert.deepEqual(trace.map((h) => h.nodeId), ['a', 'b', 'c', 'd', 't']);
});

test('computeRoute hands off directly when no neighbour is in range', () => {
  const nodes = [
    { id: 'a', lat: 0, lng: 0 },
    { id: 'far', lat: 0, lng: 0.5 },
  ];
  const trace = computeRoute(nodes, { lat: 0, lng: 0 }, { id: 't', lat: 0, lng: 1 });
  assert.deepEqual(trace.map((h) => h.nodeId), ['a', 't']);
});

test('computeRoute with no nodes returns just the target', () => {
  const trace = computeRoute([], { lat: 0, lng: 0 }, HOSPITAL);
  assert.deepEqual(trace.map((h) => h.nodeId), [HOSPITAL.id]);
});

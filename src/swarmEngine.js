/**
 * MeshGuard Swarm Engine
 * Generates virtual citizen nodes and simulates SOS relaying across them using
 * greedy geographic forwarding with a hop limit (TTL).
 *
 * Coordinates are plain lat/lng degrees. Over a city-sized area the Euclidean
 * distance in degrees is a good enough proxy for "closer / further", so no
 * great-circle maths is needed for routing decisions.
 */

const CENTER = { lat: 3.139, lng: 101.6869 }; // Kuala Lumpur city centre
const SPREAD_RADIUS = 0.06; // ~6.6 km spread around the centre
const RADIO_RANGE = 0.015; // ~1.6 km: how far one phone can relay a message
const DEFAULT_MAX_HOPS = 20;

/**
 * Generates virtual "citizen" nodes spread randomly around the centre.
 * Hospitals (see data/hospitals.js) are the routing targets, so no base node is created here.
 * @param {number} count - Number of citizen nodes
 * @param {() => number} rng - Random source in [0, 1); injectable for deterministic tests
 * @returns {Array<{id: string, lat: number, lng: number, isBase: false}>}
 */
function generateNodes(count = 150, rng = Math.random) {
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * 2 * Math.PI;
    // sqrt gives a uniform density over the disc instead of clustering at the centre
    const radius = Math.sqrt(rng()) * SPREAD_RADIUS;
    nodes.push({
      id: `node_${i}`,
      lat: CENTER.lat + radius * Math.cos(angle),
      lng: CENTER.lng + radius * Math.sin(angle),
      isBase: false,
    });
  }
  return nodes;
}

/**
 * Euclidean distance between two points, in degrees.
 * @param {{lat: number, lng: number}} a
 * @param {{lat: number, lng: number}} b
 * @returns {number}
 */
function distance(a, b) {
  return Math.hypot(a.lat - b.lat, a.lng - b.lng);
}

function toHop(point, hopIndex) {
  return {
    nodeId: point.id,
    lat: point.lat,
    lng: point.lng,
    hopIndex,
    label: point.label || null,
    isHospital: Boolean(point.isHospital),
  };
}

/**
 * Simulates relaying an SOS through the mesh with greedy geographic forwarding.
 *
 * Starting at the node nearest the SOS origin, each hop forwards to the unvisited
 * neighbour (within radio range) that is closest to the target, as long as it is
 * strictly closer than the current node. Relaying stops when the target is within
 * radio range, when no neighbour makes progress (edge of the swarm), or when the
 * hop limit is reached. The last node then hands off to the target, so the trace
 * always ends at the target.
 *
 * @param {Array} nodes - Citizen nodes
 * @param {{lat: number, lng: number}} origin - Where the SOS was raised
 * @param {{id: string, lat: number, lng: number, label?: string}} target - Destination (a hospital)
 * @param {{maxHops?: number, radioRange?: number}} [options]
 * @returns {Array<{nodeId: string, lat: number, lng: number, hopIndex: number, label: string|null}>}
 */
function computeRoute(nodes, origin, target, options = {}) {
  const { maxHops = DEFAULT_MAX_HOPS, radioRange = RADIO_RANGE } = options;
  if (!nodes.length) return [toHop(target, 0)];

  let current = nodes.reduce((closest, node) =>
    distance(origin, node) < distance(origin, closest) ? node : closest
  );
  const visited = new Set([current.id]);
  const trace = [toHop(current, 0)];

  for (let hop = 1; hop <= maxHops; hop++) {
    const currentDist = distance(current, target);
    if (currentDist <= radioRange) break;

    let next = null;
    let nextDist = currentDist;
    for (const node of nodes) {
      if (visited.has(node.id) || distance(current, node) > radioRange) continue;
      const d = distance(node, target);
      if (d < nextDist) {
        next = node;
        nextDist = d;
      }
    }
    if (!next) break;

    visited.add(next.id);
    trace.push(toHop(next, hop));
    current = next;
  }

  trace.push(toHop(target, trace.length));
  return trace;
}

module.exports = { generateNodes, computeRoute, distance, CENTER, RADIO_RANGE };

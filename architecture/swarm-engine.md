# SOP: Swarm Engine

**Layer:** 1 — Architecture (Technical SOP)  
**File:** `src/swarmEngine.js`  
**Last Updated:** 2026-12-19

---

## Purpose
The Swarm Engine is the core intelligence of MeshGuard. It is responsible for:
1. Generating the virtual citizen node graph at server startup
2. Computing decentralized mesh routing traces when an SOS is triggered

**Exports:** `generateNodes`, `computeRoute`, `distance`, `CENTER`, `RADIO_RANGE`

### Constants
| Name | Value | Meaning |
|---|---|---|
| `CENTER` | `{ lat: 3.139, lng: 101.6869 }` | Kuala Lumpur city centre |
| `SPREAD_RADIUS` | `0.06` degrees (~6.6 km) | Radius of the disc the nodes are scattered over |
| `RADIO_RANGE` | `0.015` degrees (~1.6 km) | How far one phone can relay a message |
| default `maxHops` | `20` | Hop limit (TTL) |

### Distance
`distance(a, b)` is the **Euclidean distance in degrees**: `Math.hypot(a.lat - b.lat, a.lng - b.lng)`. It is not a Haversine / great-circle distance. Over a city-sized area it is a good enough proxy for "closer / further", which is all the routing needs.

---

## Function: `generateNodes(count, rng)`

### Goal
Produce `count` citizen node objects distributed randomly within `SPREAD_RADIUS` degrees of the KL city center.

### Inputs
| Param | Type | Default | Description |
|---|---|---|---|
| `count` | `number` | `150` | Number of citizen nodes to generate |
| `rng` | `() => number` | `Math.random` | Random source in `[0, 1)`; inject a seeded one for deterministic tests |

### Output
```js
[
  { id: 'node_0', lat: 3.141, lng: 101.690, isBase: false },
  { id: 'node_1', lat: 3.152, lng: 101.671, isBase: false },
  // ... up to node_{count-1}
]
```

### Rules
- Only citizen nodes are generated. There is no base node: the 5 hospitals in `src/data/hospitals.js` are the routing targets.
- Nodes use random polar coordinates (angle + `sqrt`-scaled radius) so density is uniform over the disc and there is no grid pattern
- Nodes are NOT persisted to disk — regenerated each server restart
- `server.js` generates the array once at startup and shares it with every client

---

## Function: `computeRoute(nodes, origin, target, options)`

### Goal
Simulate **greedy geographic forwarding** from an SOS origin to a target hospital, where each phone can only reach neighbours within radio range.

### Inputs
| Param | Type | Default | Description |
|---|---|---|---|
| `nodes` | `Node[]` | — | Citizen nodes from `generateNodes()` |
| `origin` | `{ lat, lng }` | — | SOS trigger coordinates |
| `target` | `{ id, lat, lng, label? }` | — | Destination hospital (chosen by `findBestHospital()` in `src/strainModel.js`) |
| `options.maxHops` | `number` | `20` | Maximum relay hops before forced termination (TTL) |
| `options.radioRange` | `number` | `RADIO_RANGE` (`0.015`) | Maximum distance of a single hop, in degrees |

### Algorithm
```
1. current = the node closest to `origin`; add it to trace[] (hopIndex 0), mark visited
2. LOOP up to maxHops times:
   a. If current is within radioRange of `target` → stop
   b. Among unvisited nodes within radioRange of current, keep those strictly
      closer to `target` than current; pick the one closest to `target`
   c. If there is none (edge of the swarm / local minimum) → stop
   d. Add it to trace[], mark visited, current = that node
3. Append `target` as the final hop (the last node relays directly to the hospital)
4. Return trace[]
```

### Output
```js
[
  { nodeId: 'node_42',  lat: 3.144,  lng: 101.693,  hopIndex: 0, label: null },
  { nodeId: 'node_7',   lat: 3.152,  lng: 101.692,  hopIndex: 1, label: null },
  { nodeId: 'hosp_hkl', lat: 3.1596, lng: 101.6932, hopIndex: 2, label: 'Hospital Kuala Lumpur (HKL)' }
]
```

### Edge Cases
| Case | Behavior |
|---|---|
| Nearest node is already within radio range of the target | Trace is that node + the target |
| No neighbour makes progress (sparse area, or the hospital is outside the swarm, e.g. Hospital Sungai Buloh) | Loop stops; the last node relays directly to the target |
| `maxHops` reached | Loop stops; target appended |
| `nodes` is empty | Trace is just the target |

---

## Known Limitations
- Each hop scans every node: O(n) per hop, O(n · maxHops) per route. Fine for n=150, not suited for very large swarms without a spatial index
- Routing is greedy, not globally optimal, and can get stuck at local minima (mimics real geographic-forwarding limitations)
- No weighted edges or link quality simulation

---

## Future Improvements
- Add weighted edges based on simulated "signal strength"
- Implement Dijkstra/A* for comparison visualization
- Perimeter (face) routing to escape local minima, as in GPSR

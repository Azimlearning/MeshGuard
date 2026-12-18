/**
 * Handles one SOS from start to finish: validate, pick a hospital, record the
 * admission and route through the swarm.
 *
 * Pure JavaScript with no Node APIs, so the Socket.IO server and the hosted demo
 * (which runs in the browser) share exactly the same behaviour.
 */

import { computeRoute } from './swarmEngine.js';
import { admitSos, findBestHospital, getAllHospitalStrains } from './strainModel.js';
import { validateSosPayload } from './validation.js';

/**
 * @param {Array} nodes - Citizen nodes
 * @param {unknown} payload - Untrusted `trigger_sos` payload
 * @returns {{ ok: false, error: string } | { ok: true, meshTrace: object, hospitals: Array }}
 *   `meshTrace` is the `mesh_trace` event body; `hospitals` the `hospital_strain_update` body.
 */
function processSos(nodes, payload) {
  const result = validateSosPayload(payload);
  if (!result.ok) return result;

  const { lat, lng, type } = result.value;
  const targetHospital = findBestHospital({ lat, lng });
  admitSos(targetHospital.id);

  return {
    ok: true,
    meshTrace: {
      origin: { lat, lng },
      type,
      trace: computeRoute(nodes, { lat, lng }, targetHospital),
      timestamp: new Date().toISOString(),
      targetHospital: {
        id: targetHospital.id,
        label: targetHospital.label,
        status: targetHospital.status,
      },
    },
    hospitals: getAllHospitalStrains(),
  };
}

export { processSos };

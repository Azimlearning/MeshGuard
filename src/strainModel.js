/**
 * MeshGuard Hospital Strain Prediction Model
 * Tracks active SOS load per hospital and predicts time-to-overload.
 * Satisfies the competition's predictive model requirement (Data Challenge 5.0).
 */

const { HOSPITALS } = require('./data/hospitals');
const { distance } = require('./swarmEngine');

// Exponential decay: each SOS load unit decays over time (60s half-life)
const DECAY_HALF_LIFE_MS = 60 * 1000;
// Admissions older than this no longer count towards load
const LOAD_WINDOW_MS = 5 * 60 * 1000;
// Window used to estimate the current admission rate
const VELOCITY_WINDOW_MS = 2 * 60 * 1000;
const WARNING_RATIO = 0.6;
const CRITICAL_RATIO = 0.9;

// In-memory state for live strain tracking: hospitalId -> { admissionTimestamps: number[] }
const hospitalState = {};

/** Clears all recorded admissions. Called once at startup; also used by tests. */
function resetState() {
  HOSPITALS.forEach((h) => {
    hospitalState[h.id] = { admissionTimestamps: [] };
  });
}

resetState();

/**
 * Calculate the effective current load for a hospital, applying time-decay.
 * @param {string} hospitalId
 * @returns {number} effective load (float)
 */
function getEffectiveLoad(hospitalId) {
  const state = hospitalState[hospitalId];
  const now = Date.now();
  // Keep only events inside the load window, then apply exponential decay
  const recentTimestamps = state.admissionTimestamps.filter(
    (ts) => now - ts < LOAD_WINDOW_MS
  );
  state.admissionTimestamps = recentTimestamps;

  return recentTimestamps.reduce((sum, ts) => {
    const ageMs = now - ts;
    const decayFactor = Math.exp((-Math.LN2 * ageMs) / DECAY_HALF_LIFE_MS);
    return sum + decayFactor;
  }, 0);
}

/**
 * Register an SOS admission to a hospital.
 * @param {string} hospitalId
 */
function admitSos(hospitalId) {
  if (!hospitalState[hospitalId]) return;
  hospitalState[hospitalId].admissionTimestamps.push(Date.now());
}

/**
 * Get the strain status of a single hospital.
 * @param {Object} hospital
 * @returns {Object} strain data
 */
function getHospitalStrainStatus(hospital) {
  const effectiveLoad = getEffectiveLoad(hospital.id);
  const strainRatio = effectiveLoad / hospital.capacity;

  let status = 'NORMAL';
  if (strainRatio >= CRITICAL_RATIO) status = 'CRITICAL';
  else if (strainRatio >= WARNING_RATIO) status = 'WARNING';

  // Predict time-to-critical: how much load can be absorbed before the critical ratio?
  const remainingCapacity = hospital.capacity * CRITICAL_RATIO - effectiveLoad;
  // Estimate velocity: admissions per minute over the velocity window
  const state = hospitalState[hospital.id];
  const now = Date.now();
  const recentEvents = state.admissionTimestamps.filter((ts) => now - ts < VELOCITY_WINDOW_MS).length;
  const velocityPerMin = recentEvents / (VELOCITY_WINDOW_MS / 60000);
  const minutesToCritical =
    remainingCapacity <= 0
      ? 0
      : velocityPerMin > 0
      ? Math.round(remainingCapacity / velocityPerMin)
      : null;

  return {
    id: hospital.id,
    label: hospital.label,
    lat: hospital.lat,
    lng: hospital.lng,
    capacity: hospital.capacity,
    effectiveLoad: parseFloat(effectiveLoad.toFixed(2)),
    strainRatio: parseFloat(Math.min(strainRatio, 1).toFixed(3)),
    status,
    minutesToCritical,
    isBase: true,
    isHospital: true,
  };
}

/**
 * Get strain status for ALL hospitals.
 * @returns {Array} array of hospital strain objects
 */
function getAllHospitalStrains() {
  return HOSPITALS.map((h) => getHospitalStrainStatus(h));
}

/**
 * Find the best (least strained, nearest) hospital to route an SOS to.
 * @param {Object} origin - { lat, lng }
 * @returns {Object} best hospital strain object
 */
function findBestHospital(origin) {
  const strains = getAllHospitalStrains();

  // Filter to non-critical hospitals first
  const available = strains.filter((h) => h.status !== 'CRITICAL');
  const pool = available.length > 0 ? available : strains; // fallback to all if all critical

  // Among available, pick nearest to origin
  return pool.reduce((best, h) =>
    distance(h, origin) < distance(best, origin) ? h : best
  );
}

module.exports = {
  admitSos,
  getAllHospitalStrains,
  findBestHospital,
  getEffectiveLoad,
  resetState,
  WARNING_RATIO,
  CRITICAL_RATIO,
};

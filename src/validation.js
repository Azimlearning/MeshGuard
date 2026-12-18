/**
 * Input validation for socket payloads coming from untrusted clients.
 */

const MAX_TYPE_LENGTH = 32;

/**
 * Validates a `trigger_sos` payload.
 * @param {unknown} payload - Expected shape: { lat: number, lng: number, type?: string }
 * @returns {{ ok: true, value: {lat: number, lng: number, type: string} } | { ok: false, error: string }}
 */
function validateSosPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { ok: false, error: 'Payload must be an object with lat and lng' };
  }
  const { lat, lng, type } = payload;
  if (typeof lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { ok: false, error: 'lat must be a number between -90 and 90' };
  }
  if (typeof lng !== 'number' || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return { ok: false, error: 'lng must be a number between -180 and 180' };
  }
  if (type !== undefined && (typeof type !== 'string' || type.length > MAX_TYPE_LENGTH)) {
    return { ok: false, error: `type must be a string of at most ${MAX_TYPE_LENGTH} characters` };
  }
  return { ok: true, value: { lat, lng, type: type ? type.trim() || 'SOS' : 'SOS' } };
}

module.exports = { validateSosPayload };

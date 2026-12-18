/**
 * Stand-in for the Socket.IO connection in the hosted demo.
 *
 * Runs the server's own modules (swarm routing, strain model, validation) in the
 * browser tab and speaks the same events. Every page in the tab shares one hub, so
 * an SOS sent from the phone view shows up on the dashboard. Nothing leaves the tab.
 */
import { generateNodes } from '../../../src/swarmEngine.js';
import { getAllHospitalStrains } from '../../../src/strainModel.js';
import { processSos } from '../../../src/sosService.js';
import { HOSPITALS } from '../../../src/data/hospitals.js';

const CONNECT_MS = 150;
const RELAY_MS = 700; // long enough to see "Broadcasting"
const SURGE_HOSPITAL_ID = 'hosp_pudu'; // smallest capacity, so it fills first
const SURGE_INTERVAL_MS = 150;
const SURGE_EXTRA = 4; // SOS calls sent after the hospital is full, to show diversion

const clients = new Set();
let nodes = null;
let surgeTimer = null;
let lastTrace = null;

const getNodes = () => (nodes ??= generateNodes(150));
const broadcast = (event, data) => clients.forEach((client) => client.receive(event, data));

/** Runs one SOS through the engine. Returns an error message, or null when it was broadcast. */
function relaySos(payload) {
  const result = processSos(getNodes(), payload);
  if (!result.ok) return result.error;
  lastTrace = result.meshTrace;
  broadcast('mesh_trace', lastTrace);
  broadcast('hospital_strain_update', result.hospitals);
  return null;
}

/**
 * @param {{ replayLast?: boolean }} [options] replayLast: on connect, also receive the
 *   latest SOS, for a page opened after it was sent.
 */
export function createDemoSocket({ replayLast = false } = {}) {
  const handlers = new Map();
  const timers = new Set();

  const later = (fn, ms) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      fn();
    }, ms);
    timers.add(timer);
  };

  const socket = {
    on(event, handler) {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
      return socket;
    },
    off() {
      handlers.clear();
      return socket;
    },
    emit(event, payload) {
      if (event !== 'trigger_sos') return socket;
      later(() => {
        const error = relaySos(payload);
        if (error) socket.receive('sos_error', { message: error });
      }, RELAY_MS);
      return socket;
    },
    receive(event, data) {
      handlers.get(event)?.forEach((handler) => handler(data));
    },
    disconnect() {
      clients.delete(socket);
      timers.forEach(clearTimeout);
      timers.clear();
      return socket;
    },
  };

  clients.add(socket);
  later(() => {
    socket.receive('connect');
    socket.receive('matrix_sync', { nodes: getNodes(), hospitals: getAllHospitalStrains() });
    if (replayLast && lastTrace) socket.receive('mesh_trace', lastTrace);
  }, CONNECT_MS);
  return socket;
}

/**
 * Sends a burst of SOS calls around one hospital until the strain model marks it
 * CRITICAL, then a few more so the diversion to other hospitals is visible.
 * Dispatches `demo:surge-done` on window when finished. Ignored while one is running.
 */
export function simulateSurge() {
  if (surgeTimer) return;
  const hospital = HOSPITALS.find((h) => h.id === SURGE_HOSPITAL_ID);
  const jitter = () => (Math.random() - 0.5) * 0.008;
  const isCritical = () =>
    getAllHospitalStrains().find((h) => h.id === hospital.id).status === 'CRITICAL';
  let extra = SURGE_EXTRA;

  surgeTimer = setInterval(() => {
    if (isCritical() && extra-- <= 0) {
      clearInterval(surgeTimer);
      surgeTimer = null;
      window.dispatchEvent(new CustomEvent('demo:surge-done'));
      return;
    }
    relaySos({ lat: hospital.lat + jitter(), lng: hospital.lng + jitter(), type: 'SURGE' });
  }, SURGE_INTERVAL_MS);
}

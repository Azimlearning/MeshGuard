import { io } from 'socket.io-client';
import { createDemoSocket } from '../demo/demoSocket';

/** True only in the hosted-demo build (`VITE_DEMO=1`). */
export const DEMO = import.meta.env.VITE_DEMO === '1';

/**
 * Connects to the backend or, in the hosted demo, to the same engine running in this browser tab.
 * `options` (see createDemoSocket) only apply to the demo.
 */
export function createSocket(options) {
  return DEMO ? createDemoSocket(options) : io();
}

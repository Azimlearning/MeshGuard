/**
 * First-run onboarding for the hosted demo (VITE_DEMO=1): intro slides, three chapters, launcher.
 * Read by public/onboarding/ob-tour.js through window.OB_CONFIG (see Onboarding.jsx).
 * Targets are the data-tour="..." attributes on the pages. Keep every string ASCII.
 */

const BLUE = '#00aaff';
const CYAN = '#00ffcc';
const RED = '#ff3366';
const GREEN = '#00ff88';
const BG = '#0a1628';
const MUTED = '#7a9fc2';

// A small hospital: a rounded box with a cross, drawn at (x, y), 28 x 28.
const hospital = (x, y, color) =>
  `<rect x="${x}" y="${y}" width="28" height="28" rx="6" fill="${BG}" stroke="${color}" stroke-width="2.5"/>` +
  `<path d="M${x + 14} ${y + 7} V${y + 21} M${x + 7} ${y + 14} H${x + 21}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;

// A small phone, drawn at (x, y), 16 x 26.
const phone = (x, y, color) =>
  `<rect x="${x}" y="${y}" width="16" height="26" rx="4" fill="${BG}" stroke="${color}" stroke-width="2"/>` +
  `<path d="M${x + 6} ${y + 21} H${x + 10}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;

// 1. Towers down, an SOS hops from phone to phone to a hospital.
const pictureHop =
  `<path d="M22 50 L28 22 L34 50 Z" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linejoin="round"/>` +
  `<path d="M17 14 L39 36 M39 14 L17 36" stroke="${RED}" stroke-width="3.5" stroke-linecap="round"/>` +
  phone(22, 82, BLUE) + phone(62, 66, BLUE) + phone(96, 84, BLUE) +
  `<path class="ob-draw" pathLength="1" d="M30 90 L70 76 L104 94 L130 76" fill="none" stroke="${CYAN}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<g class="ob-pop">${hospital(122, 58, GREEN)}</g>`;

// 2. Press SOS, watch it cross the mesh, overload one hospital, calls divert to the next one.
const pictureFlow =
  `<circle cx="22" cy="62" r="13" fill="${BG}" stroke="${RED}" stroke-width="3"/>` +
  `<circle cx="22" cy="62" r="5" fill="${RED}"/>` +
  `<circle cx="56" cy="50" r="4.5" fill="${BLUE}"/><circle cx="84" cy="68" r="4.5" fill="${BLUE}"/>` +
  `<path class="ob-draw" pathLength="1" d="M35 60 L56 50 L84 68 L120 88" fill="none" stroke="${CYAN}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="M84 68 L112 40" fill="none" stroke="${RED}" stroke-width="2.5" stroke-dasharray="4 4" stroke-linecap="round"/>` +
  `<path d="M108 30 L120 42 M120 30 L108 42" stroke="${RED}" stroke-width="3" stroke-linecap="round"/>` +
  `<g class="ob-pop">${hospital(124, 20, RED)}</g>` +
  `<g class="ob-pop">${hospital(124, 76, GREEN)}</g>`;

// 3. A browser tab: real code on one side, simulated phones on the other.
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${BLUE}" fill-opacity="0.7"/>`;
const pictureReal =
  `<rect x="12" y="16" width="136" height="90" rx="9" fill="${BG}" stroke="${BLUE}" stroke-width="2.5"/>` +
  `<path d="M12 34 H148" stroke="${BLUE}" stroke-width="2"/>` +
  `<circle cx="24" cy="25" r="2.5" fill="${RED}"/><circle cx="33" cy="25" r="2.5" fill="${MUTED}"/><circle cx="42" cy="25" r="2.5" fill="${MUTED}"/>` +
  `<path d="M42 56 L28 70 L42 84 M62 56 L76 70 L62 84 M56 52 L48 88" fill="none" stroke="${CYAN}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="M88 42 V98" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="3 4"/>` +
  dot(102, 56) + dot(122, 52) + dot(138, 64) + dot(108, 76) + dot(128, 82) + dot(100, 94) + dot(140, 92) +
  `<path d="M102 56 L122 52 L138 64 L128 82 L108 76 Z" fill="none" stroke="${MUTED}" stroke-width="1.2" stroke-dasharray="3 3"/>`;

// A phone is docked beside the dashboard from this width up, so the first chapter can run on /dashboard.
const DOCKED_PHONE_MIN_WIDTH = 1200;

export const tourConfig = {
  app: 'MeshGuard',
  brandSub: 'Hosted demo',
  user: 'visitor',
  storageKey: 'meshguard',
  version: 1,
  canStart: () => ['/dashboard', '/mobile'].includes(window.location.pathname),
  targetTimeout: 7000,
  settleMs: 350,
  launcher: {
    label: 'Hosted demo',
    position: { right: '16px', bottom: '16px' },
    info: {
      title: 'MeshGuard, hosted demo',
      lines: [
        'Real: the routing and strain-prediction code, running in this browser tab. Simulated: the 150 phones, the SOS locations and the hospital loads. Nothing is sent or stored on a server.',
        'Not for real emergencies. In Malaysia, call 999.',
      ],
      links: [{ text: 'Source on GitHub', href: 'https://github.com/Azimlearning/MeshGuard' }],
    },
  },
  slides: [
    {
      title: 'When the towers go down',
      body: [
        'MeshGuard is for people caught in an emergency with no phone signal. Their <b>SOS hops from phone to phone</b> until it reaches a hospital that has room.',
      ],
      picture: pictureHop,
    },
    {
      title: 'What you will do',
      body: [
        'Send an SOS from the phone and watch it cross the mesh on the map. Then <b>overload a hospital</b> and see new calls divert to the next nearest one.',
      ],
      picture: pictureFlow,
    },
    {
      title: 'What is real',
      body: [
        "The <b>routing and strain prediction are the project's actual code</b>, running in this browser tab. The 150 phones, the SOS locations and the hospital loads are simulated, and hospital capacities are simplified figures.",
        'Nothing is sent or stored on a server. Do not use this for a real emergency: in Malaysia, call 999.',
      ],
      event: 'Built for V-HACK 2026, March 2026',
      picture: pictureReal,
    },
  ],
  chapters: [
    {
      id: 'sos',
      title: 'Send an SOS',
      summary: 'Broadcast from the phone',
      // On a wide screen the phone is docked beside the dashboard; otherwise it is its own page. Read at each step.
      get route() {
        return window.innerWidth >= DOCKED_PHONE_MIN_WIDTH ? '/dashboard' : '/mobile';
      },
      steps: [
        { target: 'phone-types', title: 'Pick an emergency', text: 'Choose Fire, Trapped, Medical or Flood to say what has happened.' },
        {
          target: 'phone-sos',
          title: 'Press SOS',
          text: 'Press the red button and the signal starts hopping between phones.',
          action: 'click',
          tryText: 'Try it: press the red SOS button.',
          afterClickMs: 400, // the answer arrives about 0.7 s after the press; let it land before the next step
        },
        { target: 'phone-result', title: 'See the result', text: 'The phone reports how many hops it took and which hospital will take the call.' },
      ],
    },
    {
      id: 'mesh',
      title: 'Follow the signal',
      summary: 'Watch it cross the mesh',
      route: '/dashboard',
      steps: [
        { target: 'dash-map', title: 'The mesh map', text: 'Blue dots are phones, and the cyan line is the route your SOS took to a hospital.' },
        { target: 'dash-feed', title: 'Live feed', text: 'Each hop is logged here as the signal moves from phone to phone.' },
        { target: 'dash-stats', title: 'Running totals', text: 'See how many phones are in the mesh, and how many SOS calls and hops so far.' },
      ],
    },
    {
      id: 'strain',
      title: 'Hospitals under strain',
      summary: 'Overload one, calls divert',
      route: '/dashboard',
      steps: [
        { target: 'dash-strain', title: 'Hospital strain', text: 'Each hospital shows its load against its capacity, and a prediction of when it will go critical.' },
        {
          target: 'demo-surge',
          title: 'Overload a hospital',
          text: 'Press the button to send a burst of SOS calls near the Pudu hospital until it is full.',
          action: 'click',
          advanceOn: 'demo:surge-done', // press stays possible; the step ends when the surge finishes
          tryText: 'Try it: press the button, then wait for the surge to finish.',
          timeout: 10000,
        },
        { target: 'strain-hosp_pudu', title: 'Calls diverted', text: 'Pudu hit its limit, so the last calls went to the next nearest hospital. Its load eases over the next few minutes.' },
      ],
    },
  ],
};

// Every tuning number, colour, hotspot and line of dialogue in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. The lamp room is laid out left to right: storm window, desk, Mara, rug
// and cat, the great lamp, shelf with music box, iron door.

export const FIELD = { width: 1280, height: 720, wallBottom: 560, stripTop: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** How long a line of dialogue stays up before it fades away on its own. */
export const DIALOGUE_SECONDS = 7;

/** Seconds after the door opens before the ending panel appears. */
export const ENDING_DELAY = 1.6;

export const PALETTE = {
  backdrop: '#0d0f16',
  wallTop: '#2e3550',
  wallBottom: '#1c2133',
  stoneLine: '#161b29',
  floorTop: '#4a3423',
  floorBottom: '#2e2015',
  plankLine: '#241708',
  wood: '#5a3d24',
  woodDark: '#3d2817',
  woodLight: '#7a5535',
  brass: '#c9a227',
  brassLight: '#e8c95a',
  brassDark: '#8a6d1a',
  iron: '#3a4152',
  ironDark: '#232833',
  text: '#f2e9d8',
  muted: '#9aa3b8',
  gold: '#e8c95a',
  panel: '#141824',
  panelEdge: '#c9a227',
  strip: '#171208',
  rugRed: '#7a2e35',
  rugGold: '#c9a227',
  catOrange: '#d98a3d',
  catDark: '#a8662a',
  dressBlue: '#3f5e8c',
  apronCream: '#e8dcc3',
  shawlRed: '#a33327',
  seaDeep: '#12303f',
  seaMid: '#1d4a5c',
  seaLight: '#2e6b7d',
  skyStorm: '#232c40',
  rain: '#9fb4d8',
  firefly: '#b8f26a',
  flame: '#ffcf5e',
};

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'lantern-keeper.best-ms';

/** The six things in the room Mara can click. `rect` is in logical pixels. */
export const HOTSPOTS = {
  lamp: { id: 'lamp', label: 'The Great Lamp', rect: { x: 688, y: 88, width: 204, height: 392 } },
  window: { id: 'window', label: 'The Storm Window', rect: { x: 70, y: 30, width: 300, height: 372 } },
  musicbox: { id: 'musicbox', label: "Grandmother's Music Box", rect: { x: 988, y: 138, width: 146, height: 88 } },
  drawer: { id: 'drawer', label: "Grandmother's Desk Drawer", rect: { x: 58, y: 428, width: 244, height: 134 } },
  cat: { id: 'cat', label: 'Miso the Cat', rect: { x: 468, y: 542, width: 304, height: 102 } },
  door: { id: 'door', label: 'The Iron Door', rect: { x: 1128, y: 138, width: 124, height: 424 } },
};

export const HOTSPOT_ORDER = ['lamp', 'window', 'musicbox', 'drawer', 'cat', 'door'];

/** The satchel slots at the bottom of the screen. Slot 0 holds the key, slot 1 the jar. */
export const SLOTS = [
  { x: 556, y: 656, size: 54 },
  { x: 622, y: 656, size: 54 },
];

/** Centres of the hotspots, handy for the staged screenshots (real clicks, real coordinates). */
export function hotspotCentre(id) {
  const r = HOTSPOTS[id].rect;
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

export function slotCentre(index) {
  const s = SLOTS[index];
  return { x: s.x + s.size / 2, y: s.y + s.size / 2 };
}

export const LINES = {
  intro: "The storm is coming in fast, and a little boat is still out there. Light the lamp, Mara — before the sea takes it.",
  lampDark: 'Cold and dark. The great lamp needs living light — not a match, a glow that breathes.',
  lampLit: 'The lamp wakes! Warm light pours over the sea — the little boat will see us now.',
  lampWarm: 'The lamp burns steady and warm, its light sweeping the sea.',
  lampWrongKey: "The key doesn't belong here. The lamp wants living light, not brass.",
  windowStorm: 'Rain hammers the glass. A little fishing boat fights the storm, its lamp blinking like a lost star.',
  windowLit: 'The boat turns toward the light, riding the swell home.',
  drawerFirst: 'The drawer sticks... then sighs open. Something brass glints on a red ribbon.',
  drawerKey: "A small brass key on a red ribbon — Grandmother's music-box key. Mara slips it into her satchel.",
  drawerEmpty: 'Empty now, but for dust and a curl of old ribbon.',
  boxLocked: 'Locked. The keyhole is small and brass, shaped like a key Mara has seen somewhere.',
  boxWrongJar: "The jar doesn't fit the keyhole. Something smaller, something brass.",
  boxOpen: 'The music box sighs open — and a firefly drifts out, glowing like a tiny green star. Mara catches it in a jam jar.',
  boxPlaying: 'The music box plays its soft, sleepy tune, over and over.',
  doorLocked: "The keeper's rule, pinned to the door: no one leaves while the lamp is dark.",
  doorOpen: 'The light sweeps the sea, and the little boat turns toward shore.',
  wrongItem: "That doesn't belong here.",
  catKey: "Miso opens one eye. 'The key is in the drawer, obviously,' the translation reads.",
  catBox: "'The music box only opens for its own key. You are holding it. Use it,' Miso sighs.",
  catLamp: "'A firefly in a jar. A lamp that needs living light. Connect the dots, keeper,' Miso purrs.",
  catDoor: "'The lamp is lit. The door is waiting. So is the boat,' Miso yawns.",
  catDone: "'Well done, keeper,' Miso says, and goes back to sleep.",
};

// The game's rules and state, with no drawing and no browser in it: the lamp room, Mara's
// satchel, the four-step puzzle chain (drawer -> music box -> lamp -> door), the dialogue, the
// firefly's flight, the rain and the boat. step() advances one fixed step; click() takes a
// point in logical pixels and returns which sound the caller should play, so the world never
// knows about screens or speakers. Nothing here allocates after createWorld returns.

import { DIALOGUE_SECONDS, FIELD, HOTSPOTS, HOTSPOT_ORDER, LINES, SLOTS } from './config.js';

export const SOUND_NONE = 'none';
export const SOUND_CLICK = 'click';
export const SOUND_PICKUP = 'pickup';
export const SOUND_UNLOCK = 'unlock';
export const SOUND_LIGHT = 'light';
export const SOUND_MEOW = 'meow';
export const SOUND_DENIED = 'denied';
export const SOUND_CHIME = 'chime';

const RAIN_COUNT = 46;
const DUST_COUNT = 26;

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function createWorld(random) {
  const rain = [];
  for (let i = 0; i < RAIN_COUNT; i += 1) {
    rain.push({ x: 84 + random() * 272, y: random() * 380, speed: 260 + random() * 160, len: 12 + random() * 14 });
  }
  const dust = [];
  for (let i = 0; i < DUST_COUNT; i += 1) {
    dust.push({ x: random() * FIELD.width, y: random() * 540, r: 1 + random() * 1.6, drift: 4 + random() * 9, phase: random() * Math.PI * 2 });
  }

  const state = {
    time: 0,
    light: 0,
    lampLit: false,
    drawerOpen: false,
    keyTaken: false,
    boxOpen: false,
    jarTaken: false,
    jarUsed: false,
    finished: false,
    finishedAt: 0,
    stepsDone: 0,
    clicks: 0,
    selected: null,
    hoverId: null,
    dialogue: { speaker: '', text: '', at: -100 },
    // The firefly: 'box' (asleep in the music box), 'flying' (box -> jar), 'jar', 'lamp'.
    firefly: { mode: 'box', x: 1060, y: 175, t: 0 },
    rain,
    dust,
  };

  function say(speaker, text) {
    state.dialogue = { speaker, text, at: state.time };
  }

  function reset() {
    state.time = 0;
    state.light = 0;
    state.lampLit = false;
    state.drawerOpen = false;
    state.keyTaken = false;
    state.boxOpen = false;
    state.jarTaken = false;
    state.jarUsed = false;
    state.finished = false;
    state.finishedAt = 0;
    state.stepsDone = 0;
    state.clicks = 0;
    state.selected = null;
    state.hoverId = null;
    state.dialogue = { speaker: '', text: '', at: -100 };
    state.firefly = { mode: 'box', x: 1060, y: 175, t: 0 };
    for (const drop of rain) drop.y = random() * 380;
  }

  /** Which hotspot (if any) holds the point; null when the click lands on bare wall or floor. */
  function hotspotAt(x, y) {
    for (const id of HOTSPOT_ORDER) {
      if (inside(HOTSPOTS[id].rect, x, y)) return id;
    }
    return null;
  }

  /** Which satchel slot (0 or 1) holds the point; -1 when the click misses the satchel. */
  function slotAt(x, y) {
    for (let i = 0; i < SLOTS.length; i += 1) {
      const s = SLOTS[i];
      if (x >= s.x && x < s.x + s.size && y >= s.y && y < s.y + s.size) return i;
    }
    return -1;
  }

  function itemInSlot(index) {
    if (index === 0) return state.keyTaken && !state.boxOpen ? 'key' : null;
    if (index === 1) return state.jarTaken && !state.jarUsed ? 'jar' : null;
    return null;
  }

  function catHint() {
    if (!state.keyTaken) return LINES.catKey;
    if (!state.boxOpen) return LINES.catBox;
    if (!state.lampLit) return LINES.catLamp;
    if (!state.finished) return LINES.catDoor;
    return LINES.catDone;
  }

  function clickDrawer() {
    if (!state.drawerOpen) {
      state.drawerOpen = true;
      say('Mara', LINES.drawerFirst);
      return SOUND_CLICK;
    }
    if (!state.keyTaken) {
      state.keyTaken = true;
      state.stepsDone = 1;
      say('Mara', LINES.drawerKey);
      return SOUND_PICKUP;
    }
    say('Mara', LINES.drawerEmpty);
    return SOUND_CLICK;
  }

  function clickMusicBox() {
    if (!state.boxOpen) {
      if (state.selected === 'key') {
        state.boxOpen = true;
        state.selected = null;
        state.jarTaken = true;
        state.stepsDone = 2;
        state.firefly = { mode: 'flying', x: 1060, y: 175, t: 0 };
        say('Mara', LINES.boxOpen);
        return SOUND_UNLOCK;
      }
      if (state.selected === 'jar') {
        say('Mara', LINES.boxWrongJar);
        return SOUND_DENIED;
      }
      say('Mara', LINES.boxLocked);
      return SOUND_DENIED;
    }
    say('Mara', LINES.boxPlaying);
    return SOUND_CHIME;
  }

  function clickLamp() {
    if (!state.lampLit) {
      if (state.selected === 'jar') {
        state.lampLit = true;
        state.jarUsed = true;
        state.selected = null;
        state.stepsDone = 3;
        state.firefly = { mode: 'lamp', x: 790, y: 195, t: 0 };
        say('Mara', LINES.lampLit);
        return SOUND_LIGHT;
      }
      if (state.selected === 'key') {
        say('Mara', LINES.lampWrongKey);
        return SOUND_DENIED;
      }
      say('Mara', LINES.lampDark);
      return SOUND_DENIED;
    }
    say('Mara', LINES.lampWarm);
    return SOUND_CHIME;
  }

  function clickDoor() {
    if (!state.lampLit) {
      say('Mara', LINES.doorLocked);
      return SOUND_DENIED;
    }
    if (!state.finished) {
      state.finished = true;
      state.finishedAt = state.time;
      state.stepsDone = 4;
      say('Mara', LINES.doorOpen);
      return SOUND_LIGHT;
    }
    return SOUND_NONE;
  }

  function clickWindow() {
    say('Mara', state.lampLit ? LINES.windowLit : LINES.windowStorm);
    return SOUND_CLICK;
  }

  function clickCat() {
    say('Miso', catHint());
    return SOUND_MEOW;
  }

  /**
   * One click at logical coordinates. A click on a satchel slot selects or puts back the
   * item there; a click on a hotspot uses the selected item on it (or just looks at it);
   * anything else clears the selection. Returns the sound to play.
   */
  function click(x, y) {
    state.clicks += 1;
    const slot = slotAt(x, y);
    if (slot >= 0) {
      const item = itemInSlot(slot);
      if (item === null) {
        state.selected = null;
        return SOUND_CLICK;
      }
      state.selected = state.selected === item ? null : item;
      return SOUND_CLICK;
    }
    const id = hotspotAt(x, y);
    if (id === null) {
      state.selected = null;
      return SOUND_NONE;
    }
    if (id === 'drawer') return clickDrawer();
    if (id === 'musicbox') return clickMusicBox();
    if (id === 'lamp') return clickLamp();
    if (id === 'door') return clickDoor();
    if (id === 'window') return clickWindow();
    return clickCat();
  }

  /** Hover tracking for the gold glow and the label; call on every pointer move. */
  function hover(x, y) {
    state.hoverId = hotspotAt(x, y);
  }

  /** One fixed step: the clock, the lamp's slow warm-up, the firefly, rain and dust. */
  function step(dt) {
    state.time += dt;
    const target = state.lampLit ? 1 : 0;
    if (state.light !== target) {
      state.light += Math.sign(target - state.light) * dt * 0.55;
      state.light = Math.max(0, Math.min(1, state.light));
    }
    if (state.firefly.mode === 'flying') {
      state.firefly.t += dt;
      const k = Math.min(1, state.firefly.t / 1.4);
      const ease = k * k * (3 - 2 * k);
      state.firefly.x = 1060 + (649 - 1060) * ease;
      state.firefly.y = 175 + (683 - 175) * ease - Math.sin(k * Math.PI) * 90;
      if (k >= 1) state.firefly.mode = 'jar';
    }
    for (const drop of rain) {
      drop.y += drop.speed * dt;
      if (drop.y > 392) {
        drop.y = 34 + random() * 20;
        drop.x = 84 + random() * 272;
      }
    }
    for (const mote of dust) {
      mote.phase += dt * 0.4;
      mote.x += Math.sin(mote.phase) * mote.drift * dt;
      mote.y -= mote.drift * 0.25 * dt;
      if (mote.y < 20) mote.y = 540;
      if (mote.x < 0) mote.x += FIELD.width;
      if (mote.x > FIELD.width) mote.x -= FIELD.width;
    }
  }

  reset();
  return { state, reset, step, click, hover, hotspotAt, slotAt, itemInSlot, say };
}

// The screenshot scenes behind ?shot=start|play|lit|end. Each one plays the real rules
// forward from a fresh world, clicking the real hotspot and satchel coordinates the player
// would click, so the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, STEP } from './config.js';
import { hotspotCentre, slotCentre } from './config.js';

const START_SECONDS = 4;
const AMBIENT_SECONDS = 1;
const LIGHT_SECONDS = 3;

function clickAt(world, x, y) {
  return world.click(x, y);
}

function stepFor(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP);
}

/** Drawer twice: open it, then take the key. */
function takeKey(world) {
  const drawer = hotspotCentre('drawer');
  clickAt(world, drawer.x, drawer.y);
  clickAt(world, drawer.x, drawer.y);
}

/** Select the key in the satchel, use it on the music box, select the jar it gives. */
function openBox(world) {
  const keySlot = slotCentre(0);
  clickAt(world, keySlot.x, keySlot.y);
  const box = hotspotCentre('musicbox');
  clickAt(world, box.x, box.y);
  const jarSlot = slotCentre(1);
  clickAt(world, jarSlot.x, jarSlot.y);
}

/** Use the selected jar on the lamp. */
function lightLamp(world) {
  const lamp = hotspotCentre('lamp');
  clickAt(world, lamp.x, lamp.y);
}

/**
 * Set `world` to the named scene (start, play, lit or end; any other name is start) and
 * return the screen to draw over it and the best time to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play' || name === 'lit' || name === 'end') {
    takeKey(world);
    openBox(world);
    stepFor(world, AMBIENT_SECONDS);
    if (name === 'play') return { screen: SCREEN_PLAY, best: 0 };
    lightLamp(world);
    stepFor(world, LIGHT_SECONDS);
    if (name === 'lit') return { screen: SCREEN_PLAY, best: 0 };
    const door = hotspotCentre('door');
    clickAt(world, door.x, door.y);
    stepFor(world, 2);
    return { screen: SCREEN_OVER, best: Math.floor(world.state.time * 1000) };
  }
  stepFor(world, START_SECONDS);
  return { screen: SCREEN_TITLE, best: 0 };
}

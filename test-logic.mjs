// Headless logic test for The Lantern Keeper: drives the real click chain through the
// world module in Node, no browser. Run: node --experimental-strip-types test-logic.mjs
// (or plain node on .mjs — world.js is an ES module with no DOM in it).
import { createRandom } from './game/src/random.js';
import { createWorld } from './game/src/world.js';
import { hotspotCentre, slotCentre, STEP } from './game/src/config.js';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; console.log(`  PASS ${name}`); }
  else { fail += 1; console.log(`  FAIL ${name}`); }
}
function stepFor(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP);
}

const world = createWorld(createRandom(1));
const s = world.state;
const click = (x, y) => world.click(x, y);

console.log('fresh world');
check('lamp dark, 0 steps', !s.lampLit && s.stepsDone === 0);
check('satchel empty', world.itemInSlot(0) === null && world.itemInSlot(1) === null);
check('door locked before lamp', click(...Object.values(hotspotCentre('door'))) === 'denied');
check('door still locked', !s.finished);
check('window line set', click(...Object.values(hotspotCentre('window'))) === 'click' && s.dialogue.text.includes('fishing boat'));

console.log('drawer');
check('first drawer click opens, no key yet', click(...Object.values(hotspotCentre('drawer'))) === 'click' && s.drawerOpen && !s.keyTaken);
check('second drawer click takes key', click(...Object.values(hotspotCentre('drawer'))) === 'pickup' && s.keyTaken && s.stepsDone === 1);
check('key sits in slot 0', world.itemInSlot(0) === 'key');
check('third drawer click is just empty', click(...Object.values(hotspotCentre('drawer'))) === 'click');

console.log('music box locked');
check('box locked without key selected', click(...Object.values(hotspotCentre('musicbox'))) === 'denied' && !s.boxOpen);
check('lamp dark without jar', click(...Object.values(hotspotCentre('lamp'))) === 'denied' && !s.lampLit);

console.log('music box with key');
const keySlot = slotCentre(0);
check('select key in satchel', click(keySlot.x, keySlot.y) === 'click' && s.selected === 'key');
check('box opens with key', click(...Object.values(hotspotCentre('musicbox'))) === 'unlock' && s.boxOpen && s.stepsDone === 2);
check('key spent, jar in slot 1', world.itemInSlot(0) === null && world.itemInSlot(1) === 'jar');
check('firefly flying', s.firefly.mode === 'flying');
stepFor(world, 2);
check('firefly lands in jar', s.firefly.mode === 'jar');

console.log('lamp');
const jarSlot = slotCentre(1);
check('select jar', click(jarSlot.x, jarSlot.y) === 'click' && s.selected === 'jar');
check('lamp lights with jar', click(...Object.values(hotspotCentre('lamp'))) === 'light' && s.lampLit && s.stepsDone === 3);
check('jar spent', world.itemInSlot(1) === null);
stepFor(world, 3);
check('light eases to 1.0', s.light === 1);
check('firefly joined the flame', s.firefly.mode === 'lamp');

console.log('door and ending');
check('door opens once lit', click(...Object.values(hotspotCentre('door'))) === 'light' && s.finished && s.stepsDone === 4);
check('cat answers after finish', click(...Object.values(hotspotCentre('cat'))) === 'meow' && s.dialogue.speaker === 'Miso');
check('clicks counted', s.clicks > 0);

console.log('hover + slots');
world.hover(...Object.values(hotspotCentre('window')));
check('hover tracks window', s.hoverId === 'window');
world.hover(10, 10);
check('hover clears off hotspots', s.hoverId === null);
check('empty slot click clears selection', click(649, 683) === 'click' && s.selected === null);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);

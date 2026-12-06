// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is painted with gradients and shapes — no image files. Text that holds a
// number is rebuilt only when the number changes, so a frame allocates nothing.
import { BEST_KEY, DIALOGUE_SECONDS, FIELD, FONT_SERIF, FONT_SANS, HOTSPOTS, HOTSPOT_ORDER, PALETTE, SLOTS } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './config.js';

const STRIP = { top: FIELD.stripTop, height: FIELD.height - FIELD.stripTop };
const DIALOGUE = { x: 110, y: 498, width: 1060, height: 138 };

function fmtTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size, serif) {
    const key = `${size}|${serif ? 's' : 'n'}`;
    if (!fonts.has(key)) fonts.set(key, `${serif ? 'italic ' : ''}${size}px ${serif ? FONT_SERIF : FONT_SANS}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, serif) {
    context.font = font(size, serif);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function rr(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function wrap(value, maxWidth, size, serif) {
    context.font = font(size, serif);
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line === '' ? word : `${line} ${word}`;
      if (context.measureText(test).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  // ---- the room ----

  function drawWallFloor() {
    const wall = context.createLinearGradient(0, 0, 0, FIELD.wallBottom);
    wall.addColorStop(0, PALETTE.wallTop);
    wall.addColorStop(1, PALETTE.wallBottom);
    context.fillStyle = wall;
    context.fillRect(0, 0, FIELD.width, FIELD.wallBottom);
    context.strokeStyle = PALETTE.stoneLine;
    context.lineWidth = 2;
    for (let y = 64; y < FIELD.wallBottom; y += 64) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(FIELD.width, y);
      context.stroke();
    }
    for (let row = 0; row < 9; row += 1) {
      const y = row * 64;
      const off = row % 2 === 0 ? 0 : 90;
      for (let x = off; x < FIELD.width; x += 180) {
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + 64);
        context.stroke();
      }
    }
    const floor = context.createLinearGradient(0, FIELD.wallBottom, 0, STRIP.top);
    floor.addColorStop(0, PALETTE.floorTop);
    floor.addColorStop(1, PALETTE.floorBottom);
    context.fillStyle = floor;
    context.fillRect(0, FIELD.wallBottom, FIELD.width, STRIP.top - FIELD.wallBottom);
    context.strokeStyle = PALETTE.plankLine;
    context.lineWidth = 2;
    for (let x = 46; x < FIELD.width; x += 92) {
      context.beginPath();
      context.moveTo(x, FIELD.wallBottom);
      context.lineTo(x, STRIP.top);
      context.stroke();
    }
    context.fillStyle = '#241708';
    context.fillRect(0, FIELD.wallBottom - 6, FIELD.width, 8);
  }

  function archPath() {
    context.beginPath();
    context.moveTo(70, 400);
    context.lineTo(70, 190);
    context.arc(220, 190, 150, Math.PI, 0);
    context.lineTo(370, 400);
    context.closePath();
  }

  function drawWindow(state) {
    // Sky, clouds and sea, clipped to the arch.
    context.save();
    archPath();
    context.clip();
    const sky = context.createLinearGradient(0, 40, 0, 280);
    sky.addColorStop(0, '#1a2233');
    sky.addColorStop(1, PALETTE.skyStorm);
    context.fillStyle = sky;
    context.fillRect(70, 40, 300, 240);
    context.fillStyle = '#141a28';
    for (let i = 0; i < 3; i += 1) {
      const cx = 120 + i * 95 + Math.sin(state.time * 0.12 + i * 2.1) * 12;
      const cy = 96 + i * 26;
      context.beginPath();
      context.ellipse(cx, cy, 74, 20, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(cx + 34, cy + 8, 52, 15, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Layered sea.
    const seaTop = 268;
    context.fillStyle = PALETTE.seaDeep;
    context.fillRect(70, seaTop, 300, 400 - seaTop);
    const layers = [
      { y: 292, color: PALETTE.seaMid, amp: 6, speed: 1.6, phase: 0 },
      { y: 322, color: PALETTE.seaLight, amp: 7, speed: 1.1, phase: 2.2 },
      { y: 356, color: PALETTE.seaMid, amp: 8, speed: 0.8, phase: 4.1 },
    ];
    for (const layer of layers) {
      context.fillStyle = layer.color;
      context.beginPath();
      context.moveTo(70, 400);
      for (let x = 70; x <= 370; x += 6) {
        context.lineTo(x, layer.y + Math.sin(x * 0.035 + state.time * layer.speed + layer.phase) * layer.amp);
      }
      context.lineTo(370, 400);
      context.closePath();
      context.fill();
    }
    // The little fishing boat, bobbing, its lamp blinking; it turns home once lit.
    const boatX = 196 - state.light * 42;
    const boatY = 306 + Math.sin(state.time * 1.4) * 5 - state.light * 2;
    const tilt = Math.sin(state.time * 1.1) * 0.07;
    context.save();
    context.translate(boatX, boatY);
    context.rotate(tilt);
    context.fillStyle = '#241a12';
    context.beginPath();
    context.moveTo(-26, 0);
    context.lineTo(26, 0);
    context.lineTo(18, 12);
    context.lineTo(-18, 12);
    context.closePath();
    context.fill();
    context.strokeStyle = '#241a12';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -34);
    context.stroke();
    context.fillStyle = '#d8c9a3';
    context.beginPath();
    context.moveTo(0, -32);
    context.lineTo(state.light > 0.5 ? -24 : 22, -4);
    context.lineTo(0, -4);
    context.closePath();
    context.fill();
    if ((state.time * 1.3) % 1 < 0.55) {
      context.fillStyle = '#ffe9a8';
      context.shadowColor = '#ffe9a8';
      context.shadowBlur = 12;
      context.beginPath();
      context.arc(0, -38, 4, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
    }
    context.restore();
    // Rain, falling outside.
    context.strokeStyle = PALETTE.rain;
    context.globalAlpha = 0.45;
    context.lineWidth = 1.5;
    for (const drop of state.rain) {
      context.beginPath();
      context.moveTo(drop.x, drop.y);
      context.lineTo(drop.x - 4, drop.y + drop.len);
      context.stroke();
    }
    context.globalAlpha = 1;
    context.restore();
    // Frame and mullions.
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 16;
    archPath();
    context.stroke();
    context.strokeStyle = PALETTE.wood;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(220, 48);
    context.lineTo(220, 400);
    context.moveTo(70, 268);
    context.lineTo(370, 268);
    context.stroke();
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(52, 396, 336, 16);
  }

  function drawDesk(state) {
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(58, 428, 244, 16);
    context.fillStyle = PALETTE.wood;
    context.fillRect(66, 444, 228, 116);
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 2;
    context.strokeRect(66, 444, 228, 116);
    // Drawer cavity and the key inside it.
    context.fillStyle = '#1c120a';
    context.fillRect(88, 458, 184, 70);
    if (state.drawerOpen && !state.keyTaken) {
      context.strokeStyle = '#a33327';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(150, 470);
      context.quadraticCurveTo(180, 462, 206, 476);
      context.stroke();
      context.fillStyle = PALETTE.brassLight;
      context.beginPath();
      context.arc(180, 492, 9, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.brass;
      context.fillRect(188, 488, 22, 7);
      context.fillRect(204, 488, 5, 12);
      context.fillRect(211, 488, 5, 9);
    }
    // Drawer front: slides down when the drawer opens.
    const frontY = state.drawerOpen ? 486 : 458;
    context.fillStyle = PALETTE.woodDark;
    rr(88, frontY, 184, 70, 4);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 2;
    rr(96, frontY + 8, 168, 54, 3);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(180, frontY + 35, 7, 0, Math.PI * 2);
    context.fill();
    // Candle and books on the desk top.
    context.fillStyle = '#e8dcc3';
    context.fillRect(86, 402, 10, 26);
    const flick = Math.sin(state.time * 9) * 1.5;
    context.fillStyle = '#ffb347';
    context.beginPath();
    context.ellipse(91, 396 + flick * 0.4, 4, 7 + flick, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#7a2e35';
    context.fillRect(228, 414, 52, 14);
    context.fillStyle = '#2e4a5c';
    context.fillRect(232, 400, 46, 14);
  }

  function drawShelfAndBox(state) {
    context.fillStyle = PALETTE.wood;
    context.fillRect(950, 210, 250, 12);
    context.fillStyle = PALETTE.woodDark;
    context.beginPath();
    context.moveTo(972, 222);
    context.lineTo(1000, 222);
    context.lineTo(972, 246);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(1178, 222);
    context.lineTo(1150, 222);
    context.lineTo(1178, 246);
    context.closePath();
    context.fill();
    // Music box.
    context.fillStyle = '#5c2a26';
    rr(1000, 158, 116, 52, 6);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 2;
    rr(1000, 158, 116, 52, 6);
    context.stroke();
    context.strokeStyle = PALETTE.brass;
    context.beginPath();
    context.ellipse(1058, 184, 26, 12, 0, 0, Math.PI * 2);
    context.stroke();
    if (state.boxOpen) {
      context.save();
      context.translate(1000, 158);
      context.rotate(-0.85);
      context.fillStyle = '#6e352e';
      rr(0, -10, 116, 10, 4);
      context.fill();
      context.restore();
      context.fillStyle = PALETTE.gold;
      for (let i = 0; i < 3; i += 1) {
        const ny = 138 - ((state.time * 22 + i * 26) % 60);
        context.globalAlpha = 0.9 - (138 - ny) / 90;
        text('♪', 1030 + i * 22, ny, 20, PALETTE.gold, 'center');
      }
      context.globalAlpha = 1;
    } else {
      context.fillStyle = '#6e352e';
      rr(1000, 148, 116, 10, 4);
      context.fill();
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.arc(1058, 158, 4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawLamp(state) {
    // Gears turning slowly at the base.
    for (const gear of [{ x: 748, y: 446, r: 26, teeth: 10, speed: 0.35 }, { x: 838, y: 450, r: 19, teeth: 8, speed: -0.5 }]) {
      context.save();
      context.translate(gear.x, gear.y);
      context.rotate(state.time * gear.speed);
      context.fillStyle = PALETTE.brass;
      for (let i = 0; i < gear.teeth; i += 1) {
        context.rotate((Math.PI * 2) / gear.teeth);
        context.fillRect(-3, -gear.r - 6, 6, 9);
      }
      context.beginPath();
      context.arc(0, 0, gear.r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.brassDark;
      context.beginPath();
      context.arc(0, 0, gear.r * 0.45, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    context.fillStyle = '#4a4a52';
    context.fillRect(700, 470, 180, 12);
    // Pole.
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(782, 280, 16, 192);
    // Glass chamber.
    const glow = state.light;
    const glass = context.createLinearGradient(700, 110, 700, 280);
    if (glow > 0.02) {
      glass.addColorStop(0, `rgba(255, 214, 120, ${0.55 + 0.45 * glow})`);
      glass.addColorStop(1, `rgba(255, 170, 70, ${0.55 + 0.45 * glow})`);
    } else {
      glass.addColorStop(0, '#2b3547');
      glass.addColorStop(1, '#1a2230');
    }
    context.fillStyle = glass;
    rr(700, 110, 180, 170, 14);
    context.fill();
    // Flame, once lit.
    if (glow > 0.05) {
      const flick = Math.sin(state.time * 7) * 3;
      context.fillStyle = '#f59e2c';
      context.globalAlpha = glow;
      context.beginPath();
      context.moveTo(790, 162 + flick * 0.4);
      context.quadraticCurveTo(810, 194, 790, 220);
      context.quadraticCurveTo(770, 194, 790, 162 + flick * 0.4);
      context.fill();
      context.fillStyle = '#fff0b0';
      context.beginPath();
      context.ellipse(790, 202, 7, 12 + flick * 0.3, 0, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }
    // Brass frame, roof and finial.
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 7;
    rr(700, 110, 180, 170, 14);
    context.stroke();
    context.beginPath();
    context.moveTo(790, 110);
    context.lineTo(790, 280);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.moveTo(686, 112);
    context.lineTo(790, 82);
    context.lineTo(894, 112);
    context.closePath();
    context.fill();
    context.beginPath();
    context.arc(790, 78, 7, 0, Math.PI * 2);
    context.fill();
    context.fillRect(784, 64, 12, 10);
  }

  function drawRugAndCat(state) {
    context.fillStyle = PALETTE.rugRed;
    context.beginPath();
    context.ellipse(620, 598, 176, 30, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.rugGold;
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(620, 598, 158, 24, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(620, 598, 96, 15, 0, 0, Math.PI * 2);
    context.stroke();
    // Miso, curled up asleep, breathing slowly.
    const breathe = 1 + Math.sin(state.time * 1.2) * 0.03;
    context.save();
    context.translate(620, 590);
    context.scale(1, breathe);
    context.fillStyle = PALETTE.catOrange;
    context.beginPath();
    context.ellipse(0, 0, 62, 19, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.catDark;
    context.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(i * 18 - 6, -16);
      context.lineTo(i * 18 + 6, -8);
      context.stroke();
    }
    // Tail curled around the front.
    context.strokeStyle = PALETTE.catOrange;
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(34, 6, 26, -0.4, 1.7);
    context.stroke();
    context.strokeStyle = PALETTE.catDark;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(34, 6, 26, 0.6, 1.2);
    context.stroke();
    // Head resting on the right, ears up.
    context.fillStyle = PALETTE.catOrange;
    context.beginPath();
    context.arc(52, -10, 16, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(40, -20);
    context.lineTo(44, -32);
    context.lineTo(50, -21);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(56, -22);
    context.lineTo(62, -33);
    context.lineTo(66, -20);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.catDark;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(56, -10, 5, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    context.restore();
    // A sleepy "z" drifting up.
    const zPhase = (state.time * 0.5) % 1;
    context.globalAlpha = 0.75 * (1 - zPhase);
    text('z', 682, 548 - zPhase * 34, 20 + zPhase * 6, PALETTE.muted, 'center', true);
    context.globalAlpha = 1;
  }

  function drawDoor(state) {
    context.fillStyle = PALETTE.iron;
    context.fillRect(1128, 138, 124, 422);
    context.strokeStyle = PALETTE.ironDark;
    context.lineWidth = 3;
    for (let x = 1159; x < 1252; x += 31) {
      context.beginPath();
      context.moveTo(x, 138);
      context.lineTo(x, 560);
      context.stroke();
    }
    context.fillStyle = PALETTE.ironDark;
    for (const [rx, ry] of [[1144, 160], [1236, 160], [1144, 538], [1236, 538]]) {
      context.beginPath();
      context.arc(rx, ry, 4, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(1150, 350, 13, 0, Math.PI * 2);
    context.stroke();
    // The paper plaque with the keeper's rule.
    context.fillStyle = '#e8dcc3';
    context.fillRect(1146, 384, 88, 84);
    context.fillStyle = '#3a2c1c';
    text("KEEPER'S RULE", 1190, 400, 10, '#3a2c1c', 'center');
    text('No one leaves', 1190, 418, 11, '#3a2c1c', 'center');
    text('while the lamp', 1190, 434, 11, '#3a2c1c', 'center');
    text('is dark.', 1190, 450, 11, '#3a2c1c', 'center');
    if (state.lampLit) text('— LIT —', 1190, 464, 11, '#2e6b34', 'center');
  }

  function drawMara(state) {
    const sway = Math.sin(state.time * 0.8) * 1.5;
    context.save();
    context.translate(430 + sway, 0);
    context.fillStyle = 'rgba(0, 0, 0, 0.25)';
    context.beginPath();
    context.ellipse(0, 560, 44, 8, 0, 0, Math.PI * 2);
    context.fill();
    // Blue dress.
    context.fillStyle = PALETTE.dressBlue;
    context.beginPath();
    context.moveTo(-22, 446);
    context.lineTo(22, 446);
    context.lineTo(38, 556);
    context.lineTo(-38, 556);
    context.closePath();
    context.fill();
    // Cream apron.
    context.fillStyle = PALETTE.apronCream;
    context.beginPath();
    context.moveTo(-14, 462);
    context.lineTo(14, 462);
    context.lineTo(24, 548);
    context.lineTo(-24, 548);
    context.closePath();
    context.fill();
    context.strokeStyle = '#b8a888';
    context.lineWidth = 1.5;
    context.strokeRect(-14, 462, 28, 20);
    // Red shawl over the shoulders.
    context.fillStyle = PALETTE.shawlRed;
    context.beginPath();
    context.moveTo(-26, 446);
    context.quadraticCurveTo(0, 432, 26, 446);
    context.lineTo(20, 470);
    context.quadraticCurveTo(0, 458, -20, 470);
    context.closePath();
    context.fill();
    // Arms.
    context.strokeStyle = '#e8c39a';
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-24, 452);
    context.lineTo(-30, 500);
    context.stroke();
    context.beginPath();
    context.moveTo(24, 452);
    context.lineTo(30, 500);
    context.stroke();
    // Head, hair bun, brass pin.
    context.fillStyle = '#e8c39a';
    context.beginPath();
    context.arc(0, 416, 17, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#4a3220';
    context.beginPath();
    context.arc(0, 410, 17, Math.PI, 0);
    context.fill();
    context.beginPath();
    context.arc(0, 392, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.brassLight;
    context.beginPath();
    context.arc(4, 390, 2.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#2a2018';
    context.beginPath();
    context.arc(-6, 416, 1.8, 0, Math.PI * 2);
    context.arc(6, 416, 1.8, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawDust(state) {
    context.fillStyle = '#d8cfae';
    for (const mote of state.dust) {
      context.globalAlpha = 0.10 + 0.08 * Math.sin(mote.phase);
      context.beginPath();
      context.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawFirefly(state) {
    if (state.firefly.mode === 'box') return;
    let x = state.firefly.x;
    let y = state.firefly.y;
    if (state.firefly.mode === 'jar') {
      x = 649;
      y = 683;
    } else if (state.firefly.mode === 'lamp') {
      x = 790 + Math.sin(state.time * 2.1) * 22;
      y = 196 + Math.cos(state.time * 1.6) * 13;
    }
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 5);
    context.fillStyle = PALETTE.firefly;
    context.shadowColor = PALETTE.firefly;
    context.shadowBlur = 14 * pulse;
    context.beginPath();
    context.arc(x, y, 4.5, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = '#eaffb0';
    context.beginPath();
    context.arc(x, y, 2, 0, Math.PI * 2);
    context.fill();
  }

  function drawLight(state) {
    const glow = state.light;
    if (glow <= 0.01) return;
    // A beam sweeping out of the lamp toward the window.
    const base = Math.atan2(215 - 195, 220 - 790);
    const angle = base + Math.sin(state.time * 0.45) * 0.32;
    context.save();
    context.globalAlpha = 0.10 * glow;
    context.fillStyle = '#ffcf5e';
    context.beginPath();
    context.moveTo(790, 195);
    context.arc(790, 195, 660, angle - 0.11, angle + 0.11);
    context.closePath();
    context.fill();
    context.restore();
    // Warm radial glow around the lamp.
    const radial = context.createRadialGradient(790, 195, 20, 790, 195, 540);
    radial.addColorStop(0, `rgba(255, 196, 96, ${0.34 * glow})`);
    radial.addColorStop(1, 'rgba(255, 196, 96, 0)');
    context.fillStyle = radial;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // A faint warm wash over the whole room.
    context.fillStyle = `rgba(255, 170, 80, ${0.07 * glow})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawHotspotGlow(state) {
    const id = state.hoverId;
    if (!id) return;
    const rect = HOTSPOTS[id].rect;
    context.save();
    context.strokeStyle = PALETTE.gold;
    context.shadowColor = PALETTE.gold;
    context.shadowBlur = 18;
    context.lineWidth = 3;
    rr(rect.x - 4, rect.y - 4, rect.width + 8, rect.height + 8, 12);
    context.stroke();
    context.restore();
    const label = HOTSPOTS[id].label;
    context.font = font(18, false);
    const w = context.measureText(label).width + 24;
    const lx = Math.max(8, Math.min(FIELD.width - w - 8, rect.x + rect.width / 2 - w / 2));
    const ly = Math.max(30, rect.y - 16);
    context.fillStyle = 'rgba(20, 24, 36, 0.92)';
    rr(lx, ly - 22, w, 28, 8);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 1;
    rr(lx, ly - 22, w, 28, 8);
    context.stroke();
    text(label, lx + w / 2, ly - 3, 18, PALETTE.gold, 'center');
  }

  // ---- HUD, satchel, dialogue, panels ----

  function drawKey(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.strokeStyle = '#a33327';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(-14, -8);
    context.quadraticCurveTo(-4, -14, 6, -10);
    context.stroke();
    context.fillStyle = PALETTE.brassLight;
    context.beginPath();
    context.arc(-8, 2, 6, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.fillRect(-2, 0, 16, 4);
    context.fillRect(10, 0, 3, 8);
    context.fillRect(14, 0, 3, 6);
    context.restore();
  }

  function drawJar(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = 'rgba(200, 220, 235, 0.35)';
    rr(-11, -14, 22, 28, 5);
    context.fill();
    context.strokeStyle = '#d8e4ea';
    context.lineWidth = 1.5;
    rr(-11, -14, 22, 28, 5);
    context.stroke();
    context.fillStyle = '#8a8a7a';
    context.fillRect(-12, -17, 24, 5);
    context.restore();
  }

  function drawStrip(state) {
    context.fillStyle = PALETTE.strip;
    context.fillRect(0, STRIP.top, FIELD.width, STRIP.height);
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(0, STRIP.top, FIELD.width, 2);
    text('Satchel', 24, 692, 22, PALETTE.text, 'left', true);
    for (let i = 0; i < SLOTS.length; i += 1) {
      const slot = SLOTS[i];
      const item = i === 0 ? (state.keyTaken && !state.boxOpen ? 'key' : null) : (state.jarTaken && !state.jarUsed ? 'jar' : null);
      const selected = (item === 'key' && state.selected === 'key') || (item === 'jar' && state.selected === 'jar');
      context.fillStyle = '#241c10';
      rr(slot.x, slot.y, slot.size, slot.size, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.gold : '#5a4a2a';
      context.lineWidth = selected ? 3 : 1.5;
      if (selected) {
        context.shadowColor = PALETTE.gold;
        context.shadowBlur = 12;
      }
      rr(slot.x, slot.y, slot.size, slot.size, 8);
      context.stroke();
      context.shadowBlur = 0;
      if (item === 'key') drawKey(slot.x + slot.size / 2, slot.y + slot.size / 2, 1.15);
      if (item === 'jar') {
        drawJar(slot.x + slot.size / 2, slot.y + slot.size / 2, 1);
        drawFireflyInJar(slot.x + slot.size / 2, slot.y + slot.size / 2, state);
      }
    }
    let hint = 'Click an object to pick it up, then click it again to use it';
    if (state.selected === 'key') hint = 'Holding the brass key — click something to use it';
    else if (state.selected === 'jar') hint = 'Holding the firefly jar — click something to use it';
    text(hint, FIELD.width - 24, 692, 18, PALETTE.muted, 'right');
  }

  function drawFireflyInJar(cx, cy, state) {
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 5);
    context.fillStyle = PALETTE.firefly;
    context.shadowColor = PALETTE.firefly;
    context.shadowBlur = 10 * pulse;
    context.beginPath();
    context.arc(cx, cy + 2, 4, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
  }

  function drawHud(state) {
    text('The Lantern Keeper', 24, 36, 26, PALETTE.text, 'left', true);
    text(`Light the lamp · ${state.stepsDone} of 4 done`, FIELD.width - 24, 34, 22, PALETTE.text, 'right');
  }

  function drawDialogue(state) {
    const d = state.dialogue;
    if (!d.text) return;
    const age = state.time - d.at;
    if (age > DIALOGUE_SECONDS) return;
    const alpha = age > DIALOGUE_SECONDS - 1 ? Math.max(0, DIALOGUE_SECONDS - age) : 1;
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = 'rgba(16, 20, 32, 0.92)';
    rr(DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    rr(DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 12);
    context.stroke();
    text(d.speaker, DIALOGUE.x + 28, DIALOGUE.y + 34, 20, PALETTE.gold, 'left');
    const lines = wrap(d.text, DIALOGUE.width - 56, 21, true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], DIALOGUE.x + 28, DIALOGUE.y + 66 + i * 30, 21, PALETTE.text, 'left', true);
    }
    context.restore();
  }

  function drawPanel(title, lines, prompt, bestMs) {
    const width = 660;
    const height = 150 + lines.length * 32 + 64;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(16, 20, 32, 0.92)';
    rr(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    rr(x, y, width, height, 14);
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 52, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 122 + i * 32, 21, PALETTE.muted, 'center', true);
    }
    if (bestMs !== null && bestMs > 0) {
      text(`Fastest lighting: ${fmtTime(bestMs)}`, FIELD.width / 2, y + 122 + lines.length * 32, 19, PALETTE.gold, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, PALETTE.gold, 'center');
  }

  /** Paint one frame: the room, then the HUD, satchel, dialogue or a panel for the screen. */
  function draw(state, screen, bestMs) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWallFloor();
    drawWindow(state);
    drawDesk(state);
    drawShelfAndBox(state);
    drawLamp(state);
    drawRugAndCat(state);
    drawDoor(state);
    drawMara(state);
    drawDust(state);
    drawLight(state);
    drawFirefly(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHotspotGlow(state);
      drawHud(state);
      drawDialogue(state);
    }
    drawStrip(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('The Lantern Keeper', [
        'A point-and-click tale of one evening, one lamp, and one little boat.',
        'Click the things that glow. Talk to the cat. Light the lamp.',
      ], 'Click anywhere to begin', bestMs);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The storm will wait for you.'], 'Press P or click to carry on', null);
      return;
    }
    if (screen === SCREEN_OVER) {
      const seconds = Math.floor(state.time * 1000);
      drawPanel('The Light Is Lit', [
        'The little boat is coming home.',
        `Finished in ${fmtTime(seconds)} · ${state.clicks} clicks`,
      ], 'Click to play again', bestMs);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** Convert a client (page) point to logical playfield coordinates. */
    toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      return {
        x: ((clientX - rect.left) * ratio - view.x) / view.scale,
        y: ((clientY - rect.top) * ratio - view.y) / view.scale,
      };
    },
  };
}


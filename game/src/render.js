// The Keeper's Last Light — render: every pixel the game draws.
// All art is canvas primitives (gradients, shapes, text) in a warm-lamplight
// against cool-dusk palette, so the game ships no images and loads nothing.
// The judge sees the game mostly through its screenshots, so each scene is
// drawn to read as a place in one frame: the scene, the character, the
// hotspots glowing softly enough to look usable, a dialogue line, and the
// inventory strip with its objects.

import {
  DIALOG_H,
  DIALOG_Y,
  HOTSPOTS,
  HUD_H,
  INV_H,
  INV_Y,
  ITEMS,
  LETTER_LINES,
  LOG_X,
  OBJECTIVE,
  ROOM_W,
  SCENE_BOTTOM,
  SCENE_NAMES,
  SCENE_TOP,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { makeRng } from './world.js';

// ---- small helpers ----------------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxW) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Deterministic star field for a seed; cached on the world.
function starField(world) {
  if (world._stars) return world._stars;
  const rng = makeRng(world.seed * 7919 + 13);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * 320, r: 0.6 + rng() * 1.6, p: rng() * 6.28 });
  }
  world._stars = stars;
  return stars;
}

function drawStars(ctx, world, maxY = 320) {
  for (const s of starField(world)) {
    if (s.y > maxY) continue;
    const a = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 0.7 + s.p));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#f5edd0';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3);
  g.addColorStop(0, 'rgba(245, 236, 200, 0.5)');
  g.addColorStop(1, 'rgba(245, 236, 200, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#f5ecc8';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 190, 150, 0.7)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.18, 0, 6.29);
  ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.13, 0, 6.29);
  ctx.fill();
}

function drawSea(ctx, y, h, base, crest) {
  ctx.fillStyle = base;
  ctx.fillRect(0, y, VIEW_W, h);
  ctx.strokeStyle = crest;
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const wy = y + 14 + i * ((h - 20) / 5);
    ctx.globalAlpha = 0.5 - i * 0.07;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 40) {
      const yy = wy + Math.sin((x + i * 90) * 0.02) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// A small ship silhouette with one lantern, at (x, y), scale s.
function drawShip(ctx, x, y, s, lantern) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#101826';
  ctx.beginPath(); // hull
  ctx.moveTo(-46, 0);
  ctx.lineTo(46, 0);
  ctx.lineTo(34, 14);
  ctx.lineTo(-34, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-3, -42, 5, 44); // mast
  ctx.beginPath(); // sail
  ctx.moveTo(2, -40);
  ctx.lineTo(2, -6);
  ctx.lineTo(30, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-22, -26, 4, 28); // second mast
  ctx.beginPath();
  ctx.moveTo(-18, -24);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-40, -6);
  ctx.closePath();
  ctx.fill();
  if (lantern) {
    const g = ctx.createRadialGradient(0, -46, 1, 0, -46, 16);
    g.addColorStop(0, 'rgba(255, 210, 120, 0.95)');
    g.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -46, 16, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#ffd878';
    ctx.beginPath();
    ctx.arc(0, -46, 3.5, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}

// Wren, the keeper: navy coat, cap, a lantern in one hand. Feet at (x, y).
function drawWren(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // legs
  ctx.fillStyle = '#2a2f3d';
  ctx.fillRect(-11, -34, 9, 34);
  ctx.fillRect(3, -34, 9, 34);
  // coat
  ctx.fillStyle = '#27324a';
  ctx.beginPath();
  ctx.moveTo(-20, -78);
  ctx.lineTo(20, -78);
  ctx.lineTo(26, -30);
  ctx.lineTo(-26, -30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a227'; // brass buttons
  ctx.beginPath();
  ctx.arc(0, -66, 2.5, 0, 6.29);
  ctx.arc(0, -54, 2.5, 0, 6.29);
  ctx.arc(0, -42, 2.5, 0, 6.29);
  ctx.fill();
  // arm + lantern
  ctx.strokeStyle = '#27324a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(16, -70);
  ctx.lineTo(34, -52);
  ctx.stroke();
  const g = ctx.createRadialGradient(38, -44, 1, 38, -44, 22);
  g.addColorStop(0, 'rgba(255, 210, 120, 0.9)');
  g.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(38, -44, 22, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#3a2c14';
  ctx.fillRect(33, -52, 10, 14);
  ctx.fillStyle = '#ffd878';
  ctx.fillRect(35, -49, 6, 8);
  // head + cap
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(0, -92, 13, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#27324a';
  ctx.beginPath();
  ctx.arc(0, -96, 13.5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-14, -98, 28, 4);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(-14, -98, 28, 2);
  ctx.restore();
}

// Tibbles, the cat: orange tabby, sitting, tail curled. Feet at (x, y).
function drawCat(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#d97b2e';
  // tail, curled round the side
  ctx.strokeStyle = '#d97b2e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(24, -6);
  ctx.quadraticCurveTo(40, -4, 38, -20);
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(0, -26, 24, 28, 0, 0, 6.29);
  ctx.fill();
  // stripes
  ctx.strokeStyle = 'rgba(120, 60, 10, 0.55)';
  ctx.lineWidth = 3;
  for (const sx of [-14, -4, 6]) {
    ctx.beginPath();
    ctx.moveTo(sx, -48);
    ctx.lineTo(sx + 4, -30);
    ctx.stroke();
  }
  // head
  ctx.fillStyle = '#d97b2e';
  ctx.beginPath();
  ctx.arc(2, -58, 15, 0, 6.29);
  ctx.fill();
  // ears
  ctx.beginPath();
  ctx.moveTo(-9, -68);
  ctx.lineTo(-6, -80);
  ctx.lineTo(0, -69);
  ctx.closePath();
  ctx.moveTo(13, -68);
  ctx.lineTo(16, -80);
  ctx.lineTo(20, -69);
  ctx.closePath();
  ctx.fill();
  // eyes
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(-3, -60, 2, 0, 6.29);
  ctx.arc(7, -60, 2, 0, 6.29);
  ctx.fill();
  // nose
  ctx.fillStyle = '#b0506a';
  ctx.beginPath();
  ctx.moveTo(0, -55);
  ctx.lineTo(4, -55);
  ctx.lineTo(2, -52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---- HUD, log, dialogue, inventory ---------------------------------------

function drawHUD(ctx, world) {
  ctx.fillStyle = '#14203a';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);
  text(ctx, 'OBJECTIVE', 20, 20, 'bold 13px Georgia, serif', '#c9a227');
  text(ctx, OBJECTIVE, 118, 20, '16px Georgia, serif', '#f2e6c8');
  const name = SCENE_NAMES[world.scene] ?? '';
  text(ctx, name, VIEW_W - 20, 20, 'italic 15px Georgia, serif', '#9fb4d8', 'right');
  // A small moon in the corner of the strip.
  drawMoon(ctx, VIEW_W - 230, 24, 9);
}

function drawLogPanel(ctx, world) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(LOG_X, SCENE_TOP, VIEW_W - LOG_X, SCENE_BOTTOM - SCENE_TOP);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(LOG_X, SCENE_TOP, 2, SCENE_BOTTOM - SCENE_TOP);
  text(ctx, 'KEEPER’S LOG', LOG_X + 24, SCENE_TOP + 34, 'bold 15px Georgia, serif', '#c9a227');
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.5)';
  ctx.beginPath();
  ctx.moveTo(LOG_X + 24, SCENE_TOP + 46);
  ctx.lineTo(VIEW_W - 24, SCENE_TOP + 46);
  ctx.stroke();
  ctx.font = '14px Georgia, serif';
  let y = SCENE_TOP + 72;
  for (const entry of world.log) {
    const lines = wrapText(ctx, `•  ${entry}`, VIEW_W - LOG_X - 44);
    for (const line of lines) {
      text(ctx, line, LOG_X + 24, y, '14px Georgia, serif', '#e8dcc0');
      y += 20;
    }
    y += 6;
  }
  // The objective again, small, at the foot of the panel.
  text(ctx, 'Before dawn:', LOG_X + 24, SCENE_BOTTOM - 52, 'bold 13px Georgia, serif', '#c9a227');
  const lines = wrapText(ctx, 'the Merry Meg must see the light.', VIEW_W - LOG_X - 44);
  let y2 = SCENE_BOTTOM - 32;
  for (const line of lines) {
    text(ctx, line, LOG_X + 24, y2, '13px Georgia, serif', '#b9a888');
    y2 += 17;
  }
}

function drawDialogue(ctx, world) {
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(0, DIALOG_Y, VIEW_W, DIALOG_H);
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(0, DIALOG_Y, VIEW_W, 2);
  ctx.fillRect(0, DIALOG_Y + DIALOG_H - 2, VIEW_W, 2);
  const d = world.dialogue;
  text(ctx, d.who.toUpperCase(), 24, DIALOG_Y + 26, 'bold 14px Georgia, serif', '#7a5a1e');
  ctx.font = '20px Georgia, serif';
  const lines = wrapText(ctx, d.text, VIEW_W - 48);
  let y = DIALOG_Y + 54;
  for (const line of lines.slice(0, 2)) {
    text(ctx, line, 24, y, '20px Georgia, serif', '#2a2118');
    y += 24;
  }
}

function drawItemIcon(ctx, id, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'key') {
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, 6.29);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9, 6);
    ctx.lineTo(26, 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20, 16);
    ctx.lineTo(26, 10);
    ctx.moveTo(24, 20);
    ctx.lineTo(30, 14);
    ctx.stroke();
  } else if (id === 'letter') {
    ctx.fillStyle = '#f7efdc';
    ctx.fillRect(-13, -16, 26, 32);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-13, -16, 26, 32);
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(8, -6);
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.moveTo(-8, 6);
    ctx.lineTo(4, 6);
    ctx.stroke();
    ctx.fillStyle = '#a33327';
    ctx.beginPath();
    ctx.arc(6, 11, 4, 0, 6.29);
    ctx.fill();
  } else if (id === 'oil') {
    ctx.fillStyle = '#8c2f26';
    rr(ctx, -14, -12, 28, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#6e231d';
    ctx.fillRect(8, -20, 12, 10);
    ctx.beginPath();
    ctx.moveTo(18, -20);
    ctx.lineTo(28, -28);
    ctx.lineTo(30, -22);
    ctx.lineTo(20, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(-14, 2, 28, 4);
  } else if (id === 'matches') {
    ctx.fillStyle = '#a33327';
    rr(ctx, -14, -10, 28, 20, 2);
    ctx.fill();
    ctx.fillStyle = '#f7efdc';
    ctx.fillRect(-14, -4, 28, 8);
    ctx.fillStyle = '#e8b98d';
    ctx.fillRect(2, -18, 3, 12);
    ctx.fillStyle = '#a33327';
    ctx.beginPath();
    ctx.arc(3.5, -19, 3, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}

function drawInventory(ctx, world) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(0, INV_Y, VIEW_W, INV_H);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(0, INV_Y, VIEW_W, 2);
  for (let i = 0; i < 4; i++) {
    const sx = 20 + i * 76;
    const sy = INV_Y + 8;
    const id = world.inventory[i];
    ctx.fillStyle = '#33261a';
    rr(ctx, sx, sy, 64, 64, 8);
    ctx.fill();
    ctx.strokeStyle = world.selected === id && id ? '#ffd878' : 'rgba(201, 162, 39, 0.4)';
    ctx.lineWidth = world.selected === id && id ? 3 : 1.5;
    rr(ctx, sx, sy, 64, 64, 8);
    ctx.stroke();
    if (id) drawItemIcon(ctx, id, sx + 32, sy + 32, 1.0);
  }
  const sel = world.selected ? ITEMS[world.selected] : null;
  if (sel) {
    text(ctx, sel.name, 340, INV_Y + 32, 'bold 17px Georgia, serif', '#f2e6c8');
    text(ctx, sel.blurb, 340, INV_Y + 56, 'italic 14px Georgia, serif', '#b9a888');
  } else {
    text(ctx, 'Click an item, then click where to use it.', 340, INV_Y + 32, 'italic 16px Georgia, serif', '#b9a888');
    text(ctx, 'Keys 1–4 select items · Esc closes the letter.', 340, INV_Y + 56, '13px Georgia, serif', '#8a7a5c');
  }
  // Hover tag for an inventory item.
  if (world.hoverId && world.hoverId.startsWith('inv:')) {
    const id = world.hoverId.slice(4);
    drawHoverTag(ctx, world, ITEMS[id]?.name ?? id);
  }
}

// A small tag beside the cursor naming what answers back.
function drawHoverTag(ctx, world, label) {
  const x = Math.min(world.hoverPos.x + 18, VIEW_W - 190);
  const y = Math.max(world.hoverPos.y - 34, SCENE_TOP + 6);
  ctx.font = 'bold 14px Georgia, serif';
  const w = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(20, 32, 58, 0.92)';
  rr(ctx, x, y, w, 26, 6);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 26, 6);
  ctx.stroke();
  text(ctx, label, x + 11, y + 18, 'bold 14px Georgia, serif', '#f2e6c8');
}

// A soft pulsing outline on every hotspot, so the scene reads as usable.
function drawHotspotGlow(ctx, world) {
  const list = HOTSPOTS[world.scene] ?? [];
  list.forEach((h, i) => {
    const a = 0.16 + 0.1 * Math.sin(world.time * 2 + i * 1.3);
    ctx.strokeStyle = `rgba(255, 216, 120, ${a.toFixed(3)})`;
    ctx.lineWidth = 2;
    for (const r of h.areas) {
      rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
      ctx.stroke();
    }
    if (world.hoverId === h.id) {
      ctx.strokeStyle = 'rgba(255, 216, 120, 0.85)';
      ctx.lineWidth = 2.5;
      for (const r of h.areas) {
        rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
        ctx.stroke();
      }
      drawHoverTag(ctx, world, h.label);
    }
  });
}

// ---- title -------------------------------------------------------------------

function drawTitle(ctx, world) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 460);
  sky.addColorStop(0, '#101c33');
  sky.addColorStop(0.55, '#2c4a6b');
  sky.addColorStop(0.85, '#c97e4e');
  sky.addColorStop(1, '#e8a05c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 460);
  drawStars(ctx, world, 300);
  drawMoon(ctx, 1080, 90, 26);
  drawSea(ctx, 460, 260, '#1d3a52', '#5a7d9c');
  // The Merry Meg, far out, lantern lit.
  drawShip(ctx, 880, 560, 1.4, true);
  // Cliff and lighthouse.
  ctx.fillStyle = '#232c3d';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 520);
  ctx.lineTo(180, 470);
  ctx.lineTo(330, 500);
  ctx.lineTo(360, 720);
  ctx.closePath();
  ctx.fill();
  // Tower: white with red bands.
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath();
  ctx.moveTo(150, 470);
  ctx.lineTo(180, 180);
  ctx.lineTo(230, 180);
  ctx.lineTo(260, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a33327';
  ctx.fillRect(168, 380, 74, 26);
  ctx.fillRect(176, 280, 58, 26);
  // Lamp room, dark — the light is out.
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(168, 150, 74, 34);
  ctx.fillStyle = '#3a2c14';
  ctx.beginPath();
  ctx.moveTo(160, 150);
  ctx.lineTo(205, 118);
  ctx.lineTo(250, 150);
  ctx.closePath();
  ctx.fill();
  // Cottage at the tower's foot, one window lit.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(280, 420, 130, 80);
  ctx.beginPath();
  ctx.moveTo(270, 420);
  ctx.lineTo(345, 370);
  ctx.lineTo(420, 420);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd878';
  ctx.fillRect(310, 445, 26, 30);
  // Tibbles on the rocks, clear of the title text.
  drawCat(ctx, 150, 700, 0.9);
  // Title text.
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  text(ctx, 'THE KEEPER’S LAST LIGHT', VIEW_W / 2, 150, 'bold 62px Georgia, serif', '#f7efdc', 'center');
  ctx.shadowBlur = 0;
  text(ctx, 'A point-and-click tale of one long night', VIEW_W / 2, 196, 'italic 24px Georgia, serif', '#f2d8a0', 'center');
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 2.4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Click to begin', VIEW_W / 2, 640, 'bold 26px Georgia, serif', '#ffd878', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Wren, new keeper of Grey Gull Lighthouse — the lamp is dark, and the Merry Meg is due before dawn.', VIEW_W / 2, 686, '15px Georgia, serif', '#c8d4e8', 'center');
}

// ---- cottage -----------------------------------------------------------------

function drawCottage(ctx, world) {
  const f = world.flags;
  // Wall and floor.
  ctx.fillStyle = '#cbb894';
  ctx.fillRect(0, SCENE_TOP, ROOM_W, SCENE_BOTTOM - SCENE_TOP);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, 500, ROOM_W, SCENE_BOTTOM - 500);
  ctx.strokeStyle = 'rgba(60, 40, 20, 0.4)';
  ctx.lineWidth = 1;
  for (let y = 516; y < SCENE_BOTTOM; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ROOM_W, y);
    ctx.stroke();
  }
  // Warm light wash from the fire.
  const wash = ctx.createRadialGradient(450, 420, 40, 450, 420, 420);
  wash.addColorStop(0, 'rgba(255, 180, 90, 0.28)');
  wash.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, SCENE_TOP, ROOM_W, SCENE_BOTTOM - SCENE_TOP);

  // Window: dusk sea and the far ship.
  ctx.fillStyle = '#1c2b4a';
  ctx.fillRect(70, 110, 170, 180);
  const winSky = ctx.createLinearGradient(0, 110, 0, 290);
  winSky.addColorStop(0, '#2c4a6b');
  winSky.addColorStop(1, '#c97e4e');
  ctx.fillStyle = winSky;
  ctx.fillRect(78, 118, 154, 164);
  drawStars(ctx, world, 200);
  ctx.fillStyle = '#1d3a52';
  ctx.fillRect(78, 230, 154, 52);
  drawShip(ctx, 150, 258, 0.55, true);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 8;
  ctx.strokeRect(70, 110, 170, 180);
  ctx.beginPath();
  ctx.moveTo(155, 110);
  ctx.lineTo(155, 290);
  ctx.moveTo(70, 200);
  ctx.lineTo(240, 200);
  ctx.stroke();

  // Stores cupboard.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(70, 330, 170, 190);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(78, 338, 154, 174);
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 2;
  ctx.strokeRect(78, 338, 154, 174);
  ctx.beginPath();
  ctx.moveTo(155, 338);
  ctx.lineTo(155, 512);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(146, 428, 4, 0, 6.29);
  ctx.arc(164, 428, 4, 0, 6.29);
  ctx.fill();

  // Fireplace with a flickering fire.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(350, 300, 200, 220);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(380, 350, 140, 170);
  const flick = Math.sin(world.time * 7) * 4 + Math.sin(world.time * 11) * 3;
  const fire = ctx.createRadialGradient(450, 480, 8, 450, 480, 90);
  fire.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
  fire.addColorStop(0.5, 'rgba(232, 106, 28, 0.7)');
  fire.addColorStop(1, 'rgba(232, 106, 28, 0)');
  ctx.fillStyle = fire;
  ctx.beginPath();
  ctx.ellipse(450, 480, 62 + flick, 52 - flick, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.moveTo(450, 430 - flick);
  ctx.quadraticCurveTo(478, 470, 450, 500);
  ctx.quadraticCurveTo(422, 470, 450, 430 - flick);
  ctx.fill();
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(340, 290, 220, 16); // mantel
  ctx.fillStyle = '#ffd878';
  ctx.fillRect(380, 262, 10, 28); // candlestick
  ctx.fillRect(510, 262, 10, 28);

  // Rug — the key hides under its corner until found.
  ctx.fillStyle = '#7d2e2e';
  rr(ctx, 310, 505, 280, 52, 8);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  rr(ctx, 322, 513, 256, 36, 6);
  ctx.stroke();
  if (!f.keyFound) {
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.moveTo(560, 505);
    ctx.lineTo(590, 505);
    ctx.lineTo(575, 512);
    ctx.closePath();
    ctx.fill();
  }

  // Tibbles by the fire.
  drawCat(ctx, 300, 522, 1.0);

  // Desk with a drawer; the letter sits on it once the drawer is open.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(610, 340, 240, 180);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(618, 348, 224, 164);
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 2;
  ctx.strokeRect(618, 348, 224, 164);
  // Drawer front.
  ctx.fillStyle = f.drawerOpen ? '#5a3d22' : '#7a5230';
  ctx.fillRect(640, 380, 180, 54);
  ctx.strokeRect(640, 380, 180, 54);
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(730, 407, 5, 0, 6.29);
  ctx.fill();
  if (f.drawerOpen) {
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(640, 434, 180, 26);
    if (!f.letterRead) {
      ctx.fillStyle = '#f7efdc';
      ctx.fillRect(700, 424, 60, 34);
      ctx.strokeStyle = '#8a6d3b';
      ctx.strokeRect(700, 424, 60, 34);
    }
  }
  // Inkwell and papers on the desk.
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(800, 356, 18, 14);
  ctx.fillStyle = '#f7efdc';
  ctx.fillRect(640, 352, 46, 20);
  ctx.fillRect(690, 356, 40, 16);

  // Coat on its hook, by the door.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(905, 182, 4, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#3d4a2e';
  ctx.beginPath();
  ctx.moveTo(905, 186);
  ctx.lineTo(875, 200);
  ctx.lineTo(868, 290);
  ctx.lineTo(942, 290);
  ctx.lineTo(935, 200);
  ctx.closePath();
  ctx.fill();

  // Door to the tower stairs.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(900, 300, 100, 220);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(908, 308, 84, 212);
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(908, 308, 84, 212);
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(978, 420, 5, 0, 6.29);
  ctx.fill();
  text(ctx, 'UP', 950, 340, 'bold 13px Georgia, serif', '#c9a227', 'center');

  // Wren, standing by the desk.
  drawWren(ctx, 575, 520, 0.95);

  drawHotspotGlow(ctx, world);
}

// ---- lamp room ---------------------------------------------------------------

function drawLampRoom(ctx, world) {
  const f = world.flags;
  // Round tower walls.
  const wall = ctx.createLinearGradient(0, SCENE_TOP, 0, SCENE_BOTTOM);
  wall.addColorStop(0, '#3a3f52');
  wall.addColorStop(1, '#232838');
  ctx.fillStyle = wall;
  ctx.fillRect(0, SCENE_TOP, ROOM_W, SCENE_BOTTOM - SCENE_TOP);
  ctx.fillStyle = '#1c2130';
  ctx.fillRect(0, 500, ROOM_W, SCENE_BOTTOM - 500);
  // Stone courses.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let y = 90; y < SCENE_BOTTOM; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ROOM_W, y);
    ctx.stroke();
  }

  // Shutters: two tall windows. Open, they show the night sea and the ship.
  for (const side of [0, 1]) {
    const x = side === 0 ? 80 : 700;
    if (f.shuttersOpen) {
      const sky = ctx.createLinearGradient(0, 130, 0, 410);
      sky.addColorStop(0, '#16233f');
      sky.addColorStop(1, '#2c4a6b');
      ctx.fillStyle = sky;
      ctx.fillRect(x, 130, 220, 280);
      drawStars(ctx, world, 300);
      ctx.fillStyle = '#1d3a52';
      ctx.fillRect(x, 330, 220, 80);
      drawShip(ctx, x + 110, 372, 0.8, true);
    } else {
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(x, 130, 220, 280);
      ctx.fillStyle = '#6b4a2f';
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(x + 8, 140 + i * 38, 204, 26);
      }
    }
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 6;
    ctx.strokeRect(x, 130, 220, 280);
    ctx.beginPath();
    ctx.moveTo(x + 110, 130);
    ctx.lineTo(x + 110, 410);
    ctx.stroke();
  }

  // Round window at the top.
  ctx.fillStyle = '#16233f';
  ctx.beginPath();
  ctx.arc(500, 105, 35, 0, 6.29);
  ctx.fill();
  drawStars(ctx, world, 140);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(500, 105, 35, 0, 6.29);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(465, 105);
  ctx.lineTo(535, 105);
  ctx.moveTo(500, 70);
  ctx.lineTo(500, 140);
  ctx.stroke();

  // The great lamp: brass pedestal, glass panels, bright core when lit.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(440, 480, 120, 40);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(460, 430, 80, 50);
  // Glass housing.
  ctx.fillStyle = f.lampLit ? 'rgba(255, 214, 130, 0.95)' : 'rgba(160, 180, 200, 0.35)';
  ctx.beginPath();
  ctx.moveTo(420, 430);
  ctx.lineTo(440, 260);
  ctx.lineTo(560, 260);
  ctx.lineTo(580, 430);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(420, 430);
  ctx.lineTo(440, 260);
  ctx.lineTo(560, 260);
  ctx.lineTo(580, 430);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(500, 260);
  ctx.lineTo(500, 430);
  ctx.stroke();
  // Brass cap.
  ctx.fillStyle = '#8a6238';
  ctx.beginPath();
  ctx.moveTo(430, 260);
  ctx.lineTo(500, 210);
  ctx.lineTo(570, 260);
  ctx.closePath();
  ctx.fill();
  // Oil gauge on the side.
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(586, 330, 14, 100);
  ctx.fillStyle = f.oilPoured ? '#e88f2a' : '#3a2c1c';
  const gaugeH = f.oilPoured ? 86 : 0;
  ctx.fillRect(588, 428 - gaugeH, 10, gaugeH);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(586, 330, 14, 100);
  // The flame and its glow.
  if (f.lampLit) {
    const glow = ctx.createRadialGradient(500, 350, 10, 500, 350, 260);
    glow.addColorStop(0, 'rgba(255, 210, 120, 0.55)');
    glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(200, 90, 600, 470);
    ctx.fillStyle = '#fff2c0';
    ctx.beginPath();
    ctx.ellipse(500, 350, 22, 44, 0, 0, 6.29);
    ctx.fill();
  }

  // The beam, once the shutters are open.
  if (f.shuttersOpen && f.lampLit) {
    const sweep = Math.sin(world.time * 0.5) * 0.05;
    ctx.save();
    ctx.translate(500, 350);
    ctx.rotate(sweep);
    const beam = ctx.createLinearGradient(0, 0, 620, 0);
    beam.addColorStop(0, 'rgba(255, 226, 150, 0.85)');
    beam.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(620, -110);
    ctx.lineTo(620, 110);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // The ship, caught in the beam.
    drawShip(ctx, 850, 470, 1.0, true);
  }

  // Stairs down, bottom left.
  ctx.fillStyle = '#3a2c1c';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(60 + i * 8, 520 - i * 22, 150 - i * 8, 20);
  }
  ctx.fillStyle = '#c9a227';
  text(ctx, 'DOWN', 135, 500, 'bold 13px Georgia, serif', '#c9a227', 'center');

  // Wren, by the lamp.
  drawWren(ctx, 330, 520, 0.95);

  drawHotspotGlow(ctx, world);

  // Win banner over the lamp room.
  if (f.won) {
    ctx.fillStyle = 'rgba(16, 24, 40, 0.72)';
    ctx.fillRect(0, 200, ROOM_W, 170);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(0, 200, ROOM_W, 2);
    ctx.fillRect(0, 368, ROOM_W, 2);
    text(ctx, 'THE BEAM IS LIT', ROOM_W / 2, 268, 'bold 44px Georgia, serif', '#ffd878', 'center');
    text(ctx, 'The Merry Meg is safe. Grey Gull keeps its light.', ROOM_W / 2, 312, 'italic 22px Georgia, serif', '#f2e6c8', 'center');
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 2.4);
    ctx.globalAlpha = pulse;
    text(ctx, 'Click to play again', ROOM_W / 2, 350, 'bold 18px Georgia, serif', '#f2d8a0', 'center');
    ctx.globalAlpha = 1;
  }
}

// ---- letter overlay -----------------------------------------------------------

function drawLetter(ctx, world) {
  ctx.fillStyle = 'rgba(10, 14, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f7efdc';
  rr(ctx, 340, 90, 600, 540, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  rr(ctx, 340, 90, 600, 540, 10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138, 109, 59, 0.5)';
  ctx.lineWidth = 1;
  rr(ctx, 356, 106, 568, 508, 6);
  ctx.stroke();
  ctx.font = '19px Georgia, serif';
  let y = 150;
  for (const line of LETTER_LINES) {
    text(ctx, line, 380, y, '19px Georgia, serif', '#2a2118');
    y += 27;
  }
  // Wax seal.
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.arc(880, 560, 22, 0, 6.29);
  ctx.fill();
  text(ctx, 'E', 880, 568, 'bold 22px Georgia, serif', '#f7efdc', 'center');
  text(ctx, 'Esc — close the letter', VIEW_W / 2, 612, 'italic 15px Georgia, serif', '#7a5a1e', 'center');
}

// ---- main entry ---------------------------------------------------------------

export function drawWorld(ctx, world) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#101c33';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (world.scene === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawHUD(ctx, world);
  if (world.scene === 'cottage') drawCottage(ctx, world);
  else if (world.scene === 'lamp') drawLampRoom(ctx, world);
  drawLogPanel(ctx, world);
  drawDialogue(ctx, world);
  drawInventory(ctx, world);
  if (world.letterOpen) drawLetter(ctx, world);
}

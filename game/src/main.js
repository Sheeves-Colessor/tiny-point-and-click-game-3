// The Keeper's Last Light — boot and game loop.
// Parses ?shot= and ?seed=, owns the animation frame, and wires pointer and
// keyboard input into the world. Everything the player sees is drawn by
// render.js from the world state in world.js.

import { VIEW_H, VIEW_W } from './config.js';
import {
  clickBlip,
  pickupChime,
  strikeSound,
  unlockAudio,
  winChime,
} from './audio.js';
import {
  handleKey,
  hotspotAt,
  inventorySlotAt,
  isWinClick,
  toCanvas,
  updateHover,
} from './input.js';
import { drawWorld } from './render.js';
import { applyShot } from './shots.js';
import {
  beginGame,
  clickHotspot,
  newWorld,
  restart,
  selectItem,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
const shot = params.get('shot');

const world = newWorld(seed);
if (shot) applyShot(world, shot);

// Sounds keyed to what just happened: a pickup chimes, a match strikes,
// the win arpeggiates. The world does not know about sound; this layer does.
function soundFor(before, after) {
  if (after.won && !before.won) {
    winChime();
    return;
  }
  if (after.lampLit && !before.lampLit) {
    strikeSound();
    return;
  }
  if (after.inventory > before.inventory) {
    pickupChime();
    return;
  }
  clickBlip();
}

function snapshotFlags(w) {
  return {
    won: w.flags.won,
    lampLit: w.flags.lampLit,
    inventory: w.inventory.length,
  };
}

canvas.addEventListener('pointermove', (e) => {
  updateHover(world, canvas, e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const before = snapshotFlags(world);
  if (world.letterOpen) {
    // A click anywhere closes the letter.
    world.letterOpen = false;
    clickBlip();
    return;
  }
  if (world.scene === 'title') {
    beginGame(world);
    clickBlip();
    return;
  }
  if (isWinClick(world)) {
    restart(world);
    clickBlip();
    return;
  }
  const p = toCanvas(canvas, e.clientX, e.clientY);
  const slot = inventorySlotAt(p.x, p.y);
  if (slot >= 0 && slot < world.inventory.length) {
    selectItem(world, world.inventory[slot]);
    clickBlip();
    return;
  }
  const h = hotspotAt(world, p.x, p.y);
  if (h) {
    clickHotspot(world, h.id);
    soundFor(before, snapshotFlags(world));
  }
});

window.addEventListener('keydown', (e) => {
  unlockAudio();
  const done = handleKey(world, e.key);
  if (done === 'begin') {
    beginGame(world);
    clickBlip();
  } else if (done && typeof done === 'object' && done.select) {
    selectItem(world, done.select);
    clickBlip();
  }
});

let last = performance.now();
function frame(now) {
  world.time = (now - last) / 1000 + world.time;
  last = now;
  drawWorld(ctx, world);
  if (!document.body.dataset.ready) document.body.dataset.ready = '1';
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For the automated play-test: the driver reads the world through this.
window.__game = { world };

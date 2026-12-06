// The Keeper's Last Light — input: mouse and keyboard.
// Translates pointer positions into canvas coordinates, hit-tests the current
// scene's hotspots and the inventory bar, and keeps the hover tag honest:
// the cursor is a pointer over anything that answers, and the tag names it.

import { HOTSPOTS, INV_H, INV_Y, VIEW_H, VIEW_W } from './config.js';

// The canvas is 1280x720 in its own coordinate space; CSS may scale it.
export function toCanvas(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * VIEW_W,
    y: ((clientY - r.top) / r.height) * VIEW_H,
  };
}

function inside(px, py, a) {
  return px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h;
}

// The hotspot id under a canvas point in the current scene, or null.
export function hotspotAt(world, x, y) {
  const list = HOTSPOTS[world.scene] ?? [];
  for (const h of list) {
    for (const a of h.areas) {
      if (inside(x, y, a)) return h;
    }
  }
  return null;
}

// Inventory slots: four 64px boxes starting at x=20, y=INV_Y+8.
export function inventorySlotAt(x, y) {
  if (y < INV_Y + 8 || y > INV_Y + 72) return -1;
  const at = Math.floor((x - 20) / 76);
  return at >= 0 && at < 4 ? at : -1;
}

export function inventorySlotRect(i) {
  return { x: 20 + i * 76, y: INV_Y + 8, w: 64, h: 64 };
}

// The win banner's "play again" is the whole canvas once the game is won.
export function isWinClick(world) {
  return world.scene === 'lamp' && world.flags.won;
}

// Track the pointer for hover: hotspot tag, cursor shape, inventory hover.
export function updateHover(world, canvas, clientX, clientY) {
  const p = toCanvas(canvas, clientX, clientY);
  world.hoverPos = p;
  if (world.scene === 'title' || world.letterOpen) {
    world.hoverId = null;
    canvas.style.cursor = world.scene === 'title' ? 'pointer' : 'default';
    return;
  }
  const slot = inventorySlotAt(p.x, p.y);
  if (slot >= 0 && slot < world.inventory.length) {
    world.hoverId = `inv:${world.inventory[slot]}`;
    canvas.style.cursor = 'pointer';
    return;
  }
  const h = hotspotAt(world, p.x, p.y);
  world.hoverId = h ? h.id : null;
  canvas.style.cursor = h ? 'pointer' : 'default';
}

// Keyboard: Esc closes the letter, 1-4 pick inventory items, Enter/Space
// begins on the title screen. Returns true when the key did something.
export function handleKey(world, key) {
  if (key === 'Escape' && world.letterOpen) {
    world.letterOpen = false;
    return true;
  }
  if (world.scene === 'title' && (key === 'Enter' || key === ' ')) {
    return 'begin';
  }
  if (key >= '1' && key <= '4') {
    const i = Number(key) - 1;
    if (i < world.inventory.length) return { select: world.inventory[i] };
  }
  return false;
}

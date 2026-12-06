// The Keeper's Last Light — game data: layout, items, dialogue, hotspots.
// Everything here is data. The puzzle logic lives in world.js, the drawing in
// render.js. Nothing in this file is copied from any other game.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Layout bands (all in canvas pixels).
export const HUD_H = 48; // top strip: objective + scene name
export const SCENE_TOP = 48; // scene area starts here
export const SCENE_BOTTOM = 560; // scene area ends here
export const ROOM_W = 1000; // the room itself; the log panel takes the rest
export const LOG_X = 1000; // keeper's log panel starts here
export const DIALOG_Y = 560; // dialogue box
export const DIALOG_H = 80;
export const INV_Y = 640; // inventory bar
export const INV_H = 80;

export const OBJECTIVE = 'Light the lamp before the Merry Meg arrives';

// ---- items ---------------------------------------------------------------

export const ITEMS = {
  key: {
    id: 'key',
    name: 'Brass key',
    blurb: 'Small, brass, still warm from the fire.',
  },
  letter: {
    id: 'letter',
    name: "Keeper's letter",
    blurb: "The old keeper's hand, faded but firm.",
  },
  oil: {
    id: 'oil',
    name: 'Oil can',
    blurb: 'Lamp oil, full and heavy.',
  },
  matches: {
    id: 'matches',
    name: 'Matches',
    blurb: 'A box of matches, dry as bone.',
  },
};

// The letter the old keeper left in the desk drawer. It is the hinge of the
// puzzle: it tells Wren where the oil and the matches are kept.
export const LETTER_LINES = [
  'Wren —',
  '',
  'If you are reading this, the lamp is dark and I am gone,',
  'and the Merry Meg is due before dawn. Do not fret. The',
  'work is simple, and the light remembers how.',
  '',
  'Oil waits in the stores cupboard, the tin with the red',
  'band. Matches sleep in the coat pocket, by the door.',
  'Fill the lamp first, then strike. Open the shutters',
  'last, or the light goes nowhere.',
  '',
  'Mind the cat. She knows the house better than you.',
  '',
  '— E., late keeper of Grey Gull',
];

// ---- the cat -------------------------------------------------------------

// Tibbles remembers what you have done: what she says depends on the flags.
export const CAT_LINES = {
  first: 'Mrrp. (Translation: the new keeper is late, as usual.)',
  afterKey: 'Tibbles pads to the rug and back, pointedly. She knew it was there all along.',
  afterLetter:
    'Mrrp. (The oil and the matches. The letter said where. Hurry, keeper.)',
  lampLit: 'Tibbles curls up by the stove, purring like a small engine. A job well done.',
  idle: 'Tibbles watches you with amber eyes, unimpressed and entirely in charge.',
};

// ---- wrong-item lines ----------------------------------------------------

export const WRONG_LINES = {
  key: 'That key fits one lock in this house, and this is not it.',
  letter: 'The letter is for reading, not for that.',
  oil: 'Oil? No — not there. It belongs in the lamp.',
  matches: 'Striking a match here would only waste it.',
  none: 'That does not work.',
};

// ---- hotspots ------------------------------------------------------------
// Each hotspot is one id, a label for the hover tag, and one or more rects.
// Rects are in canvas pixels; the scene area is x 0..1000, y 48..560.

export const HOTSPOTS = {
  cottage: [
    { id: 'window', label: 'Window', areas: [{ x: 70, y: 110, w: 170, h: 180 }] },
    { id: 'cupboard', label: 'Stores cupboard', areas: [{ x: 70, y: 330, w: 170, h: 190 }] },
    { id: 'fireplace', label: 'Fireplace', areas: [{ x: 350, y: 300, w: 200, h: 220 }] },
    { id: 'rug', label: 'Rug', areas: [{ x: 310, y: 505, w: 280, h: 52 }] },
    { id: 'cat', label: 'Tibbles the cat', areas: [{ x: 255, y: 445, w: 95, h: 80 }] },
    { id: 'desk', label: 'Desk', areas: [{ x: 610, y: 340, w: 240, h: 180 }] },
    { id: 'coat', label: 'Coat on its hook', areas: [{ x: 870, y: 180, w: 70, h: 110 }] },
    { id: 'door', label: 'Stairs to the lamp room', areas: [{ x: 900, y: 300, w: 100, h: 220 }] },
  ],
  lamp: [
    { id: 'lamp', label: 'The great lamp', areas: [{ x: 400, y: 180, w: 200, h: 340 }] },
    {
      id: 'shutters',
      label: 'Shutters',
      areas: [
        { x: 80, y: 130, w: 220, h: 280 },
        { x: 700, y: 130, w: 220, h: 280 },
      ],
    },
    { id: 'roundWindow', label: 'Round window', areas: [{ x: 460, y: 70, w: 80, h: 70 }] },
    { id: 'stairs', label: 'Stairs down', areas: [{ x: 60, y: 430, w: 160, h: 110 }] },
  ],
};

// ---- scene names for the HUD ----------------------------------------------

export const SCENE_NAMES = {
  title: 'Grey Gull Lighthouse — dusk',
  cottage: "The keeper's cottage",
  lamp: 'The lamp room',
};

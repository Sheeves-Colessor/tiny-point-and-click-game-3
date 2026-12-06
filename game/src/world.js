// The Keeper's Last Light — world state and puzzle logic.
// This file owns the game's state: the scene, the flags, the inventory, the
// log, and what happens when the player clicks a hotspot or uses an item.
// It draws nothing and touches no DOM; render.js reads this state.

import {
  CAT_LINES,
  ITEMS,
  OBJECTIVE,
  WRONG_LINES,
} from './config.js';

// A mulberry32 seeded RNG, so ?seed=1 stages every screenshot the same way.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newWorld(seed = 1) {
  return {
    seed,
    rng: makeRng(seed),
    scene: 'title',
    // Puzzle flags, in the order the chain runs.
    flags: {
      keyFound: false,
      drawerOpen: false,
      letterRead: false,
      oilTaken: false,
      matchesTaken: false,
      oilPoured: false,
      lampLit: false,
      shuttersOpen: false,
      won: false,
      catMet: false,
    },
    inventory: [], // item ids, in the order they were picked up
    selected: null, // the selected inventory item id, or null
    dialogue: { who: 'Wren', text: 'Grey Gull Lighthouse. My first night — and the lamp is dark.' },
    log: ['Arrived at Grey Gull'],
    letterOpen: false,
    hoverId: null,
    hoverPos: { x: 0, y: 0 },
    time: 0, // seconds since boot; drives the fire flicker and the beam sweep
  };
}

export function log(world, text) {
  world.log.push(text);
  if (world.log.length > 7) world.log.shift();
}

export function say(world, who, text) {
  world.dialogue = { who, text };
}

export function hasItem(world, id) {
  return world.inventory.includes(id);
}

export function give(world, id) {
  if (!hasItem(world, id)) world.inventory.push(id);
}

export function take(world, id) {
  const at = world.inventory.indexOf(id);
  if (at >= 0) world.inventory.splice(at, 1);
  if (world.selected === id) world.selected = null;
}

export function selectItem(world, id) {
  world.selected = world.selected === id ? null : id;
}

// The wrong-item line for whatever the player is holding, or a plain refusal.
function wrongUse(world) {
  if (world.selected) say(world, 'Wren', WRONG_LINES[world.selected] ?? WRONG_LINES.none);
  else say(world, 'Wren', WRONG_LINES.none);
}

// ---- cottage ---------------------------------------------------------------

function clickCottage(world, id) {
  const f = world.flags;
  switch (id) {
    case 'rug': {
      if (!f.keyFound) {
        f.keyFound = true;
        give(world, 'key');
        log(world, 'Found the brass key');
        say(world, 'Wren', 'Something glints under the rug — a brass key!');
      } else {
        say(world, 'Wren', 'Just a rug now. The key was under it.');
      }
      break;
    }
    case 'cat': {
      if (!f.catMet) {
        f.catMet = true;
        say(world, 'Tibbles', CAT_LINES.first);
      } else if (f.lampLit) {
        say(world, 'Tibbles', CAT_LINES.lampLit);
      } else if (f.letterRead) {
        say(world, 'Tibbles', CAT_LINES.afterLetter);
      } else if (f.keyFound) {
        say(world, 'Tibbles', CAT_LINES.afterKey);
      } else {
        say(world, 'Tibbles', CAT_LINES.idle);
      }
      break;
    }
    case 'desk': {
      if (!f.drawerOpen) {
        if (world.selected === 'key') {
          f.drawerOpen = true;
          give(world, 'letter');
          log(world, 'Unlocked the desk');
          say(world, 'Wren', 'The drawer clicks open. Inside — a letter, in the old keeper’s hand.');
        } else if (world.selected) {
          wrongUse(world);
        } else {
          say(world, 'Wren', 'Locked. The drawer needs a key — a small brass one, I’d guess.');
        }
      } else if (!f.letterRead) {
        f.letterRead = true;
        world.letterOpen = true;
        log(world, 'Read the keeper’s letter');
        say(world, 'Wren', '“Oil in the stores cupboard. Matches in the coat pocket.” So that’s where they are.');
      } else {
        say(world, 'Wren', 'The drawer is empty now, save for dust and one bent nail.');
      }
      break;
    }
    case 'cupboard': {
      if (!f.letterRead) {
        say(world, 'Wren', 'The stores cupboard. Everything is labelled in the old keeper’s hand — I’d need his letter to know which tin is lamp oil.');
      } else if (!f.oilTaken) {
        f.oilTaken = true;
        give(world, 'oil');
        log(world, 'Took the oil can');
        say(world, 'Wren', 'There — the oil can, the tin with the red band. Full and heavy.');
      } else {
        say(world, 'Wren', 'Empty tins and twine. Nothing more I need.');
      }
      break;
    }
    case 'coat': {
      if (!f.letterRead) {
        say(world, 'Wren', 'The old keeper’s coat. Its pockets are deep — but which one holds anything?');
      } else if (!f.matchesTaken) {
        f.matchesTaken = true;
        give(world, 'matches');
        log(world, 'Took the matches');
        say(world, 'Wren', 'Matches, in the coat pocket, just as the letter said.');
      } else {
        say(world, 'Wren', 'Just a coat now, smelling faintly of rain and pipe smoke.');
      }
      break;
    }
    case 'door': {
      if (f.oilTaken && f.matchesTaken) {
        world.scene = 'lamp';
        log(world, 'Climbed to the lamp room');
        say(world, 'Wren', 'Up the winding stair, oil can in one hand, matches in the other.');
      } else if (f.oilTaken) {
        say(world, 'Wren', 'I have the oil. The matches are still down here somewhere.');
      } else if (f.matchesTaken) {
        say(world, 'Wren', 'I have the matches. The lamp needs oil too — and I haven’t found it yet.');
      } else {
        say(world, 'Wren', 'The stairs climb to the lamp room. But the lamp needs oil and a flame first.');
      }
      break;
    }
    case 'window': {
      say(world, 'Wren', 'The sea is black glass. Somewhere out there, the Merry Meg is coming.');
      break;
    }
    case 'fireplace': {
      say(world, 'Wren', 'The fire is banked low. It will keep till morning.');
      break;
    }
    default:
      break;
  }
}

// ---- lamp room ---------------------------------------------------------------

function clickLampRoom(world, id) {
  const f = world.flags;
  switch (id) {
    case 'lamp': {
      if (world.selected === 'oil' && !f.oilPoured) {
        f.oilPoured = true;
        take(world, 'oil');
        log(world, 'Poured the oil');
        say(world, 'Wren', 'Oil glugs into the reservoir. The wick drinks it up.');
      } else if (world.selected === 'matches' && f.oilPoured && !f.lampLit) {
        f.lampLit = true;
        log(world, 'The lamp is lit');
        say(world, 'Wren', 'The match flares — and the lamp catches, gold and warm.');
      } else if (world.selected === 'matches' && !f.oilPoured) {
        say(world, 'Wren', 'The lamp is dry. Oil first, then flame.');
      } else if (world.selected === 'oil' && f.oilPoured) {
        say(world, 'Wren', 'The reservoir is full already.');
      } else if (world.selected) {
        wrongUse(world);
      } else if (!f.oilPoured) {
        say(world, 'Wren', 'The great lamp, cold and dry. It needs oil, then a flame.');
      } else if (!f.lampLit) {
        say(world, 'Wren', 'The reservoir is full. Now a flame — the matches.');
      } else {
        say(world, 'Wren', 'The lamp burns bright and steady.');
      }
      break;
    }
    case 'shutters': {
      if (!f.lampLit) {
        say(world, 'Wren', 'The shutters are closed tight. Open them once the lamp burns, or the light goes nowhere.');
      } else if (!f.shuttersOpen) {
        f.shuttersOpen = true;
        f.won = true;
        log(world, 'Shutters open — the beam shines!');
        say(world, 'Wren', 'The beam sweeps out over the black sea — and there she is. The Merry Meg, safe.');
      } else {
        say(world, 'Wren', 'The beam turns, steady and bright.');
      }
      break;
    }
    case 'stairs': {
      if (!f.won) {
        world.scene = 'cottage';
        say(world, 'Wren', 'Back down to the cottage.');
      }
      break;
    }
    case 'roundWindow': {
      say(world, 'Wren', 'Stars, cold and far. The sea below is waiting for the light.');
      break;
    }
    default:
      break;
  }
}

// ---- entry points ---------------------------------------------------------------

// One click on a hotspot in the current scene.
export function clickHotspot(world, id) {
  if (world.letterOpen) return;
  if (world.scene === 'cottage') clickCottage(world, id);
  else if (world.scene === 'lamp') clickLampRoom(world, id);
}

export function beginGame(world) {
  world.scene = 'cottage';
  say(world, 'Wren', 'First night at Grey Gull. The lamp is dark, and the Merry Meg is due before dawn.');
}

export function restart(world) {
  const fresh = newWorld(world.seed);
  // Keep the same object identity so the renderer keeps working.
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

export function objectiveText() {
  return OBJECTIVE;
}

export { ITEMS };

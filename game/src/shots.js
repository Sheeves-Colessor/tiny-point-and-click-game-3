// The Keeper's Last Light — staged screenshot states.
// ?shot=title|cottage|letter|lamp&seed=1 puts the game into a fixed,
// deterministic state so each screenshot is a real render of the game's own
// code, staged the same way every time. Nothing here is shown to the player
// during normal play.

import { give, say } from './world.js';

function stageCottage(world) {
  world.scene = 'cottage';
  world.flags.keyFound = true;
  world.flags.drawerOpen = true;
  world.flags.letterRead = true;
  give(world, 'key');
  give(world, 'letter');
  world.log = [
    'Arrived at Grey Gull',
    'Found the brass key',
    'Unlocked the desk',
    'Read the keeper’s letter',
  ];
  say(
    world,
    'Tibbles',
    'Mrrp. (The oil and the matches. The letter said where. Hurry, keeper.)',
  );
}

export function applyShot(world, name) {
  if (name === 'title') {
    world.scene = 'title';
    return true;
  }
  if (name === 'cottage') {
    stageCottage(world);
    return true;
  }
  if (name === 'letter') {
    stageCottage(world);
    world.letterOpen = true;
    return true;
  }
  if (name === 'lamp') {
    world.scene = 'lamp';
    world.flags.keyFound = true;
    world.flags.drawerOpen = true;
    world.flags.letterRead = true;
    world.flags.oilTaken = true;
    world.flags.matchesTaken = true;
    world.flags.oilPoured = true;
    world.flags.lampLit = true;
    world.flags.shuttersOpen = true;
    world.flags.won = true;
    give(world, 'key');
    give(world, 'letter');
    give(world, 'matches');
    world.log = [
      'Unlocked the desk',
      'Read the keeper’s letter',
      'Took the oil can',
      'Took the matches',
      'Poured the oil',
      'The lamp is lit',
      'Shutters open — the beam shines!',
    ];
    say(world, 'Wren', 'The beam sweeps out over the black sea — and there she is. The Merry Meg, safe.');
    return true;
  }
  return false;
}

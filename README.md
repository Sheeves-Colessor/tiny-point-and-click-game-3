# The Keeper's Last Light

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Sheeves-Colessor/tiny-point-and-click-game-3/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Sheeves-Colessor/tiny-point-and-click-game-3/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A point-and-click adventure for the make.fun bounty
[best-point-and-click-game-20261206-2000](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

You are Wren, the new keeper of Grey Gull Lighthouse, on your first night.
The ship *Merry Meg* is due before dawn — and the lamp is dark. Find the
brass key, read the old keeper's letter, gather oil and matches, and light
the beam before she arrives. Tibbles the cat is watching, and she remembers
everything you do.

Play it: serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and click. No network requests, no libraries — plain
Canvas 2D, drawn with code.

- `game/` — the playable game (open `game/index.html`)
- `screenshots/` — renders of the game in a browser
- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

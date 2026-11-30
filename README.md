# Bajak Laut Nusantara

![competition](https://make.fun/badge/best-pirate-game-20261130-1000.svg)
![rank](https://make.fun/badge/best-pirate-game-20261130-1000/blue-tama/bajak-laut-nusantara/rank.svg)
![reward](https://make.fun/badge/best-pirate-game-20261130-1000/blue-tama/bajak-laut-nusantara/reward.svg)

A 2D top-down pirate sailing game for the [best pirate game bounty](https://make.fun/bounty/best-pirate-game-20261130-1000).
You captain the red-sailed ship *Kapal Merah* across a charted Nusantara sea:
read the wind, work your sails, broadside enemy ships on the horizon,
trade cargo at island ports, and dig up the buried treasure marked X.

## How to play

Serve `game/` with any static server (or run `node serve.ts`) and open
`game/index.html` in desktop Chrome. No network requests: every file the game
needs lives under `game/`, and all sounds are synthesized with WebAudio.

- **Sail:** Arrow keys / WASD to steer. `W` / `Up` raises sail (faster),
  `S` / `Down` lowers sail (slower, tighter turns). Sailing with the wind is
  fast; sailing into the wind is slow — watch the compass rose.
- **Cannons:** `Q` fires the port broadside, `E` fires starboard. The amber
  wedge drawn on the water is the firing arc: range and spread. Cannonballs
  splash, smoke, and sink what they hit.
- **Enemies:** black-sailed ships appear on the horizon, close in, and fire
  back. Sink one for gold and cargo.
- **Ports:** sail close to an island and press `D` to dock. Buy and sell rum,
  spice and silk, repair the hull, recruit crew, and buy more cannons.
  A full hold slows the ship; every cannon needs crew to fire at full rate.
- **Treasure:** follow the X on the chart. Sail over it and press `F` to dig.
  Digging up the treasure wins the game — your score is gold plus treasure.
- **Lose:** hull reaches 0 and the ship goes down. `R` starts a new voyage.
- `M` mutes the synthesized sounds, `P` pauses.

## The sea

Animated swell, depth shading around the islands, foam at the shores, a
chart grid, and a compass rose drawn on the water. The palette is original:
deep teal sea, parchment UI, red sails for your ship, black sails for the
enemy — no art, names, music or levels copied from any commercial game.

## Files

- `game/index.html` — the page; `game/src/main.js` — game loop and states.
- `game/src/sea.js` — waves, swell, depth shading, chart lines.
- `game/src/ship.js` — player ship, sailing physics, wind.
- `game/src/enemy.js` — enemy ships and their AI.
- `game/src/cannon.js` — firing arcs, cannonballs, splash, smoke.
- `game/src/cargo.js` — crew, gold and cargo economy.
- `game/src/islands.js` — islands, ports, trading, treasure.
- `game/src/hud.js` — crew/cargo panel, compass, minimap chart.
- `game/src/audio.js` — WebAudio synthesized sounds.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — drawing helpers: ships, sails, wakes.
- `game/src/world.js` — world layout, wind, seeded random.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `serve.ts` — tiny static server for local play-testing.

## Screenshots

Real renders of the game's own code in headless Chromium:
`1-cover.jpg` (battle: ship under sail, cannon arc, enemy sail, panel),
`2-sail.jpg` (open-sea sailing), `3-port.jpg` (docked, trading),
`4-treasure.jpg` (the X and the dig).

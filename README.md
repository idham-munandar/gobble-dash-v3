[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/idham-munandar/gobble-dash-v3/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/idham-munandar/gobble-dash-v3/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Gobble Dash — Golden Hour Getaway

A turkey escape game for the [make.fun turkey-run bounty](https://make.fun/bounty/turkey-run-game-01).
Farmer Brown has the oven lit and Plucky the turkey's name on the menu. The Forest Gate
stands 1,500 m away across the harvest farm, the apple orchard and the forest edge —
and the farmer is *right behind him*, net in hand, the whole way.

## The run

- **Jump** (SPACE / ↑ / W, or click) the hay bales, split-rail fences and the flaming
  oven that escaped the farmhouse kitchen; a short press hops, a long press soars, and
  ducking mid-air fast-falls you back to earth.
- **Duck** (↓ / S) under the carving knives spinning through the air and the low
  orchard branches — clean passes score near-miss bonuses.
- **Golden corn** is worth 25 points and buys breathing room: every cob pushes the
  farmer back. Stumble and he surges forward; lose all three feathers, or let the net
  touch you, and dinner is served.
- Three stages, one sunset: Harvest Farm → Apple Orchard → Forest Edge, the light
  dropping and the hunting gap closing stage by stage, until the Forest Gate.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): it verifies the
  package against the scorer's caps, copies `game/` and `screenshots/` to the output
  and writes `dossier.json` with the vendored library.
- `game/` — the playable game, plain static files, no build step and no network:
  `index.html` plus ES modules under `game/src/`, one job each — `world.js` (the
  simulation), `sprites.js` (the characters and props), `scenery.js` (the layered
  autumn world), `render.js` (frame and HUD), `screens.js` (title and end screens),
  `audio.js` (synthesized sound), `input.js`, `random.js`, `config.js`, and
  `shots.js` (the autopilot behind the screenshot scenes).
- `screenshots/` — real renders of the game in a browser: title, two runs, the gate.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

## Play it locally

```sh
node serve.ts            # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

## License

MIT — see `LICENSE`.

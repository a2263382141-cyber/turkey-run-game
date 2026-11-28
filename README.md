# turkey-run-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/a2263382141-cyber/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/a2263382141-cyber/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Tom's Great Escape** — an original offline turkey-escape game for make.fun's "Make the best turkey escape game" bounty ($250 in USDC). Thanksgiving is coming, Farmer Bram has the oven on and the cleaver sharpened, and Tom the turkey has 1,000 metres to run — through the farmyard, the barn and the kitchen — to reach the woods. Jump, double-jump and slide past fences, hay bales, pumpkins, pitchforks, ovens and falling cleavers; grab corn for points and toss it behind you to make the farmer stop and peck. Three lives, a farmer who gains on every stumble, and two endings: caught, or escaped.

## Run it

```sh
node serve.ts
# open http://localhost:8080 — no build step, no network, just static files
```

Or open `game/index.html` from any static server. Controls: **Space / click** jump (twice for a double jump), **↓** slide, **X** toss corn at the farmer, **P** pause, **M** mute. All art is drawn in canvas code and all sound is synthesised with the Web Audio API — the game loads nothing from the network.

## How it is built

- `game/index.html` + `game/style.css` — the page and its autumn chrome
- `game/src/config.js` — tuning and the three stages (farmyard → barn → kitchen)
- `game/src/game.js` — states, physics, HUD, title / caught / escaped screens
- `game/src/world.js` — obstacle and corn spawning, cleaver ambushes, collisions
- `game/src/farmer.js` — Farmer Bram's chase: the gap that decides caught or free
- `game/src/art.js` — every picture, drawn in canvas paths (Tom, Bram, the oven, the cleaver…)
- `game/src/audio.js` — synthesised gobbles, pickups, alarms and a music loop
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=title|play|kitchen|caught|escaped`)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

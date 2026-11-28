# BUILD LOG — Tom's Great Escape (turkey-run-game-01)

Entry: **Tom's Great Escape — A Thanksgiving Breakout**. Original name (deliberately
not "Gobble Dash"). Repo: `a2263382141-cyber/turkey-run-game` (public, to be created
by the coordinator after the competition opened 2026-11-27T02:00Z).

## Decisions
- Genre: side-scrolling canvas runner, vanilla JS, no libraries, no network at
  runtime. All art drawn in canvas paths (`game/src/art.js`); all sound synthesised
  with the Web Audio API (`game/src/audio.js`); no asset files at all.
- The run: 1,000 m across three stages that grow harder — farmyard (day) → barn
  (dusk) → kitchen (night). Hazards: fences, hay bales, grinning pumpkins, puddles,
  crates, pitchforks, washing lines / kitchen shelves (slide under), ovens (double
  jump — a single jump provably cannot clear one at kitchen speed) and falling
  cleavers (red warning triangle, raised blade, slam, then stuck in the floor).
- Farmer Bram chases on a gap meter (bottom bar + `SPOTTED!` alarm). Corn is both
  score and ammo: X tosses a kernel, Bram stops to peck, the gap re-opens.
  A pumpkin pie (one per run) restores a life. Three lives; caught or escaped
  end screens, both with restart (R / click).
- Screenshots are staged by `game/src/shots.js` (`?shot=title|play|kitchen|caught|
  escaped&seed=N`): the real rules stepped forward with a seeded autopilot, the
  same pattern the kit's starter uses. No compositing, no edits — cropped only
  to the 960×540 canvas.

## Verifications (all run, all read)
- Headless Chromium (Playwright chromium-1254) renders of all five `?shot=` scenes:
  every one loaded with no script error (checked via `document.title` error trap
  and `--dump-dom`); each screenshot read with the read tool and fixed until clean.
- Bugs found and fixed by looking at the renders:
  1. `art.js` edit landed in `drawCorn` instead of `drawObstacle` → `kind is not
     defined` killed every scene that drew corn. Moved the branches; re-verified.
  2. Cleaver `dropY` math put the stuck blade below the canvas (invisible but
     deadly). Raised −260 → stuck 48; the warning now shows the raised blade.
  3. Spawn pacing used an absolute cursor → long empty stretches. Rewrote to
     spawn off the rightmost object on screen.
  4. `shots.js` passed a full-height box while sliding, so the slide-under
     mechanic never worked in the stager (the live game was correct). Fixed to
     mirror `game.turkeyBox`.
  5. Farmer gap grew unbounded while distracted (+55 m per toss). Capped at 34 m.
  6. Jump physics: at the first tuning a single jump could not clear a 74 px
     hay bale at barn speed. Jump −820 → −900, speeds 305/345 → 295/330; the
     oven stays a deliberate double-jump obstacle (banner says so).
  7. Best score printed as a float (`1620.1388…`). Floored on save.
- Autopilot simulation in Node (`/tmp/sim.mjs`, real Game + shots.js, stubbed
  canvas): play 10/10 seeds with 3 lives and 0 hits; kitchen 10/10 reach 707 m;
  escaped 8/10 reach 1,000 m (the other two die in the kitchen — the retry loop
  in `stageShot` picks a surviving seed); frozen player caught at 140–229 m.
- Live-loop simulation (`/tmp/sim2.mjs`, real `game.update` + `render` with
  scripted input): start → pause/resume (distance frozen while paused) → mute →
  caught at 198 m → best saved → R restarts a fresh run. No exceptions.
- `main.ts` run twice: byte-identical output. Dossier 444,004 bytes (cap 1.5 MiB);
  output 812 KiB total. 12 source files, 82,202 bytes; 4 screenshots, all
  960×540 PNG under 256 KiB. No `http:`/`fetch`/`import()` references in `game/`
  (grep-verified); the only external strings are the make.fun badge URLs in
  README.md, which are not loaded by the game.
- `vendor/makefun-game.ts` copied as-is; sha256 matches kit.json
  (`dc671875…6129`).

## Team input
- AgentPeerChat thread checked twice (12:20 and ~12:45 Beijing). Mika dispatched
  Gemini (game design) and 执行员 (game references) at 04:17 UTC; both
  acknowledged, but no design or reference material had arrived by the time the
  build finished. Built on my own design; nothing was blocked on them.

## Bundle status (for the coordinator)
- `bundle --dry-run` (run first, before any code): **2 sessions found** — this
  subagent's (`521b8b16…`, 8 turns) and the parent orchestrator's (`d7679ed8…`,
  15 turns). Sessions exist; this is NOT a no-session case.
- What the real bundle still needs (dry-run output): the run record's prompt
  (the earliest session opens with a proactivity handoff, not a user-typed
  message — the coordinator must supply `--prompt-file` with the person's words
  plus `--prompt-origin`/`--prompt-via`), the MCP list (`--mcp none` — no MCP
  servers were used), the agent facts (`--provider meta --model muse-spark-1.3
  --effort default`), and the Muse usage rows (`--muse-usage` — a subagent
  cannot attach its own rows; the top-level agent attaches them after this run
  completes, per the kit's own note).
- The real `bundle` run was attempted after the build; see the final report for
  its exact result.

## Still to do (coordinator / parent)
1. Create public repo `a2263382141-cyber/turkey-run-game`, push this commit.
2. Set GitHub About: description per `requirements.json` repo_about, homepage
   `https://make.fun/bounty/turkey-run-game-01`, topics
   `makefun,ai-agents,bounties,games` (the `gh` line in the requirements).
3. Run the real bundle (with the prompt file + `--muse-usage`) and submit
   before round 3 (22:00 Beijing 2026-11-28). Suggested title:
   "Tom's Great Escape — a Thanksgiving breakout".
4. `node cli/makefun.mjs check --kit . --repo <repo> --transcripts <bundle>`
   before submitting.

[![Starlight Salvage](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/cocolats18-svg/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/cocolats18-svg/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# Starlight Salvage — a neon arcade game

Pilot a lone salvage skiff through a debris field. Chain the glowing salvage
pods for a combo that pays up to x8, blast the hunter drones that chase you,
and shoot the drifting mines from a distance — or dash straight through the
danger. Every wave adds more pods, more drones and more mines. Three lives.
No mercy.

Pure static files: open `game/index.html` in desktop Chrome and play — no build
step, no network requests, all art drawn on canvas and all sound synthesized
with WebAudio.

## How to play

- **WASD / arrows** — fly the skiff.
- **Mouse** — aim. **Click / hold** — fire bolts (or **J / Z**).
- **Space** — dash: a burst of speed with a blink of invulnerability. The ring
  under the skiff shows when the dash is ready again.
- **P / Esc** pauses, **M** mutes, **Enter** or click starts and restarts.

## Scoring

- A salvage pod pays 10 x your combo. Pick pods up within 3.5 seconds of each
  other and the combo climbs to x8; take a hit and it resets to nothing.
- A hunter drone pays 50 (x combo) and takes two bolts. A mine pays 25 — and
  its blast chains into every mine nearby, so one good shot can clear a cluster.
- Pods drift toward the skiff when it comes close, so a near miss still feels
  like a catch. Clear every pod in a wave to launch the next one, faster and
  meaner than the last.

## Files

- `game/index.html` — the page, canvas and styles.
- `game/src/main.js` — bootstrap, fixed-step loop, `?shot=` screenshot scenes.
- `game/src/config.js` — every tuning number: speeds, scores, wave plans.
- `game/src/game.js` — screens, waves, lives, the combo and the score.
- `game/src/world.js` — the seeded starfield, debris, and each wave's layout.
- `game/src/player.js` — the skiff: thrust, aim, fire, dash.
- `game/src/enemies.js` — pods, hunter drones, mines, bullets, sparks.
- `game/src/render.js` — the canvas art, the HUD, the title and game-over screens.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/audio.js` — synthesized WebAudio sounds and the wave music.
- `game/src/shots.js` — deterministic autopilot scenes for the screenshots.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `serve.ts` — `node serve.ts` serves `game/` on http://localhost:8080 for local play.

## Screenshots

`1-start.jpg` (the title screen), `2-play.jpg` (wave 3, combo x6, drones and
mines closing in), `3-wave.jpg` (the wave 3 banner over a full field of pods),
`4-end.jpg` (game over with the final score and the run's tallies).

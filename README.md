# HARBOUR DERBY — 2 teams × 5 players, 3 formations, 6 skills, 4 modes, DERBY HEAT momentum

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/chnasa/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/chnasa/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node 22](https://img.shields.io/badge/Node-22-green.svg)](https://nodejs.org/)

**Street football on the harbour, in bright daylight.** The Dockers meet the
Sailors on a pitch between the cranes and the containers: dribble, pass,
shoot and tackle, and build **DERBY HEAT** — the momentum meter both teams
fight over. Passes in a chain, clean tackles and big saves heat your team up;
conceding and losing the ball cool it down. A hot team sprints 8% faster and
shoots steadier, and the crowd gets louder.

Entry for the make.fun bounty **Make the best soccer game**
($100, 50 paid places, 7 Dec – 8 Dec 2026).

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). No network, no build step, keyboard + mouse.

- **WASD / arrows** — dribble (move with the ball)
- **X** — pass to a team-mate
- **C** — shoot (hold A/D while shooting to bend a curve shot)
- **V** — tackle (clean tackles win the ball and add HEAT; late ones foul)
- **SHIFT** — sprint (burns stamina)
- **P** — pause · **ENTER** — confirm / start

**How to win:** score more than the other side before 90:00. A full match
runs 90 game-minutes in about 3 real minutes. Level at full-time? Penalties
decide it. The match ends with a full-time ledger: score, shots, possession,
player of the match and a star rating.

## What is in the game

- **2 teams × 5 named players** (4 outfield + 1 keeper), each with speed /
  shooting / passing / stamina stats: Kitto Hale (90 SHO), Owen Gale (92 SHO),
  Pip Anchor (84 PAS), Rafi Knot (86 PAS) and six more harbour folk.
- **3 formations** — 2-2 Balanced, 1-2-1 Diamond, 3-1 Press — each with its
  own AI shape.
- **6 skills** — dribble, pass, shoot, tackle, sprint, curve shot.
- **4 modes** — Quick Match, Harbour Cup (quarter-final → semi-final →
  final), Penalty Shootout (5 kicks each), Free-Kick Training (10 kicks at
  glowing targets).
- **DERBY HEAT** — momentum 0–100 per team, shown as a meter + number in the
  HUD and in every screenshot.
- **Wind** — a light breeze (shown as a number + arrow in the HUD) that bends
  flying balls.
- **A match that ends** — 90:00 clock, half-time, full-time ledger, penalties
  on a draw. The keeper AI reads shots and dives; a save is a real event that
  adds HEAT.
- **Sound** — every effect is synthesised WebAudio (kick, pass, whistle,
  crowd swell). No audio files, no network, no dependencies.

## Files

- `game/` — the game, plain static files: `index.html` + `src/` (one job per
  file: `config`, `random`, `input`, `world`, `render`, `audio`, `shots`,
  `main`). Canvas 2D, zero dependencies.
- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json` with the kit's
  `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders of the game's own code (start, play, goal,
  full-time ledger), 1280×720, captured twice byte-identical.
- `shots.json` — the four staged shots and their seeds.
- `serve.ts` — a tiny static server for local play.

## Run the checks

```sh
node serve.ts            # play at http://localhost:8080
node capture.mjs         # 4 screenshots, 2 passes each, byte-identical
node playtest.mjs        # bot plays a full match, 0 errors, 0 network
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # dossier
node check-gates.mjs out .   # local 16-gate check
```

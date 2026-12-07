# Harbor Cup — Best Soccer Game

[![Harbor Cup](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/TBS0011/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/TBS0011/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A 6v6 arcade soccer game for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): Harbor Tide vs Solar FC, three-minute matches on an accelerated clock, played entirely in the browser. No build step, no dependencies, no network — just open it and play.

## How it plays

- **Real match flow** — kick-off, play, goal celebrations, full time, restart with `R`.
- **Momentum** — passes, shots and goals build a team's form, shown as live bars in the HUD; a team on a roll runs up to 6% faster, so a good spell snowballs and a goal swings the game.
- **Goalkeepers that dive** — when a shot is flying at goal the keeper moves to where the ball will cross the line instead of standing on his spot.
- **Fair kick-offs** — after a kick-off the defending side holds its shape for a beat, so the team with the ball can actually build a move instead of losing it instantly.
- **Forwards make runs** — when their team carries the ball into the attacking half, forwards run beyond the last defender; a second presser only commits in the defensive third.
- **Sound, synthesised live** — whistles, kicks, tackles, crowd noise and a swell on every shot, all made with Web Audio. No audio files.
- **Deterministic** — the same seed always plays the same match, which is how the screenshots were produced.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Shift | Sprint |
| Space | Pass |
| J | Shoot |
| K | Press / tackle |
| Q / E | Switch player |
| P | Pause |
| H | Help |
| R | Restart |

## Run it locally

```sh
node serve.ts            # http://localhost:8080
```

## Build the submission dossier

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts`. Running it twice produces byte-identical output.

## Layout

- `game/` — the offline game (vanilla JS + canvas, `index.html` + `src/`)
- `screenshots/` — four real browser screenshots from a playtest run
- `main.ts` — hand-in program, writes `dossier.json`
- `serve.ts` — local static server for development
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged

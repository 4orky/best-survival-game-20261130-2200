# Cinderwild — a survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/4orky/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/4orky/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original survival game built for the [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty on make.fun.

You are Wren, the last keeper of Cinderwild, a pine valley that forgets no one.
Gather wood, stone, berries and fiber by day. Craft a campfire, a torch, a
wooden spear, snares and a shelter — then hold the light when the wolves come
out at night. Eat to keep hunger from eating your health. Raw meat cooks
itself beside a lit campfire; a snare may catch you tomorrow's dinner.
Survive as many days as you can.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server, e.g. `node serve.ts` → http://localhost:8080). No network requests,
no build step — the game is plain static files.

| Input | Does |
| --- | --- |
| WASD / arrows | Move |
| Click | Chop, pick, mine — or strike a wolf |
| E | Eat a berry (+16 hunger) |
| Q | Eat cooked meat (+42 hunger) |
| 1 | Craft a campfire (5 wood + 3 stone) — its light holds wolves back |
| 2 | Craft a torch (2 wood + 1 fiber) — light that follows you |
| 3 | Craft a wooden spear (3 wood + 1 stone) — hit harder |
| 4 | Set a snare trap (1 wood + 2 fiber) — it may catch a wolf |
| 5 | Raise a shelter (8 wood + 4 fiber) — rest near it to heal |
| P | Pause · M | Mute |

A day lasts 150 seconds: 95 of daylight, then the night and its wolves.
Hunger drains steadily; at zero hunger your health drains instead.

## Screenshots

Real renders of the game's own code, staged by `game/src/shots.js` from a
fresh world through the same rules a player uses:

1. `1-cover.png` — golden dusk, camp built, wolves closing in at the firelight's edge
2. `2-day.png` — morning of day 2, chopping a pine by the camp
3. `3-night.png` — deep night, a wolf in the snare and two more circling the light
4. `4-dawn.png` — dawn of day 3, the snare paid off and breakfast is cooking

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning), `random.js` (seeded RNG), `world.js` (rules), `render.js` (drawing + HUD), `input.js` (keyboard/mouse), `audio.js` (synthesised WebAudio sounds), `shots.js` (staged scenes), `main.js` (loop + screens)
- `serve.ts` — a tiny static server for local play-testing
- `shots.json` — the four screenshot scenes and their URLs

Everything in `game/` is original: its own valley, names, art drawn in code,
and sounds synthesised at play time. No assets are copied from any other game.

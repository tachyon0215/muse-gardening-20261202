# Sunpatch Garden

[![make.fun - best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![make.fun rank - best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200/tachyon0215/muse-gardening-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![make.fun reward - best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200/tachyon0215/muse-gardening-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — one spring, 28 days, 24 soil beds. A cosy but strategic gardening game for the desktop browser: plant seeds, keep the soil watered so crops grow overnight, and pick them ripe for coins before they spoil.

## The game

- **24 soil beds (6 × 4)** are the hero of the screen, each with its crop name, growth stage, a growth bar and a soil-moisture bar.
- **Four original crops on different schedules**: Snap Pea (3 days, sells 11c), Sun Tomato (5 days, 22c), Honey Melon (7 days, 40c) and Moon Pumpkin (9 days, 68c) — do you fill the last week with fast peas or gamble on one more pumpkin?
- **Five growth stages**, drawn distinctly for every crop: seed mound → sprout → leafy → budding (flowers) → ripe (pods, round tomatoes, striped melons, ribbed pumpkins, all in gold frames).
- **Tools in hand**: seed pouches (keys 1–4), a watering can (key W, with a water tank that refills at the well each morning), and a harvest basket (key H). The held tool is drawn big in the bottom panel; clicking a bed plants, waters or harvests instantly, with a generated WebAudio blip for each action.
- **A living season**: the Spring calendar (Day N of 28) is always on screen with a 28-day weather strip — rain waters every bed, hot sun dries soil fast. Moisture and growth carry between days; crops grow only on watered days, wilt when left dry, wither if neglected, and spoil if left ripe too long.
- **Seed shop + inventory**: buy seed packets (+2) with coins from the shelf; seed counts, harvested produce counts and coins are always visible.
- **Day flow**: *Sleep → Next Day* (key N) ends the day with a dawn summary (grew / ripened / wilting counts and the weather). After Day 28, a season-over screen shows the final score, total harvests, best crop and a Restart button.

## Screens

1. `screenshots/1-start.jpg` — title card over a fresh spring garden.
2. `screenshots/2-play.jpg` — Day 9: beds at mixed growth stages, watering can in hand, first peas already picked.
3. `screenshots/3-growth.jpg` — Day 16: ripe crops glowing gold, harvest basket in hand, produce in the basket.
4. `screenshots/4-end.jpg` — season-over summary with the final score.

Screenshot scenes are staged reproducibly with `?shot=start|play|growth|end&seed=N` and are rendered by the game's own code from its own state functions.

## Controls

- Mouse: click a tool, then click a bed. Click **BUY +2** on a seed card to restock.
- Keys: `1–4` seed pouches · `W` watering can · `H` harvest basket · `N` sleep to next day · `Space/Enter` confirm.

## Play locally

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

No build step, no network requests: `game/index.html` plus ES modules under `game/src/` (one job each — `crops.js`, `garden.js`, `weather.js`, `render.js`, `input.js`, `audio.js`, `shots.js`, `config.js`, `random.js`, `main.js`).

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via the vendored make.fun library (`vendor/makefun-game.ts`, unmodified).

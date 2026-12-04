# Senja Antariksa — Ekspedisi 30 Sol

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/dikafebrianyanto-a11y/best-space-exploration-game-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/dikafebrianyanto-a11y/best-space-exploration-game-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original 2D space exploration game for the make.fun
**best-space-exploration-game-20261204-1200** bounty. No commercial names,
art or music: the star system, the worlds, the ship and the sounds are all
hand-made for this entry.

## The game

Command the survey ship **NUSA-7 “Senja”** on a 30-sol expedition across the
Senja star system — nine worlds and stations, each with its own character:

| Dunia | Yang menanti |
| --- | --- |
| Merapi | Dunia vulkanik, kaya bijih |
| Samudra | Samudra tanpa daratan, sumber bahan bakar |
| Stasiun Pelita | Pasar terapung — jual bijih, isi bahan bakar, perbaiki lambung |
| Rimba | Hutan hijau dengan sinyal relik kuno |
| Pasir | Gurun reruntuhan para penjelajah lama |
| Stasiun Cakrawala | Galangan — pasang mesin, kargo, pemindai, perisai |
| Es | Gletser sumber bahan bakar |
| Kabut | Raksasa gas, tangki diisi dari atmosfernya |
| Karang | Sabuk karang — bijih murni dan sesuatu yang terkubur |

Fly between worlds (fuel + 1 sol per jump), then **scan** to chart a world,
**mine** it for ore and fuel, and **explore** on foot to find one of the
**6 ancient relics**. Trade at Stasiun Pelita, upgrade the ship at Stasiun
Cakrawala, and watch out for solar storms, asteroid rain and derelict ships
on the way. The campaign ends at Sol 30 — or when the hull gives way — and
the expedition is graded S to D on its final score.

The HUD always shows the expedition's resources — sol, credits, ore, survey
data, relics, fuel and hull — and the captain's log records everything that
was found, sol by sol.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Mouse-first, with keyboard shortcuts:

- Click a planet or station to select it, then **TERBANG** to fly there
- `1` Pindai · `2` Tambang · `3` Jelajahi · `4` Jual bijih
- `H` bantuan · `M` suara · `Esc` tutup panel

Sounds are synthesised in code (WebAudio) — no audio files.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `game/index.html` + `game/style.css` — the page
- `game/src/config.js` — the star system, upgrades, prices, events
- `game/src/rng.js` — seeded random numbers
- `game/src/state.js` — expedition state, log, scoring, grades, saves
- `game/src/world.js` — travel, scanning, mining, exploring, trading
- `game/src/audio.js` — synthesised sound effects
- `game/src/input.js` — mouse and keyboard input
- `game/src/render.js` — all drawing: map, ship, HUD, log, panels, screens
- `game/src/main.js` — boot, game loop, clicks, shortcuts, screenshot staging

## License

MIT — see `LICENSE`.

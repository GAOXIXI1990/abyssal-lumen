# Abyssal Lumen — night fishing the glowing deep

A complete offline fishing game for a desktop browser. One night, one
lantern, twelve invented glowing species living between the Twilight Shelf
and The Trench.

## Play

Serve `game/` with any static server (or `node serve.ts`) and open it.

- **SPACE / mouse hold** — charge a cast, release to throw the lure
- **A/D or mouse** — steer the sinking lure; **S** dives faster
- **SPACE / click** — strike when a creature bites (`!`)
- **Hold to reel, release to ease** — the tension gauge is the fight:
  surges (red warning) multiply the load, and past the SNAP mark the line
  breaks and the creature keeps your lure
- **1–4 / click** — harbour shop: Carbon Rod, Braided Line, Lumen Lantern,
  Star Bait
- **R** reel in empty · **P** pause

Land 200 coins of lumen before dawn, fill the 12-species collection, and
mind the log: every catch is counted, valued and remembered. Deeper water
holds rarer, stronger, richer creatures — the trench's First Light is
worth 320 coins and fights like it.

## Structure

- `game/src/data.js` — species, depth zones, shop, quota
- `game/src/state.js` — pure logic (cast → sink → bite → reel battle →
  catch/snap/escape, shop, collection, dawn), no DOM
- `game/src/render.js` — the whole 1280×720 frame: boat, line, glowing
  deep, tension gauges, collection / shop / log panel
- `game/src/audio.js` — WebAudio-synthesized sound, no audio files
- `game/src/main.js` — input, loop, staged screenshot scenes (`?shot=`)
- `tests/logic.test.mjs` — headless tests that play whole nights
- `tests/browser-play.mjs` — real-browser play test + screenshot capture
- `main.ts` — hand-in: copies `game/` + `screenshots/` out and writes
  `dossier.json` via `vendor/makefun-game.ts`

No network requests, no libraries, no build step. Original art, names and
sounds throughout.

## make.fun

Entered in the [best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200) on make.fun.

![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/GAOXIXI1990/abyssal-lumen/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/GAOXIXI1990/abyssal-lumen/reward.svg)

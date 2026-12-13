# Duskline — one evening on the pier

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/fitriadin/duskline-fishing-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/fitriadin/duskline-fishing-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

The Harbor Festival needs 500 coins of fish before dark. You have one evening on the pier —
17:00 to 20:30, golden hour to blue hour to lamplight — a bamboo rod, three kinds of bait,
and Miso the harbor cat supervising from the boards.

Three waters keep different fish: the **Reed Shallows** (Glass Minnows, Sun Perch, and — when
the moon touches them — a Moon Koi), the **Old Posts** (Copper Bream, Pier Jack, Emberfin,
Lantern Eels after dark), and the **Deep Channel** (Silver Pike, Channel Catfish, and Old
Bram, the channel grandfather). Eleven original species in all, each drawn from its own shape,
pattern and colors, each with its hours: the rare ones only rise as the light fails.

## How to play

| Control | Action |
| --- | --- |
| Mouse / `←` `→` | Aim the cast |
| Hold `Space` or mouse, release | Charge and cast — power picks your zone |
| Click / `Space` on the **!** | Hook the bite (nibbles tease; wait for the plunge) |
| Hold to reel, ease off | Keep line tension in the green; surges snap taut lines, slack shakes hooks free |
| `1` `2` `3` | Worm / shrimp / glow lure |
| `L` / `B` | Ledger (the day counted) / harbor shop |
| `M` | Sound on/off |

Every cast costs evening minutes. Sell the creel at the harbor stall, buy shrimp and glow
lures, a cedar or carbon rod, braided line, and a lantern that calls night fish earlier.
Reach the festival target by 20:30 and tomorrow asks for more; fall short and your gear and
coins carry into another try. The ledger records every fish, its water, weight and worth.

Sound is synthesised with Web Audio — waves against the posts, the cast's whoosh, the bite's
plip, and a reel whose pitch climbs with tension. No audio files, no images, no network
requests: the whole scene is painted on canvas from the clock.

## Run locally

```sh
node serve.ts
```

Then open <http://localhost:8080/> in a desktop browser. The game is plain static files under
`game/` with no build step. Screenshot scenes for review: `?shot=cover`, `?shot=bite`,
`?shot=catch`, `?shot=ledger` (add `&seed=7`).

## Source layout

- `game/src/main.js` — game loop and state machine: aim, cast, bite, reel, land, count the day
- `game/src/species.js` — the eleven species, baits, rods, lines, and the catch roll
- `game/src/scene.js` — the painted pier: sky, water, zones, angler, cat, line and tension meter
- `game/src/fishart.js` — procedural fish portraits from shape, pattern and color
- `game/src/ui.js` — HUD, creel rail, catch card, ledger, shop and day-end panels
- `game/src/audio.js` — procedural Web Audio: waves, splashes, bites, reel
- `game/src/shots.js` — deterministic screenshot staging
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Built for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
Want to enter a bounty yourself? Start here: https://make.fun/r/3jqkx1q8

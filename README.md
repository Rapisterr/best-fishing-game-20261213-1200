# Last Light Lagoon

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Rapisterr/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Rapisterr/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One day of fishing on a quiet lagoon, dawn to dark. Charge a cast, watch the
bobber, strike on the bite — then read the fish: it runs and rests, and reeling
into a run loads the line toward snapping. Three spots (Reed Shallows, Old
Pier Deep, Lantern Cove) and four times of day change which of the ten species
bite, from Sunperch at dawn to the glowing Lanternfish after dark. Every catch
is weighed, priced and logged; the coins buy tackle that reaches further, holds
harder and tempts rarer fish. At 20:00 the day is tallied: what it was worth.

Entered in the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Controls: hold and release SPACE (or mouse) to cast, strike on the bite,
hold to reel and ease off on runs. Keys 1–3 change spot, B opens the tackle
shop, 4–7 buy, M mutes, R starts another day after the tally.

## Layout

- `game/` — the game: static files, no build step, no network requests.
  Source is split by job under `game/js/`: `main.js` (state, loop, input),
  `lake.js` (scene and day cycle), `fish.js` (species and their drawing),
  `cast.js` (aim, bobber, bite), `reel.js` (the fight), `shop.js` (tackle),
  `hud.js` (panel, log, tally), `audio.js` (synthesised cues).
- `screenshots/` — four staged scenes of the real game (`?shot=main|reel|shop|tally`).
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes the judge's `dossier.json` via `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>

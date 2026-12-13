# TIDE LEDGER — reel the tide, balance the book

**24 species · 6 spots · 7 days · 5 baits · 12 gear upgrades — keep the tension in the sweet zone and every catch pays its arithmetic**

[![bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/xiaoxi68ui/makefun-tideledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/xiaoxi68ui/makefun-tideledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Entry for the make.fun bounty **"Make the best fishing game"**:
<https://make.fun/bounty/best-fishing-game-20261213-1200>

## The idea

You keep the harbor's tide ledger: every fish you land is a line in the
book, and the book shows its math while the fish is still fighting.

**VALUE = base × weight × tide × combo × margin × perfect hook** — printed live on
the fight screen, so a catch is a number you grow, not a dice roll you watch.

- **The fight is arithmetic under pressure.** Hold to reel: tension rises
  with your pull plus the fish's **telegraphed surge** (SURGE +24 IN 1.2s —
  read it, release through it). Keep tension in the green **sweet zone
  45–80** to build combo seconds worth +2% each; cross the line limit and
  the line snaps; let it go slack under 18 and hook-hold drains until the
  fish shakes free. Every species has a **temper** — DART, STEADY, LUNGE,
  GLIDE, INK-JET, COIL, MOONFALL — a surge shape telegraphed by name, power
  and duration. Ride a surge clean (released, never past the sweet zone)
  and the ledger stamps a **margin note** into the price: +3% each, up to
  five, shown as red stamps beside the live arithmetic. Depth in meters,
  fish stamina, hook-hold and estimated value are all on screen, all the time.
- **The tide is a market.** Low / Flow / High / Ebb tides shift every
  species' depth band and multiply prices (×1.00–×1.25). The same fish is
  worth different money at different hours, and the market board moves
  again every dawn — green arrows pay above ledger, red below.
- **Depth + bait decide the bite.** 24 species shadow their depth bands
  across 6 spots (Lantern Shallows → Lantern Abyss); matching the bait tag
  (worm / glow / fruit / meat) triples a species' bite weight. Strike on
  the **!** — the first 0.35s is a **perfect hook ×1.25**.
- **A day is worth deciding.** 8 casts a day for 7 days. Sell now, hold for
  one of 3 daily contracts, or spend on 12 permanent gear upgrades (braided
  line raises the snap limit, the storm lantern reads surges earlier, the
  tide charm widens the sweet zone…). Earn **45,000g** — or take the
  **Moon Leviathan** from the Lantern Abyss, which answers only Moon Pearl
  bait.
- A 24-species logbook with records, a final ledger grade (S–E), margin stamps,
  mid-fight save/resume (refreshing never skips a fight), and a fully procedural
  WebAudio harbor score — layered pads, pentatonic plucks, a distant
  lighthouse bell, and a heartbeat when the line strains. No audio files,
  no image files, no libraries, no network requests: every fish, wave, kelp
  bed and coral head is drawn by the game's own code.

## Controls

Mouse + keyboard. **SPACE** cast / hook / hold to reel (mouse hold works
too), **1–6** spots, **1–5** baits, **↑↓** or mouse for target depth,
**M** market, **L** logbook, **H** help.

## How it is built

| File | What |
| --- | --- |
| `game/index.html` | Page shell |
| `game/src/logic.js` | Rules core: 24 species, 6 spots, tides, value arithmetic, fight simulation, economy, contracts, save sanitising (shared by browser + tests) |
| `game/src/render.js` | Procedural canvas art: parametric fish (8 silhouettes), parallax water, boat and angler, bending rod |
| `game/src/main.js` | Screens, input, animation, screenshot staging (`?shot=cover\|map\|reward\|settle`) |
| `game/src/audio.js` | Procedural WebAudio score + SFX |
| `tests/run.mjs` | Automated tests: every species bites and is landed by a bot, dumb policies snap/escape, every gear effect, 60 full 7-day playthroughs, corrupt/forged saves, mid-fight refresh resume, all-English and offline scans |
| `main.ts` | make.fun entry program: copies `game/` + `screenshots/` to the output dir, writes `dossier.json` |
| `vendor/makefun-game.ts` | Official kit library, unchanged |

## Run it

```sh
python3 -m http.server --directory game 8080   # then open http://localhost:8080
node tests/run.mjs                             # automated tests
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

MIT licensed — see `LICENSE`. All art, code, names and sounds are original
to this entry.

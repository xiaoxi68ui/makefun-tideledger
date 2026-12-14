# Tide Ledger — 24 species · 6 waters · 10 baits · 7 rods · 11 Harbor Favors · every catch priced by the market

[![bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/xiaoxi68ui/makefun-tideledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/xiaoxi68ui/makefun-tideledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Entry for the make.fun bounty **"Make the best fishing game"**:
<https://make.fun/bounty/best-fishing-game-20261213-1200>

## The idea

Systems: **market pricing** (tide × daily market board), **harbor favors**
(dawn pick-1-of-3 with a downside), **atlas** (24-species logbook with
records), **waters** (6 depth-banded spots), streaks for consecutive
landings. Let go of the surge — or snap the line.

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
- **Depth + bait + rod decide everything.** 24 species shadow their depth
  bands across 6 spots (Lantern Shallows → Lantern Abyss); matching the bait
  tag (worm / glow / fruit / meat) triples a species' bite weight. But the
  **10 baits are 10 tools, not 10 flavors**: Glass Shrimp bite 35% faster and
  pull fish 6m shallower (more feints), Ember Midges soften surges 15% and
  widen the perfect window 30%, Honeycomb gilds value +12% but bites slow,
  Iron Minnows multiply bite weight ×1.8 per rarity tier and land 15%
  heavier fish, Void Leeches drag fish 10m deeper and halve feints — and
  every temper has a **counter bait** that calms it to 75% surge power
  (Salt Meat → STEADY, Moonfruit → GLIDE, Glow Moth → COIL, Ember Midge →
  INK-JET, Iron Minnow → LUNGE, Void Leech → DART, Moon Pearl → MOONFALL),
  and the fight screen names the counter while the fish is on. Bait prices
  (10g worms to a 300g Moon Pearl) are a real line in the ledger, not a
  rounding error.
  The **7 rods change the fight**: Willow Flex widens the sweet zone to
  40–85 and softens surges, Brass Winch reels 15% faster through a narrower
  zone, Tempest builds combo 35% faster, Moonbone stamps margin notes at
  +4% with a ×1.32 perfect hook, Abyss Pike reaches 18m deeper. Pairings are
  strategy: Moon Pearl + Willow Flex tames the Leviathan's MOONFALL,
  Moonfruit + Tempest farms combo, Koi Whisper + Ember Midge stacks the
  perfect window. Strike on the **!** — a fast hook is a **perfect hook**.
- **A day is worth deciding.** 8 casts a day for 7 days. From day 2, dawn
  offers **3 of 11 Harbor Favors** — pick one and pay gold, downside included
  (Chum Line bites 30% faster but feints more; Auction Bell pays +10% on
  sales and +25% on contracts; Early Bell adds a cast; Margin Ink makes
  stamps worth +1% more…), or decline free. The chosen favor folds into
  every number on screen. Sell now, hold for
  one of 3 daily contracts, or spend on 12 permanent gear upgrades (braided
  line raises the snap limit, the storm lantern reads surges earlier, the
  tide charm widens the sweet zone…). Earn **60,000g** — or take the
  **Moon Leviathan** from the Lantern Abyss, which answers only Moon Pearl
  bait.
- A 24-species logbook with records, a final ledger grade (S–E), margin stamps,
  mid-fight save/resume (refreshing never skips a fight), free fishing after
  the final ledger that keeps unlocking baits/rods/spots without rewriting
  the sealed grade, and a fully procedural
  WebAudio harbor score — layered pads, pentatonic plucks, a distant
  lighthouse bell, and a heartbeat when the line strains. No audio files,
  no image files, no libraries, no network requests: every fish, wave, kelp
  bed and coral head is drawn by the game's own code.

## Controls

Mouse + keyboard. **SPACE** cast / hook / hold to reel (mouse hold works
too), **1–6** spots, **1–9,0** baits, **7/8/9** pick a Harbor Favor
(**0** declines), **↑↓** or mouse for target depth,
**M** market, **L** logbook, **H** help. The fight screen gives one big
instruction with its numbers — RELEASE IN 1.2s, peak ~94 if released,
hold +18/s, snap in 2.4s — so every decision is calculable at a glance.
A six-step tutorial teaches one mechanic at a time (spot, bait, hook,
sweet zone, surge release, counter bait) — skippable in the coach bar,
resettable in HELP. The market is a harbor stall under a stamped day
ledger: every sale is written into the book as an entry (species, weight,
price, contract bonus) and the entries sum to the day total, so what the
day was worth is always readable at a glance. Rod rows show exactly what
changes versus the rod in hand before you equip or buy, the bait shelf
stars today's 3 picks for the water ahead (counter temper, contract,
favor synergy — with the reason printed), and the spot map
carries a 0–120m depth ruler with the selected water lit as a band.

## How it is built

| File | What |
| --- | --- |
| `game/index.html` | Page shell |
| `game/src/logic.js` | Rules core: 24 species, 6 spots, tides, value arithmetic, fight simulation, economy, contracts, save sanitising (shared by browser + tests) |
| `game/src/render.js` | Procedural canvas art: parametric fish (7 silhouettes), parallax water, boat and angler, bending rod |
| `game/src/main.js` | Screens, input, animation, screenshot staging (`?shot=cover\|favor\|atlas\|settle`) |
| `game/src/audio.js` | Procedural WebAudio score + SFX |
| `tests/run.mjs` | Automated tests: every species bites and is landed by a bot, dumb policies snap/escape, every gear/bait/rod/favor effect, all 70 bait × rod combos, 60 full 7-day playthroughs plus favor-choosing bots, fight-advice arithmetic, corrupt/forged saves, mid-fight refresh resume, all-English and offline scans |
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

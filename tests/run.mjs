// Tide Ledger tests: node tests/run.mjs
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const L = require('../game/src/logic.js');
const here = dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const fails = [];
function ok(cond, name) { if (cond) pass++; else { fail++; fails.push(name); } }
function eq(a, b, name) { ok(a === b, name + ' (' + a + ' !== ' + b + ')'); }

// --- content scale (title numbers must match) ---
eq(L.SPECIES.length, 24, '24 species');
eq(L.SPOTS.length, 6, '6 spots');
eq(L.BAITS.length, 5, '5 baits');
eq(L.GEAR.length, 12, '12 gear');
eq(L.DAYS, 7, '7 days');
ok(L.SPECIES.every(s => L.SPOTS[s.spot] && s.dHi > s.dLo && s.wHi > s.wLo && s.base > 0), 'species sane');
for (let i = 0; i < 6; i++) eq(L.SPECIES.filter(s => s.spot === i).length, 4, 'spot ' + i + ' has 4 species');
eq(L.SPECIES.filter(s => s.rarity === 6).length, 1, 'one boss');
ok(L.SPOTS.every((s, i) => i === 0 || s.unlock > L.SPOTS[i - 1].unlock), 'unlocks ascend');

// --- value arithmetic is exact and calculable ---
{
  const g = L.newGame(42); L.startDay(g); g.cast = 4; // high tide x1.25
  const v = L.valueOf(g, { species: 13, weight: 8.4 }, 14, true);
  eq(v.tide, 1.25, 'high tide mult');
  eq(v.comboMult, 1.28, 'combo 14 = x1.28');
  eq(v.total, Math.round(66 * 8.4 * 1.25 * 1.28 * 1.25), 'value formula exact');
  ok(v.total > 1000, 'marlin cover value is big: ' + v.total);
}

// --- every species can bite at its spot/depth with matching bait ---
for (const sp of L.SPECIES) {
  let got = false;
  for (let seed = 1; seed <= 400 && !got; seed++) {
    const g = L.newGame(seed * 7919); g.spot = sp.spot; g.earned = 99999; g.day = 7; L.startDay(g);
    const tide = L.tideAt(g);
    const depth = Math.round((sp.dLo + sp.dHi) / 2) + tide.depthShift;
    for (let k = 0; k < 30; k++) { const f = L.pickFish(g, depth, sp.bait); if (f && f.id === sp.id) { got = true; break; } }
  }
  ok(got, 'species bites: ' + sp.name);
}
// boss refuses non-moon bait
{
  const g = L.newGame(7); g.spot = 5; g.day = 7; L.startDay(g);
  let boss = 0; for (let k = 0; k < 500; k++) { const f = L.pickFish(g, 108, 'meat'); if (f && f.rarity === 6) boss++; }
  eq(boss, 0, 'boss only answers Moon Pearl');
}

// --- fight bot: smart reel policy lands fish; dumb policies fail ---
function fightBot(g, policy) {
  let steps = 0;
  while (g.fight && g.fight.state === 'fight' && steps < 60 * 180) {
    const f = g.fight, lim = L.lineLimit(g);
    let reel = false;
    if (policy === 'smart') reel = f.tension < 68 && f.surgeT <= 0; // taught play: release through surges
    else if (policy === 'hold') reel = true;
    else if (policy === 'never') reel = false;
    L.stepFight(g, 1 / 60, reel); steps++;
  }
  return g.fight ? g.fight.state : 'none';
}
for (const sp of L.SPECIES) {
  const g = L.newGame(1000 + sp.id); g.spot = sp.spot; g.earned = 99999;
  g.gear = { line2: true, line3: true, reel2: true, reel3: true, gloves: true, charm: true, tea: true };
  L.startDay(g);
  L.startFight(g, { species: sp.id, weight: (sp.wLo + sp.wHi) / 2, depth: Math.round((sp.dLo + sp.dHi) / 2) }, true);
  eq(fightBot(g, 'smart'), 'caught', 'smart bot lands ' + sp.name);
}
{ // holding forever snaps a strong fish; never reeling escapes
  const g = L.newGame(5); L.startDay(g);
  L.startFight(g, { species: 17, weight: 15, depth: 60 }, false);
  eq(fightBot(g, 'hold'), 'snapped', 'hold-forever snaps');
  const g2 = L.newGame(5); L.startDay(g2);
  L.startFight(g2, { species: 1, weight: 1, depth: 12 }, false);
  eq(fightBot(g2, 'never'), 'escaped', 'never-reel escapes via hook-hold');
}
// combo builds only in sweet zone; surge telegraph matches applied surge
{
  const g = L.newGame(9); L.startDay(g);
  const f = L.startFight(g, { species: 5, weight: 3, depth: 24 }, false);
  const tg = L.telegraph(g, f); ok(tg.pow > 0 && tg.in > 0, 'telegraph shown');
  f.tension = 60; for (let i = 0; i < 180; i++) { f.tension = 60; L.stepFight(g, 1 / 60, true); }
  ok(f.combo >= 2, 'combo builds in sweet zone: ' + f.combo);
}

// --- every gear item has a real effect ---
{
  const base = L.newGame(3); L.startDay(base);
  eq(L.lineLimit(base), 100, 'base line 100');
  base.gear.line2 = true; eq(L.lineLimit(base), 115, 'line2 = 115');
  base.gear.line3 = true; eq(L.lineLimit(base), 130, 'line3 = 130');
  ok(L.reelPower({ gear: { reel2: true, reel3: true } }) > 1.5, 'reels add pull');
  eq(L.sweetZone({ gear: { charm: true } }).join('-'), '40-85', 'charm widens sweet zone');
  eq(L.castsToday({ gear: { boat: true } }), 10, 'deep keel +2 casts');
  const g = L.newGame(11); g.gold = 500000; L.startDay(g);
  for (const it of L.GEAR) ok(L.buyGear(g, it.id), 'buy gear ' + it.id);
  ok(!L.buyGear(g, 'line2'), 'no double-buy gear');
  for (const b of L.BAITS) { const before = g.baits[b.id]; ok(L.buyBait(g, b.id) && g.baits[b.id] === before + 1, 'buy bait ' + b.id); }
  const poor = L.newGame(1); poor.gold = 0;
  ok(!L.buyBait(poor, 'worm') && !L.buyGear(poor, 'line2'), 'cannot buy broke');
}

// --- economy: sell, contracts, market ---
{
  const g = L.newGame(21); L.startDay(g);
  g.hold.push({ species: g.contracts[0].species, weight: 2, value: 200, combo: 0, perfect: false, day: 1 });
  const before = g.gold; const price = L.sellEntry(g, 0);
  ok(price > 0 && g.gold === before + price && g.hold.length === 0, 'sell pays and empties');
  eq(L.sellEntry(g, 5), null, 'sell invalid index null');
  ok(g.contracts.every(ct => L.SPECIES[ct.species] && ct.bonus > 0), 'contracts valid');
}

// --- full 7-day bot playthroughs (no softlock, sane economy) ---
for (let run = 0; run < 60; run++) {
  const g = L.newGame(5000 + run * 131); L.startDay(g);
  let guard = 0;
  while (!g.ended && guard++ < 500) {
    while (g.cast < L.castsToday(g)) {
      // pick deepest unlocked spot, matching bait if owned
      for (let i = 5; i >= 0; i--) if (L.spotUnlocked(g, i)) { g.spot = i; break; }
      const spot = L.SPOTS[g.spot];
      const depth = Math.round((spot.depth[0] + spot.depth[1]) / 2);
      const bait = L.BAITS.find(b => g.baits[b.id] > 0 && b.id !== 'moon') || L.BAITS[0];
      if (g.baits[bait.id] > 0) g.baits[bait.id]--;
      const sp = L.pickFish(g, depth, bait.tag);
      if (sp) {
        L.startFight(g, L.makeCatch(g, sp, depth), L.rng(g) < 0.4);
        const st = fightBot(g, 'smart');
        if (st === 'caught') L.landCatch(g); else g.fight = null;
      }
      L.endCast(g);
    }
    L.sellAll(g);
    // spend: baits first, then cheapest gear
    for (const b of L.BAITS) while (g.baits[b.id] < 4 && g.gold > b.cost + 40) L.buyBait(g, b.id);
    const gear = L.GEAR.filter(it => !g.gear[it.id]).sort((a, b) => a.cost - b.cost)[0];
    if (gear) L.buyGear(g, gear.id);
    L.nextDay(g);
  }
  ok(g.ended, 'run ' + run + ' ends');
  ok(g.caught > 10, 'run ' + run + ' caught ' + g.caught);
  ok(g.earned > 300, 'run ' + run + ' earned ' + g.earned);
  ok(Number.isFinite(g.gold) && g.gold >= 0, 'run ' + run + ' gold sane');
}

// --- corrupt / forged saves never softlock ---
{
  eq(L.sanitize(null), null, 'null save');
  eq(L.sanitize('junk'), null, 'string save');
  eq(L.sanitize(42), null, 'number save');
  const evil = L.sanitize({ seed: 'x', day: 99, cast: -5, gold: 1e12, spot: 99, phase: 'fight',
    fight: { fish: { species: 999 }, depth: NaN }, hold: [{ species: 999, weight: 'a' }, null, { species: 1, weight: 2, value: 50 }],
    baits: { worm: -3, glow: 1e9 }, gear: { line2: true, hack: true }, log: { 999: 5, 1: 2 },
    contracts: [{ species: 999 }, { species: 2, need: 99, bonus: -5 }] });
  ok(evil && evil.day <= 7 && evil.spot <= 5 && evil.gold <= 999999, 'forged save clamped');
  ok(evil.phase === 'spot' && !evil.fight, 'forged fight dropped to spot');
  eq(evil.hold.length, 1, 'forged hold filtered');
  ok(evil.baits.worm >= 0 && evil.baits.glow <= 999, 'baits clamped');
  // mid-fight refresh resumes the same fight (not a skip)
  const g = L.newGame(77); L.startDay(g);
  L.startFight(g, { species: 13, weight: 8.4, depth: 34 }, true);
  g.fight.depth = 18; g.fight.tension = 72; g.fight.combo = 14;
  const back = L.sanitize(JSON.parse(JSON.stringify(g)));
  ok(back.phase === 'fight' && back.fight && back.fight.depth === 18 && back.fight.combo === 14,
    'refresh resumes mid-fight exactly');
  eq(fightBot(back, 'smart'), 'caught', 'resumed fight can be won');
  // prototype-chain ids cannot impersonate species
  const proto = L.sanitize(JSON.parse('{"seed":1,"hold":[{"species":"__proto__","weight":1,"value":1}],"log":{"__proto__":9}}'));
  ok(proto && proto.hold.length === 0, 'proto species rejected');
}

// --- broke + baitless never softlocks ---
{
  const g = L.newGame(31); g.gold = 0; g.baits = { worm: 0, glow: 0, fruit: 0, meat: 0, moon: 0 };
  L.startDay(g); ok(g.baits.worm >= 3, 'harbor kindness grants worms');
}

// --- determinism + tide cycle ---
{
  const a = L.newGame(123), b = L.newGame(123); L.startDay(a); L.startDay(b);
  eq(JSON.stringify(a.market), JSON.stringify(b.market), 'same seed same market');
  const g = L.newGame(1); const tides = [];
  for (let cast = 0; cast < 8; cast++) { g.cast = cast; tides.push(L.tideAt(g).id); }
  eq(tides.join(','), 'low,low,flow,flow,high,high,ebb,ebb', 'tide cycle');
  ok(L.grade(Object.assign(L.newGame(1), { won: true, earned: 90000 })).startsWith('S'), 'S grade');
  ok(L.grade(L.newGame(1)).startsWith('E'), 'E grade');
}

// --- QA regressions ---
{
  // caught-screen refresh restores lastCatch (no crash loop)
  const g = L.newGame(41); L.startDay(g);
  L.startFight(g, { species: 1, weight: 1, depth: 10 }, false);
  g.fight.state = 'caught'; L.landCatch(g);
  const back = L.sanitize(JSON.parse(JSON.stringify(g)));
  ok(back.phase === 'caught' && back.lastCatch && back.lastCatch.species === 1, 'caught refresh restores lastCatch');
  const forged = L.sanitize({ seed: 1, phase: 'caught', lastCatch: null });
  eq(forged.phase, 'spot', 'caught without lastCatch downgrades');
  // wait-refresh burns the cast (no fish reroll)
  const w = L.sanitize({ seed: 1, phase: 'wait', cast: 2 });
  eq(w.cast, 3, 'wait refresh burns cast');
  // contracts dedupe + one fish feeds one contract
  for (let seed = 1; seed <= 60; seed++) {
    const cg = L.newGame(seed * 31); cg.earned = 99999; L.startDay(cg);
    const ids = cg.contracts.map(ct => ct.species);
    eq(new Set(ids).size, ids.length, 'contracts deduped seed ' + seed);
  }
  // moon pearl ignores lesser fish
  const mg = L.newGame(3); mg.spot = 5; mg.day = 7; L.startDay(mg);
  let lesser = 0; for (let k = 0; k < 300; k++) { const f = L.pickFish(mg, 108, 'moon'); if (f && f.rarity < 5) lesser++; }
  eq(lesser, 0, 'moon pearl only mythic+');
  // tide shifts by day
  const t1 = L.newGame(1); t1.day = 1; t1.cast = 0;
  const t2 = L.newGame(1); t2.day = 2; t2.cast = 0;
  ok(L.tideAt(t1).id !== L.tideAt(t2).id, 'tide shifts by day');
}
// --- economy reachability: normal-player sim must progress ---
{
  const earns = []; let abyss = 0;
  for (let run = 0; run < 40; run++) {
    const g = L.newGame(9000 + run * 37); L.startDay(g); let guard = 0;
    while (!g.ended && guard++ < 300) {
      while (g.cast < L.castsToday(g)) {
        for (let i = 5; i >= 0; i--) if (L.spotUnlocked(g, i)) { g.spot = i; break; }
        if (g.spot === 5) abyss = Math.max(abyss, 0) + 0;
        const spot = L.SPOTS[g.spot], depth = Math.round((spot.depth[0] + spot.depth[1]) / 2);
        const bait = L.BAITS.find(b => g.baits[b.id] > 0 && b.id !== 'moon') || L.BAITS[0];
        if (g.baits[bait.id] > 0) g.baits[bait.id]--;
        const sp = L.pickFish(g, depth, bait.tag);
        if (sp && L.rng(g) < 0.85) {
          L.startFight(g, L.makeCatch(g, sp, depth), L.rng(g) < 0.3);
          let st = 0;
          while (g.fight.state === 'fight' && st++ < 10800) {
            const f = g.fight;
            L.stepFight(g, 1 / 60, f.tension < 68 && f.surgeT <= 0);
          }
          if (g.fight.state === 'caught') L.landCatch(g); else g.fight = null;
        }
        L.endCast(g);
      }
      L.sellAll(g);
      for (const b of L.BAITS) while (g.baits[b.id] < 4 && g.gold > b.cost + 40) L.buyBait(g, b.id);
      const gear = L.GEAR.filter(it => !g.gear[it.id]).sort((a, b) => a.cost - b.cost)[0];
      if (gear) L.buyGear(g, gear.id);
      L.nextDay(g);
    }
    earns.push(g.earned); if (L.spotUnlocked(g, 5)) abyss++;
  }
  earns.sort((a, b) => a - b);
  ok(earns[20] > 4000, 'median earned reachable: ' + earns[20]);
  ok(abyss >= 20, 'abyss unlocks in most runs: ' + abyss + '/40');
  console.log('economy sim: min/med/max earned', earns[0], earns[20], earns[39], 'abyss', abyss + '/40');
}

// --- all-English scan + offline references ---
{
  const root = join(here, '..');
  const files = ['game/index.html', 'game/src/logic.js', 'game/src/main.js', 'game/src/render.js', 'game/src/audio.js', 'README.md'];
  for (const f of files) {
    let text = ''; try { text = readFileSync(join(root, f), 'utf8'); } catch (e) { continue; }
    ok(!/[㐀-鿿豈-﫿]/.test(text), 'no CJK in ' + f);
    ok(!/https?:\/\//.test(text.replace(/make\.fun/g, '')) || f === 'README.md', 'no network refs in ' + f);
  }
  const html = readFileSync(join(root, 'game/index.html'), 'utf8');
  for (const src of ['src/logic.js', 'src/audio.js', 'src/render.js', 'src/main.js'])
    ok(html.includes(src), 'index loads ' + src);
  const shots = readdirSync(join(root, 'screenshots')).filter(f => /\.(jpg|png)$/.test(f));
  ok(shots.length >= 3 && shots.length <= 4, '3-4 screenshots: ' + shots.length);
  for (const s of shots) ok(statSync(join(root, 'screenshots', s)).size <= 262144, 'shot <=256KiB ' + s);
  const owner = JSON.parse(readFileSync(join(root, '.makefun/owner.json'), 'utf8'));
  eq(owner.wallet, 'fV4DJwfopGNqrTDg26VF257oW25RkJavLYcFsBhebyE', 'owner wallet is the new wallet');
}

// --- margin notes + tempers + cast blocker (round-2 innovation) ---
{
  const g = L.newGame(42); L.startDay(g); g.cast = 4; // high tide
  const v0 = L.valueOf(g, { species: 13, weight: 8.4 }, 14, true, 0);
  const v2 = L.valueOf(g, { species: 13, weight: 8.4 }, 14, true, 2);
  eq(v2.marginMult, 1.06, '2 margin notes = x1.06');
  eq(v2.total, Math.round(66 * 8.4 * 1.25 * 1.28 * 1.25 * 1.06), 'margin in value formula');
  ok(v2.total > v0.total, 'margin raises value');
  eq(L.valueOf(g, { species: 13, weight: 8.4 }, 14, true, 99).marginMult, 1.15, 'margin capped at 5 notes');
  // every species has a distinct readable temper
  for (const sp of L.SPECIES) { const tp = L.temperOf(sp);
    ok(tp.name && tp.dur > 0 && tp.pow > 0, 'temper for ' + sp.name); }
  ok(L.temperOf(L.SPECIES[23]).pow > L.temperOf(L.SPECIES[0]).pow, 'boss surge heavier than minnow');
  const tg = (() => { const gg = L.newGame(9); L.startDay(gg);
    const f = L.startFight(gg, { species: 23, weight: 44.6, depth: 108 }, true);
    return L.telegraph(gg, f); })();
  eq(tg.temper, 'MOONFALL', 'boss telegraph names its temper');
  // riding a surge clean earns a margin note; reeling through the top does not
  function rideSurge(reelThrough) {
    const gg = L.newGame(15); L.startDay(gg);
    const f = L.startFight(gg, { species: 5, weight: 3, depth: 24 }, false);
    f.surgeIn = 0.01; f.tension = 62;
    for (let i = 0; i < 240 && f.state === 'fight'; i++) {
      if (f.surgeT > 0 && reelThrough) f.tension = 95; // pinned past sweet zone
      if (f.surgeT > 0 && !reelThrough) f.tension = 62; // held in sweet zone, released
      L.stepFight(gg, 1 / 60, reelThrough && f.surgeT > 0);
      if (f.margin > 0) break;
      if (i > 30 && f.surgeT <= 0 && f.surgeIn > 1) break;
    }
    return f.margin;
  }
  eq(rideSurge(false), 1, 'clean surge ride earns margin note');
  eq(rideSurge(true), 0, 'reeling through surge top earns no margin');
  // margin survives refresh + lands in the hold entry
  const gg = L.newGame(77); L.startDay(gg);
  L.startFight(gg, { species: 13, weight: 8.4, depth: 34 }, true);
  gg.fight.margin = 3;
  const back = L.sanitize(JSON.parse(JSON.stringify(gg)));
  eq(back.fight.margin, 3, 'margin resumes after refresh');
  gg.fight.state = 'caught'; const entry = L.landCatch(gg);
  eq(entry.margin, 3, 'margin recorded on catch');
  // cast blocker: moon pearl never burns outside the abyss
  const mg = L.newGame(3); mg.baits.moon = 1; mg.spot = 0;
  ok(L.castBlocker(mg, 'moon') !== null, 'moon pearl blocked in shallows');
  mg.spot = 5; mg.earned = 99999;
  eq(L.castBlocker(mg, 'moon'), null, 'moon pearl allowed in abyss');
  ok(L.castBlocker(mg, 'nope') !== null, 'unknown bait blocked');
  // forged save cannot skip spot unlocks
  const forgedSpot = L.sanitize({ seed: 1, spot: 5, earned: 0, phase: 'spot' });
  eq(forgedSpot.spot, 0, 'forged abyss spot clamped to unlocked');
}

// --- gear effects individually + render smoke (every species/spot draws) ---
{
  // gloves: hook-hold drains slower on slack line
  function hookDrain(gear) { const g = L.newGame(4); g.gear = gear; L.startDay(g);
    const f = L.startFight(g, { species: 1, weight: 1, depth: 12 }, false);
    f.tension = 5; for (let i = 0; i < 120; i++) { f.tension = 5; L.stepFight(g, 1 / 60, false); }
    return 100 - f.hook; }
  ok(hookDrain({ gloves: true }) < hookDrain({}) * 0.7, 'gloves slow hook drain');
  // gilded ledger: +15% sale price
  function sellPrice(gear) { const g = L.newGame(21); g.gear = gear; L.startDay(g);
    g.contracts = []; g.hold.push({ species: 1, weight: 1, value: 1000, combo: 0, perfect: false, day: 1 });
    return L.sellEntry(g, 0); }
  ok(Math.abs(sellPrice({ ledger: true }) / sellPrice({}) - 1.15) < 0.01, 'ledger +15% sales');
  // harbor tea: combo builds faster in the sweet zone
  function comboAfter(gear) { const g = L.newGame(9); g.gear = gear; L.startDay(g);
    const f = L.startFight(g, { species: 5, weight: 3, depth: 24 }, false);
    for (let i = 0; i < 240; i++) { f.tension = 62; f.surgeIn = 99; L.stepFight(g, 1 / 60, true); }
    return f.combo; }
  ok(comboAfter({ tea: true }) > comboAfter({}), 'tea builds combo faster');
  // chart of teeth: rare fish bite more often (seeded count)
  function rareBites(gear) { const g = L.newGame(1234); g.spot = 3; g.earned = 99999; g.gear = gear; L.startDay(g);
    let n = 0; for (let i = 0; i < 4000; i++) { const f = L.pickFish(g, 34, 'glow'); if (f && f.rarity >= 3) n++; }
    return n; }
  ok(rareBites({ map: true }) > rareBites({}) * 1.25, 'chart doubles rare bites');
  // render smoke: stub canvas, draw everything, nothing throws
  globalThis.window = globalThis; globalThis.TideLogic = L;
  const R = require('../game/src/render.js') || globalThis.TideRender;
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (o, k) => {
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
    if (k === 'measureText') return () => ({ width: 42 });
    return typeof o[k] !== 'undefined' ? o[k] : () => {};
  }, set: () => true });
  const RR = globalThis.TideRender;
  let drew = 0;
  for (const sp of L.SPECIES) { RR.drawFish(ctx, sp, 300, 300, 320, -1, 2.4, { hooked: true, glow: true, struggle: 1.4 }); drew++; }
  for (const spot of L.SPOTS) { const sc = RR.drawScene(ctx, 1280, 720, spot, 2.4);
    ok(sc.horizon > 0 && sc.maxD > spot.depth[1], 'scene ' + spot.id); drew++; }
  const tip = RR.drawBoat(ctx, 252, 190, 2.4, 72, false);
  ok(tip.x > 252 && tip.y < 190, 'boat rod tip sane');
  RR.drawLine(ctx, tip, 420, 320, 72, 2.4); drew++;
  eq(drew, 31, 'render smoke drew all species + spots + line');
}

{
  // zero-weight candidates never bite: moon pearl far from mythic bands = no bite
  const g = L.newGame(8); g.spot = 5; g.day = 7; g.earned = 99999; L.startDay(g);
  let bites = 0; for (let i = 0; i < 200; i++) if (L.pickFish(g, 70, 'moon')) bites++;
  ok(bites < 200, 'moon pearl at wrong depth mostly no bite: ' + bites);
  const g2 = L.newGame(8); g2.spot = 0; L.startDay(g2);
  eq(L.pickFish(g2, 120, 'worm'), null, 'impossible depth = no bite, not a free fish');
}

{
  ok(L.feintChance(L.SPECIES[4]) > 0.4, 'glass eel feints');
  ok(L.feintChance(L.SPECIES[9]) > 0.3, 'ink squid feints');
  eq(L.feintChance(L.SPECIES[1]), 0, 'copper perch never feints');
  ok(L.SPECIES.every(sp => L.feintChance(sp) >= 0 && L.feintChance(sp) < 0.5), 'feint chances sane');
}

{
  // bug-hunter regressions
  const g = L.newGame(3); g.gold = 99999; L.startDay(g);
  eq(L.buyGear(g, 'line3'), false, 'line3 needs braided line first');
  eq(L.buyGear(g, 'reel3'), false, 'reel3 needs brass reel first');
  ok(L.buyGear(g, 'line2') && L.buyGear(g, 'line3'), 'gear tiers build in order');
  // free fishing cannot farm earned
  const fg = L.newGame(21); L.startDay(fg); fg.freePlay = true; fg.contracts = [];
  fg.hold.push({ species: 1, weight: 1, value: 1000, combo: 0, perfect: false, day: 7 });
  const e0 = fg.earned; L.sellEntry(fg, 0);
  eq(fg.earned, e0, 'free fishing does not count toward the ledger');
  // refresh restores surge state (no surge dodge)
  const sg = L.newGame(77); L.startDay(sg);
  L.startFight(sg, { species: 13, weight: 8.4, depth: 34 }, true);
  sg.fight.surgeT = 0.5; sg.fight.surgePow = 36; sg.fight.surgeDur = 1.1; sg.fight.surgeDirty = true;
  const back = L.sanitize(JSON.parse(JSON.stringify(sg)));
  ok(back.fight.surgeT === 0.5 && back.fight.surgePow === 36 && back.fight.surgeDirty,
    'refresh restores the surge exactly');
  // reeling inside the sweet zone during a surge still dirties the margin
  const mg = L.newGame(15); L.startDay(mg);
  const mf = L.startFight(mg, { species: 5, weight: 3, depth: 24 }, false);
  mf.surgeIn = 0.01; mf.tension = 62;
  for (let i = 0; i < 240 && mf.state === 'fight'; i++) {
    if (mf.surgeT > 0) mf.tension = 62;
    L.stepFight(mg, 1 / 60, mf.surgeT > 0);
    if (i > 30 && mf.surgeT <= 0 && mf.surgeIn > 1) break;
  }
  eq(mf.margin, 0, 'reeling through a surge earns no margin, even in the sweet zone');
}

console.log(pass + ' passed, ' + fail + ' failed');
if (fails.length) { console.log(fails.slice(0, 30).join('\n')); process.exit(1); }

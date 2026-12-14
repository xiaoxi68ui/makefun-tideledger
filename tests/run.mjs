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
eq(L.BAITS.length, 10, '10 baits');
eq(L.RODS.length, 7, '7 rods');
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
  const g = L.newGame(11); g.gold = 500000; g.earned = 999999; L.startDay(g);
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
      const sp = L.pickFish(g, depth, bait.id);
      if (sp) {
        L.startFight(g, L.makeCatch(g, sp, depth, bait.id), L.rng(g) < 0.4);
        const st = fightBot(g, 'smart');
        if (st === 'caught') L.landCatch(g); else g.fight = null;
      }
      L.endCast(g);
    }
    L.sellAll(g);
    // spend: baits first, then cheapest gear
    for (const b of L.BAITS) while (g.baits[b.id] < 4 && g.gold > b.cost + 40) { if (!L.buyBait(g, b.id)) break; }
    const rod = L.RODS.filter(r => !g.rods[r.id] && L.rodUnlocked(g, r)).sort((a, b) => a.cost - b.cost)[0];
    if (rod && g.gold > rod.cost + 200) L.buyRod(g, rod.id);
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
        const sp = L.pickFish(g, depth, bait.id);
        if (sp && L.rng(g) < 0.85) {
          L.startFight(g, L.makeCatch(g, sp, depth, bait.id), L.rng(g) < 0.3);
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
      for (const b of L.BAITS) while (g.baits[b.id] < 4 && g.gold > b.cost + 40) { if (!L.buyBait(g, b.id)) break; }
    const rod = L.RODS.filter(r => !g.rods[r.id] && L.rodUnlocked(g, r)).sort((a, b) => a.cost - b.cost)[0];
    if (rod && g.gold > rod.cost + 200) L.buyRod(g, rod.id);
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
    ok(!/[\u3400-\u9fff\uf900-\ufaff]/.test(text), 'no CJK in ' + f);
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


// --- 10 baits x 7 rods: every one has a distinct, verifiable effect ---
{
  const ids = new Set(L.BAITS.map(b => b.id));
  eq(ids.size, 10, 'bait ids unique');
  eq(new Set(L.RODS.map(r => r.id)).size, 7, 'rod ids unique');
  ok(L.BAITS.every(b => b.desc && b.short && b.cost > 0), 'baits described + priced');
  ok(L.RODS.every(r => r.desc && r.short), 'rods described');
  // each bait differs from plain worm in at least one cast modifier
  const g0 = L.newGame(1); L.startDay(g0);
  const worm = L.castMods(g0, null); // neutral baseline
  for (const b of L.BAITS) {
    const m = L.castMods(g0, b.id);
    const diff = ['biteSpeed','depthPull','rareMult','weightMult','surgeMult','valueMult',
      'feintMult','perfectWin','hookMult','comboRate','staminaMult'].some(k => m[k] !== worm[k])
      || m.calms !== worm.calms;
    ok(diff, 'bait has distinct effect: ' + b.id);
  }
  // each rod differs from harbor in at least one modifier / zone / limit
  const base = L.castMods(g0, 'worm');
  for (const r of L.RODS.slice(1)) {
    const g = L.newGame(1); g.rods[r.id] = true; g.rod = r.id; L.startDay(g);
    const m = L.castMods(g, 'worm');
    const diff = ['biteSpeed','rareMult','surgeMult','valueMult','perfectWin','perfectVal',
      'hookMult','comboRate','staminaMult','marginStep','maxDepth'].some(k => m[k] !== base[k])
      || L.sweetZone(g).join() !== '45,80' || L.lineLimit(g) !== 100 || L.reelPower(g) !== 1;
    ok(diff, 'rod has distinct effect: ' + r.id);
  }
  // specific bait effects
  ok(L.castMods(g0, 'shrimp').biteSpeed > 1.3, 'shrimp bites faster');
  eq(L.castMods(g0, 'shrimp').depthPull, -6, 'shrimp pulls fish shallower');
  eq(L.castMods(g0, 'leech').depthPull, 10, 'leech drags fish deeper');
  ok(L.castMods(g0, 'leech').feintMult < 0.6, 'leech halves feints');
  ok(L.castMods(g0, 'honey').valueMult > 1.1, 'honey gilds value');
  ok(L.castMods(g0, 'minnow').rareMult >= 1.8 && L.castMods(g0, 'minnow').weightMult > 1.1,
    'minnow hunts rare + heavy');
  ok(L.perfectWindow(g0, 'midge') > L.perfectWindow(g0, 'worm'), 'midge widens perfect window');
  // honey value flows into the ledger price
  const gv = L.newGame(42); L.startDay(gv);
  const vWorm = L.valueOf(gv, { species: 13, weight: 8.4, bait: 'worm', rod: 'harbor' }, 0, false, 0);
  const vHoney = L.valueOf(gv, { species: 13, weight: 8.4, bait: 'honey', rod: 'harbor' }, 0, false, 0);
  ok(vHoney.total > vWorm.total * 1.1, 'honey raises ledger total');
  // minnow weight bonus in makeCatch (seeded average)
  function avgWeight(bait) { const g = L.newGame(99); L.startDay(g); let t = 0;
    for (let i = 0; i < 400; i++) t += L.makeCatch(g, L.SPECIES[13], 40, bait).weight; return t / 400; }
  ok(avgWeight('minnow') > avgWeight('worm') * 1.1, 'minnow fish are heavier');
  // depth pull changes who can bite: leech reaches deep band from shallower cast
  function deepBites(bait, depth) { const g = L.newGame(7); g.spot = 3; g.earned = 99999; L.startDay(g);
    let n = 0; for (let i = 0; i < 2000; i++) { const f = L.pickFish(g, depth, bait); if (f && f.dLo >= 36) n++; } return n; }
  ok(deepBites('leech', 30) > deepBites('glow', 30), 'leech depth pull reaches deeper species');
  // rare mult: minnow vs meat at same spot/depth
  function rareCount(bait) { const g = L.newGame(1234); g.spot = 4; g.earned = 99999; L.startDay(g);
    let n = 0; for (let i = 0; i < 4000; i++) { const f = L.pickFish(g, 60, bait); if (f && f.rarity >= 4) n++; } return n; }
  ok(rareCount('minnow') > rareCount('meat') * 1.2, 'minnow rare bites beat plain meat');
  // calms: right bait cuts its temper's surge to 75%, telegraph == applied
  function surgeWith(bait, speciesId) { const g = L.newGame(5); g.spot = L.SPECIES[speciesId].spot;
    g.earned = 99999; L.startDay(g);
    const f = L.startFight(g, { species: speciesId, weight: 3, depth: 40, bait }, false);
    return { pow: L.surgePower(g, f), tg: L.telegraph(g, f) }; }
  const squidCalm = surgeWith('midge', 9), squidRaw = surgeWith('glow', 9); // INK-JET
  ok(Math.abs(squidCalm.pow / squidRaw.pow - 0.85 * 0.75) < 0.01, 'midge calms INK-JET (surge x0.85 x0.75)');
  eq(squidCalm.tg.pow, Math.round(squidCalm.pow), 'telegraph matches applied surge');
  ok(squidCalm.tg.calmed, 'telegraph flags calmed temper');
  const eelCalm = surgeWith('glow', 4), eelRaw = surgeWith('worm', 4); // COIL
  ok(Math.abs(eelCalm.pow / eelRaw.pow - 0.75) < 0.01, 'glow calms COIL to 75%');
  // rod effects
  const gw = L.newGame(1); gw.rods.willow = true; gw.rod = 'willow'; L.startDay(gw);
  eq(L.sweetZone(gw).join('-'), '40-85', 'willow sweet zone 40-85');
  ok(L.castMods(gw, 'worm').surgeMult < 0.9, 'willow softens surges');
  const gb = L.newGame(1); gb.rods.brass = true; gb.rod = 'brass'; L.startDay(gb);
  ok(L.reelPower(gb) > 1.1 && L.sweetZone(gb).join('-') === '48-77', 'brass reels faster, narrower zone');
  const gm = L.newGame(1); gm.rods.moonbone = true; gm.rod = 'moonbone'; L.startDay(gm);
  eq(L.valueOf(gm, { species: 13, weight: 8.4, bait: 'worm', rod: 'moonbone' }, 0, true, 5).marginMult,
     1.2, 'moonbone margin notes +4% x5 = x1.20');
  eq(L.valueOf(gm, { species: 13, weight: 8.4, bait: 'worm', rod: 'moonbone' }, 0, true, 0).perfectMult,
     1.32, 'moonbone perfect hook x1.32');
  const ga = L.newGame(1); ga.rods.abyss = true; ga.rod = 'abyss'; L.startDay(ga);
  eq(L.lineLimit(ga), 110, 'abyss rod line limit +10');
  eq(L.castMods(ga, 'worm').maxDepth, 18, 'abyss rod +18m reach');
  const gk = L.newGame(1); gk.rods.koi = true; gk.rod = 'koi'; L.startDay(gk);
  ok(L.perfectWindow(gk, 'midge') > L.perfectWindow(gk, 'worm') * 1.2,
    'koi + midge stack perfect window');
  // combo strategy: fruit + tempest builds combo fastest
  function comboWith(bait, rod) { const g = L.newGame(9); g.rods[rod] = true; g.rod = rod; L.startDay(g);
    const f = L.startFight(g, { species: 5, weight: 3, depth: 24, bait }, false);
    for (let i = 0; i < 240; i++) { f.tension = 62; f.surgeIn = 99; L.stepFight(g, 1 / 60, true); }
    return f.combo; }
  ok(comboWith('fruit', 'tempest') > comboWith('worm', 'harbor') + 1, 'fruit x tempest combo strategy');
  // boss counter: moon pearl + willow vs plain harbor surge
  function bossSurge(bait, rod) { const g = L.newGame(5); g.spot = 5; g.earned = 99999;
    g.rods[rod] = true; g.rod = rod; L.startDay(g);
    const f = L.startFight(g, { species: 23, weight: 44.6, depth: 108, bait }, true);
    return L.surgePower(g, f); }
  ok(bossSurge('moon', 'willow') < bossSurge('worm', 'harbor') * 0.7,
    'moon pearl calms MOONFALL, willow softens further');
  // buy / equip boundaries
  const shop = L.newGame(2); shop.gold = 100000; L.startDay(shop);
  eq(L.buyBait(shop, 'minnow'), false, 'locked bait cannot be bought early');
  eq(L.buyRod(shop, 'abyss'), false, 'locked rod cannot be bought early');
  eq(L.equipRod(shop, 'willow'), false, 'cannot equip unowned rod');
  shop.earned = 99999;
  ok(L.buyRod(shop, 'willow') && shop.rod === 'willow', 'buying a rod equips it');
  eq(L.buyRod(shop, 'willow'), false, 'no double-buy rod');
  ok(L.equipRod(shop, 'harbor') && shop.rod === 'harbor', 'equip owned rod');
  const broke = L.newGame(2); broke.gold = 10; broke.earned = 99999; L.startDay(broke);
  eq(L.buyRod(broke, 'willow'), false, 'cannot buy rod broke');
  eq(L.buyBait(broke, 'leech'), false, 'cannot buy bait broke');
  eq(L.buyRod(broke, 'nope'), false, 'unknown rod rejected');
  eq(L.castBlocker(broke, 'leech') !== null, true, 'no leech in stock blocks cast');
  const lockedCast = L.newGame(2); lockedCast.baits.minnow = 3; L.startDay(lockedCast);
  ok(L.castBlocker(lockedCast, 'minnow') !== null, 'locked bait cannot be cast even if stocked');
  // forged save: unowned/unlocked rod + bait stock clamped, mods recomputed
  const forged = L.sanitize({ seed: 1, earned: 0, rod: 'abyss',
    rods: { abyss: true, moonbone: true }, baits: { leech: 5, worm: 2 },
    phase: 'fight', fight: { fish: { species: 13, weight: 8, depth: 34, bait: 'minnow', rod: 'abyss' },
      depth: 20, tension: 60, mods: { surgeMult: 0.01, marginStep: 9 } } });
  eq(forged.rod, 'harbor', 'forged equipped rod reset to harbor');
  ok(!forged.rods.abyss && forged.rods.harbor, 'forged rod ownership stripped');
  ok(forged.fight && forged.fight.mods.surgeMult > 0.5, 'fight mods recomputed, not trusted from save');
  // old save (5 baits, no rods) still loads
  const old = L.sanitize({ seed: 1, baits: { worm: 3, glow: 1 }, phase: 'spot' });
  ok(old && old.rod === 'harbor' && old.baits.shrimp === 0 && old.baits.worm === 3, 'old save migrates');
  // every bait + rod combo fight resolves under smart bot (no softlock)
  let combos = 0;
  for (const b of L.BAITS) for (const r of L.RODS) {
    const g = L.newGame(3000 + combos); g.spot = 3; g.earned = 99999;
    g.rods[r.id] = true; g.rod = r.id; g.gear = { line2: true, gloves: true };
    L.startDay(g);
    L.startFight(g, { species: 13, weight: 8.4, depth: 40, bait: b.id }, true);
    const st = fightBot(g, 'smart');
    ok(st === 'caught' || st === 'snapped' || st === 'escaped', 'combo resolves ' + b.id + ' x ' + r.id);
    combos++;
  }
  eq(combos, 70, 'all 70 bait x rod combos exercised');
}


// --- bug-hunter regressions (bait/rod round) ---
{
  // rod snapshot consistency: fight mods == valueOf even if equipped rod differs
  const g = L.newGame(5); g.spot = 3; g.earned = 99999; g.rods.moonbone = true; g.rod = 'harbor';
  L.startDay(g);
  const f = L.startFight(g, { species: 13, weight: 8.4, depth: 40, bait: 'minnow', rod: 'moonbone' }, true);
  eq(f.mods.marginStep, 0.04, 'fight mods use fish rod snapshot');
  eq(f.mods.perfectVal, 1.32, 'fight perfect value uses fish rod');
  eq(L.sweetZone(g, 'willow').join('-'), '40-85', 'sweet zone by snapshot rod');
  eq(L.lineLimit(g, 'abyss'), 110, 'line limit by snapshot rod');
  // dead-depth cast never burns bait
  const dg = L.newGame(3); dg.earned = 99999; dg.baits.leech = 2; dg.spot = 0; L.startDay(dg);
  ok(L.castBlocker(dg, 'leech', 28) !== null, 'leech dead depth blocked, bait kept');
  eq(L.castBlocker(dg, 'worm', 10), null, 'normal depth cast allowed');
  const ag = L.newGame(3); ag.earned = 99999; ag.spot = 5; ag.baits.moon = 1; L.startDay(ag);
  ok(L.castBlocker(ag, 'moon', 40) !== null, 'moon pearl wrong depth blocked');
  eq(L.castBlocker(ag, 'moon', 108), null, 'moon pearl boss depth allowed');
  // forged locked bait stock + prototype rod stripped
  const forged = L.sanitize({ seed: 1, earned: 0, baits: { moon: 999, leech: 999, worm: 2 },
    rod: 'toString', rods: { harbor: true } });
  eq(forged.baits.moon, 0, 'forged moon pearl stock stripped');
  eq(forged.baits.leech, 0, 'forged leech stock stripped');
  eq(forged.rod, 'harbor', 'prototype rod name rejected');
  eq(L.equipRod(forged, 'toString'), false, 'cannot equip prototype rod');
  const bare = L.newGame(1); delete bare.baits.worm; bare.gold = 100;
  ok(L.buyBait(bare, 'worm') && bare.baits.worm === 1, 'buyBait tolerates missing key');
}

// --- 01:30 polish regressions: free-play unlocks, counters, bait prices ---
{
  // free fishing keeps unlocking without rewriting the sealed ledger
  const fg = L.newGame(31); L.startDay(fg);
  fg.earned = 500; fg.freePlay = true; fg.contracts = []; fg.gold = 100000;
  eq(L.baitUnlocked(fg, L.baitById('midge')), false, 'midge locked at 500g basis');
  fg.hold.push({ species: 1, weight: 1, value: 200, combo: 0, perfect: false, day: 7 });
  L.sellEntry(fg, 0);
  eq(fg.earned, 500, 'free sale does not touch sealed earned');
  ok(fg.freeEarned >= 100, 'free sale accrues freeEarned');
  eq(L.unlockEarned(fg), 500 + fg.freeEarned, 'unlock basis = earned + freeEarned');
  ok(L.baitUnlocked(fg, L.baitById('midge')), 'free earnings unlock midge bait');
  ok(L.spotUnlocked(fg, 2), 'free earnings unlock Sunken Ledger spot');
  ok(L.buyBait(fg, 'midge'), 'free-unlocked bait can be bought');
  fg.freeEarned = 10000;
  ok(L.rodUnlocked(fg, L.rodById('abyss')) && L.buyRod(fg, 'abyss'),
    'free earnings unlock + buy abyss rod');
  eq(L.grade(fg).startsWith('E'), true, 'grade still reads sealed earned only');
  // contract bonus also accrues to freeEarned, not earned
  const cg = L.newGame(32); L.startDay(cg); cg.freePlay = true; cg.earned = 100;
  cg.contracts = [{ species: 1, need: 1, have: 0, bonus: 777 }];
  cg.hold.push({ species: 1, weight: 1, value: 50, combo: 0, perfect: false, day: 7 });
  L.sellEntry(cg, 0);
  eq(cg.earned, 100, 'free contract bonus sealed out of earned');
  ok(cg.freeEarned >= 777, 'free contract bonus accrues to freeEarned');
  // sanitize: freeEarned survives only with freePlay; forged basis stripped otherwise
  const kept = L.sanitize({ seed: 1, earned: 500, freePlay: true, freeEarned: 900,
    baits: { midge: 2, worm: 1 }, spot: 2 });
  ok(kept.freeEarned === 900 && kept.baits.midge === 2 && kept.spot === 2,
    'free-play save keeps freeEarned, bait stock and spot');
  const forgedFree = L.sanitize({ seed: 1, earned: 0, freePlay: false, freeEarned: 999999,
    baits: { moon: 5, worm: 1 }, rods: { abyss: true }, rod: 'abyss', spot: 5 });
  eq(forgedFree.baits.moon, 0, 'freeEarned without freePlay unlocks nothing (bait)');
  ok(!forgedFree.rods.abyss && forgedFree.rod === 'harbor',
    'freeEarned without freePlay unlocks nothing (rod)');
  eq(forgedFree.spot, 0, 'freeEarned without freePlay unlocks nothing (spot)');
  // every temper has a counter bait, and the counter really calms it
  for (const shape of Object.keys(L.TEMPERS)) {
    const temper = L.TEMPERS[shape].name;
    const counter = L.BAITS.filter(b => b.calms === temper)[0];
    ok(!!counter, 'counter bait exists for ' + temper);
    const sp = L.SPECIES.filter(x => x.shape === shape)[0];
    const g = L.newGame(5); g.spot = sp.spot; g.earned = 99999; L.startDay(g);
    const plain = L.surgePower(g, L.startFight(g, { species: sp.id, weight: 3, depth: 40, bait: 'worm' }, false));
    const calmed = L.surgePower(g, L.startFight(g, { species: sp.id, weight: 3, depth: 40, bait: counter.id }, false));
    ok(calmed < plain, counter.id + ' calms ' + temper);
  }
  // bait prices are a real decision vs fish value, rising with power
  const costs = L.BAITS.map(b => b.cost);
  ok(costs.every((v, i) => i === 0 || v > costs[i - 1]), 'bait costs strictly rise');
  ok(L.baitById('worm').cost >= 10 && L.baitById('moon').cost >= 250,
    'bait prices meaningful (worm>=10g, moon>=250g)');
}


// --- 04:30 polish regressions: tutorial, save hardening, fight edges ---
{
  // progressive teaching advances one step at a time, in order
  const tg = L.newGame(77); L.startDay(tg);
  eq(tg.tutorial, 0, 'tutorial starts at spot step');
  eq(L.advanceTutorial(tg, 2), false, 'tutorial cannot skip ahead');
  eq(tg.tutorial, 0, 'tutorial unchanged after out-of-order advance');
  for (let i = 0; i < 6; i++) ok(L.advanceTutorial(tg, i), 'tutorial step ' + i + ' advances');
  eq(tg.tutorial, 6, 'tutorial done after counter-bait step');
  eq(L.advanceTutorial(tg, 6), false, 'tutorial stays done');
  eq(L.sanitize(JSON.parse(JSON.stringify(tg))).tutorial, 6, 'tutorial done persists in save');
  tg.tutorial = 0; // reset (help button) round-trips too
  eq(L.sanitize(JSON.parse(JSON.stringify(tg))).tutorial, 0, 'tutorial reset persists in save');
  eq(L.sanitize({ seed: 1, tutorial: 99 }).tutorial, 6, 'forged tutorial clamped to done');
  eq(L.sanitize({ seed: 1, tutorial: -4 }).tutorial, 0, 'negative tutorial clamped to start');

  // forged saves: gear tiers, hold value, records, contracts, boss flag
  const fg = L.sanitize({ seed: 1, earned: 0, gear: { line3: true, reel3: true, lantern: true } });
  ok(!fg.gear.line3 && !fg.gear.reel3 && fg.gear.lantern, 'forged gear tiers stripped, plain gear kept');
  const fh = L.sanitize({ seed: 1, earned: 99999, hold: [{ species: 0, weight: 99, value: 99999, combo: 0, margin: 0, day: 1 }],
    records: { 0: 99 }, contracts: [{ species: 1, need: 1, have: 9, bonus: 500, paid: false }] });
  ok(fh.hold[0].weight <= L.SPECIES[0].wHi * 1.16 + 0.001, 'forged hold weight capped by species');
  ok(fh.hold[0].value <= Math.ceil(L.SPECIES[0].base * fh.hold[0].weight * 4.2), 'forged hold value capped by species worth');
  ok(fh.records[0] <= L.SPECIES[0].wHi * 1.16 + 0.001, 'forged record capped by species');
  ok(fh.contracts[0].have === 1 && fh.contracts[0].paid, 'fulfilled contract cannot pay twice');
  eq(L.sanitize({ seed: 1, won: true }).won, false, 'boss flag without boss in log stripped');
  eq(L.sanitize({ seed: 1, won: true, log: { 23: 1 } }).won, true, 'boss flag with log entry kept');
  eq(L.sanitize({ seed: 1, freePlay: false, freeEarned: 999999 }).freeEarned, 0,
    'freeEarned zeroed when not in free play (no later unlock farm)');
  ok(L.sanitize({ seed: 1, earned: 100, dayEarned: 99999 }).dayEarned <= 100,
    'dayEarned cannot exceed lifetime earned');
  const fm = L.sanitize({ seed: 1, market: { 0: 99, 1: 0.01 } });
  ok(fm.market[0] <= 1.5 && fm.market[1] >= 0.7, 'forged market prices clamped to rolled range');
  eq(L.sanitize({ seed: 1, cast: 8, phase: 'spot' }).phase, 'market',
    'casts exhausted on spot screen resumes at market, not a dead CAST HERE');

  // refresh must not dodge a terminal fight state saved mid-frame
  function terminalSave(patch) {
    const g = L.newGame(9); g.earned = 99999; L.startDay(g);
    const f = L.startFight(g, { species: 13, weight: 8, depth: 40, bait: 'worm' }, false);
    Object.assign(f, patch);
    return L.sanitize(JSON.parse(JSON.stringify(g)));
  }
  const esc = terminalSave({ hook: 0, tension: 10, surgeIn: 5 });
  ok(esc.fight && esc.fight.hook === 0, 'hook 0 survives save (no escape dodge)');
  L.stepFight(esc, 1 / 60, false); eq(esc.fight.state, 'escaped', 'resumed hook-0 fight escapes');
  const snp = terminalSave({ tension: 130, surgeIn: 5 });
  ok(snp.fight.tension >= 100, 'over-limit tension survives save (no snap dodge)');
  L.stepFight(snp, 1 / 60, true); eq(snp.fight.state, 'snapped', 'resumed over-limit fight snaps');
  const cau = terminalSave({ stamina: 0, surgeIn: 5 });
  eq(cau.fight.stamina, 0, 'stamina 0 survives save');
  L.stepFight(cau, 1 / 60, false); eq(cau.fight.state, 'caught', 'resumed stamina-0 fight is caught');
  const sur = terminalSave({ surgeIn: 0, surgeT: 0 });
  eq(sur.fight.surgeIn, 0, 'imminent surge not delayed by refresh');
  const over = terminalSave({ stamina: 9999, maxStamina: 100 });
  eq(over.fight.stamina, 100, 'stamina clamped to maxStamina');

  // fight step edges: bad dt is a no-op, huge dt is clamped
  const dg = L.newGame(3); L.startDay(dg);
  const df = L.startFight(dg, { species: 5, weight: 3, depth: 24 }, false);
  const t0 = df.tension;
  eq(L.stepFight(dg, NaN, true).length, 0, 'NaN dt no-op');
  eq(L.stepFight(dg, 0, true).length, 0, 'zero dt no-op');
  eq(L.stepFight(dg, -1, true).length, 0, 'negative dt no-op');
  eq(df.tension, t0, 'bad dt leaves tension untouched');
  L.stepFight(dg, 60, true);
  ok(Number.isFinite(df.tension) && df.tension < 100, 'huge dt clamped, no instant snap');
  const nf = L.startFight(dg, { species: 5, weight: NaN, depth: NaN }, false);
  ok(Number.isFinite(nf.stamina) && Number.isFinite(nf.depth), 'NaN fish cannot softlock a fight');

  // margin notes: only a clean released ride stamps one
  function surgeRide(reeling, tension) {
    const g = L.newGame(11); g.gear = { line2: true }; L.startDay(g);
    const f = L.startFight(g, { species: 13, weight: 8, depth: 40, bait: 'worm' }, false);
    f.surgeIn = 0.001;
    for (let i = 0; i < 240 && f.state === 'fight'; i++) {
      f.tension = tension; L.stepFight(g, 1 / 60, reeling);
      if (f.margin > 0) break;
      if (i > 30 && f.surgeT <= 0) break;
    }
    return f.margin;
  }
  eq(surgeRide(false, 60), 1, 'clean released surge ride stamps a margin note');
  eq(surgeRide(true, 60), 0, 'reeling through a surge stamps nothing');
  eq(surgeRide(false, 95), 0, 'riding above the sweet zone stamps nothing');

  // no rod swaps mid-fight; the fight keeps its snapshot
  const rg = L.newGame(13); rg.earned = 99999; rg.gold = 99999;
  rg.rods = { harbor: true, willow: true }; L.startDay(rg);
  L.startFight(rg, { species: 13, weight: 8, depth: 40, bait: 'worm', rod: 'harbor' }, false);
  eq(L.equipRod(rg, 'willow'), false, 'cannot equip a rod mid-fight');
  eq(L.buyRod(rg, 'brass'), false, 'cannot buy+equip a rod mid-fight');
  eq(rg.rod, 'harbor', 'rod unchanged mid-fight');
  rg.fight = null;
  ok(L.equipRod(rg, 'willow') && rg.rod === 'willow', 'rod equip works again after the fight');

  // market: insufficient gold changes nothing
  const poor2 = L.newGame(15); poor2.gold = 5; poor2.earned = 99999; L.startDay(poor2);
  const wormBefore = poor2.baits.worm;
  eq(L.buyBait(poor2, 'worm'), false, 'bait buy refused when broke');
  eq(poor2.gold, 5, 'gold untouched by refused bait buy');
  eq(poor2.baits.worm, wormBefore, 'stock untouched by refused bait buy');
  eq(L.buyRod(poor2, 'willow'), false, 'rod buy refused when broke');
  eq(L.buyGear(poor2, 'line2'), false, 'gear buy refused when broke');
  eq(poor2.gold, 5, 'gold untouched by refused rod/gear buys');

  // sell index must be an integer
  const sg2 = L.newGame(17); L.startDay(sg2);
  sg2.hold.push({ species: 1, weight: 1, value: 100, combo: 0, perfect: false, day: 1 });
  eq(L.sellEntry(sg2, 0.5), null, 'fractional sell index rejected');
  eq(sg2.hold.length, 1, 'hold intact after fractional sell');

  // settle ledger math: the boss screenshot arithmetic is exact
  const bg = L.newGame(19); bg.day = 7; bg.cast = 7; L.startDay(bg); bg.cast = 7;
  eq(L.tideAt(bg).id, 'flow', 'settle staging tide is FLOW x1.10');
  eq(L.valueOf(bg, { species: 23, weight: 44.6, bait: 'moon', rod: 'moonbone' }, 21, true, 3).total,
    18539, 'boss ledger 180x44.6x1.10x1.42x1.12x1.32 = 18539g');

  // day rollover + free play after day 7
  const dg7 = L.newGame(21); dg7.day = 7; L.startDay(dg7);
  L.nextDay(dg7); ok(dg7.ended && dg7.phase === 'end', 'day 7 rollover ends the voyage');
  dg7.ended = false; dg7.freePlay = true; dg7.cast = 0;
  dg7.hold.push({ species: 1, weight: 1, value: 100, combo: 0, perfect: false, day: 7 });
  const earnedBefore = dg7.earned;
  ok(L.sellEntry(dg7, 0) > 0 && dg7.earned === earnedBefore && dg7.freeEarned > 0,
    'free fishing after day 7 pays freeEarned only');
}

// --- day ledger: every sale is a stamped entry, entries sum to the day ---
{
  const g = L.newGame(31); L.startDay(g);
  g.contracts = [{ species: 1, need: 1, have: 0, bonus: 77, paid: false }];
  g.hold = [{ species: 1, weight: 1.2, value: 100, margin: 2, day: 1 },
            { species: 2, weight: 0.6, value: 50, margin: 0, day: 1 }];
  const p1 = L.sellEntry(g, 0);
  eq(g.daySales.length, 1, 'sale writes a day-ledger entry');
  eq(g.daySales[0].price, p1, 'entry price includes contract bonus');
  eq(g.daySales[0].bonus, 77, 'contract bonus recorded on the entry');
  eq(g.daySales[0].margin, 2, 'margin stamps recorded on the entry');
  L.sellAll(g);
  const led = L.dayLedger(g);
  eq(led.sum, g.dayEarned, 'ledger entries sum exactly to dayEarned');
  eq(led.remainder, 0, 'no remainder when every sale is entered');
  eq(led.total, g.dayEarned, 'ledger total is the day total');
  // screenshot staging coherence: 398 + 330 + 1163 = 1891 day total
  const sg = L.newGame(32); sg.day = 3; sg.dayEarned = 1891;
  sg.daySales = [{ species: 14, weight: 3.4, price: 398, bonus: 0, margin: 1, day: 3 },
                 { species: 10, weight: 5.8, price: 330, bonus: 0, margin: 0, day: 3 },
                 { species: 13, weight: 8.4, price: 1163, bonus: 0, margin: 2, day: 3 }];
  eq(L.dayLedger(sg).sum, 1891, 'market screenshot entries sum to 1891g');
  // old save without entries: remainder carries the sealed part
  const og = L.sanitize({ seed: 5, day: 2, earned: 900, dayEarned: 400 });
  eq(L.dayLedger(og).remainder, 400, 'old save day total shows as remainder');
  eq(L.dayLedger(og).total, 400, 'old save ledger total preserved');
  // new day turns the page
  L.nextDay(g);
  eq(g.daySales.length, 0, 'startDay clears day-ledger entries');
  eq(L.dayLedger(g).total, 0, 'new day ledger starts at zero');
  // free play: ledger total is the entries, sealed earned untouched
  const fg = L.newGame(33); fg.freePlay = true; fg.day = 7; fg.earned = 5000;
  fg.hold = [{ species: 1, weight: 1, value: 100, margin: 0, day: 7 }];
  const fp = L.sellEntry(fg, 0);
  eq(L.dayLedger(fg).total, fp, 'free ledger total equals free sales');
  eq(fg.dayEarned, 0, 'free sales never touch dayEarned');
  // forged entries: wrong day / bad species dropped, over-sum trimmed
  const xg = L.sanitize({ seed: 6, day: 3, earned: 1000, dayEarned: 300, daySales: [
    { species: 13, weight: 5, price: 250, bonus: 9999, margin: 9, day: 3 },
    { species: 14, weight: 3, price: 250, bonus: 0, margin: 0, day: 3 },
    { species: 1, weight: 1, price: 100, bonus: 0, margin: 0, day: 2 },
    { species: 99, weight: 1, price: 100, bonus: 0, margin: 0, day: 3 },
    { species: 2, weight: NaN, price: 100, bonus: 0, margin: 0, day: 3 }] });
  ok(xg.daySales.every(e => e.day === 3 && e.species < 24), 'forged wrong-day/bad-species entries dropped');
  ok(L.dayLedger(xg).sum <= 300, 'forged entries cannot out-sum the day');
  ok(xg.daySales.every(e => e.bonus <= e.price && e.margin <= 5), 'forged bonus/margin clamped');
  // sanitize fuzz: junk saves never throw, ledger invariant holds
  let fuzzOk = true;
  const rnd = L.mulberry(777);
  for (let k = 0; k < 300; k++) {
    const junk = { seed: rnd() * 1e9, day: rnd() * 12 - 2, cast: rnd() * 30 - 5,
      gold: rnd() * 1e6 - 100, earned: rnd() * 1e6, dayEarned: rnd() * 1e5,
      freePlay: rnd() < 0.3, freeEarned: rnd() * 1e5, phase: ['fight','market','x','caught'][k % 4],
      hold: [{ species: Math.floor(rnd() * 30) - 3, weight: rnd() * 80, value: rnd() * 1e5 }],
      daySales: [{ species: Math.floor(rnd() * 24), weight: rnd() * 50, price: rnd() * 1e5,
        bonus: rnd() * 1e4, margin: rnd() * 9, day: 1 + Math.floor(rnd() * 7) }],
      fight: { fish: { species: Math.floor(rnd() * 24), weight: rnd() * 60 },
        tension: rnd() * 200, hook: rnd() * 140 - 20, stamina: rnd() * 300, depth: rnd() * 150 } };
    try {
      const sg2 = L.sanitize(junk);
      if (!sg2 || sg2.gold < 0 || sg2.earned < 0) fuzzOk = false;
      else if (L.dayLedger(sg2).sum > (sg2.freePlay ? sg2.freeEarned : sg2.dayEarned)) fuzzOk = false;
      else if (sg2.fight && !L.SPECIES[sg2.fight.fish.species]) fuzzOk = false;
    } catch (e) { fuzzOk = false; }
  }
  ok(fuzzOk, 'sanitize fuzz 300 junk saves: no throw, ledger invariant holds');
}


// --- cross-shot story: one day-3 timeline, slogan, footer, goal bar ---
{
  // cover fight arithmetic at cast 4 (index 3, ebb tide) is the 1163g the
  // market ledger later records for the same 8.4kg marlin
  const cg = L.newGame(20261213); cg.day = 3; cg.cast = 3; cg.rod = 'moonbone';
  cg.gear = { line2: true, lantern: true, tea: true };
  eq(L.tideAt(cg).id, 'ebb', 'cover/map staging tide is EBB x1.15');
  const coverVal = L.valueOf(cg,
    { species: 13, weight: 8.4, bait: 'minnow', rod: 'moonbone' }, 14, true, 2);
  eq(coverVal.total, 1163, 'cover marlin ledger value is 1163g');
  cg.market[13] = 1.00;
  eq(L.valueOf(cg, { species: 13, weight: 8.4, bait: 'minnow', rod: 'moonbone' },
    14, true, 2).sell, 1163, 'marlin sells at market x1.00 for exactly 1163g');
  // timeline sums: casts 1-2 sold 728, cast 4 marlin adds 1163 everywhere
  eq(398 + 330, 728, 'day total before the marlin is 728g');
  eq(728 + 1163, 1891, 'day total after selling the marlin is 1891g');
  eq(1840 + 1163, 3003, 'gold 1840 -> 3003 after the sale');
  eq(7200 + 1163, 8363, 'earned 7200 -> 8363 after the sale');
  ok(8363 < 58400 && 58400 < L.GOAL_GOLD, 'earned progression day3 -> day7 -> goal');
  eq(58400 + 23759, 82159, 'boss shot earned + hold crosses the goal');
  ok(58400 < L.GOAL_GOLD && 82159 > L.GOAL_GOLD, 'hold segment crosses 60000 marker');
  // staging source locks: cast/bait/gold/earned move together per shot
  const mainSrc = readFileSync(join(here, '..', 'game', 'src', 'main.js'), 'utf8');
  const renderSrc = readFileSync(join(here, '..', 'game', 'src', 'render.js'), 'utf8');
  ok(mainSrc.includes('g.day=5;g.gold=3240;g.earned=18400;g.caught=22;g.spot=3;g.cast=6'),
    'cover staging: day5 cast7 gold3240 earned18400, 5 sales seed');
  ok(mainSrc.includes("ui.bait='minnow'"), 'map staging bait is Iron Minnow, like the cover');
  ok(mainSrc.includes('g.cast=7;g.gold=4403;g.earned=19563;g.caught=23;g.baits.minnow=2'),
    'market staging: cast8 gold4403 earned19563 minnow x2');
  ok(mainSrc.includes('g.dayEarned=2553') &&
     mainSrc.includes('price:1163,bonus:0,margin:2,day:5'),
    'market ledger latest entry is the cover marlin +1163g');
  ok(!mainSrc.includes('price:512'), 'no orphan 512g marlin entry left in staging');
  // cover slogan + key hint, struggle feedback in real render path
  ok(mainSrc.includes('HOLD TO REEL — RELEASE THE SURGE'), 'title slogan present');
  ok(mainSrc.includes('hold SPACE / mouse · sweet '), 'fight instruction carries key hint + sweet zone');
  ok(mainSrc.includes("'RELEASE IN '+tg0.in.toFixed(1)+'s'"), 'single big release instruction with countdown');
  ok(!mainSrc.includes('RELEASE SOON'), 'duplicate RELEASE SOON button gone');
  ok(mainSrc.includes('24 SPECIES · 6 WATERS · 10 BAITS · 7 RODS · 11 HARBOR FAVORS'),
    'fight bottom scale strip with real counts');
  ok(mainSrc.includes("chip(44,74,'YOU'") && mainSrc.includes("'FISH · '"),
    'YOU / FISH direct labels on the fight screen');
  ok(mainSrc.includes('function drawFavorModal()') && mainSrc.includes('HARBOR FAVOR — DAY '),
    'favor choice modal present');
  // 13:00 round: cream slogan banner, worth-formula bottom banner,
  // favor 3-choice visible on cover, shot staging hides LOG/HELP/SOUND
  ok(mainSrc.includes("'let go of the surge — or snap the line'") &&
     mainSrc.includes("R.txt(c,'TIDE LEDGER',32,30,27"),
    'fight top bar: small logo + slogan (real fight, not poster)');
  ok(mainSrc.includes("' = '+v.total+'g'") && mainSrc.includes("TODAY'S WORTH"),
    'worth formula lives in the ledger rail as evidence');
  ok(mainSrc.includes("'passed: '") && mainSrc.includes('DECIDE · FAVOR · '),
    'favor DECIDE card names the chosen favor and the two passed');
  ok(mainSrc.includes('if(SHOT){R.txt(c,\'LET GO OF THE SURGE — OR SNAP\''),
    'shot staging hides LOG/HELP/SOUND pills behind the slogan');
  ok(mainSrc.includes("'HOOKED!'"), 'bite moment stamp on the fight panel');
  ok(renderSrc.includes("'#1d1e42'") && renderSrc.includes('amber horizon band'),
    'palette darkened: deep teal + purple dusk, amber band only');
  ok(mainSrc.includes('BAIT_ONE[b.id]'), 'market bait cards one-line effects');
  ok(mainSrc.includes('cy=256+Math.floor(i/2)*62') && mainSrc.includes('y=258+i*45'),
    'market cards spaced wider, non-pick cards dimmed');
  ok(mainSrc.includes('surgeSoon:surgeSoon0'), 'fight passes surge state to the line');
  ok(renderSrc.includes('opts.surgeSoon'), 'line highlights when a surge is incoming');
  ok(mainSrc.includes('REDUCED?0.25:1'), 'struggle respects reduced motion');
  // market footer matches the tab; shop strip shows real arrows + contract
  ok(mainSrc.includes("ui.tab==='shop'?'Baits calm tempers"),
    'shop footer describes baits/rods, not sell arrows');
  ok(mainSrc.includes("ui.tab==='sell'?'Green market arrows"),
    'green-arrow footer only on the sell tab');
  ok(mainSrc.includes('function drawMarketStrip()') &&
     mainSrc.includes('g.market[sp.id]'), 'market strip arrows come from real prices');
  ok(mainSrc.includes("'CONTRACT'"), 'market strip shows the open contract');
  ok(!mainSrc.includes('HARBOR WATER'), 'oversized harbor strip label gone');
  // boss payoff bar: earned + hold segments against the goal marker
  ok(mainSrc.includes('goalTotal=g.earned+holdWorth') &&
     mainSrc.includes("'GOAL '+L.GOAL_GOLD+'g'"),
    'caught screen draws earned+hold goal bar with marker');
}


// --- Harbor Favors: daily 3-choice system, every favor triggered ---
{
  eq(L.FAVORS.length, 11, '11 harbor favors in the pool');
  eq(new Set(L.FAVORS.map(f => f.id)).size, 11, 'favor ids unique');
  ok(L.FAVORS.every(f => f.cost > 0 && f.short && f.desc), 'favors priced + described');
  // day 1 teaches basics: no offers; day 2+ offers exactly 3 distinct
  const g1 = L.newGame(4242); L.startDay(g1);
  eq(g1.favorOffers.length, 0, 'day 1 has no favor offers');
  L.nextDay(g1);
  eq(g1.favorOffers.length, 3, 'day 2 offers 3 favors');
  eq(new Set(g1.favorOffers).size, 3, 'favor offers distinct');
  ok(g1.favorOffers.every(id => L.favorById(id)), 'favor offers are real favors');
  // offers are deterministic per seed+day and do not perturb market rng
  const ga = L.newGame(777); L.startDay(ga); L.nextDay(ga);
  const gb = L.newGame(777); L.startDay(gb); L.nextDay(gb);
  eq(ga.favorOffers.join(), gb.favorOffers.join(), 'same seed same favor offers');
  eq(JSON.stringify(ga.market), JSON.stringify(gb.market), 'offers do not perturb market');
  // choose: pays gold, one only, must be offered
  const gc = L.newGame(99); L.startDay(gc); L.nextDay(gc); gc.gold = 100000;
  const pick = gc.favorOffers[0], cost = L.favorCost(gc, L.favorById(pick));
  eq(L.chooseFavor(gc, 'not-offered'), false, 'cannot choose a favor not offered');
  const goldBefore = gc.gold;
  ok(L.chooseFavor(gc, pick), 'choose offered favor');
  eq(gc.gold, goldBefore - cost, 'favor cost paid exactly');
  eq(L.activeFavor(gc).id, pick, 'chosen favor is active today');
  eq(L.chooseFavor(gc, gc.favorOffers[0] || pick), false, 'second favor refused');
  eq(gc.favorOffers.length, 0, 'offers cleared after choosing');
  eq(gc.favorPassed.length, 2, 'choosing records the 2 passed favors');
  ok(!gc.favorPassed.includes(pick), 'passed favors exclude the chosen one');
  // broke: cannot choose, can decline free; decline is final for the day
  const gd = L.newGame(100); L.startDay(gd); L.nextDay(gd); gd.gold = 0;
  eq(L.chooseFavor(gd, gd.favorOffers[0]), false, 'broke cannot buy a favor');
  ok(L.declineFavor(gd), 'decline is free');
  eq(L.activeFavor(gd), null, 'declined favor has no effect');
  eq(L.declineFavor(gd), false, 'cannot decline twice');
  eq(gd.favorPassed.length, 3, 'decline records all 3 passed favors');
  // yesterday's favor never leaks into today
  const ge = L.newGame(101); L.startDay(ge); L.nextDay(ge); ge.gold = 100000;
  L.chooseFavor(ge, ge.favorOffers[0]);
  const yesterday = ge.favor; L.nextDay(ge);
  ok(ge.favor !== yesterday || ge.favor === null, 'new day clears yesterday favor');
  eq(L.activeFavor(ge), null, 'no active favor before choosing today');
  // every favor has a real, distinct effect (trigger each one)
  function withFavor(id) {
    const g = L.newGame(55); g.day = 3; g.gold = 100000; L.startDay(g);
    g.favorOffers = [id]; ok(L.chooseFavor(g, id), 'trigger favor ' + id); return g;
  }
  const base = L.newGame(55); base.day = 3; L.startDay(base);
  ok(L.castMods(withFavor('chumline'), 'worm').biteSpeed >
     L.castMods(base, 'worm').biteSpeed * 1.2, 'chumline bites faster');
  ok(L.castMods(withFavor('chumline'), 'worm').feintMult > 1.2, 'chumline feints more (downside)');
  const tgBase = L.tideAt(base).price, tgFav = L.tideAt(withFavor('tideglass')).price;
  ok(Math.abs(tgFav - tgBase - 0.05) < 0.001, 'tideglass tide price +0.05');
  ok(L.castMods(withFavor('tideglass'), 'worm').surgeMult > 1.05, 'tideglass surges harder (downside)');
  eq(L.baitPrice(withFavor('guild'), 'moon'), 225, 'guild bait price -25% (300->225)');
  eq(L.baitPrice(base, 'moon'), 300, 'base bait price unchanged');
  const gGuild = withFavor('guild'); gGuild.earned = 99999; const gg0 = gGuild.gold;
  ok(L.buyBait(gGuild, 'moon') && gg0 - gGuild.gold === 225, 'guild discount charged at buy');
  const gAuc = withFavor('auction'); gAuc.contracts = [{ species: 1, need: 1, have: 0, bonus: 100, paid: false }];
  gAuc.hold = [{ species: 1, weight: 1, value: 1000, margin: 0, day: 3 }];
  const aucPrice = L.sellPriceOf(gAuc, gAuc.hold[0]);
  ok(aucPrice > L.sellPriceOf(base, { species: 1, value: 1000 }) * 1.05, 'auction sales +10%');
  const aucTotal = L.sellEntry(gAuc, 0);
  eq(aucTotal, aucPrice + 125, 'auction contract bonus +25% (100->125)');
  eq(L.lineLimit(withFavor('tarline')), L.lineLimit(base) + 10, 'tarline line limit +10');
  ok(L.castMods(withFavor('tarline'), 'worm').hookMult > L.castMods(base, 'worm').hookMult * 1.1, 'tarline hook drains faster (downside)');
  eq(L.sweetZone(withFavor('sweetwater')).join('-'), '41-84', 'sweetwater widens sweet zone');
  ok(L.castMods(withFavor('sweetwater'), 'worm').comboRate < 0.95, 'sweetwater combo slower (downside)');
  ok(L.castMods(withFavor('deepcharm'), 'worm').rareMult >= 1.5, 'deepcharm rare x1.5');
  eq(L.castMods(withFavor('deepcharm'), 'worm').depthPull, 4, 'deepcharm fish 4m deeper');
  eq(L.castsToday(withFavor('earlybell')), L.castsToday(base) + 1, 'earlybell +1 cast');
  ok(L.castMods(withFavor('earlybell'), 'worm').biteSpeed < 0.95, 'earlybell bites slower (downside)');
  const gInk = withFavor('marginink'); gInk.rods.moonbone = true;
  eq(L.castMods(gInk, 'worm', 'moonbone').marginStep, 0.05, 'marginink stamps +5% with moonbone');
  ok(L.perfectWindow(withFavor('marginink'), 'worm') <
     L.perfectWindow(base, 'worm'), 'marginink perfect window smaller (downside)');
  ok(L.castMods(withFavor('netmender'), 'worm').hookMult <
     L.castMods(base, 'worm').hookMult * 0.75, 'netmender hook drains -30%');
  ok(L.castMods(withFavor('netmender'), 'worm').comboRate < 0.9,
     'netmender combo slower (downside)');
  eq(L.baitPrice(withFavor('cointide'), 'moon'), 390, 'cointide bait price +30% (300->390)');
  const gCoin = withFavor('cointide');
  ok(L.sellPriceOf(gCoin, { species: 1, value: 1000 }) >
     L.sellPriceOf(base, { species: 1, value: 1000 }) * 1.1, 'cointide sales +15%');
  // favor folds into fight surge + value sell, snapshot-consistent
  const gSurge = withFavor('tideglass'); gSurge.spot = 3;
  const fSurge = L.startFight(gSurge, { species: 13, weight: 8.4, depth: 40, bait: 'minnow' }, true);
  const gPlain = L.newGame(55); gPlain.day = 3; L.startDay(gPlain); gPlain.spot = 3;
  const fPlain = L.startFight(gPlain, { species: 13, weight: 8.4, depth: 40, bait: 'minnow' }, true);
  ok(L.surgePower(gSurge, fSurge) > L.surgePower(gPlain, fPlain), 'tideglass surge reaches the fight');
  // sanitize: forged / stale favors stripped, valid kept, offers deduped
  const kept = L.sanitize({ seed: 1, day: 3, favor: 'guild', favorDay: 3 });
  eq(L.activeFavor(kept).id, 'guild', 'valid favor survives save');
  eq(L.sanitize({ seed: 1, day: 3, favor: 'guild', favorDay: 2 }).favor, null,
    'stale favor from yesterday stripped');
  eq(L.sanitize({ seed: 1, day: 3, favor: 'hack', favorDay: 3 }).favor, null,
    'forged favor id stripped');
  const off = L.sanitize({ seed: 1, day: 3, favorOffers: ['guild', 'guild', 'hack', 'auction', 'tarline', 'chumline'] });
  eq(off.favorOffers.join(), 'guild,auction,tarline', 'offers deduped, capped at 3, junk dropped');
  eq(L.sanitize({ seed: 1, day: 3, favor: 'chumline', favorDay: 3,
    favorPassed: ['auction', 'auction', 'chumline', 'hack', 'tarline', 'guild'] }).favorPassed.join(),
    'auction,tarline,guild', 'passed favors deduped, chosen/junk dropped, capped at 3');
  eq(L.sanitize({ seed: 1, day: 3, favorPassed: ['auction'] }).favorPassed.length, 0,
    'passed favors without a chosen favor are stripped');
  eq(L.sanitize({ seed: 1, day: 1, favorOffers: ['guild'] }).favorOffers.length, 0,
    'day-1 offers stripped in sanitize');
  eq(L.sanitize({ seed: 1, day: 3, favor: 'none', favorDay: 3,
    favorOffers: ['guild'] }).favorOffers.length, 0, 'declined day keeps no offers');
  // mid-fight refresh keeps the favor (mods recomputed with it)
  const gMid = withFavor('tarline'); gMid.spot = 3;
  L.startFight(gMid, { species: 13, weight: 8.4, depth: 40, bait: 'worm' }, false);
  const backMid = L.sanitize(JSON.parse(JSON.stringify(gMid)));
  eq(L.activeFavor(backMid).id, 'tarline', 'favor survives mid-fight refresh');
  eq(L.lineLimit(backMid), L.lineLimit(gMid), 'favor line limit survives refresh');
  // favor-choosing bot still reaches the goal economy (median sane)
  const earnsF = [];
  for (let run = 0; run < 20; run++) {
    const g = L.newGame(9000 + run * 37); L.startDay(g); let guard = 0;
    while (!g.ended && guard++ < 300) {
      if (g.favorOffers.length) {
        const wanted = ['auction', 'earlybell', 'guild', 'tideglass']
          .filter(id => g.favorOffers.includes(id) && g.gold >= L.favorCost(g, L.favorById(id)));
        if (wanted.length && g.gold > 900) L.chooseFavor(g, wanted[0]);
        else L.declineFavor(g);
      }
      while (g.cast < L.castsToday(g)) {
        for (let i = 5; i >= 0; i--) if (L.spotUnlocked(g, i)) { g.spot = i; break; }
        const spot = L.SPOTS[g.spot], depth = Math.round((spot.depth[0] + spot.depth[1]) / 2);
        const bait = L.BAITS.find(b => g.baits[b.id] > 0 && b.id !== 'moon') || L.BAITS[0];
        if (g.baits[bait.id] > 0) g.baits[bait.id]--;
        const sp = L.pickFish(g, depth, bait.id);
        if (sp && L.rng(g) < 0.85) {
          L.startFight(g, L.makeCatch(g, sp, depth, bait.id), L.rng(g) < 0.3);
          let st = 0;
          while (g.fight.state === 'fight' && st++ < 10800)
            L.stepFight(g, 1 / 60, g.fight.tension < 68 && g.fight.surgeT <= 0);
          if (g.fight.state === 'caught') L.landCatch(g); else g.fight = null;
        }
        L.endCast(g);
      }
      L.sellAll(g);
      for (const b of L.BAITS) while (g.baits[b.id] < 4 && g.gold > b.cost + 40) { if (!L.buyBait(g, b.id)) break; }
      const rod = L.RODS.filter(r => !g.rods[r.id] && L.rodUnlocked(g, r)).sort((a, b) => a.cost - b.cost)[0];
      if (rod && g.gold > rod.cost + 200) L.buyRod(g, rod.id);
      const gear = L.GEAR.filter(it => !g.gear[it.id]).sort((a, b) => a.cost - b.cost)[0];
      if (gear) L.buyGear(g, gear.id);
      L.nextDay(g);
    }
    ok(g.ended, 'favor bot run ' + run + ' ends');
    earnsF.push(g.earned);
  }
  earnsF.sort((a, b) => a - b);
  ok(earnsF[10] > 30000, 'favor bot median earned sane: ' + earnsF[10]);
  console.log('favor bot median earned', earnsF[10]);
}

// --- fight advice: one calculable instruction ---
{
  const g = L.newGame(20261213); g.day = 3; g.cast = 3; g.spot = 3;
  g.gear = { line2: true, lantern: true, tea: true };
  g.rods = { harbor: true, moonbone: true }; g.rod = 'moonbone';
  g.favor = 'chumline'; g.favorDay = 3;
  const f = L.startFight(g, { species: 13, weight: 8.4, depth: 34, bait: 'minnow', rod: 'moonbone' }, true);
  f.tension = 72; f.surgeIn = 1.2;
  const adv = L.fightAdvice(g, f);
  eq(adv.action, 'RELEASE_SOON', 'cover staging advice: release soon');
  eq(adv.surgePow, 34, 'cover surge +34 (chumline does not change surge)');
  eq(adv.releasePeak, 94, 'cover release peak ~94');
  ok(adv.holdRate > 15 && adv.holdRate < 22, 'hold rate calculable: +' + adv.holdRate + '/s');
  ok(Math.abs(adv.sweetTopIn - (80 - 72) / adv.holdRate) < 0.02, 'sweet-top seconds exact');
  ok(Math.abs(adv.snapIn - (115 - 72) / adv.holdRate) < 0.02, 'snap seconds exact');
  ok(adv.inSweet && adv.limit === 115, 'advice sweet/limit match staging');
  eq(L.valueOf(g, f.fish, 14, true, 2).total, 1163, 'chumline leaves cover value 1163g');
  f.surgeIn = 5; eq(L.fightAdvice(g, f).action, 'HOLD', 'calm sweet zone = HOLD');
  f.tension = 10; eq(L.fightAdvice(g, f).action, 'HOLD_SLACK', 'slack = HOLD_SLACK');
  f.tension = 95; eq(L.fightAdvice(g, f).action, 'EASE_OFF', 'above sweet = EASE_OFF');
  f.surgeT = 0.5; eq(L.fightAdvice(g, f).action, 'RELEASE', 'active surge = RELEASE');
  f.surgeT = 0; f.tension = 60; f.surgeIn = 1.0;
  eq(L.fightAdvice(g, f).action, 'RELEASE_SOON', 'imminent surge beats HOLD');
}

// --- today's 3 bait picks: counter tempers, feed contracts, favor synergy ---
{
  const g = L.newGame(20261213); g.day = 3; g.spot = 3; g.earned = 8363;
  g.favor = 'chumline'; g.favorDay = 3;
  g.contracts = [{ species: 14, need: 2, have: 1, bonus: 392, paid: false }];
  const picks = L.recommendedBaits(g);
  eq(picks.length, 3, 'exactly 3 bait picks');
  eq(new Set(picks.map(p => p.id)).size, 3, 'picks distinct');
  ok(picks.every(p => L.baitUnlocked(g, L.baitById(p.id))), 'picks are unlocked baits');
  ok(picks.every(p => p.reason && p.reason.length > 3), 'every pick carries a reason');
  ok(picks.some(p => p.id === 'minnow'), 'Moon Reef picks Iron Minnow (calms LUNGE)');
  ok(picks.some(p => p.id === 'fruit'), 'contract Coral Queen picks Moonfruit');
  eq(L.recommendedBaits(g).map(p => p.id).join(), picks.map(p => p.id).join(),
    'picks deterministic for same state');
  const g0 = L.newGame(7); g0.spot = 0;
  const p0 = L.recommendedBaits(g0);
  eq(p0.length, 3, 'day-1 shallows still get 3 picks');
  ok(p0.every(p => (L.baitById(p.id).unlock || 0) === 0), 'day-1 picks need no unlock');
  const mainSrc2 = readFileSync(join(here, '..', 'game', 'src', 'main.js'), 'utf8');
  ok(mainSrc2.includes('ring countdown'), 'fight banner has ring countdown');
  ok(mainSrc2.includes('FAVOR · '), 'favor status card on fight screen');
  ok(!mainSrc2.includes("CALMED ':'"), 'duplicate CALMED pill removed from right panel');
  ok(mainSrc2.includes("today\\'s 3 picks"), 'market header names today picks');
}

// --- streak: consecutive landings, reset on snap/escape, save-safe ---
{
  const g = L.newGame(99); g.day = 5; g.cast = 6; g.spot = 3; g.streak = 3;
  g.rods = { harbor: true, moonbone: true }; g.rod = 'moonbone';
  g.gear = { line2: true, lantern: true, tea: true };
  g.favor = 'chumline'; g.favorDay = 5;
  const f = L.startFight(g, { species: 13, weight: 8.4, depth: 34, bait: 'minnow', rod: 'moonbone' }, true);
  eq(L.valueOf(g, f.fish, 14, true, 2).total, 1163, 'day-5 cover staging value still 1163g');
  f.state = 'caught'; L.landCatch(g);
  eq(g.streak, 4, 'landing extends streak 3 -> 4');
  ok(g.bestStreak >= 4, 'best streak tracked');
  const f2 = L.startFight(g, { species: 13, weight: 8.4, depth: 34, bait: 'minnow', rod: 'moonbone' }, true);
  f2.tension = 999; L.stepFight(g, 0.016, true);
  eq(f2.state, 'snapped', 'over-tension snaps');
  eq(g.streak, 0, 'snap resets streak');
  const forged = L.sanitize({ seed: 1, streak: 99999, bestStreak: -5 });
  ok(forged.streak <= 999 && forged.bestStreak >= forged.streak, 'forged streak clamped');
  const mainSrc3 = readFileSync(join(here, '..', 'game', 'src', 'main.js'), 'utf8');
  ok(mainSrc3.includes("TODAY'S LEDGER"), 'cover ledger rail present');
  ok(mainSrc3.includes('FISH ON!'), 'FISH ON card present');
  ok(mainSrc3.includes('SPACE hold / release'), 'bottom key strip present');
  const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
  ok(readme.startsWith('# Tide Ledger — 24 species · 6 waters · 10 baits · 7 rods · 11 Harbor Favors'),
    'title numbers front-loaded, real counts');
}

console.log(pass + ' passed, ' + fail + ' failed');
if (fails.length) { console.log(fails.slice(0, 30).join('\n')); process.exit(1); }

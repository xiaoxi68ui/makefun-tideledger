// TIDE LEDGER — market pricing · harbor favors · atlas · waters
// TIDE LEDGER — rules core (shared by browser + tests). No DOM here.
// Every number the player sees is computed here so the fight is arithmetic:
//   tension' = reelPull + surge - slackDecay ; sweet zone builds combo
//   value = round(base * weight * tideMult * comboMult * perfectMult)
(function (root) {
'use strict';
function mulberry(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function clamp(v,lo,hi){return v<lo?lo:v>hi?hi:v;}
function isSpecies(id){return Number.isInteger(id)&&id>=0&&id<SPECIES.length;}
function r2(v){return Math.round(v*100)/100;}

var TIDES=[
 {id:'low', name:'LOW TIDE',  depthShift:-6, price:1.00, icon:'▽', blurb:'Shallows exposed. Deep fish rise.'},
 {id:'flow',name:'FLOW TIDE', depthShift:0,  price:1.10, icon:'≋', blurb:'Current carries scent. Bites come fast.'},
 {id:'high',name:'HIGH TIDE', depthShift:8,  price:1.25, icon:'△', blurb:'Water over the reef. Rich fish, rich prices.'},
 {id:'ebb', name:'EBB TIDE',  depthShift:3,  price:1.15, icon:'≈', blurb:'The pull seaward. Strong surges, strong pay.'}
];
var SPOTS=[
 {id:'shallows',name:'Lantern Shallows',depth:[4,18], unlock:0,   hue:186, surge:0.85, desc:'Warm calm water. Surges pull soft.'},
 {id:'kelp',    name:'Kelp Cathedral',  depth:[12,34],unlock:200, hue:150, surge:0.95, desc:'Green pillars, shy hunters.'},
 {id:'wreck',   name:'The Sunken Ledger',depth:[22,48],unlock:600,hue:210,surge:1.05,desc:'A drowned counting-house. Coin-rich.'},
 {id:'reef',    name:'Moon Reef',       depth:[30,62],unlock:1400, hue:232, surge:1.10, desc:'Silver coral, silver prices.'},
 {id:'trench',  name:'Ink Trench',      depth:[48,86],unlock:3000,hue:232,surge:1.18,desc:'No light but yours. Hard surges.'},
 {id:'abyss',   name:'Lantern Abyss',   depth:[70,120],unlock:6000,hue:258,surge:1.25,desc:'Something old keeps the books here.'}
];
// species: [name, spotIdx, depthLo, depthHi, basePricePerKg, weightLo, weightHi, strength, rarity, bodyHue, shape, baitTag]
var SPECIES_RAW=[
 ['Minnow Sprite',0,4,12,6,0.2,0.8,0.5,0,190,'slim','worm'],['Copper Perch',0,6,16,9,0.5,1.6,0.8,0,28,'round','worm'],
 ['Lantern Guppy',0,8,18,14,0.3,0.9,0.7,1,48,'slim','glow'],['Mudskipper Baron',0,4,10,11,0.8,2.2,1.0,1,95,'flat','worm'],
 ['Glass Eel',1,14,30,22,0.6,2.0,1.2,1,175,'eel','glow'],['Kelp Pike',1,16,34,18,1.5,4.5,1.6,1,130,'pike','meat'],
 ['Verdant Koi',1,12,26,30,1.0,3.2,1.1,2,145,'round','fruit'],['Thornback Ray',1,20,34,26,2.0,6.0,1.8,2,160,'flat','meat'],
 ['Coin Carp',2,24,40,38,1.2,3.8,1.3,2,45,'round','fruit'],['Ink Squid',2,30,48,34,1.0,3.4,1.7,2,275,'squid','meat'],
 ['Ledger Moray',2,26,44,44,2.5,7.0,2.1,2,210,'eel','meat'],['Brass Grouper',2,22,38,40,3.0,9.0,2.0,2,36,'round','worm'],
 ['Moon Tetra',3,32,52,58,0.4,1.2,1.0,2,255,'slim','glow'],['Silver Marlin',3,36,62,66,4.0,12.0,2.6,3,205,'pike','meat'],
 ['Coral Queen',3,30,50,72,1.8,5.0,1.6,3,320,'round','fruit'],['Tide Serpent',3,44,62,84,5.0,14.0,2.9,3,190,'eel','glow'],
 ['Abyss Angler',4,52,80,110,2.0,6.5,2.2,3,240,'round','glow'],['Obsidian Tuna',4,48,74,96,6.0,18.0,3.0,3,225,'pike','meat'],
 ['Ghost Sturgeon',4,58,86,130,8.0,24.0,3.2,4,200,'slim','worm'],['Starfall Ray',4,50,78,120,4.0,11.0,2.5,4,285,'flat','fruit'],
 ['Void Koi',5,72,104,180,2.5,7.0,2.4,4,300,'round','glow'],['Crown Leviathan',5,84,118,240,15.0,40.0,3.8,5,265,'pike','meat'],
 ['Eclipse Eel',5,76,112,210,6.0,16.0,3.4,5,250,'eel','glow'],['The Moon Leviathan',5,96,120,180,30.0,60.0,4.6,6,215,'leviathan','moon']
];
var SPECIES=SPECIES_RAW.map(function(s,i){return{id:i,name:s[0],spot:s[1],dLo:s[2],dHi:s[3],base:s[4],wLo:s[5],wHi:s[6],str:s[7],rarity:s[8],hue:s[9],shape:s[10],bait:s[11]};});
var RARITY=['Common','Uncommon','Rare','Epic','Legendary','Mythic','BOSS'];
// Baits: 10, each a different tool. Fields (all calculable, shown in shop):
// biteSpeed (wait time), depthPull (effective depth shift), rareMult,
// weightMult, surgeMult, valueMult, feintMult, perfectWin, hookMult
// (hook-hold drain), comboRate, staminaMult, calms (temper whose surge
// power is cut to 75%), unlock (total earned needed to buy).
var BAITS=[
 {id:'worm',name:'Worm',cost:10,tag:'worm',unlock:0,hookMult:0.8,
  short:'hook-hold drains 20% slower',desc:'Honest bait. Stays on the hook: hook-hold drains 20% slower.'},
 {id:'shrimp',name:'Glass Shrimp',cost:18,tag:'meat',unlock:0,biteSpeed:1.35,depthPull:-6,feintMult:1.3,
  short:'bites 35% faster, fish 6m shallower, more feints',desc:'Quick and shallow: bites 35% faster, pulls fish 6m up, but feints +30%.'},
 {id:'glow',name:'Glow Moth',cost:24,tag:'glow',unlock:0,calms:'COIL',
  short:'calms COIL surges to 75%',desc:'A light deep fish cannot refuse. Calms COIL (eel) surges to 75% power.'},
 {id:'fruit',name:'Moonfruit',cost:28,tag:'fruit',unlock:0,comboRate:1.25,calms:'GLIDE',
  short:'combo +25%, calms GLIDE surges',desc:'Sweet. Koi and queens rise for it; combo builds 25% faster, calms GLIDE (ray) surges to 75%.'},
 {id:'meat',name:'Salt Meat',cost:36,tag:'meat',unlock:0,staminaMult:1.2,surgeMult:1.1,calms:'STEADY',
  short:'tires fish, calms STEADY, surges +10%',desc:'Blood in the water. Hunters tire 20% faster and STEADY surges calm to 75%, but other surges hit 10% harder.'},
 {id:'midge',name:'Ember Midge',cost:60,tag:'glow',unlock:600,surgeMult:0.85,perfectWin:1.3,calms:'INK-JET',
  short:'surges 15% softer, perfect window +30%, calms INK-JET',desc:'Warm ash on the water: surges 15% softer, perfect window +30%, calms INK-JET.'},
 {id:'honey',name:'Honeycomb',cost:72,tag:'fruit',unlock:600,valueMult:1.12,biteSpeed:0.85,
  short:'catch value +12%, bites 15% slower',desc:'Gilds the catch: value +12%, but bites come 15% slower.'},
 {id:'minnow',name:'Iron Minnow',cost:95,tag:'meat',unlock:1400,rareMult:1.8,weightMult:1.15,surgeMult:1.15,biteSpeed:0.85,calms:'LUNGE',
  short:'Epic+ x1.8/tier, 15% heavier, calms LUNGE',desc:'Heavy lure for heavy fish: bite weight x1.8 per Epic+ tier, weight +15%, surges +15%, calms LUNGE.'},
 {id:'leech',name:'Void Leech',cost:140,tag:'glow',unlock:3000,depthPull:10,feintMult:0.5,rareMult:1.4,calms:'DART',
  short:'fish 10m deeper, feints halved, Epic+ x1.4/tier',desc:'Sinks into the dark: fish 10m deeper, feints halved, bite weight x1.4 per Epic+ tier, calms DART.'},
 {id:'moon',name:'Moon Pearl',cost:300,tag:'moon',unlock:6000,calms:'MOONFALL',
  short:'the Leviathan answers; calms MOONFALL',desc:'Only one thing in the abyss wants this. Calms MOONFALL to 75%.'}
];
// Rods: 7, equip one. Fields: sweetLo/sweetHi offsets, reelMult,
// staminaMult, marginStep (per clean surge), maxDepth bonus, surgeMult
// (tension added), perfectVal (perfect-hook multiplier), lineBonus,
// hookMult, comboRate, biteSpeed, rareMult, valueMult, unlock (earned).
var RODS=[
 {id:'harbor',name:'Harbor Rod',cost:0,unlock:0,hue:32,
  short:'balanced starter rod',desc:'The harbor standard. No tricks, no flaws.'},
 {id:'willow',name:'Willow Flex',cost:650,unlock:0,hue:95,sweetLo:-5,sweetHi:5,surgeMult:0.85,reelMult:0.95,
  short:'sweet zone 40-85, surges 15% softer, reel -5%',desc:'Bends instead of breaking: sweet zone 40-85, surge tension -15%, reel -5%.'},
 {id:'koi',name:'Koi Whisper',cost:1700,unlock:600,hue:330,perfectWin:1.5,biteSpeed:1.2,rareMult:1.3,
  short:'perfect +50%, bites +20%, Epic+ x1.3/tier',desc:'For patient hands: perfect window +50%, bites 20% faster, bite weight x1.3 per Epic+ tier.'},
 {id:'brass',name:'Brass Winch Rod',cost:1300,unlock:0,hue:45,reelMult:1.15,sweetLo:3,sweetHi:-3,
  short:'reel +15% (tires fish), sweet zone 48-77',desc:'A winch with a handle: reel +15% so fish tire faster, sweet zone 48-77.'},
 {id:'tempest',name:'Tempest Rod',cost:2800,unlock:1400,hue:190,comboRate:1.35,hookMult:0.7,sweetLo:2,
  short:'combo +35%, hook drain -30%, sweet 47-80',desc:'Storm-tuned: combo builds 35% faster, hook-hold drains 30% slower, sweet zone 47-80.'},
 {id:'moonbone',name:'Moonbone Rod',cost:3000,unlock:3000,hue:260,marginStep:0.04,perfectVal:1.32,
  short:'margin notes +4% each, perfect hook x1.32',desc:'Carved for the ledger: margin notes worth +4% each, perfect hook x1.32.'},
 {id:'abyss',name:'Abyss Pike Rod',cost:3800,unlock:6000,hue:275,maxDepth:18,lineBonus:10,surgeMult:1.08,valueMult:1.03,
  short:'+18m reach, line limit +10, value +3%, surges +8%',desc:'Reaches the old dark: +18m depth, line limit +10, value +3%, surges +8%.'}
];
function baitById(id){for(var i=0;i<BAITS.length;i++)if(BAITS[i].id===id)return BAITS[i];return null;}
// Today's 3 bait picks for the water you are about to fish: counter the
// tempers that live there, feed the open contract, match the favor.
// Deterministic and calculable - the shop shows the reason, not a dice roll.
function recommendedBaits(g){
 var here=SPECIES.filter(function(sp){return sp.spot===g.spot;});
 var scored=BAITS.filter(function(b){return baitUnlocked(g,b);}).map(function(b){
  var score=0,reason='';
  here.forEach(function(sp){
   var w=1+sp.rarity*sp.rarity+sp.base/50;
   if(b.calms&&b.calms===temperOf(sp).name){score+=4.5*w;
     reason='calms '+b.calms;}
   if(b.tag===sp.bait){score+=0.7*w;
     if(!reason)reason='feeds '+sp.name;}});
  (g.contracts||[]).filter(function(k){return !k.paid;}).slice(0,1).forEach(function(ct){
   var sp=SPECIES[ct.species];if(!sp)return;
   if(b.tag===sp.bait){score+=7;reason='contract: '+sp.name.split(' ').pop();}
   if(b.calms&&b.calms===temperOf(sp).name)score+=1.5;});
  var fv=activeFavor(g);
  if(fv&&fv.id==='auction'&&b.id==='honey'){score+=2;reason='Auction Bell gilds it';}
  if(fv&&fv.id==='chumline'&&b.id==='worm'){score+=2;reason='holds through feints';}
  if(fv&&fv.id==='marginink'&&b.id==='minnow'){score+=2;reason='heavy fish, fat stamps';}
  score+=((b.rareMult||1)-1)*8+((b.valueMult||1)-1)*20;
  if((g.baits[b.id]||0)===0)score+=0.4; // empty slot worth refilling
  return {id:b.id,reason:reason||b.short,score:Math.round(score*10)/10};
 });
 scored.sort(function(a,b){return b.score-a.score||a.id.localeCompare(b.id);});
 var picks=scored.slice(0,3);
 // an open contract always earns one of the three slots
 var ct=(g.contracts||[]).filter(function(k){return !k.paid;})[0];
 if(ct&&SPECIES[ct.species]){
  var cb=scored.filter(function(x){return baitById(x.id).tag===SPECIES[ct.species].bait;})
   .sort(function(a,b){return baitById(a.id).cost-baitById(b.id).cost;})[0];
  if(cb&&!picks.some(function(x){return x.id===cb.id;})){
   cb.reason='contract: '+SPECIES[ct.species].name.split(' ').pop();picks[2]=cb;}}
 return picks;
}
function rodById(id){for(var i=0;i<RODS.length;i++)if(RODS[i].id===id)return RODS[i];return RODS[0];}
// Unlock basis: the sealed 7-day ledger (earned) plus, in free fishing,
// what free fishing itself has earned. Free play keeps opening baits /
// rods / spots without ever rewriting the final ledger or the grade.
function unlockEarned(g){return (g.earned||0)+(g.freePlay?(g.freeEarned||0):0);}
function baitUnlocked(g,b){return unlockEarned(g)>=(b.unlock||0);}
function rodUnlocked(g,r){return unlockEarned(g)>=(r.unlock||0);}
var GEAR=[
 {id:'line2',name:'Braided Line',cost:450,desc:'Line limit 100 → 115 tension.'},
 {id:'line3',name:'Moonwire Line',cost:1350,desc:'Line limit 115 → 130 tension.'},
 {id:'reel2',name:'Brass Reel',cost:540,desc:'Reel pull +25%, fish tire faster.'},
 {id:'reel3',name:'Tide Reel',cost:1560,desc:'Reel pull +55% total.'},
 {id:'lantern',name:'Storm Lantern',cost:660,desc:'See surge intent 0.8s earlier.'},
 {id:'gloves',name:'Grip Gloves',cost:480,desc:'Hook-hold drains 40% slower.'},
 {id:'ledger',name:'Gilded Ledger',cost:1140,desc:'All sale prices +15%.'},
 {id:'charm',name:'Tide Charm',cost:900,desc:'Sweet zone widens: 40–85.'},
 {id:'boat',name:'Deep Keel',cost:1800,desc:'+2 casts every day.'},
 {id:'net',name:'Silver Net',cost:780,desc:'Perfect hook window +60%.'},
 {id:'tea',name:'Harbor Tea',cost:420,desc:'Combo builds 50% faster.'},
 {id:'map',name:'Chart of Teeth',cost:1020,desc:'Rare fish bite twice as often.'}
];
// Harbor Favors: from day 2 the harbor offers 3 favors each dawn; pick
// one (pay gold, live with its downside) or decline free. One per day,
// effects fold into castMods / prices / sales / tide so every number the
// player sees already includes the favor they chose.
var FAVORS=[
 {id:'chumline',name:'Chum Line',cost:100,biteSpeed:1.30,feintMult:1.25,
  short:'bites 30% faster, feints +25%',desc:'Chum in the water: bites 30% faster, but feints +25%.'},
 {id:'tideglass',name:'Tideglass',cost:150,tidePrice:0.05,surgeMult:1.08,
  short:'tide prices +0.05, surges +8%',desc:'Read the glass: every tide pays +0.05 more, surges hit 8% harder.'},
 {id:'guild',name:'Guild Discount',cost:120,baitPriceMult:0.75,
  short:'bait prices -25% today',desc:'The bait guild owes you: all bait 25% cheaper today.'},
 {id:'auction',name:'Auction Bell',cost:170,saleMult:1.10,contractMult:1.25,
  short:'sales +10%, contract bonus +25%',desc:'Ring the bell: sale prices +10%, contract bonuses +25%.'},
 {id:'tarline',name:'Tarred Line',cost:130,lineBonus:10,hookMult:1.15,
  short:'line limit +10, hook drains +15%',desc:'Tar stiffens the line: snap limit +10, hook-hold drains 15% faster.'},
 {id:'sweetwater',name:'Sweet Water',cost:110,sweetWiden:4,comboRate:0.90,
  short:'sweet zone +4 each side, combo -10%',desc:'Calm sweet water: sweet zone widens 4 each side, combo builds 10% slower.'},
 {id:'deepcharm',name:'Deep Charm',cost:180,rareMult:1.5,depthPull:4,
  short:'Epic+ x1.5/tier, fish 4m deeper',desc:'A charm for the dark: Epic+ bite weight x1.5 per tier, fish run 4m deeper.'},
 {id:'earlybell',name:'Early Bell',cost:200,extraCast:1,biteSpeed:0.90,
  short:'+1 cast today, bites 10% slower',desc:'Up before the bell: one extra cast today, bites 10% slower.'},
 {id:'marginink',name:'Margin Ink',cost:170,marginBonus:0.01,perfectWin:0.85,
  short:'margin notes +1% each, perfect window -15%',desc:'Ink for the margins: margin notes worth +1% more each, perfect window -15%.'},
 {id:'netmender',name:'Netmender',cost:140,hookMult:0.70,comboRate:0.85,
  short:'hook drains -30%, combo -15%',desc:'The netmender re-knots your hooks: hook-hold drains 30% slower, combo builds 15% slower.'},
 {id:'cointide',name:'Coin Tide',cost:160,saleMult:1.15,baitPriceMult:1.30,
  short:'sales +15%, bait prices +30%',desc:'A coin tide runs through the market: sales pay 15% more, but every bait costs 30% more today.'}
];
function favorById(id){for(var i=0;i<FAVORS.length;i++)if(FAVORS[i].id===id)return FAVORS[i];return null;}
function activeFavor(g){ // only today's chosen favor counts, ever
 if(!g||!g.favor||g.favorDay!==g.day)return null;return favorById(g.favor);}
function favorCost(g,f){return f.cost+(g.day-1)*30;} // later days, richer harbor
function rollFavorOffers(g){
 g.favor=null;g.favorDay=g.day;g.favorOffers=[];g.favorPassed=[];
 if(g.day<2&&!g.freePlay)return g.favorOffers; // day 1 teaches the basics first
 var pool=FAVORS.slice();
 var fr=mulberry((g.seed^Math.imul(g.day,2654435761))>>>0); // own stream: offers never perturb market/fish rng
 while(g.favorOffers.length<3&&pool.length){
  var i=Math.floor(fr()*pool.length);g.favorOffers.push(pool.splice(i,1)[0].id);}
 return g.favorOffers;}
function chooseFavor(g,id){
 if(!g||g.favor||!Array.isArray(g.favorOffers)||g.favorOffers.indexOf(id)<0)return false;
 var f=favorById(id);if(!f)return false;
 var cost=favorCost(g,f);if(g.gold<cost)return false;
 g.gold-=cost;g.favor=id;g.favorDay=g.day;
 g.favorPassed=g.favorOffers.filter(function(o){return o!==id;});g.favorOffers=[];return true;}
function declineFavor(g){
 if(!g||g.favor||!g.favorOffers||!g.favorOffers.length)return false;
 g.favor='none';g.favorDay=g.day;g.favorPassed=g.favorOffers.slice();g.favorOffers=[];return true;}
var GOAL_GOLD=60000, DAYS=7, CASTS_PER_DAY=8;
// Temper: each body shape surges differently, telegraphed before it pulls.
// Reading the temper (not mashing) is how you earn Margin notes.
var TEMPERS={
 slim:{name:'DART',dur:0.7,pow:0.9,blurb:'short sharp dart'},
 round:{name:'STEADY',dur:0.9,pow:1.0,blurb:'honest steady pull'},
 pike:{name:'LUNGE',dur:1.1,pow:1.15,blurb:'long committed lunge'},
 flat:{name:'GLIDE',dur:1.3,pow:0.85,blurb:'slow wide glide'},
 squid:{name:'INK-JET',dur:0.6,pow:1.25,blurb:'violent ink-jet burst'},
 eel:{name:'COIL',dur:1.0,pow:1.05,blurb:'coiling side-pull'},
 leviathan:{name:'MOONFALL',dur:1.4,pow:1.3,blurb:'the moon itself falls'}};
function temperOf(species){return TEMPERS[species.shape]||TEMPERS.round;}
var MARGIN_MAX=5, MARGIN_STEP=0.03; // each clean surge ridden adds +3% value
// Feints: eels and squid test the hook with a fake dip before the real bite.
function feintChance(species){return species.shape==='eel'?0.45:species.shape==='squid'?0.35:
 species.shape==='leviathan'?0.30:0;}

function newGame(seed){
 return {v:3,seed:seed>>>0,rngState:seed>>>0,day:1,cast:0,gold:120,earned:0,spot:0,
  baits:{worm:6,shrimp:2,glow:2,fruit:1,meat:1,midge:0,honey:0,minnow:0,leech:0,moon:0},
  rods:{harbor:true},rod:'harbor',gear:{},hold:[],log:{},records:{},
  contracts:[],market:{},caught:0,snapped:0,escaped:0,bestCombo:0,streak:0,bestStreak:0,won:false,ended:false,
  phase:'spot',fight:null,lastCatch:null,dayEarned:0,daySales:[],freePlay:false,freeEarned:0,tutorial:0,
  favor:null,favorDay:0,favorOffers:[],favorPassed:[]};
}
// Progressive teaching: one mechanic at a time, in play order.
// 0 pick a spot -> 1 bait+depth -> 2 strike on ! -> 3 sweet zone ->
// 4 release on surge -> 5 margin notes + counter bait -> 6 done/skipped.
var TUTORIAL_STEPS=['spot','bait','hook','sweet','release','counter'];
function advanceTutorial(g,step){ // only the current step can advance
 if(g&&g.tutorial===step&&step<TUTORIAL_STEPS.length){g.tutorial=step+1;return true;}
 return false;}
function rng(g){ // stateful deterministic rng stored in save
 var a=g.rngState|0;a=a+0x6D2B79F5|0;g.rngState=a;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function tideAt(g){var t=TIDES[(Math.floor(g.cast/2)+(g.day-1))%4],fv=activeFavor(g);
 if(fv&&fv.tidePrice){var c={};for(var k in t)c[k]=t[k];
  c.price=r2(Math.min(1.35,t.price+fv.tidePrice));return c;}
 return t;}
function castsToday(g){var fv=activeFavor(g);return CASTS_PER_DAY+(g.gear.boat?2:0)+(fv&&fv.extraCast?fv.extraCast:0);}
function lineLimit(g,rodId){var fv=activeFavor(g);return 100+(g.gear.line2?15:0)+(g.gear.line3?15:0)+(rodById(rodId||g.rod).lineBonus||0)+(fv&&fv.lineBonus?fv.lineBonus:0);}
function sweetZone(g,rodId){var r=rodById(rodId||g.rod),fv=activeFavor(g),fw=fv&&fv.sweetWiden?fv.sweetWiden:0;
 var lo=45+(r.sweetLo||0)-(g.gear.charm?5:0)-fw,hi=80+(r.sweetHi||0)+(g.gear.charm?5:0)+fw;
 return [clamp(lo,10,70),clamp(hi,lo+10,120)];}
function reelPower(g,rodId){return (1+(g.gear.reel2?0.25:0)+(g.gear.reel3?0.30:0))*(rodById(rodId||g.rod).reelMult||1);}
// Combined bait x rod modifiers for one cast/fight. This is where the
// strategy lives: e.g. Ember Midge calms INK-JET, Willow softens every
// surge, Moonbone makes clean surge rides pay +4% a stamp.
function castMods(g,baitId,rodId){
 var b=baitById(baitId)||{},r=rodById(rodId||g.rod),fv=activeFavor(g)||{};
 return {bait:b.id||null,rod:r.id,favor:fv.id||null,
  biteSpeed:(b.biteSpeed||1)*(r.biteSpeed||1)*(fv.biteSpeed||1),
  depthPull:(b.depthPull||0)+(fv.depthPull||0),
  rareMult:(b.rareMult||1)*(r.rareMult||1)*(fv.rareMult||1),
  weightMult:b.weightMult||1,
  surgeMult:(b.surgeMult||1)*(r.surgeMult||1)*(fv.surgeMult||1),
  valueMult:(b.valueMult||1)*(r.valueMult||1),
  feintMult:(b.feintMult||1)*(fv.feintMult||1),
  perfectWin:(b.perfectWin||1)*(r.perfectWin||1)*(g.gear.net?1.6:1)*(fv.perfectWin||1),
  perfectVal:r.perfectVal||1.25,
  hookMult:(b.hookMult||1)*(r.hookMult||1)*(g.gear.gloves?0.6:1)*(fv.hookMult||1),
  comboRate:(b.comboRate||1)*(r.comboRate||1)*(g.gear.tea?1.5:1)*(fv.comboRate||1),
  staminaMult:(b.staminaMult||1)*(r.staminaMult||1),
  marginStep:(r.marginStep||MARGIN_STEP)+(fv.marginBonus||0),
  calms:b.calms||null,maxDepth:r.maxDepth||0};
}
function perfectWindow(g,baitId){return 0.9*castMods(g,baitId).perfectWin;}
function spotUnlocked(g,i){return unlockEarned(g)>=SPOTS[i].unlock;}

function rollMarket(g){var m={};for(var i=0;i<SPECIES.length;i++){m[i]=r2(0.75+rng(g)*0.7);}g.market=m;return m;}
function rollContracts(g){
 var pool=SPECIES.filter(function(s){return spotUnlocked(g,s.spot)&&s.rarity<6;});
 g.contracts=[];var used={};
 for(var k=0;k<3&&pool.length;k++){var s=pool[Math.floor(rng(g)*pool.length)];
  if(used[s.id]){k--;if(Object.keys(used).length>=pool.length)break;continue;}used[s.id]=true;
  g.contracts.push({species:s.id,need:1+Math.floor(rng(g)*2),have:0,bonus:Math.round(s.base*(s.wLo+s.wHi)/2*1.6)});}
 return g.contracts;
}
function startDay(g){g.cast=0;g.dayEarned=0;g.daySales=[];rollMarket(g);rollContracts(g);rollFavorOffers(g);g.phase='spot';
 // harbor kindness: never softlock a broke, baitless angler
 var totalBaits=BAITS.reduce(function(a,b){return a+(g.baits[b.id]||0);},0);
 if(totalBaits===0&&g.gold<BAITS[0].cost&&!g.hold.length)g.baits.worm+=3;
 return g;}

// Which fish bites at a chosen depth with a bait? Weighted by depth fit +
// bait match. Accepts a bait id ('minnow') or a bare tag ('meat').
function pickFish(g,depth,baitId){
 var bait=baitById(baitId),baitTag=bait?bait.tag:baitId;
 var mods=castMods(g,bait?bait.id:null);
 var effDepth=depth+mods.depthPull; // shrimp pull fish up, leech drags them down
 var tide=tideAt(g),cands=[];
 for(var i=0;i<SPECIES.length;i++){var s=SPECIES[i];if(s.spot!==g.spot)continue;
  var lo=s.dLo+tide.depthShift,hi=s.dHi+tide.depthShift;
  var fit=effDepth>=lo&&effDepth<=hi?1:Math.max(0,1-Math.min(Math.abs(effDepth-lo),Math.abs(effDepth-hi))/14);
  if(fit<=0)continue;
  var w=fit*(1/(1+s.rarity*0.85))*(s.bait===baitTag?2.6:0.55);
  if(s.rarity>=3)w*=Math.pow(mods.rareMult,s.rarity-2); // per rarity tier: minnow hunts the rarest
  if(g.gear.map&&s.rarity>=3)w*=2;
  if(s.rarity===6&&baitTag!=='moon')w=0;           // boss only answers the Moon Pearl
  if(baitTag==='moon'&&s.rarity<5)w=0;              // and the pearl ignores lesser fish
  if(s.rarity===6&&g.day<DAYS)w*=0.25;
  if(w>0)cands.push({s:s,w:w});} // zero-weight fish can never bite
 if(!cands.length)return null;
 var tot=cands.reduce(function(a,c){return a+c.w;},0),roll=rng(g)*tot;
 for(var j=0;j<cands.length;j++){roll-=cands[j].w;if(roll<=0)return cands[j].s;}
 return cands[cands.length-1].s;
}
function makeCatch(g,species,depth,baitId){
 var mods=castMods(g,baitId);
 var w=r2((species.wLo+Math.pow(rng(g),1.4)*(species.wHi-species.wLo))*mods.weightMult);
 return {species:species.id,weight:w,depth:Math.round(depth),bait:baitId||null,rod:g.rod};
}
// Live value arithmetic, shown on screen while fighting.
function valueOf(g,fish,combo,perfect,margin){
 var s=SPECIES[fish.species],tide=tideAt(g);
 // bait/rod snapshot on the fish, so the price shown is the price paid
 var mods=castMods(g,fish.bait,fish.rod);
 var comboMult=1+Math.min(combo,40)*0.02, perfectMult=perfect?mods.perfectVal:1;
 var marginMult=1+clamp(Math.floor(margin)||0,0,MARGIN_MAX)*mods.marginStep;
 var market=g.market[fish.species]||1, ledger=g.gear.ledger?1.15:1;
 var fv=activeFavor(g), saleMult=fv&&fv.saleMult?fv.saleMult:1;
 var total=Math.round(s.base*fish.weight*tide.price*comboMult*perfectMult*marginMult*mods.valueMult);
 return {base:s.base,weight:fish.weight,tide:tide.price,comboMult:r2(comboMult),
  perfectMult:perfectMult,marginMult:r2(marginMult),marginStep:mods.marginStep,
  valueMult:r2(mods.valueMult),total:total,
  sell:Math.round(total*market*ledger*saleMult),market:market};
}
// A cast that cannot possibly bite must never burn the bait.
function castBlocker(g,baitId,depth){
 var b=baitById(baitId);
 if(!b)return 'Unknown bait.';
 if(!baitUnlocked(g,b))return b.name+' unlocks at '+b.unlock+'g earned. Bait kept.';
 if(!g.baits[baitId])return 'No '+b.name+' bait left — buy more at the market (M).';
 if(baitId==='moon'&&g.spot!==5)return 'The Moon Pearl only answers in the Lantern Abyss. Bait kept.';
 if(depth!=null){ // a cast that cannot possibly bite must never burn the bait
  var eff=depth+castMods(g,baitId).depthPull,tide=tideAt(g),any=false;
  for(var i=0;i<SPECIES.length;i++){var sp=SPECIES[i];if(sp.spot!==g.spot)continue;
   if(b.tag==='moon'&&sp.rarity<5)continue;
   if(sp.rarity===6&&b.tag!=='moon')continue;
   var lo=sp.dLo+tide.depthShift,hi=sp.dHi+tide.depthShift;
   if(eff>=lo-13&&eff<=hi+13){any=true;break;}}
  if(!any)return 'Nothing can bite at '+Math.round(depth)+'m with '+b.name+' here. Bait kept.';
 }
 return null;
}

// ---- Fight simulation (fixed-step friendly, pure) ----
function startFight(g,fish,perfect){
 var s=SPECIES[fish.species];
 fish.weight=clamp(Number.isFinite(fish.weight)?fish.weight:s.wLo,0.1,s.wHi*1.16);
 fish.depth=clamp(Number.isFinite(fish.depth)?fish.depth:20,1,140);
 if(!fish.rod)fish.rod=g.rod;
 var f={fish:fish,mods:castMods(g,fish.bait,fish.rod),depth:fish.depth,startDepth:fish.depth,tension:30,hook:100,
  stamina:Math.round(40+s.str*38+fish.weight*2.2),maxStamina:0,combo:0,sweetTime:0,margin:0,
  perfect:!!perfect,surgeIn:2.2,surgePow:0,surgeT:0,surgeDur:0,surgeDirty:false,state:'fight',t:0,slackT:0,msg:''};
 f.maxStamina=f.stamina;g.fight=f;g.phase='fight';return f;
}
function surgePower(g,f){ // single source: telegraph == applied surge
 var s=SPECIES[f.fish.species],tp=temperOf(s),mods=f.mods||castMods(g,f.fish.bait);
 var pow=(10+s.str*7+f.fish.weight*0.35)*tp.pow*(SPOTS[g.spot].surge||1)*mods.surgeMult;
 if(mods.calms===tp.name)pow*=0.75; // the right bait calms this temper
 return pow;
}
// One decision readout for the fight screen: what HOLD does per second,
// how long until the sweet top / the snap, and where a released surge
// peaks. The UI shows exactly one instruction derived from this.
function fightAdvice(g,f){
 var lim=lineLimit(g,f.fish.rod),sw=sweetZone(g,f.fish.rod),tg=telegraph(g,f);
 var s=SPECIES[f.fish.species];
 var holdRate=r2(34*reelPower(g,f.fish.rod)-10-s.str*2.2); // tension/s while holding, no surge
 var releasePeak=Math.round(clamp(f.tension+tg.pow*0.64,0,lim));
 var action;
 if(f.surgeT>0)action='RELEASE';
 else if(tg.in<=1.6)action='RELEASE_SOON';
 else if(f.tension<18)action='HOLD_SLACK';
 else if(f.tension>sw[1])action='EASE_OFF';
 else action='HOLD';
 return {action:action,holdRate:holdRate,releasePeak:releasePeak,
  sweetTopIn:holdRate>0&&f.tension<sw[1]?r2((sw[1]-f.tension)/holdRate):0,
  snapIn:holdRate>0?r2(Math.max(0,(lim-f.tension)/holdRate)):0,
  surgeIn:tg.in,surgePow:tg.pow,temper:tg.temper,calmed:tg.calmed,
  sweet:sw,limit:lim,inSweet:f.tension>=sw[0]&&f.tension<=sw[1]};}
function telegraph(g,f){ // next surge, shown to player (lantern = earlier warning)
 var s=SPECIES[f.fish.species],tp=temperOf(s);
 return {in:Math.max(0,r2(f.surgeIn)),pow:Math.round(surgePower(g,f)),
  dur:tp.dur,temper:tp.name,calmed:!!(f.mods&&f.mods.calms===tp.name)};
}
// step(g, dt, reeling) -> events[] ; mutates fight. dt seconds (clamped by caller).
function stepFight(g,dt,reeling){
 var f=g.fight;if(!f||f.state!=='fight'||!Number.isFinite(dt)||dt<=0)return[];
 dt=Math.min(dt,0.25); reeling=!!reeling;
 // a fight resumed in a terminal state resolves before anything can regen
 if(f.tension>=lineLimit(g,f.fish.rod)){f.state='snapped';g.snapped++;g.streak=0;return['snapped'];}
 if(f.hook<=0){f.state='escaped';g.escaped++;g.streak=0;return['escaped'];}
 if(f.depth<=0.4||f.stamina<=0){f.state='caught';return['caught'];}
 var ev=[],s=SPECIES[f.fish.species],lim=lineLimit(g,f.fish.rod),sw=sweetZone(g,f.fish.rod);
 f.t+=dt;
 // surge cycle: telegraphed, then pulls for 0.9s
 var tp=temperOf(s);
 f.surgeIn-=dt;
 if(f.surgeIn<=0&&f.surgeT<=0){f.surgeDur=tp.dur;f.surgeT=tp.dur;f.surgeDirty=false;
   f.surgePow=surgePower(g,f);ev.push('surge');}
 var surge=0;
 if(f.surgeT>0){f.surgeT-=dt;surge=f.surgePow*Math.sin(Math.PI*clamp(1-f.surgeT/Math.max(0.1,f.surgeDur),0,1));
  // Margin note: ride the surge clean (released, tension never past the
  // sweet zone) and the ledger adds +3% in the margin, up to five notes.
  if(reeling)f.surgeDirty=true; // margin notes are earned released, not reeled
  if(f.surgeT<=0){f.surgeIn=2.4+rng(g)*2.2-s.str*0.18;f.surgePow=0;
   if(!f.surgeDirty&&f.tension>=18&&f.tension<=sw[1]+6&&f.margin<MARGIN_MAX){
     f.margin++;ev.push('margin');}}}
 var pull=reeling?34*reelPower(g,f.fish.rod):0;
 var decay=reeling?10:38;
 f.tension=clamp(f.tension+(pull+surge-decay-s.str*2.2)*dt,0,lim+40);
 if(reeling){
   var rate=(3.2+s.str*0.35)*reelPower(g,f.fish.rod)*(f.tension>sw[1]?0.55:1);
   f.depth=Math.max(0,f.depth-rate*dt);
   f.stamina=Math.max(0,f.stamina-(7+s.str*1.6)*reelPower(g,f.fish.rod)*(f.mods?f.mods.staminaMult:1)*dt*(f.tension>=sw[0]&&f.tension<=sw[1]?1.5:1));
   f.slackT=0;
 }else{
   f.slackT+=dt;
   if(f.surgeT>0)f.depth=Math.min(f.startDepth+14,f.depth+(1.6+s.str*0.8)*dt); // fish runs deep on surge
   f.stamina=Math.min(f.maxStamina,f.stamina+1.1*dt); // it recovers if you rest it
 }
 // hook-hold: slack line lets it shake free
 if(f.tension<18){var drain=11*(f.mods?f.mods.hookMult:1);f.hook-=drain*dt;
   if(f.hook<55&&f.hook+drain*dt>=55)ev.push('hookwarn');}
 else f.hook=Math.min(100,f.hook+3*dt);
 // combo: sweet-zone time
 if(f.tension>=sw[0]&&f.tension<=sw[1]&&reeling){f.sweetTime+=dt;
   var nc=Math.floor(f.sweetTime*(f.mods?f.mods.comboRate:(g.gear.tea?1.5:1)));
   if(nc>f.combo){f.combo=nc;ev.push('combo');}}
 if(f.tension>=lim){f.state='snapped';g.snapped++;g.streak=0;ev.push('snapped');}
 else if(f.hook<=0){f.state='escaped';g.escaped++;g.streak=0;ev.push('escaped');}
 else if(f.depth<=0.4||f.stamina<=0){f.state='caught';ev.push('caught');}
 return ev;
}
function landCatch(g){
 var f=g.fight;if(!f||f.state!=='caught')return null;
 var v=valueOf(g,f.fish,f.combo,f.perfect,f.margin);
 var entry={species:f.fish.species,weight:f.fish.weight,value:v.total,combo:f.combo,perfect:f.perfect,margin:f.margin,day:g.day,bait:f.fish.bait||null,rod:f.fish.rod||g.rod};
 g.hold.push(entry);g.caught++;g.streak=(g.streak||0)+1;g.bestStreak=Math.max(g.bestStreak||0,g.streak);g.bestCombo=Math.max(g.bestCombo,f.combo);
 var id=f.fish.species;g.log[id]=(g.log[id]||0)+1;
 if(!g.records[id]||f.fish.weight>g.records[id])g.records[id]=f.fish.weight;
 g.lastCatch=entry;g.fight=null;g.phase='caught';
 if(SPECIES[id].rarity===6)g.won=true;
 return entry;
}
function endCast(g){ // after caught/escaped/snapped resolution
 g.fight=null;g.cast++;
 if(g.cast>=castsToday(g)){g.phase='market';}
 else g.phase='spot';
 return g.phase;
}
function sellPriceOf(g,e){var fv=activeFavor(g);
 return Math.round(e.value*(g.market[e.species]||1)*(g.gear.ledger?1.15:1)*(fv&&fv.saleMult?fv.saleMult:1));}
function sellEntry(g,idx){
 if(!Number.isInteger(idx)||idx<0||idx>=g.hold.length)return null;
 var e=g.hold.splice(idx,1)[0];
 var price=sellPriceOf(g,e);
 var bonus=0,fv=activeFavor(g);
 for(var i=0;i<g.contracts.length;i++){var c=g.contracts[i];
   if(c.species===e.species&&c.have<c.need){c.have++;
     if(c.have>=c.need&&!c.paid){c.paid=true;
       bonus=Math.round(c.bonus*(fv&&fv.contractMult?fv.contractMult:1));}
     break;}}
 var total=price+bonus;
 g.gold+=total;
 if(!g.freePlay){g.earned+=total;g.dayEarned+=total;}else g.freeEarned=(g.freeEarned||0)+total;
 // the day ledger: every sale is a stamped line in the book, so the
 // market can show what the day was worth entry by entry
 if(!Array.isArray(g.daySales))g.daySales=[];
 g.daySales.push({species:e.species,weight:e.weight,price:total,bonus:bonus,
   margin:clamp(Math.floor(e.margin)||0,0,MARGIN_MAX),day:g.day});
 if(g.daySales.length>60)g.daySales=g.daySales.slice(-60);
 return total;
}
// Day-ledger view for the market strip: stamped entries + any remainder
// (old saves / capped history) so entries always add up to the day total.
function dayLedger(g){
 var entries=Array.isArray(g.daySales)?g.daySales:[];
 var sum=entries.reduce(function(a,e){return a+(e.price||0);},0);
 var total=g.freePlay?sum:(g.dayEarned||0);
 return {entries:entries,sum:sum,total:total,remainder:Math.max(0,total-sum)};
}
function sellAll(g){var t=0;while(g.hold.length)t+=sellEntry(g,0);return t;}
function baitPrice(g,id){var b=baitById(id);if(!b)return 0;var fv=activeFavor(g);
 return Math.max(1,Math.round(b.cost*(fv&&fv.baitPriceMult?fv.baitPriceMult:1)));}
function buyBait(g,id){var b=baitById(id),price=baitPrice(g,id);
 if(!b||!baitUnlocked(g,b)||g.gold<price)return false;g.gold-=price;g.baits[id]=(g.baits[id]||0)+1;return true;}
function buyRod(g,id){var r=rodById(id);
 if(g.fight&&g.fight.state==='fight')return false; // no rod swaps mid-fight
 if(!r||r.id!==id||g.rods[id]||!rodUnlocked(g,r)||g.gold<r.cost)return false;
 g.gold-=r.cost;g.rods[id]=true;g.rod=id;return true;} // bought = equipped
function equipRod(g,id){if(g.fight&&g.fight.state==='fight')return false;if(!RODS.some(function(r){return r.id===id;})||!g.rods[id])return false;g.rod=id;return true;}
var GEAR_REQ={line3:'line2',reel3:'reel2'};
function buyGear(g,id){var it=GEAR.filter(function(x){return x.id===id;})[0];
 if(!it||g.gear[id]||g.gold<it.cost)return false;
 if(GEAR_REQ[id]&&!g.gear[GEAR_REQ[id]])return false; // tiers build, never skip
 g.gold-=it.cost;g.gear[id]=true;return true;}
function nextDay(g){
 if(g.day>=DAYS){g.ended=true;g.phase='end';return g;}
 g.day++;return startDay(g);
}
function grade(g){
 if(g.won&&g.earned>=GOAL_GOLD)return 'S — Keeper of the Tide Ledger';
 if(g.won||g.earned>=GOAL_GOLD)return 'A — Master of the Moon Reef';
 if(g.earned>=40000)return 'B — Harbor Legend';
 if(g.earned>=22000)return 'C — Seasoned Angler';
 if(g.earned>=6000)return 'D — Dockhand with Promise';
 return 'E — The tide keeps its secrets';
}
// ---- save sanitising: corrupt/forged saves must never softlock ----
function sanitize(raw){
 try{
  if(!raw||typeof raw!=='object')return null;
  var g=newGame(Number.isFinite(raw.seed)?raw.seed:12345);
  g.rngState=Number.isFinite(raw.rngState)?raw.rngState|0:g.seed;
  g.day=clamp(Math.floor(raw.day)||1,1,DAYS);g.cast=clamp(Math.floor(raw.cast)||0,0,20);
  g.gold=clamp(Math.floor(raw.gold)||0,0,999999);g.earned=clamp(Math.floor(raw.earned)||0,0,9999999);
  g.spot=clamp(Math.floor(raw.spot)||0,0,SPOTS.length-1);
  g.freePlay=!!raw.freePlay;g.freeEarned=g.freePlay?clamp(Math.floor(raw.freeEarned)||0,0,9999999):0;
  g.tutorial=clamp(Math.floor(raw.tutorial)||0,0,TUTORIAL_STEPS.length);
  // favor: valid id for today only; offers distinct, max 3, none if chosen
  g.favorDay=clamp(Math.floor(raw.favorDay)||0,0,DAYS);
  g.favor=(raw.favor==='none'||favorById(raw.favor))&&g.favorDay===g.day?raw.favor:null;
  g.favorOffers=[];
  if(!g.favor&&Array.isArray(raw.favorOffers)){
    raw.favorOffers.forEach(function(id){
      if(favorById(id)&&g.favorOffers.indexOf(id)<0&&g.favorOffers.length<3)
        g.favorOffers.push(id);});
    if(g.day<2&&!g.freePlay)g.favorOffers=[]; // day 1 never offers
  }
  // passed favors: display-only record of the dawn 3-choice, never an effect
  g.favorPassed=[];
  if(g.favor&&Array.isArray(raw.favorPassed)){
    raw.favorPassed.forEach(function(id){
      if(favorById(id)&&id!==g.favor&&g.favorPassed.indexOf(id)<0&&g.favorPassed.length<3)
        g.favorPassed.push(id);});
  }
  if(raw.baits)BAITS.forEach(function(b){g.baits[b.id]=clamp(Math.floor(raw.baits[b.id])||0,0,999);});
  BAITS.forEach(function(b){if(!baitUnlocked(g,b))g.baits[b.id]=0;}); // forged locked stock stripped
  if(raw.rods)RODS.forEach(function(r){if(raw.rods[r.id]&&rodUnlocked(g,r))g.rods[r.id]=true;});
  g.rods.harbor=true;
  g.rod=(raw.rod&&RODS.some(function(r){return r.id===raw.rod;})&&g.rods[raw.rod])?raw.rod:'harbor'; // forged rod not owned/unlocked -> harbor
  if(raw.gear)GEAR.forEach(function(it){if(raw.gear[it.id])g.gear[it.id]=true;});
  Object.keys(GEAR_REQ).forEach(function(id){if(!g.gear[GEAR_REQ[id]])delete g.gear[id];});
  if(Array.isArray(raw.hold))g.hold=raw.hold.filter(function(e){return e&&isSpecies(e.species)&&Number.isFinite(e.weight)&&Number.isFinite(e.value);})
    .slice(0,80).map(function(e){var sp=SPECIES[e.species],wt=clamp(e.weight,0.1,sp.wHi*1.16);
    return{species:e.species,weight:wt,value:clamp(Math.round(e.value),0,Math.ceil(sp.base*wt*4.2)),combo:clamp(Math.floor(e.combo)||0,0,99),perfect:!!e.perfect,margin:clamp(Math.floor(e.margin)||0,0,MARGIN_MAX),day:clamp(Math.floor(e.day)||1,1,DAYS),bait:baitById(e.bait)?e.bait:null,rod:(e.rod&&g.rods[e.rod])?e.rod:'harbor'};});
  if(raw.log&&typeof raw.log==='object')Object.keys(raw.log).forEach(function(k){if(isSpecies(+k)&&String(+k)===k)g.log[k]=clamp(Math.floor(raw.log[k])||0,0,9999);});
  if(raw.records&&typeof raw.records==='object')Object.keys(raw.records).forEach(function(k){if(isSpecies(+k)&&String(+k)===k&&Number.isFinite(raw.records[k]))g.records[k]=clamp(raw.records[k],0,SPECIES[+k].wHi*1.16);});
  g.caught=clamp(Math.floor(raw.caught)||0,0,99999);g.snapped=clamp(Math.floor(raw.snapped)||0,0,9999);
  g.escaped=clamp(Math.floor(raw.escaped)||0,0,9999);g.bestCombo=clamp(Math.floor(raw.bestCombo)||0,0,999);
  g.streak=clamp(Math.floor(raw.streak)||0,0,999);g.bestStreak=Math.max(g.streak,clamp(Math.floor(raw.bestStreak)||0,0,999));
  g.ended=!!raw.ended;g.dayEarned=clamp(Math.floor(raw.dayEarned)||0,0,g.freePlay?999999:g.earned);
  g.daySales=Array.isArray(raw.daySales)?raw.daySales.filter(function(e){
    return e&&isSpecies(e.species)&&Number.isFinite(e.weight)&&Number.isFinite(e.price)&&
      Math.floor(e.day)===g.day;}).slice(-30).map(function(e){var sp=SPECIES[e.species];
    var wt=clamp(e.weight,0.1,sp.wHi*1.16);
    var pr=clamp(Math.round(e.price),0,Math.ceil(sp.base*wt*6)+5000);
    return{species:e.species,weight:wt,price:pr,
     bonus:Math.min(pr,clamp(Math.round(e.bonus)||0,0,99999)),
     margin:clamp(Math.floor(e.margin)||0,0,MARGIN_MAX),day:g.day};}):[];
  // forged entries can never out-sum what the day actually earned
  var salesCap=g.freePlay?g.freeEarned:g.dayEarned;
  while(g.daySales.length&&g.daySales.reduce(function(a,e){return a+e.price;},0)>salesCap)
    g.daySales.shift();
  g.market={};if(raw.market)for(var i=0;i<SPECIES.length;i++)g.market[i]=clamp(Number(raw.market[i])||1,0.7,1.5);
  g.contracts=Array.isArray(raw.contracts)?raw.contracts.filter(function(c){return c&&isSpecies(c.species);}).slice(0,3)
    .map(function(c){var need=clamp(Math.floor(c.need)||1,1,9),have=clamp(Math.floor(c.have)||0,0,need);
     return{species:c.species,need:need,have:have,bonus:clamp(Math.round(c.bonus)||0,0,99999),paid:!!c.paid||have>=need};}):[];
  if(!Object.keys(g.market).length)rollMarket(g);
  // resume a mid-fight save exactly (refresh is not a skip)
  var phases=['spot','aim','wait','fight','caught','market','end'];
  g.phase=phases.indexOf(raw.phase)>=0?raw.phase:'spot';
  if(g.phase==='fight'&&raw.fight&&raw.fight.fish&&isSpecies(raw.fight.fish.species)){
    var rf=raw.fight;
    g.fight={fish:{species:rf.fish.species,weight:clamp(Number(rf.fish.weight)||1,0.1,SPECIES[rf.fish.species].wHi*1.16),depth:clamp(Number(rf.fish.depth)||20,1,130),bait:baitById(rf.fish.bait)?rf.fish.bait:null,rod:(rf.fish.rod&&g.rods[rf.fish.rod])?rf.fish.rod:g.rod},
     depth:clamp(Number.isFinite(rf.depth)?rf.depth:20,0,140),startDepth:clamp(Number(rf.startDepth)||20,1,140),
     tension:clamp(Number.isFinite(rf.tension)?rf.tension:30,0,lineLimit(g,(rf.fish.rod&&g.rods[rf.fish.rod])?rf.fish.rod:g.rod)+40),
     hook:clamp(Number.isFinite(rf.hook)?rf.hook:100,0,100),
     stamina:clamp(Number.isFinite(rf.stamina)?rf.stamina:50,0,9999),maxStamina:clamp(Number(rf.maxStamina)||50,1,9999),
     combo:clamp(Math.floor(rf.combo)||0,0,99),margin:clamp(Math.floor(rf.margin)||0,0,MARGIN_MAX),
     sweetTime:clamp(Number(rf.sweetTime)||0,0,999),surgeDur:clamp(Number(rf.surgeDur)||0,0,3),surgeDirty:!!rf.surgeDirty,
     perfect:!!rf.perfect,surgeIn:clamp(Number.isFinite(rf.surgeIn)?rf.surgeIn:2,0,9),
     surgePow:clamp(Number(rf.surgePow)||0,0,300),surgeT:clamp(Number(rf.surgeT)||0,0,3),
     state:'fight',t:clamp(Number(rf.t)||0,0,9999),slackT:0,msg:''};
    g.fight.stamina=Math.min(g.fight.stamina,g.fight.maxStamina);
    g.fight.mods=castMods(g,g.fight.fish.bait,g.fight.fish.rod); // mods recomputed, never trusted from save
  }else if(g.phase==='fight'||g.phase==='aim'){g.phase='spot';g.fight=null;}
  else if(g.phase==='wait'){g.phase='spot';g.fight=null;g.cast=Math.min(g.cast+1,20);} // bait was spent: refresh burns the cast
  if(raw.lastCatch&&isSpecies(raw.lastCatch.species)){
    var lc=raw.lastCatch;
    var lsp=SPECIES[lc.species],lwt=clamp(Number(lc.weight)||1,0.1,lsp.wHi*1.16);
    g.lastCatch={species:lc.species,weight:lwt,
     value:clamp(Math.round(lc.value)||0,0,Math.ceil(lsp.base*lwt*4.2)),combo:clamp(Math.floor(lc.combo)||0,0,99),
     perfect:!!lc.perfect,margin:clamp(Math.floor(lc.margin)||0,0,MARGIN_MAX),
     day:clamp(Math.floor(lc.day)||1,1,DAYS),bait:baitById(lc.bait)?lc.bait:null,rod:(lc.rod&&g.rods[lc.rod])?lc.rod:'harbor'};}
  if(g.phase==='caught'&&!g.lastCatch)g.phase='spot';
  g.won=!!raw.won&&g.log[23]>0; // boss flag needs the boss in the log
  if(g.ended)g.phase='end';
  while(g.spot>0&&unlockEarned(g)<SPOTS[g.spot].unlock)g.spot--; // forged save cannot skip unlocks
  if(g.cast>=castsToday(g)&&g.phase==='spot')g.phase='market';
  return g;
 }catch(e){return null;}
}

var api={mulberry:mulberry,clamp:clamp,TIDES:TIDES,SPOTS:SPOTS,SPECIES:SPECIES,RARITY:RARITY,
 BAITS:BAITS,RODS:RODS,GEAR:GEAR,baitById:baitById,rodById:rodById,baitUnlocked:baitUnlocked,rodUnlocked:rodUnlocked,unlockEarned:unlockEarned,castMods:castMods,perfectWindow:perfectWindow,surgePower:surgePower,buyRod:buyRod,equipRod:equipRod,GOAL_GOLD:GOAL_GOLD,DAYS:DAYS,CASTS_PER_DAY:CASTS_PER_DAY,
 TEMPERS:TEMPERS,temperOf:temperOf,TUTORIAL_STEPS:TUTORIAL_STEPS,advanceTutorial:advanceTutorial,feintChance:feintChance,GEAR_REQ:GEAR_REQ,MARGIN_MAX:MARGIN_MAX,MARGIN_STEP:MARGIN_STEP,castBlocker:castBlocker,
 newGame:newGame,rng:rng,tideAt:tideAt,castsToday:castsToday,lineLimit:lineLimit,
 sweetZone:sweetZone,reelPower:reelPower,spotUnlocked:spotUnlocked,rollMarket:rollMarket,
 rollContracts:rollContracts,startDay:startDay,pickFish:pickFish,makeCatch:makeCatch,
 valueOf:valueOf,startFight:startFight,telegraph:telegraph,stepFight:stepFight,
 landCatch:landCatch,endCast:endCast,sellEntry:sellEntry,sellAll:sellAll,dayLedger:dayLedger,buyBait:buyBait,
 buyGear:buyGear,nextDay:nextDay,grade:grade,sanitize:sanitize,
 FAVORS:FAVORS,favorById:favorById,activeFavor:activeFavor,favorCost:favorCost,
 rollFavorOffers:rollFavorOffers,chooseFavor:chooseFavor,declineFavor:declineFavor,
 baitPrice:baitPrice,sellPriceOf:sellPriceOf,fightAdvice:fightAdvice,recommendedBaits:recommendedBaits};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.TideLogic=api;
})(typeof window!=='undefined'?window:globalThis);

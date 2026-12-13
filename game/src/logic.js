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
var BAITS=[
 {id:'worm',name:'Worm',cost:4,tag:'worm',desc:'Honest bait. Shallow fish love it.'},
 {id:'glow',name:'Glow Moth',cost:10,tag:'glow',desc:'A light deep fish cannot refuse.'},
 {id:'fruit',name:'Moonfruit',cost:12,tag:'fruit',desc:'Sweet. Koi and queens rise for it.'},
 {id:'meat',name:'Salt Meat',cost:16,tag:'meat',desc:'Blood in the water. Hunters come.'},
 {id:'moon',name:'Moon Pearl',cost:120,tag:'moon',desc:'Only one thing in the abyss wants this.'}
];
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
var GOAL_GOLD=45000, DAYS=7, CASTS_PER_DAY=8;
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
  baits:{worm:6,glow:2,fruit:1,meat:1,moon:0},gear:{},hold:[],log:{},records:{},
  contracts:[],market:{},caught:0,snapped:0,escaped:0,bestCombo:0,won:false,ended:false,
  phase:'spot',fight:null,lastCatch:null,dayEarned:0,freePlay:false};
}
function rng(g){ // stateful deterministic rng stored in save
 var a=g.rngState|0;a=a+0x6D2B79F5|0;g.rngState=a;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function tideAt(g){return TIDES[(Math.floor(g.cast/2)+(g.day-1))%4];}
function castsToday(g){return CASTS_PER_DAY+(g.gear.boat?2:0);}
function lineLimit(g){return 100+(g.gear.line2?15:0)+(g.gear.line3?15:0);}
function sweetZone(g){return g.gear.charm?[40,85]:[45,80];}
function reelPower(g){return 1+(g.gear.reel2?0.25:0)+(g.gear.reel3?0.30:0);}
function spotUnlocked(g,i){return g.earned>=SPOTS[i].unlock;}

function rollMarket(g){var m={};for(var i=0;i<SPECIES.length;i++){m[i]=r2(0.75+rng(g)*0.7);}g.market=m;return m;}
function rollContracts(g){
 var pool=SPECIES.filter(function(s){return spotUnlocked(g,s.spot)&&s.rarity<6;});
 g.contracts=[];var used={};
 for(var k=0;k<3&&pool.length;k++){var s=pool[Math.floor(rng(g)*pool.length)];
  if(used[s.id]){k--;if(Object.keys(used).length>=pool.length)break;continue;}used[s.id]=true;
  g.contracts.push({species:s.id,need:1+Math.floor(rng(g)*2),have:0,bonus:Math.round(s.base*(s.wLo+s.wHi)/2*1.6)});}
 return g.contracts;
}
function startDay(g){g.cast=0;g.dayEarned=0;rollMarket(g);rollContracts(g);g.phase='spot';
 // harbor kindness: never softlock a broke, baitless angler
 var totalBaits=BAITS.reduce(function(a,b){return a+g.baits[b.id];},0);
 if(totalBaits===0&&g.gold<4&&!g.hold.length)g.baits.worm+=3;
 return g;}

// Which fish bites at a chosen depth with a bait? Weighted by depth fit + bait match.
function pickFish(g,depth,baitTag){
 var tide=tideAt(g),cands=[];
 for(var i=0;i<SPECIES.length;i++){var s=SPECIES[i];if(s.spot!==g.spot)continue;
  var lo=s.dLo+tide.depthShift,hi=s.dHi+tide.depthShift;
  var fit=depth>=lo&&depth<=hi?1:Math.max(0,1-Math.min(Math.abs(depth-lo),Math.abs(depth-hi))/14);
  if(fit<=0)continue;
  var w=fit*(1/(1+s.rarity*0.85))*(s.bait===baitTag?2.6:0.55);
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
function makeCatch(g,species,depth){
 var w=r2(species.wLo+Math.pow(rng(g),1.4)*(species.wHi-species.wLo));
 return {species:species.id,weight:w,depth:Math.round(depth)};
}
// Live value arithmetic, shown on screen while fighting.
function valueOf(g,fish,combo,perfect,margin){
 var s=SPECIES[fish.species],tide=tideAt(g);
 var comboMult=1+Math.min(combo,40)*0.02, perfectMult=perfect?1.25:1;
 var marginMult=1+clamp(Math.floor(margin)||0,0,MARGIN_MAX)*MARGIN_STEP;
 var market=g.market[fish.species]||1, ledger=g.gear.ledger?1.15:1;
 var total=Math.round(s.base*fish.weight*tide.price*comboMult*perfectMult*marginMult);
 return {base:s.base,weight:fish.weight,tide:tide.price,comboMult:r2(comboMult),
  perfectMult:perfectMult,marginMult:r2(marginMult),total:total,
  sell:Math.round(total*market*ledger),market:market};
}
// A cast that cannot possibly bite must never burn the bait.
function castBlocker(g,baitId){
 var b=BAITS.filter(function(x){return x.id===baitId;})[0];
 if(!b)return 'Unknown bait.';
 if(!g.baits[baitId])return 'No '+b.name+' bait left — buy more at the market (M).';
 if(baitId==='moon'&&g.spot!==5)return 'The Moon Pearl only answers in the Lantern Abyss. Bait kept.';
 return null;
}

// ---- Fight simulation (fixed-step friendly, pure) ----
function startFight(g,fish,perfect){
 var s=SPECIES[fish.species];
 var f={fish:fish,depth:fish.depth,startDepth:fish.depth,tension:30,hook:100,
  stamina:Math.round(40+s.str*38+fish.weight*2.2),maxStamina:0,combo:0,sweetTime:0,margin:0,
  perfect:!!perfect,surgeIn:2.2,surgePow:0,surgeT:0,surgeDur:0,surgeDirty:false,state:'fight',t:0,slackT:0,msg:''};
 f.maxStamina=f.stamina;g.fight=f;g.phase='fight';return f;
}
function telegraph(g,f){ // next surge, shown to player (lantern = earlier warning)
 var s=SPECIES[f.fish.species],tp=temperOf(s);
 return {in:Math.max(0,r2(f.surgeIn)),pow:Math.round((10+s.str*7+f.fish.weight*0.35)*tp.pow*(SPOTS[g.spot].surge||1)),
  dur:tp.dur,temper:tp.name};
}
// step(g, dt, reeling) -> events[] ; mutates fight. dt seconds (clamped by caller).
function stepFight(g,dt,reeling){
 var f=g.fight;if(!f||f.state!=='fight')return[];
 var ev=[],s=SPECIES[f.fish.species],lim=lineLimit(g),sw=sweetZone(g);
 f.t+=dt;
 // surge cycle: telegraphed, then pulls for 0.9s
 var tp=temperOf(s);
 f.surgeIn-=dt;
 if(f.surgeIn<=0&&f.surgeT<=0){f.surgeDur=tp.dur;f.surgeT=tp.dur;f.surgeDirty=false;
   f.surgePow=(10+s.str*7+f.fish.weight*0.35)*tp.pow*(SPOTS[g.spot].surge||1);ev.push('surge');}
 var surge=0;
 if(f.surgeT>0){f.surgeT-=dt;surge=f.surgePow*Math.sin(Math.PI*clamp(1-f.surgeT/Math.max(0.1,f.surgeDur),0,1));
  // Margin note: ride the surge clean (released, tension never past the
  // sweet zone) and the ledger adds +3% in the margin, up to five notes.
  if(reeling)f.surgeDirty=true; // margin notes are earned released, not reeled
  if(f.surgeT<=0){f.surgeIn=2.4+rng(g)*2.2-s.str*0.18;f.surgePow=0;
   if(!f.surgeDirty&&f.tension>=18&&f.tension<=sw[1]+6&&f.margin<MARGIN_MAX){
     f.margin++;ev.push('margin');}}}
 var pull=reeling?34*reelPower(g):0;
 var decay=reeling?10:38;
 f.tension=clamp(f.tension+(pull+surge-decay-s.str*2.2)*dt,0,lim+40);
 if(reeling){
   var rate=(3.2+s.str*0.35)*reelPower(g)*(f.tension>sw[1]?0.55:1);
   f.depth=Math.max(0,f.depth-rate*dt);
   f.stamina=Math.max(0,f.stamina-(7+s.str*1.6)*reelPower(g)*dt*(f.tension>=sw[0]&&f.tension<=sw[1]?1.5:1));
   f.slackT=0;
 }else{
   f.slackT+=dt;
   if(f.surgeT>0)f.depth=Math.min(f.startDepth+14,f.depth+(1.6+s.str*0.8)*dt); // fish runs deep on surge
   f.stamina=Math.min(f.maxStamina,f.stamina+1.1*dt); // it recovers if you rest it
 }
 // hook-hold: slack line lets it shake free
 if(f.tension<18){f.hook-=(g.gear.gloves?6.5:11)*dt;if(f.hook<55&&f.hook+11*dt>=55)ev.push('hookwarn');}
 else f.hook=Math.min(100,f.hook+3*dt);
 // combo: sweet-zone time
 if(f.tension>=sw[0]&&f.tension<=sw[1]&&reeling){f.sweetTime+=dt;var nc=Math.floor(f.sweetTime*(g.gear.tea?1.5:1));
   if(nc>f.combo){f.combo=nc;ev.push('combo');}}
 if(f.tension>=lim){f.state='snapped';g.snapped++;ev.push('snapped');}
 else if(f.hook<=0){f.state='escaped';g.escaped++;ev.push('escaped');}
 else if(f.depth<=0.4||f.stamina<=0){f.state='caught';ev.push('caught');}
 return ev;
}
function landCatch(g){
 var f=g.fight;if(!f||f.state!=='caught')return null;
 var v=valueOf(g,f.fish,f.combo,f.perfect,f.margin);
 var entry={species:f.fish.species,weight:f.fish.weight,value:v.total,combo:f.combo,perfect:f.perfect,margin:f.margin,day:g.day};
 g.hold.push(entry);g.caught++;g.bestCombo=Math.max(g.bestCombo,f.combo);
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
function sellEntry(g,idx){
 if(idx<0||idx>=g.hold.length)return null;
 var e=g.hold.splice(idx,1)[0];
 var price=Math.round(e.value*(g.market[e.species]||1)*(g.gear.ledger?1.15:1));
 g.gold+=price;if(!g.freePlay){g.earned+=price;g.dayEarned+=price;}
 for(var i=0;i<g.contracts.length;i++){var c=g.contracts[i];
   if(c.species===e.species&&c.have<c.need){c.have++;
     if(c.have>=c.need&&!c.paid){c.paid=true;g.gold+=c.bonus;
       if(!g.freePlay){g.earned+=c.bonus;g.dayEarned+=c.bonus;}price+=c.bonus;}
     break;}}
 return price;
}
function sellAll(g){var t=0;while(g.hold.length)t+=sellEntry(g,0);return t;}
function buyBait(g,id){var b=BAITS.filter(function(x){return x.id===id;})[0];
 if(!b||g.gold<b.cost)return false;g.gold-=b.cost;g.baits[id]++;return true;}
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
 if(g.earned>=30000)return 'B — Harbor Legend';
 if(g.earned>=16000)return 'C — Seasoned Angler';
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
  if(raw.baits)BAITS.forEach(function(b){g.baits[b.id]=clamp(Math.floor(raw.baits[b.id])||0,0,999);});
  if(raw.gear)GEAR.forEach(function(it){if(raw.gear[it.id])g.gear[it.id]=true;});
  if(Array.isArray(raw.hold))g.hold=raw.hold.filter(function(e){return e&&isSpecies(e.species)&&Number.isFinite(e.weight)&&Number.isFinite(e.value);})
    .slice(0,80).map(function(e){return{species:e.species,weight:clamp(e.weight,0.1,99),value:clamp(Math.round(e.value),0,99999),combo:clamp(Math.floor(e.combo)||0,0,99),perfect:!!e.perfect,margin:clamp(Math.floor(e.margin)||0,0,MARGIN_MAX),day:clamp(Math.floor(e.day)||1,1,DAYS)};});
  if(raw.log&&typeof raw.log==='object')Object.keys(raw.log).forEach(function(k){if(isSpecies(+k)&&String(+k)===k)g.log[k]=clamp(Math.floor(raw.log[k])||0,0,9999);});
  if(raw.records&&typeof raw.records==='object')Object.keys(raw.records).forEach(function(k){if(isSpecies(+k)&&String(+k)===k&&Number.isFinite(raw.records[k]))g.records[k]=clamp(raw.records[k],0,99);});
  g.caught=clamp(Math.floor(raw.caught)||0,0,99999);g.snapped=clamp(Math.floor(raw.snapped)||0,0,9999);
  g.escaped=clamp(Math.floor(raw.escaped)||0,0,9999);g.bestCombo=clamp(Math.floor(raw.bestCombo)||0,0,999);
  g.won=!!raw.won;g.ended=!!raw.ended;g.freePlay=!!raw.freePlay;g.dayEarned=clamp(Math.floor(raw.dayEarned)||0,0,999999);
  g.market={};if(raw.market)for(var i=0;i<SPECIES.length;i++)g.market[i]=clamp(Number(raw.market[i])||1,0.4,2.5);
  g.contracts=Array.isArray(raw.contracts)?raw.contracts.filter(function(c){return c&&isSpecies(c.species);}).slice(0,3)
    .map(function(c){return{species:c.species,need:clamp(Math.floor(c.need)||1,1,9),have:clamp(Math.floor(c.have)||0,0,9),bonus:clamp(Math.round(c.bonus)||0,0,99999),paid:!!c.paid};}):[];
  if(!Object.keys(g.market).length)rollMarket(g);
  // resume a mid-fight save exactly (refresh is not a skip)
  var phases=['spot','aim','wait','fight','caught','market','end'];
  g.phase=phases.indexOf(raw.phase)>=0?raw.phase:'spot';
  if(g.phase==='fight'&&raw.fight&&raw.fight.fish&&isSpecies(raw.fight.fish.species)){
    var rf=raw.fight;
    g.fight={fish:{species:rf.fish.species,weight:clamp(Number(rf.fish.weight)||1,0.1,99),depth:clamp(Number(rf.fish.depth)||20,1,130)},
     depth:clamp(Number(rf.depth)||20,0,140),startDepth:clamp(Number(rf.startDepth)||20,1,140),
     tension:clamp(Number(rf.tension)||30,0,lineLimit(g)),hook:clamp(Number(rf.hook)||100,1,100),
     stamina:clamp(Number(rf.stamina)||50,1,9999),maxStamina:clamp(Number(rf.maxStamina)||50,1,9999),
     combo:clamp(Math.floor(rf.combo)||0,0,99),margin:clamp(Math.floor(rf.margin)||0,0,MARGIN_MAX),
     sweetTime:clamp(Number(rf.sweetTime)||0,0,999),surgeDur:clamp(Number(rf.surgeDur)||0,0,3),surgeDirty:!!rf.surgeDirty,
     perfect:!!rf.perfect,surgeIn:clamp(Number(rf.surgeIn)||2,0.2,9),
     surgePow:clamp(Number(rf.surgePow)||0,0,300),surgeT:clamp(Number(rf.surgeT)||0,0,3),
     state:'fight',t:clamp(Number(rf.t)||0,0,9999),slackT:0,msg:''};
  }else if(g.phase==='fight'||g.phase==='aim'){g.phase='spot';g.fight=null;}
  else if(g.phase==='wait'){g.phase='spot';g.fight=null;g.cast=Math.min(g.cast+1,20);} // bait was spent: refresh burns the cast
  if(raw.lastCatch&&isSpecies(raw.lastCatch.species)){
    var lc=raw.lastCatch;
    g.lastCatch={species:lc.species,weight:clamp(Number(lc.weight)||1,0.1,99),
     value:clamp(Math.round(lc.value)||0,0,999999),combo:clamp(Math.floor(lc.combo)||0,0,99),
     perfect:!!lc.perfect,margin:clamp(Math.floor(lc.margin)||0,0,MARGIN_MAX),
     day:clamp(Math.floor(lc.day)||1,1,DAYS)};}
  if(g.phase==='caught'&&!g.lastCatch)g.phase='spot';
  if(g.ended)g.phase='end';
  while(g.spot>0&&g.earned<SPOTS[g.spot].unlock)g.spot--; // forged save cannot skip unlocks
  if(g.cast>castsToday(g)&&g.phase==='spot')g.phase='market';
  return g;
 }catch(e){return null;}
}

var api={mulberry:mulberry,clamp:clamp,TIDES:TIDES,SPOTS:SPOTS,SPECIES:SPECIES,RARITY:RARITY,
 BAITS:BAITS,GEAR:GEAR,GOAL_GOLD:GOAL_GOLD,DAYS:DAYS,CASTS_PER_DAY:CASTS_PER_DAY,
 TEMPERS:TEMPERS,temperOf:temperOf,feintChance:feintChance,GEAR_REQ:GEAR_REQ,MARGIN_MAX:MARGIN_MAX,MARGIN_STEP:MARGIN_STEP,castBlocker:castBlocker,
 newGame:newGame,rng:rng,tideAt:tideAt,castsToday:castsToday,lineLimit:lineLimit,
 sweetZone:sweetZone,reelPower:reelPower,spotUnlocked:spotUnlocked,rollMarket:rollMarket,
 rollContracts:rollContracts,startDay:startDay,pickFish:pickFish,makeCatch:makeCatch,
 valueOf:valueOf,startFight:startFight,telegraph:telegraph,stepFight:stepFight,
 landCatch:landCatch,endCast:endCast,sellEntry:sellEntry,sellAll:sellAll,buyBait:buyBait,
 buyGear:buyGear,nextDay:nextDay,grade:grade,sanitize:sanitize};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.TideLogic=api;
})(typeof window!=='undefined'?window:globalThis);

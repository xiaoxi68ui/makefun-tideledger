// TIDE LEDGER — screens, input, animation. Rules live in logic.js, art in render.js.
(function(){'use strict';
var L=window.TideLogic,R=window.TideRender,A=window.TideAudio;
var cv=document.getElementById('cv'),c=cv.getContext('2d');
var W=1280,H=720;
var DPR=Math.min(2,window.devicePixelRatio||1);
cv.width=W*DPR;cv.height=H*DPR;
var params=new URLSearchParams(location.search),SHOT=params.get('shot');
var SAVE_KEY='tideledger-v3';
var g=null,ui={screen:'title',bait:'worm',aimDepth:16,waitT:0,biteAt:0,biteWindow:0,fish:null,
 perfect:false,reeling:false,particles:[],floaters:[],shake:0,flash:0,tab:'sell',help:false,
 logOpen:false,msg:'',msgT:0,castAnim:0,saveT:0,reelSnd:0,hookFlash:0,rings:[],stampT:0};
var buttons=[],mouse={x:0,y:0,down:false},T=0,lastTs=0;
var REDUCED=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function save(){if(SHOT||!g)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(g));}catch(e){}}
function load(){try{var raw=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return L.sanitize(raw);}catch(e){return null;}}
function newVoyage(){g=L.newGame((Math.random()*1e9)>>>0);L.startDay(g);ui.screen='spot';save();}
function toast(m){ui.msg=m;ui.msgT=3.2;}
function burst(x,y,n,color,spd){if(SHOT)return;for(var i=0;i<n;i++){var a=Math.random()*6.28,s=(0.3+Math.random())*(spd||160);
 ui.particles.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:0.7+Math.random()*0.6,t:0,color:color,r:2+Math.random()*3.5});}}
function floater(x,y,text,color,size){ui.floaters.push({x:x,y:y,text:text,color:color||'#ffe9a8',size:size||30,t:0});}

// ---------- shot staging (real renders of the game's own code) ----------
function stageShot(kind){
 // One coherent day-5 story across the shots (seed demo state, never an
 // empty log): 5 fish already sold today (398+330+214+186+262=1390),
 // Ink Squid in the hold, cast 7 hooks the 8.4kg Silver Marlin worth
 // 1163g at Ebb x1.15. Market shot is after selling it at x1.00:
 // gold 3240+1163=4403, earned 18400+1163=19563, day total 2553.
 g=L.newGame(20261213);g.tutorial=6;g.day=5;g.gold=3240;g.earned=18400;g.caught=22;g.spot=3;g.cast=6;
 g.streak=3;g.bestStreak=5;
 g.gear={line2:true,lantern:true,tea:true};g.baits={worm:8,shrimp:5,glow:5,fruit:4,meat:3,midge:3,honey:2,minnow:3,leech:1,moon:0};
 g.rods={harbor:true,willow:true,koi:true,brass:true,moonbone:true};g.rod='moonbone';ui.bait='minnow';
 L.rollMarket(g);g.market[13]=1.00; // the marlin sells at exactly its ledger value
 g.contracts=[{species:14,need:2,have:1,bonus:392,paid:false},
   {species:9,need:1,have:0,bonus:120,paid:false},
   {species:15,need:1,have:0,bonus:1277,paid:false}];
 g.dayEarned=1390;
 g.daySales=[{species:14,weight:3.4,price:398,bonus:0,margin:1,day:5},
   {species:10,weight:5.8,price:330,bonus:0,margin:0,day:5},
   {species:12,weight:1.1,price:214,bonus:0,margin:2,day:5},
   {species:11,weight:4.6,price:186,bonus:0,margin:0,day:5},
   {species:8,weight:2.9,price:262,bonus:0,margin:1,day:5}];
 g.hold=[{species:9,weight:2.6,combo:4,perfect:true,margin:0,day:5,bait:'meat',rod:'moonbone'}];
 g.hold.forEach(function(e){e.value=L.valueOf(g,{species:e.species,weight:e.weight,bait:e.bait,rod:e.rod},e.combo,e.perfect,e.margin).total;});
 g.log={0:4,1:3,2:2,4:2,5:2,6:1,8:2,9:1,10:1,11:1,12:1,13:1,14:1};g.records={0:0.7,1:1.4,2:0.8,4:1.8,5:3.9,6:2.4,8:3.1,9:2.6,10:5.8,11:4.6,12:1.1,13:5.2,14:3.4};g.bestCombo=14;
 g.favor='chumline';g.favorDay=5;g.favorOffers=[];g.favorPassed=['auction','tarline']; // dawn favor: bites faster, ledger math untouched
 if(kind==='cover'){ui.screen='fight';
   var fish={species:13,weight:8.4,depth:34};
   var f=L.startFight(g,fish,true);f.depth=18;f.tension=72;f.combo=14;f.sweetTime=9.4;f.margin=2;
   f.stamina=Math.round(f.maxStamina*0.28);f.hook=92;f.surgeIn=1.2;ui.bait='minnow';fish.bait='minnow';fish.rod='moonbone';f.mods=L.castMods(g,'minnow');}
 else if(kind==='map'){ui.screen='spot';g.phase='spot';}
 else if(kind==='favor'){ui.screen='market';g.phase='market';ui.tab='shop';g.cast=0;
   g.daySales=[];g.dayEarned=0;g.hold=[];
   g.contracts.forEach(function(k){k.have=0;k.paid=false;});
   g.favor=null;g.favorDay=5;g.favorOffers=['chumline','auction','tarline'];}
 else if(kind==='atlas'||kind==='logbook'){ui.screen='market';g.phase='market';ui.tab='log';}
 else if(kind==='reward'||kind==='shop'){ui.screen='market';g.phase='market';ui.tab='shop';
   g.cast=7;g.gold=4403;g.earned=19563;g.caught=23;g.baits.minnow=2;g.streak=4;
   g.dayEarned=2553;
   g.daySales.push({species:13,weight:8.4,price:1163,bonus:0,margin:2,day:5});
   g.log[13]=2;g.records[13]=8.4;}
 else if(kind==='title'){ui.screen='title';}
 else if(kind==='help'){ui.screen='spot';ui.help=true;}
 else if(kind==='aim'){ui.screen='aim';g.phase='aim';ui.aimDepth=46;ui.bait='meat';}
 else if(kind==='log'){ui.screen='spot';ui.logOpen=true;}
 else if(kind==='end'){g.day=7;g.earned=58400;g.gold=12900;g.won=true;g.ended=true;ui.screen='end';}
 else if(kind==='settle'){g.favor='chumline';g.favorDay=7;g.favorPassed=['deepcharm','marginink'];g.day=7;g.spot=5;g.earned=58400;g.gold=12900;g.cast=7;g.caught=41;g.bestCombo=21;g.streak=4;g.bestStreak=6;
   g.contracts=[{species:14,need:2,have:2,bonus:392,paid:true},
     {species:20,need:1,have:1,bonus:1277,paid:true},
     {species:15,need:1,have:0,bonus:1277,paid:false}];
   g.log[23]=1;g.log[20]=1;g.log[22]=1;g.rod='moonbone';g.hold=[{species:23,weight:44.6,combo:21,perfect:true,margin:3,day:7,bait:'moon',rod:'moonbone'},
     {species:20,weight:5.4,combo:9,perfect:false,margin:1,day:7,value:1240},
     {species:22,weight:11.2,combo:12,perfect:true,margin:2,day:7,value:3980}];
   g.lastCatch={species:23,weight:44.6,combo:21,perfect:true,margin:3,day:7,bait:'moon',rod:'moonbone'};g.lastCatch.value=L.valueOf(g,{species:23,weight:44.6,bait:'moon',rod:'moonbone'},21,true,3).total;g.hold[0].value=g.lastCatch.value;g.won=true;
   ui.screen='caught';g.phase='caught';}
 T=2.4;
}

// ---------- flow ----------
function gotoAim(){
 var totalBaits=L.BAITS.reduce(function(a,b){return a+(g.baits[b.id]||0);},0);
 if(totalBaits===0&&g.gold<L.BAITS[0].cost&&!g.hold.length){g.baits.worm+=3;toast('The harbor keeper slips you 3 worms. Fish on.');}
 if(g.cast>=L.castsToday(g)){ui.screen='market';g.phase='market';return;}
 var spot=L.SPOTS[g.spot];ui.aimDepth=Math.round((spot.depth[0]+spot.depth[1])/2);
 if(!g.baits[ui.bait]){var avail=L.BAITS.filter(function(b){return g.baits[b.id]>0;});
   if(avail.length)ui.bait=avail[0].id;}
 ui.screen='aim';g.phase='aim';if(L.advanceTutorial(g,0))save();}
function cast(){
 var blocker=L.castBlocker(g,ui.bait,ui.aimDepth);
 if(blocker){A.sfx.deny();toast(blocker);return;}
 g.baits[ui.bait]--;ui.castAnim=1;A.sfx.cast();L.advanceTutorial(g,1);
 var mods=L.castMods(g,ui.bait);
 var sp=L.pickFish(g,ui.aimDepth,ui.bait);
 ui.fish=sp?L.makeCatch(g,sp,ui.aimDepth,ui.bait):null;
 ui.waitT=0;ui.biteAt=Math.max(0.7,(1.6+Math.random()*2.6-(L.tideAt(g).id==='flow'?0.7:0))/mods.biteSpeed);
 ui.feintAt=(ui.fish&&Math.random()<Math.min(0.85,L.feintChance(L.SPECIES[ui.fish.species])*mods.feintMult))?Math.max(0.3,ui.biteAt-0.85):-1;
 ui.feintWindow=0;
 ui.biteWindow=0;ui.screen='wait';g.phase='wait';save();
 setTimeout(function(){A.sfx.splash();},260);
}
function hookAttempt(){
 if(ui.screen!=='wait')return;
 if(ui.feintWindow>0){A.sfx.splash();toast('A feint! Eels and squid dip the bobber before the real bite.');resolveCast(null);return;}
 if(ui.biteWindow>0&&ui.fish){
   var windowLen=L.perfectWindow(g,ui.bait);
   ui.perfect=ui.biteWindow>windowLen-0.35*(windowLen/0.9);
   L.startFight(g,ui.fish,ui.perfect);ui.screen='fight';L.advanceTutorial(g,2);A.sfx.hook();ui.shake=7;ui.flash=0.25;
   floater(W*0.58,H*0.34,ui.perfect?'PERFECT HOOK ×'+L.castMods(g,ui.bait).perfectVal:'HOOKED!',ui.perfect?'#7dffb0':'#ffe9a8',ui.perfect?40:34);
   burst(W*0.58,H*0.42,26,'#bfefff',220);save();
 }else{ // struck too early / nothing there
   A.sfx.splash();toast(ui.fish?'Too soon — it spooked! Wait for the !':'Nothing bit. Try another depth or bait.');
   resolveCast(null);
 }
}
function resolveCast(kind){
 ui.fish=null;ui.reeling=false;A.setTension(0);ui.confirmSleep=false;ui.confirmFinal=false;
 var next=L.endCast(g);save();
 ui.screen=next==='market'?'market':'spot';
 if(next==='market')toast('Day '+g.day+' casts done — sell the hold, then sleep.');
}
function fightResolved(){
 var f=g.fight;if(!f)return;
 if(f.state==='caught'){var e=L.landCatch(g);var sp=L.SPECIES[e.species];
   A.sfx.caught(sp.rarity);ui.screen='caught';ui.shake=sp.rarity>=3?10:5;ui.flash=0.3;
   burst(W*0.55,H*0.4,50,sp.rarity>=3?'#ffd98a':'#bfefff',300);save();}
 else if(f.state==='snapped'){A.sfx.snap();ui.shake=12;toast('LINE SNAPPED at '+Math.round(f.tension)+' tension! Ease off before the limit.');
   g.fight=null;resolveCast('snapped');}
 else if(f.state==='escaped'){A.sfx.escape();toast('It shook free — slack line drains hook-hold. Keep tension above 18.');
   g.fight=null;resolveCast('escaped');}
}

// ---------- update ----------
function update(dt){
 if(ui.help||ui.logOpen)return;
 T+=dt;if(ui.msgT>0)ui.msgT-=dt;if(ui.castAnim>0)ui.castAnim-=dt*1.4;
 if(ui.shake>0)ui.shake=Math.max(0,ui.shake-dt*26);if(ui.flash>0)ui.flash-=dt;
 ui.particles=ui.particles.filter(function(p){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=340*dt;return p.t<p.life;});
 ui.floaters=ui.floaters.filter(function(f){f.t+=dt;f.y-=34*dt;return f.t<1.6;});
 ui.rings=ui.rings.filter(function(r){r.t+=dt;return r.t<0.65;});
 if(ui.stampT>0)ui.stampT=Math.max(0,ui.stampT-dt*1.8);
 if(SHOT)return;
 if(ui.screen==='wait'){
   ui.waitT+=dt;
   if(ui.feintWindow>0){ui.feintWindow-=dt;}
   else if(ui.feintAt>0&&ui.waitT>=ui.feintAt){ui.feintAt=-1;ui.feintWindow=0.38;A.sfx.bite();}
   if(ui.biteWindow>0){ui.biteWindow-=dt;
     if(ui.biteWindow<=0){A.sfx.escape();toast('It stole the bait! Strike on the !');resolveCast(null);}}
   else if(ui.waitT>=ui.biteAt){
     if(ui.fish){ui.biteWindow=L.perfectWindow(g,ui.bait);A.sfx.bite();ui.shake=3;}
     else{toast('No bite at '+ui.aimDepth+'m. Fish shadow the depth bands on the right.');resolveCast(null);}
   }
 }
 if(ui.screen==='fight'&&g.fight){
   var ev=L.stepFight(g,Math.min(dt,0.05),ui.reeling);
   A.setTension(g.fight.tension/L.lineLimit(g,g.fight.fish.rod));
   if(ui.reeling){ui.reelSnd-=dt;if(ui.reelSnd<=0){A.sfx.reel();ui.reelSnd=0.09;}}
   var tgNow=L.telegraph(g,g.fight);
   if(tgNow.in<=1.05&&!ui.tickDone){ui.tickDone=true;A.sfx.tick();}
   if(tgNow.in>1.6)ui.tickDone=false;
   var swNow=L.sweetZone(g,g.fight.fish.rod);
   var inSw=g.fight.tension>=swNow[0]&&g.fight.tension<=swNow[1];
   if(inSw&&!ui.wasSweet&&ui.reeling)A.sfx.sweet();
   if(inSw&&L.advanceTutorial(g,3))save();
   ui.wasSweet=inSw;
   ev.forEach(function(e){
     if(e==='surge'){A.sfx.surge();ui.shake=Math.max(ui.shake,4);
       burst(W*0.415,H*0.42,22,'#bfefff',240);
       ui.rings.push({x:W*0.415,y:H*0.42,t:0,color:'190,240,255'});save();}
     if(e==='combo'&&g.fight.combo%5===0){A.sfx.combo(g.fight.combo);
       floater(W*0.60,H*0.30,'COMBO ×'+(1+Math.min(g.fight.combo,40)*0.02).toFixed(2),'#7dffb0',30);}
     if(e==='hookwarn'){toast('Hook slipping! Reel to tighten the line.');A.sfx.bite();}
     if(e==='margin'){A.sfx.margin(g.fight.margin);ui.stampT=1;
       if(L.advanceTutorial(g,4))save();
       floater(W*0.52,H*0.26,'MARGIN NOTE +'+Math.round((g.fight.mods?g.fight.mods.marginStep:0.03)*100)+'%  ('+g.fight.margin+'/5)','#ffd98a',30);}
   });
   if(g.fight.tension>L.lineLimit(g,g.fight.fish.rod)-14)ui.shake=Math.max(ui.shake,2.5);
   // the fish thrashes spray while the line is loaded (not in reduced motion)
   ui.splashT=(ui.splashT||0)-dt;
   if(!REDUCED&&g.fight.tension>42&&ui.splashT<=0){ui.splashT=0.16;
     burst((ui.fightFx||W*0.4)-120,ui.fightFy||H*0.42,3,'#dff6ff',130);}
   ui.saveT+=dt;if(ui.saveT>0.25){ui.saveT=0;save();} // refresh resumes mid-fight, surge included
   if(g.fight.state!=='fight')fightResolved();
 }
}

// ---------- drawing helpers ----------
function btn(x,y,w,h,label,action,opts){
 opts=opts||{};var hover=mouse.x>=x&&mouse.x<=x+w&&mouse.y>=y&&mouse.y<=y+h;
 buttons.push({x:x,y:y,w:w,h:h,action:action,disabled:opts.disabled,hold:opts.hold});
 var grad=c.createLinearGradient(0,y,0,y+h);
 if(opts.disabled){grad.addColorStop(0,'#33424f');grad.addColorStop(1,'#22303c');}
 else if(opts.warn){grad.addColorStop(0,'#ff7a3c');grad.addColorStop(1,'#d93c14');}
 else if(opts.primary){grad.addColorStop(0,hover?'#ffb04e':'#ff8a2a');grad.addColorStop(1,hover?'#ff8a2a':'#e56a12');}
 else if(opts.accent){grad.addColorStop(0,hover?'rgba(74,44,18,0.96)':'rgba(46,28,12,0.94)');grad.addColorStop(1,'rgba(30,18,8,0.96)');}
 else{grad.addColorStop(0,hover?'rgba(38,92,124,0.95)':'rgba(16,52,78,0.92)');grad.addColorStop(1,'rgba(8,32,52,0.95)');}
 R.rr(c,x,y,w,h,12);c.fillStyle=grad;c.fill();
 c.strokeStyle=opts.warn?'#ffc4a8':opts.primary?'#ffd98a':opts.accent?'#ff8a2a':'rgba(140,220,255,0.5)';c.lineWidth=hover?2.5:1.5;c.stroke();
 R.txt(c,label,x+w/2,y+h/2+1,opts.size||19,opts.disabled?'#7d8f9c':opts.warn?'#ffffff':(opts.primary?'#2a1402':opts.accent?'#ffb04e':'#eaf7ff'),'center',800);
 return hover;
}
function chip(x,y,text,color){c.font='800 15px "Segoe UI",system-ui,sans-serif';
 var w=c.measureText(text).width+26;R.rr(c,x,y,w,30,15);
 c.fillStyle='rgba(6,24,38,0.85)';c.fill();c.strokeStyle=color||'rgba(140,220,255,0.45)';c.lineWidth=1.4;c.stroke();
 R.txt(c,text,x+w/2,y+16,15,color||'#dff3ff','center',800);return w;}
function bar(x,y,w,h,frac,color,bg){R.rr(c,x,y,w,h,h/2);c.fillStyle=bg||'rgba(4,16,28,0.8)';c.fill();
 if(frac>0){R.rr(c,x,y,Math.max(h,w*L.clamp(frac,0,1)),h,h/2);c.fillStyle=color;c.fill();}
 c.strokeStyle='rgba(180,235,255,0.35)';c.lineWidth=1;R.rr(c,x,y,w,h,h/2);c.stroke();}
function topBar(){
 var tide=L.tideAt(g);
 R.panel(c,14,12,W-28,54,'rgba(5,20,34,0.88)');
 R.txt(c,'TIDE LEDGER',30,40,24,'#ffd98a','left',900);
 var x=216;
 x+=chip(x,24,'DAY '+g.day+' / '+L.DAYS,'#ffe9a8')+10;
 x+=chip(x,24,'CAST '+Math.min(g.cast+1,L.castsToday(g))+' / '+L.castsToday(g))+10;
 x+=chip(x,24,tide.icon+' '+tide.name+' ×'+tide.price.toFixed(2),'#7dffb0')+10;
 x+=chip(x,24,'GOLD '+g.gold+'g','#ffd98a')+10;
 x+=chip(x,24,g.freePlay?('FREE +'+(g.freeEarned||0)+'g · LEDGER '+g.earned+'g'):('EARNED '+g.earned+' / '+L.GOAL_GOLD+'g'),g.freePlay?'#7dffb0':undefined)+10;
 var prog=L.clamp(g.earned/L.GOAL_GOLD,0,1);
 R.rr(c,216,58,520,5,2.5);c.fillStyle='rgba(120,180,220,0.25)';c.fill();
 if(prog>0){R.rr(c,216,58,520*prog,5,2.5);c.fillStyle=prog>=1?'#7dffb0':'#ffd98a';c.fill();}
 if(SHOT){R.txt(c,'LET GO OF THE SURGE — OR SNAP',W-30,40,16.5,'#ffb04e','right',900);}
 else{
 btn(W-316,20,92,38,'LOG (L)',function(){ui.logOpen=!ui.logOpen;},{size:15});
 btn(W-214,20,92,38,'HELP (H)',function(){ui.help=!ui.help;},{size:15});
 btn(W-112,20,92,38,A.isMuted()?'SOUND OFF':'SOUND ON',function(){A.toggleMute();},{size:14});
 }
}
function coach(text){
 R.panel(c,24,H-46,780,36,'rgba(5,20,34,0.88)','rgba(255,217,138,0.5)');
 var tut=g&&g.tutorial<6&&!SHOT;
 R.txt(c,text,tut?352:414,H-27,16.5,'#ffe9c9','center',800);
 if(tut)btn(692,H-42,100,28,g.tutorial===5?'GOT IT ✓':'SKIP',function(){
   g.tutorial=6;save();toast('Tutorial off. HELP (H) has the full rules.');},{size:13});
}
function favorPending(){return g&&!g.favor&&g.favorOffers&&g.favorOffers.length>0;}
function drawFavorModal(){
 if(!favorPending())return;
 c.fillStyle='rgba(2,10,18,0.72)';c.fillRect(0,0,W,H);
 R.panel(c,W/2-470,150,940,400,'rgba(5,20,34,0.97)','rgba(255,217,138,0.7)');
 R.txt(c,'HARBOR FAVOR — DAY '+g.day,W/2,196,32,'#ffd98a','center',900);
 R.txt(c,'Pick one for today. Pay gold, live with the downside. Or decline, free.',W/2,232,17,'#dff3ff','center',600);
 g.favorOffers.forEach(function(id,i){var fv=L.favorById(id),cost=L.favorCost(g,fv);
   var x=W/2-440+i*300,y=262,afford=g.gold>=cost;
   R.rr(c,x,y,280,196,16);
   c.fillStyle=afford?'rgba(16,54,82,0.95)':'rgba(20,30,40,0.9)';c.fill();
   c.strokeStyle=afford?'rgba(255,217,138,0.75)':'rgba(120,150,175,0.35)';c.lineWidth=2;c.stroke();
   R.txt(c,fv.name,x+140,y+34,22,afford?'#ffffff':'#8fa5b5','center',900);
   R.txt(c,fv.short,x+140,y+74,15.5,afford?'#7dffb0':'#7d8f9c','center',800);
   R.txt(c,'today only',x+140,y+102,13,'#9fc6dd','center',600);
   btn(x+40,y+122,200,52,afford?('TAKE · '+cost+'g'):('NEED '+cost+'g'),function(){
     if(L.chooseFavor(g,id)){A.sfx.buy();toast('Harbor Favor: '+fv.name+' — '+fv.short);save();}
     else{A.sfx.deny();toast('Not enough gold for '+fv.name+'.');}},
     {primary:afford,disabled:!afford,size:19});
   R.txt(c,'key '+(7+i),x+140,y+188,12,'#9fc6dd','center',600);});
 (function(){var mv=L.SPECIES.map(function(sp){return{sp:sp,m:g.market[sp.id]||1};})
   .sort(function(a,b){return b.m-a.m;});
  R.txt(c,'MARKET PRICING  ▲ '+mv[0].sp.name+' ×'+mv[0].m.toFixed(2)+
   '  ▲ '+mv[1].sp.name+' ×'+mv[1].m.toFixed(2)+
   '  ▼ '+mv[mv.length-1].sp.name+' ×'+mv[mv.length-1].m.toFixed(2),
   W/2,466,14,'#ffd98a','center',800);})();
 btn(W/2-140,478,280,50,'DECLINE (key 0)',function(){
   if(L.declineFavor(g)){A.sfx.click();toast('No favor today. The harbor shrugs.');save();}},{size:17});
}
function toastDraw(){if(ui.msgT<=0||!ui.msg)return;
 c.font='800 19px "Segoe UI",system-ui,sans-serif';var w=c.measureText(ui.msg).width+44;
 R.panel(c,W/2-w/2,76,w,42,'rgba(46,26,8,0.92)','rgba(255,190,110,0.7)');
 R.txt(c,ui.msg,W/2,98,19,'#ffe2b8','center',800);}

// ---------- screens ----------
function drawTitle(){
 var spot=L.SPOTS[3],scene=R.drawScene(c,W,H,spot,T);
 var tip=R.drawBoat(c,W*0.72,scene.horizon+22,T,55,false,L.rodById(g.rod).hue);
 var fx=W*0.60,fy=R.depthY(scene,H,42)+Math.sin(T*2)*8;
 R.drawLine(c,tip,fx-120,fy-14,55,T);
 R.drawFish(c,L.SPECIES[13],fx,fy,330,-1,T,{hooked:true,struggle:1.4,glow:true});
 burstFx(fx,fy);
 R.panel(c,54,86,560,470,'rgba(5,20,34,0.86)','rgba(255,217,138,0.55)');
 R.txt(c,'TIDE LEDGER',88,150,58,'#ffd98a','left',900);
 R.txt(c,'Reel the tide. Balance the book.',88,196,24,'#bfe9ff','left',700);
 R.txt(c,'HOLD TO REEL — RELEASE THE SURGE',88,244,25,'#ffffff','left',900);
 R.txt(c,'VALUE = base × weight × tide × combo × margin',88,284,18,'#7dffb0','left',800);
 R.txt(c,'24 species · 11 favors · 10 baits · 7 rods · 6 waters · 7 days',88,322,19,'#ffd98a','left',800);
 R.txt(c,'Earn 60,000g — or land the Moon Leviathan.',88,354,18,'#dff3ff','left',600);
 R.txt(c,'Each dawn from day 2, pick 1 of 3 Harbor Favors.',88,384,16,'#bfe9ff','left',600);
 var saved=load();
 if(saved&&!saved.ended)btn(88,424,240,56,'CONTINUE · DAY '+saved.day,function(){
   g=saved;ui.screen=g.phase==='fight'?'fight':g.phase==='market'?'market':g.phase==='caught'?'caught':'spot';},{primary:true,size:19});
 btn(saved&&!saved.ended?344:88,424,240,56,ui.confirmNew?'ERASE SAVE? SURE?':'NEW VOYAGE',function(){
   A.ensure();if(saved&&!saved.ended&&!ui.confirmNew){ui.confirmNew=true;toast('A voyage is saved. Press again to erase it.');return;}
   ui.confirmNew=false;newVoyage();},{primary:!(saved&&!saved.ended),size:20});
 R.txt(c,'Mouse + keyboard · SPACE cast / hook / hold to reel · M market · L log',88,522,15,'#9fc6dd','left',600);
}
function burstFx(x,y){if(Math.random()<0.25)burst(x+(Math.random()-0.5)*160,y+(Math.random()-0.5)*60,2,'#bfefff',90);}

function drawSpot(){
 var spot=L.SPOTS[g.spot],scene=R.drawScene(c,W,H,spot,T,{hideDepth:true});
 R.drawBoat(c,226,scene.horizon+10,T,8,false,L.rodById(g.rod).hue);
 topBar();
 R.panel(c,24,84,640,520,'rgba(5,20,34,0.88)');
 R.txt(c,'CHOOSE YOUR WATER',48,118,28,'#ffd98a','left',900);
 var tide=L.tideAt(g);
 R.txt(c,tide.icon+' '+tide.name+' — '+tide.blurb+' Prices ×'+tide.price.toFixed(2)+
   ', fish '+(tide.depthShift>=0?'+':'')+tide.depthShift+'m.',48,150,16,'#7dffb0','left',700);
 L.SPOTS.forEach(function(s,i){
   var y=172+i*66,un=L.spotUnlocked(g,i),sel=g.spot===i;
   R.rr(c,44,y,600,58,12);
   c.fillStyle=sel?'rgba(255,138,42,0.28)':un?'rgba(18,58,86,0.85)':'rgba(20,30,40,0.8)';c.fill();
   c.strokeStyle=sel?'#ffb04e':'rgba(140,220,255,0.35)';c.lineWidth=sel?2.5:1.2;c.stroke();
   buttons.push({x:44,y:y,w:600,h:58,disabled:!un,action:function(){g.spot=i;A.sfx.click();save();}});
   R.txt(c,(i+1)+'. '+s.name,64,y+20,20,un?'#ffffff':'#8fa5b5','left',800);
   R.txt(c,un?s.desc+'  ·  '+s.depth[0]+'–'+s.depth[1]+'m':'Locked — earn '+s.unlock+'g total to open (now '+L.unlockEarned(g)+'g)',
     64,y+43,14.5,un?'#bfe9ff':'#7d8f9c','left',600);
   var here=L.SPECIES.filter(function(sp){return sp.spot===i;});
   here.forEach(function(sp,j){R.drawFish(c,sp,466+j*43,y+29,34,-1,T+j,{shadow:!un,struggle:0.6});});
 });
 // depth ruler 0-120m: the whole water column, selected spot band lit
 (function(){var rx=716,ry0=214,ry1=602;
   R.txt(c,'DEPTH',rx,196,11,'#9fc6dd','center',800);
   c.strokeStyle='rgba(160,220,255,0.45)';c.lineWidth=2;c.beginPath();
   c.moveTo(rx,ry0);c.lineTo(rx,ry1);c.stroke();
   var bandY0=ry0+(ry1-ry0)*spot.depth[0]/120,bandY1=ry0+(ry1-ry0)*spot.depth[1]/120;
   c.fillStyle='rgba(255,176,78,0.35)';c.fillRect(rx-6,bandY0,12,bandY1-bandY0);
   c.strokeStyle='#ffb04e';c.lineWidth=1.6;c.strokeRect(rx-6,bandY0,12,bandY1-bandY0);
   for(var d=0;d<=120;d+=10){var yy=ry0+(ry1-ry0)*d/120;
     c.strokeStyle='rgba(195,238,255,0.7)';c.lineWidth=d%20===0?2:1;c.beginPath();
     c.moveTo(rx-(d%20===0?9:5),yy);c.lineTo(rx+(d%20===0?9:5),yy);c.stroke();
     if(d%20===0)R.txt(c,d+'m',rx-14,yy,12.5,d===120?'#ffd98a':'#bfe9ff','right',d===120?900:700);}
   R.txt(c,spot.depth[0]+'–'+spot.depth[1]+'m',rx+16,(bandY0+bandY1)/2,12.5,'#ffb04e','left',900);
 })();
 // right: big preview of selected spot's richest fish + tide forecast
 var here=L.SPECIES.filter(function(sp){return sp.spot===g.spot;});
 var star=here[here.length-1];
 R.panel(c,W-492,196,424,258,'rgba(5,20,34,0.78)','rgba(140,220,255,0.35)');
 R.txt(c,'RICHEST HERE',W-466,222,13,'#9fc6dd','left',800);
 // a rod over the panel corner, line down to the preview fish's mouth
 c.strokeStyle='#6e451c';c.lineWidth=4;c.lineCap='round';c.beginPath();
 c.moveTo(W-484,258);c.quadraticCurveTo(W-446,222,W-392,232);c.stroke();
 R.drawLine(c,{x:W-392,y:232},W-280-141,322,30,T);
 R.drawFish(c,star,W-280,322,300,-1,T,{glow:true,struggle:0.9});
 R.txt(c,star.name+' · '+star.base+'g/kg',W-280,412,19,'#ffffff','center',800);
 R.txt(c,spot.name+' · shadows '+star.dLo+'–'+star.dHi+'m · '+L.temperOf(star).name,W-280,438,15,'#bfe9ff','center',700);
 R.panel(c,W-486,464,412,72,'rgba(5,20,34,0.88)');
 R.txt(c,'TIDE FORECAST',W-466,483,13,'#9fc6dd','left',800);
 var baitNow=L.BAITS.filter(function(b){return b.id===ui.bait;})[0];
 R.txt(c,'BAIT '+baitNow.name+' ×'+g.baits[ui.bait]+' · '+L.rodById(g.rod).name,W-94,483,12.5,'#ffd98a','right',800);
 var fvSpot=L.activeFavor(g);
 if(fvSpot)R.txt(c,'FAVOR '+fvSpot.name+' — '+fvSpot.short,W-466,526,12.5,'#7dffb0','left',800);
 L.TIDES.forEach(function(td,i){var cur=td.id===tide.id;
   R.txt(c,td.icon+' '+td.name.split(' ')[0]+' ×'+td.price.toFixed(2),W-466+i*104,506,13.5,cur?'#7dffb0':'#bfe9ff','left',cur?900:600);});
 btn(W-356,H-176,312,64,'CAST HERE →',function(){A.ensure();gotoAim();},{primary:true,size:24});
 btn(W-356,H-102,148,48,'MARKET (M)',function(){ui.screen='market';g.phase='market';},{size:16});
 btn(W-196,H-102,152,48,'SLEEP → DAY '+(g.day+1),function(){sleep();},{size:15,disabled:g.day>=L.DAYS});
 coach(g.tutorial===0?'Tutorial 1/6: pick Lantern Shallows, then CAST HERE.':'Pick a spot (1–6), then CAST. Deeper water = richer fish, stronger surges.');
 drawFavorModal();
}
function sleep(){
 if(g.hold.length&&!ui.confirmSleep){ui.confirmSleep=true;toast('Hold still has '+g.hold.length+' fish — sell first, or press SLEEP again.');return;}
 ui.confirmSleep=false;L.nextDay(g);save();
 ui.screen=g.ended?'end':'spot';
 if(!g.ended)toast('Day '+g.day+' dawns. New market prices, new contracts.');
}
var BAIT_MINI={worm:'hook holds 20%|longer',shrimp:'bites fast|6m shallower',glow:'calms COIL|eel surges',
 fruit:'combo +25%|calms GLIDE',meat:'tires fish|calms STEADY',midge:'calms INK-JET|surges softer',
 honey:'value +12%|slow bite',minnow:'Epic+ x1.8|calms LUNGE',leech:'deeper fish|calms DART',
 moon:'boss bait|calms MOONFALL'};
var BAIT_ONE={worm:'hook holds +20%',shrimp:'fast bite · 6m up',glow:'calms COIL',
 fruit:'combo +25%',meat:'calms STEADY',midge:'calms INK-JET',
 honey:'value +12%',minnow:'Epic+ x1.8',leech:'deep · calms DART',
 moon:'boss · MOONFALL'};
function baitRow(x,y){
 L.BAITS.forEach(function(b,i){
   var bx=x+(i%5)*196,by=y+Math.floor(i/5)*62,sel=ui.bait===b.id,n=g.baits[b.id];
   var locked=!L.baitUnlocked(g,b);
   R.rr(c,bx,by,184,56,12);
   c.fillStyle=sel?'rgba(255,138,42,0.32)':locked?'rgba(20,30,40,0.85)':'rgba(10,40,62,0.9)';c.fill();
   c.strokeStyle=sel?'#ffb04e':'rgba(140,220,255,0.4)';c.lineWidth=sel?2.5:1.2;c.stroke();
   buttons.push({x:bx,y:by,w:184,h:56,action:function(){ui.bait=b.id;A.sfx.click();}});
   R.txt(c,((i+1)%10)+' '+b.name,bx+12,by+17,15.5,n&&!locked?'#fff':'#8fa5b5','left',800);
   R.txt(c,'×'+n,bx+172,by+17,15,n?'#7dffb0':'#ff9a7a','right',800);
   R.txt(c,locked?'unlocks at '+b.unlock+'g earned':BAIT_ONE[b.id],bx+12,by+40,13.5,locked?'#7d8f9c':'#bfe9ff','left',700);
 });
}
function drawAimWait(){
 var spot=L.SPOTS[g.spot],scene=R.drawScene(c,W,H,spot,T,{maxD:spot.depth[1]+16+L.castMods(g,ui.bait).maxDepth});
 var tip=R.drawBoat(c,226,scene.horizon+10,T,ui.screen==='wait'?18:6,ui.castAnim>0,L.rodById(g.rod).hue);
 topBar();
 var fx=W*0.60,depth=ui.aimDepth,fy=R.depthY(scene,H,depth);
 if(ui.screen==='aim'){
   // depth ruler + target
   c.strokeStyle='rgba(255,217,138,0.85)';c.setLineDash([8,7]);c.lineWidth=2;
   c.beginPath();c.moveTo(360,fy);c.lineTo(W-70,fy);c.stroke();c.setLineDash([]);
   var ty=Math.max(92,Math.min(fy-128,H-316));
   // species whose band covers target
   var tide=L.tideAt(g),effDepth=depth+L.castMods(g,ui.bait).depthPull;
   var here=L.SPECIES.filter(function(sp){return sp.spot===g.spot&&
     effDepth>=sp.dLo+tide.depthShift-4&&effDepth<=sp.dHi+tide.depthShift+4;});
   here.slice(0,3).forEach(function(sp,i){
     var fy2=R.depthY(scene,H,(sp.dLo+sp.dHi)/2+tide.depthShift)+Math.sin(T*1.7+i*2)*7;
     fy2=Math.min(fy2,H-330);
     R.drawFish(c,sp,W*0.36+i*205,fy2,118+sp.rarity*15,-1,T+i,{struggle:0.7});
     R.txt(c,sp.name+' · '+sp.base+'g/kg',W*0.36+i*205,fy2+50,14,'#dff3ff','center',700);
   });
   R.panel(c,368,ty,220,52,'rgba(46,26,8,0.92)','rgba(255,190,110,0.8)');
   R.txt(c,'TARGET '+depth+'m',478,ty+26,26,'#ffd98a','center',900);
   R.panel(c,24,H-258,W-48,166,'rgba(5,20,34,0.9)');
   var rodNow=L.rodById(g.rod);
   R.txt(c,'BAIT (keys 1–9,0) — every bait fights differently.  ROD: '+rodNow.name+' — '+rodNow.short,44,H-234,15.5,'#ffd98a','left',800);
   baitRow(44,H-220);
   btn(W-330,H-338,286,68,'CAST!  (SPACE)',function(){cast();},{primary:true,size:26});
   btn(24,84,150,46,'← SPOTS',function(){ui.screen='spot';g.phase='spot';},{size:16});
   coach(g.tutorial===1?'Tutorial 2/6: aim at a shadow, pick a bait (1-9,0), CAST!':'Depth + bait decide the bite. The tide shifts every band — check the forecast.');
 }else{ // wait
   var bobY=scene.horizon+Math.sin(T*2.4)*4;
   R.drawLine(c,tip,fx,bobY,ui.biteWindow>0?46:14,T);
   c.fillStyle='#ff5a3c';c.beginPath();c.arc(fx,bobY,11,0,7);c.fill();
   c.fillStyle='#fff';c.beginPath();c.arc(fx,bobY-4,11,Math.PI,0);c.fill();
   c.strokeStyle='rgba(190,240,255,0.6)';c.lineWidth=2;
   c.beginPath();c.ellipse(fx,bobY+4,26+Math.sin(T*3)*6,7,0,0,7);c.stroke();
   if(ui.fish){var sp=L.SPECIES[ui.fish.species];
     var approach=L.clamp(ui.waitT/Math.max(0.1,ui.biteAt),0,1);
     var sx=fx+330-approach*250,sy=fy+Math.sin(T*3)*8;
     R.drawFish(c,sp,sx,sy,150+sp.rarity*22,-1,T,{shadow:ui.biteWindow<=0,struggle:ui.biteWindow>0?1.6:0.7,hooked:ui.biteWindow>0});
     if(ui.biteWindow>0){R.drawLine(c,{x:fx,y:bobY},sx-60,sy-10,50,T);}
   }
   if(ui.feintWindow>0){
     R.txt(c,'?',fx,bobY-88,64,'#9fc6dd','center',900);
     R.panel(c,W/2-300,H-168,600,62,'rgba(5,20,34,0.88)');
     R.txt(c,'A dip… feint or bite? Eels and squid lie. Wait for the gold !',W/2,H-137,19,'#dff3ff','center',700);
     coach('A feint! Striking it spooks the fish. Wait for the gold !');
   }else if(ui.biteWindow>0){
     var pulse=1+Math.sin(T*18)*0.12;
     c.save();c.translate(fx,bobY-96);c.scale(pulse,pulse);
     R.txt(c,'!',0,0,84,'#ffcf3f','center',900);c.restore();
     btn(W/2-190,H-170,380,78,'HOOK IT!  (SPACE)',function(){hookAttempt();},{primary:true,size:30});
     coach('STRIKE NOW — the first '+(0.35*L.perfectWindow(g,ui.bait)/0.9).toFixed(2)+'s is a PERFECT HOOK worth ×'+L.castMods(g,ui.bait).perfectVal+'.');
   }else{
     R.panel(c,W/2-300,H-168,600,62,'rgba(5,20,34,0.88)');
     R.txt(c,'The bobber drifts at '+depth+'m… watch the shadow.',W/2,H-137,20,'#dff3ff','center',700);
     coach(g.tutorial===2?'Tutorial 3/6: wait for the gold ! — strike fast, perfect hook.':'Wait for the ! — striking early spooks the fish and burns the cast.');
   }
 }
}
function drawFight(){
 var f=g.fight,sp=L.SPECIES[f.fish.species],spot=L.SPOTS[g.spot];
 var scene=R.drawScene(c,W,H,spot,T,{hideDepth:true});
 var tip=R.drawBoat(c,176,scene.horizon+30,T,f.tension,ui.reeling,L.rodById(f.fish.rod||g.rod).hue);
 // real fight, not a poster: small logo + slogan, proof numbers top-right
 var tideF=L.tideAt(g);
 R.panel(c,14,10,W-28,52,'rgba(5,20,34,0.92)','rgba(255,217,138,0.45)');
 R.txt(c,'TIDE LEDGER',32,30,27,'#ffd98a','left',900);
 R.txt(c,'let go of the surge — or snap the line',34,52,14.5,'#ffb04e','left',800);
 R.txt(c,'DAY '+g.day+' / '+L.DAYS+'  ·  CAST '+Math.min(g.cast+1,L.castsToday(g))+' / '+L.castsToday(g)+
   '  ·  '+tideF.name+' ×'+tideF.price.toFixed(2)+'  ·  ATLAS '+Object.keys(g.log).length+' / 24'+
   ((g.streak||0)>=2?'  ·  STREAK ×'+g.streak:''),W-36,28,17,'#dff3ff','right',900);
 R.txt(c,'GOLD '+g.gold+'g  ·  '+(g.freePlay?('FREE +'+(g.freeEarned||0)+'g'):('EARNED '+g.earned+' / '+L.GOAL_GOLD+'g')),
   W-36,50,16,'#ffd98a','right',900);
 chip(44,74,'YOU','#ffd98a'); // direct labels: no guessing who is who
 var fx=W*0.46,fy=R.depthY(scene,H,Math.max(2,f.depth));
 fy=Math.max(318,Math.min(fy,H-372));
 // fish ~26% of frame width, angler left, line diagonal (strong-cover size)
 var len=Math.min(360,240+sp.rarity*26+Math.min(f.fish.weight,24)*3);
 var tg0=L.telegraph(g,f);
 var motion=REDUCED?0.25:1;
 ui.fightFx=fx;ui.fightFy=fy;
 var splashT=REDUCED?0.4:T;
 for(var rgI=0;rgI<3;rgI++){var rPhase=((splashT*0.9+rgI/3)%1);
   c.strokeStyle='rgba(205,246,255,'+(0.75*(1-rPhase)*motion+0.14)+')';c.lineWidth=3.4;
   c.beginPath();c.ellipse(fx-len*0.16,fy+len*0.13,26+rPhase*len*0.34,(26+rPhase*len*0.34)*0.34,0,0,7);c.stroke();}
 c.fillStyle='rgba(230,250,255,0.9)';
 for(var drI=0;drI<26;drI++){var dSeed=(drI*137)%100/100,dAng=-2.6+dSeed*2.2;
   var dDist=len*(0.10+((drI*53)%40)/100)+Math.sin(splashT*7+drI)*6*motion;
   var dX=fx-len*0.44+Math.cos(dAng)*dDist,dY=fy-len*0.04+Math.sin(dAng)*dDist*0.62;
   c.globalAlpha=(0.35+0.6*dSeed)*motion+0.08;
   c.beginPath();c.arc(dX,dY,1.8+dSeed*3.2,0,7);c.fill();}
 c.globalAlpha=1;
 c.strokeStyle='rgba(190,240,255,0.5)';c.lineCap='round';
 for(var stI=0;stI<5;stI++){var stY=fy-len*0.10+stI*len*0.055;
   var stLen=len*(0.16+((stI*29)%18)/100)*(0.7+f.tension/160);
   c.lineWidth=2.6;c.beginPath();
   c.moveTo(fx+len*0.52,stY);c.lineTo(fx+len*0.52+stLen,stY+Math.sin(splashT*9+stI*2)*4*motion);c.stroke();}
 c.strokeStyle='#ffffff';c.lineWidth=5.5;c.lineCap='round';c.beginPath();
 c.arc(fx-len*0.475,fy+len*0.03,11,Math.PI*0.9,Math.PI*2.15);c.stroke();
 c.fillStyle='#ff8a2a';c.beginPath();c.arc(fx-len*0.475,fy-len*0.01,6,0,7);c.fill();
 c.strokeStyle='#fff3d6';c.lineWidth=2;c.beginPath();c.arc(fx-len*0.475,fy-len*0.01,6,0,7);c.stroke();
 R.drawFish(c,sp,fx,fy,len,-1,T,{hooked:true,struggle:(1+f.tension/55)*motion,glow:sp.rarity>=3});
 var swNow2=L.sweetZone(g,f.fish.rod);
 var surgeSoon0=f.surgeT>0||tg0.in<=1.6;
 R.drawLine(c,tip,fx-len*0.475,fy,f.tension,T,{sweet:f.tension>=swNow2[0]&&f.tension<=swNow2[1],
   surgeSoon:surgeSoon0,reduced:REDUCED});
 if(surgeSoon0){var pulse=REDUCED?0.9:0.82+0.18*Math.sin(T*10);
   c.strokeStyle='rgba(255,150,60,'+pulse+')';c.lineWidth=7;c.lineCap='round';c.lineJoin='round';
   for(var chI=0;chI<3;chI++){var chX=fx-len*0.52-chI*32,chY=fy+len*0.10+chI*12;
     c.beginPath();c.moveTo(chX+16,chY-17);c.lineTo(chX-6,chY+5);c.lineTo(chX+16,chY+27);c.stroke();}}
 chip(fx-len*0.46,fy+len*0.135,'FISH · '+f.depth.toFixed(0)+'m to surface','#ffffff');
 var v=L.valueOf(g,f.fish,f.combo,f.perfect,f.margin),lim=L.lineLimit(g,f.fish.rod),sw=L.sweetZone(g,f.fish.rod);
 var adv=L.fightAdvice(g,f);
 // ONE instruction, big: banner, button and coach used to repeat each
 // other; now the banner is the instruction and carries the numbers.
 var peakKnown=g.gear.lantern||tg0.in<=1.6;
 var instr,detail,instrColor='#ffffff';
 if(adv.action==='RELEASE'){instr='RELEASE!';instrColor='#ff9a7a';
   detail='ride it clean = margin +'+Math.round(v.marginStep*100)+'% ('+f.margin+'/5)';}
 else if(adv.action==='RELEASE_SOON'){instr='RELEASE IN '+tg0.in.toFixed(1)+'s';instrColor='#ffb04e';
   detail=adv.temper+' +'+adv.surgePow+(peakKnown?'→+'+Math.max(0,adv.releasePeak-Math.round(f.tension))+' · peak ~'+adv.releasePeak:'')+' · clean +'+Math.round(v.marginStep*100)+'%';}
 else if(adv.action==='HOLD_SLACK'){instr='HOLD — LINE SLACK';instrColor='#ff9a7a';
   detail='hook-hold drains below 18 tension';}
 else if(adv.action==='EASE_OFF'){instr='EASE OFF';instrColor='#ffb04e';
   detail='back into the green sweet zone '+sw[0]+'–'+sw[1];}
 else{instr='HOLD TO REEL';detail='hold SPACE / mouse · sweet '+sw[0]+'–'+sw[1]+
   (adv.sweetTopIn>0?' · sweet top in '+adv.sweetTopIn.toFixed(1)+'s':'');}
 if(g.tutorial>=3&&g.tutorial<6&&!SHOT)
   detail='Tutorial '+(g.tutorial+1)+'/6 · '+detail;
 // FISH ON card: species, rarity, weight, live price estimate
 R.panel(c,318,76,372,86,'rgba(5,20,34,0.9)','rgba(255,150,60,0.8)');
 R.txt(c,'FISH ON!  '+sp.name.toUpperCase(),504,100,24,'#ffffff','center',900);
 R.txt(c,L.RARITY[sp.rarity]+' · '+f.fish.weight.toFixed(1)+' kg · '+L.temperOf(sp).name+' surge in '+tg0.in.toFixed(1)+'s',504,126,15,'#bfe9ff','center',800);
 R.txt(c,'est. '+v.total+'g · depth '+f.depth.toFixed(0)+'m · stamina '+Math.ceil(f.stamina),504,148,15,'#7dffb0','center',900);
 R.panel(c,24,458,924,54,adv.action==='RELEASE'?'rgba(70,20,10,0.92)':'rgba(5,20,34,0.88)',
   adv.action==='RELEASE'||adv.action==='RELEASE_SOON'?'rgba(255,150,60,0.85)':'rgba(255,176,78,0.65)');
 c.fillStyle=adv.action==='HOLD'?'#46e68c':'#ff8a2a';R.rr(c,24,458,10,54,5);c.fill();
 R.txt(c,instr,52,486,38,instrColor,'left',900);
 R.txt(c,detail,856,486,16.5,'#ffd98a','right',800);
 var formula=sp.base+'×'+f.fish.weight.toFixed(1)+'kg×tide '+v.tide.toFixed(2)+
   '×combo '+v.comboMult.toFixed(2)+'×margin '+v.marginMult.toFixed(2)+
   (f.perfect?'×perfect '+v.perfectMult:'');
 // ring countdown: the surge clock as a draining ring, readable at a glance
 (function(){var rx=912,ry=485,rr2=19;
   var frac=f.surgeT>0?L.clamp(f.surgeT/Math.max(0.1,f.surgeDur),0,1)
     :L.clamp(1-tg0.in/4.5,0,1);
   c.strokeStyle='rgba(160,210,240,0.35)';c.lineWidth=5;
   c.beginPath();c.arc(rx,ry,rr2,0,7);c.stroke();
   c.strokeStyle=f.surgeT>0?'#ff5a3c':tg0.in<=1.6?'#ff8a2a':'#46e68c';
   c.lineCap='round';c.beginPath();
   c.arc(rx,ry,rr2,-Math.PI/2,-Math.PI/2+frac*Math.PI*2);c.stroke();
   R.txt(c,f.surgeT>0?'!':tg0.in.toFixed(1),rx,ry+1,13,'#ffffff','center',900);})();
 // right ledger panel, decluttered: name, value, formula, stamps, bars
 R.panel(c,972,72,292,578,'rgba(5,20,34,0.93)','rgba(255,217,138,0.55)');
 c.save();c.translate(752,96);c.rotate(-0.10);
 c.fillStyle='rgba(70,20,10,0.88)';R.rr(c,-56,-16,112,32,7);c.fill();
 c.strokeStyle='rgba(255,110,90,0.95)';c.lineWidth=2.6;R.rr(c,-56,-16,112,32,7);c.stroke();
 R.txt(c,'HOOKED!',0,1,18,'#ffb0a0','center',900);c.restore();
 R.txt(c,"TODAY'S LEDGER",1118,96,19,'#ffd98a','center',900);
 R.txt(c,'market pricing · every catch entered',1118,118,12.5,'#9fc6dd','center',700);
 (function(){var led=L.dayLedger(g),rows=led.entries.slice(-5),ry=140;
   if(!rows.length)R.txt(c,'no sales yet — land one',1118,ry+10,14,'#9fc6dd','center',700);
   rows.forEach(function(e){var esp=L.SPECIES[e.species];
     R.drawFish(c,esp,1006,ry+12,52,-1,T+e.species,{struggle:0.5});
     R.txt(c,esp.name,1038,ry+5,14.5,'#ffffff','left',800);
     R.txt(c,e.weight.toFixed(1)+'kg'+(e.margin?' · margin ×'+(1+e.margin*0.04).toFixed(2):''),1038,ry+23,12,'#9fc6dd','left',600);
     R.txt(c,'+'+e.price+'g',1244,ry+13,16,'#ffb04e','right',900);ry+=38;});
   c.strokeStyle='rgba(255,217,138,0.5)';c.beginPath();c.moveTo(992,ry+2);c.lineTo(1244,ry+2);c.stroke();
   R.txt(c,"TODAY'S WORTH",992,ry+24,14,'#9fc6dd','left',800);
   R.txt(c,'+'+led.total+'g',1244,ry+24,22,'#7dffb0','right',900);
   R.txt(c,'goal '+g.earned+' / '+L.GOAL_GOLD+'g',992,ry+46,13,'#dff3ff','left',700);
   bar(992,ry+56,252,10,g.earned/L.GOAL_GOLD,'#ffb04e');})();
 var counter=L.BAITS.filter(function(b){return b.calms===L.temperOf(sp).name;})[0];
 var countered=f.mods&&f.mods.calms===L.temperOf(sp).name;
 R.txt(c,(f.fish.bait?L.baitById(f.fish.bait).name:'—')+' × '+L.rodById(f.fish.rod||g.rod).name.replace(' Rod','')+
   (counter?(countered?' · calms '+L.temperOf(sp).name+' ✓':' · counter: '+counter.name):''),
   1118,406,12.5,countered?'#7dffb0':'#ffd98a','center',800);
 R.txt(c,'EST. VALUE',1118,426,12,'#9fc6dd','center',800);
 R.txt(c,v.total+'g',1118,452,42,'#7dffb0','center',900);
 R.txt(c,formula.split('×margin')[0],1118,474,12.5,'#ffe9c9','center',800);
 R.txt(c,'×margin'+formula.split('×margin')[1]+' = '+v.total+'g',1118,489,12.5,'#ffe9c9','center',800);
 R.txt(c,'× market '+(g.market[sp.id]||1).toFixed(2)+' → sell '+L.sellPriceOf(g,{species:sp.id,value:v.total})+'g · depth '+f.depth.toFixed(0)+'m',1118,503,12,'#7dffb0','center',800);
 R.txt(c,'MARGIN',992,516,11,'#9fc6dd','left',800);
 for(var ms=0;ms<f.margin;ms++){var mx2=1064+ms*46;
   c.save();c.translate(mx2,516);c.rotate(-0.06);
   if(ui.stampT>0&&ms===f.margin-1){var sc2=1+ui.stampT*0.4;c.scale(sc2,sc2);}
   c.strokeStyle=ms<f.margin?'rgba(255,110,90,0.95)':'rgba(150,190,220,0.35)';c.lineWidth=2.4;
   if(ms<f.margin){c.fillStyle='rgba(255,110,90,0.16)';R.rr(c,-21,-13,42,26,6);c.fill();}
   R.rr(c,-21,-13,42,26,6);c.stroke();
   R.txt(c,ms<f.margin?'+'+Math.round(v.marginStep*100)+'%':'·',0,1,17,ms<f.margin?'#ffb0a0':'#7d9db5','center',900);c.restore();}
 R.txt(c,f.margin+' / '+L.MARGIN_MAX,1244,516,12,'#ffb0a0','right',800);
 R.txt(c,'FISH STAMINA',992,540,12,'#9fc6dd','left',800);
 R.txt(c,Math.ceil(f.stamina)+' / '+f.maxStamina,1244,540,12.5,'#ffd9b0','right',800);
 bar(992,548,252,11,f.stamina/f.maxStamina,'#c98a4e');
 R.txt(c,'HOOK-HOLD',992,572,12,'#9fc6dd','left',800);
 R.txt(c,Math.round(f.hook)+'%',1244,572,12.5,f.hook<35?'#ff9a7a':'#bfe9ff','right',800);
 bar(992,580,252,10,f.hook/100,f.hook<35?'#ff5a3c':'#4ecbff');
 // Favor status card: today's paid downside, visible in the fight
 // (the surge telegraph lives in the banner + ring, not repeated here)
 var fvFight=L.activeFavor(g);
 R.rr(c,992,594,252,52,10);
 c.fillStyle=fvFight?'rgba(16,64,44,0.92)':'rgba(18,40,56,0.9)';c.fill();
 c.strokeStyle=fvFight?'rgba(125,255,176,0.65)':'rgba(140,220,255,0.35)';
 c.lineWidth=1.6;c.stroke();
 R.txt(c,fvFight?('DECIDE · FAVOR · '+fvFight.name.toUpperCase()):'DECIDE · NO FAVOR TODAY',
   1004,608,13,fvFight?'#7dffb0':'#9fc6dd','left',900);
 R.txt(c,fvFight?fvFight.short:'declined at dawn — full price, no downside',
   1004,624,11.5,'#dff3ff','left',700);
 var passed=(g.favorPassed||[]).map(function(id){var pf=L.favorById(id);return pf?pf.name:id;});
 if(passed.length)R.txt(c,'passed: '+passed.join(' · '),1004,639,10.5,'#9fc6dd','left',600);
 // tension bar full width now the duplicate hold-button is gone
 var bx=70,bw=828,by=H-104;
 R.panel(c,64,by-44,bw+52,92,'rgba(5,20,34,0.92)','rgba(140,220,255,0.5)');
 R.txt(c,'LINE TENSION',bx,by-24,16,'#9fc6dd','left',800);
 R.txt(c,'HOLD +'+Math.round(adv.holdRate)+'/s · snap in '+adv.snapIn.toFixed(1)+'s if held',
   bx+170,by-24,15,'#dff3ff','left',700);
 var inSweet=adv.inSweet;
 R.txt(c,Math.round(f.tension)+' / '+lim+(inSweet?'  SWEET!':f.tension>lim-16?'  DANGER!':f.tension<18?'  SLACK!':''),
   bx+bw,by-24,26,inSweet?'#7dffb0':f.tension>lim-16?'#ff7a5c':'#ffffff','right',900);
 R.rr(c,bx,by,bw,34,17);c.fillStyle='rgba(4,16,28,0.9)';c.fill();
 var sx1=bx+bw*sw[0]/lim,sx2=bx+bw*sw[1]/lim;
 c.fillStyle='rgba(120,160,200,0.28)';c.fillRect(bx,by,bw*18/lim,34);
 c.fillStyle='rgba(70,230,140,0.5)';c.fillRect(sx1,by,sx2-sx1,34);
 c.fillStyle='rgba(255,70,40,0.55)';c.fillRect(bx+bw*(lim-14)/lim,by,bw*14/lim,34);
 var tw=bw*L.clamp(f.tension/lim,0,1);
 var tg2=c.createLinearGradient(bx,0,bx+bw,0);
 tg2.addColorStop(0,'#4ecbff');tg2.addColorStop(sw[0]/lim,'#46e68c');tg2.addColorStop(sw[1]/lim,'#ffcf3f');tg2.addColorStop(1,'#ff4630');
 R.rr(c,bx,by,Math.max(34,tw),34,17);c.fillStyle=tg2;c.fill();
 c.strokeStyle='rgba(255,255,255,0.65)';c.lineWidth=1.6;R.rr(c,bx,by,bw,34,17);c.stroke();
 if(peakKnown){
 var proj=adv.releasePeak,px=bx+bw*proj/lim;
 c.strokeStyle='#ffcf3f';c.lineWidth=3;c.setLineDash([5,4]);
 c.beginPath();c.moveTo(px,by-8);c.lineTo(px,by+42);c.stroke();c.setLineDash([]);
}
 [sw[0],sw[1]].forEach(function(vv){var tx=bx+bw*vv/lim;
   c.strokeStyle='#bfffd9';c.lineWidth=2.4;c.beginPath();c.moveTo(tx,by);c.lineTo(tx,by+34);c.stroke();
   R.txt(c,''+vv,tx,by+47,13,'#7dffb0','center',800);});
 c.fillStyle='#ffffff';c.beginPath();
 c.moveTo(bx+tw,by-4);c.lineTo(bx+tw-8,by-16);c.lineTo(bx+tw+8,by-16);c.closePath();c.fill();
 R.txt(c,'SLACK <18',bx+bw*9/lim,by+18,11,'#dff3ff','center',800);
 R.txt(c,'SAFE · SWEET '+sw[0]+'–'+sw[1],(sx1+sx2)/2,by+47,13,'#7dffb0','center',800);
 R.txt(c,'DANGER',bx+bw*(lim-7)/lim,by+18,11,'#ffffff','center',900);
 R.txt(c,'SNAP '+lim,bx+bw,by+47,13,'#ff9a7a','right',800);
 // bottom scale strip: the whole game in one line, favor included
 var fv=L.activeFavor(g);
 R.panel(c,24,H-44,W-48,34,'rgba(5,20,34,0.88)','rgba(255,217,138,0.35)');
 R.txt(c,'SPACE hold / release · M market · L atlas · H help',44,H-26,16,'#ffffff','left',900);
 if(SHOT){R.txt(c,'24 SPECIES · 6 WATERS · 10 BAITS · 7 RODS · 11 HARBOR FAVORS',
   W-44,H-26,14.5,'#ffd98a','right',800);}
 else{
  R.txt(c,'24 SPECIES · 6 WATERS · 10 BAITS · 7 RODS · 11 FAVORS',W-330,H-26,13,'#ffd98a','right',800);
  btn(W-316,H-41,92,28,'LOG (L)',function(){ui.logOpen=!ui.logOpen;},{size:13});
  btn(W-216,H-41,92,28,'HELP (H)',function(){ui.help=!ui.help;},{size:13});
  btn(W-116,H-41,92,28,A.isMuted()?'SOUND OFF':'SOUND ON',function(){A.toggleMute();},{size:12});
 }
}
function caughtNext(){
 if(g.won&&g.day>=L.DAYS){resolveCast('caught');ui.screen='market';g.phase='market';}
 else resolveCast('caught');
}
function drawCaught(){
 var e=g.lastCatch,sp=L.SPECIES[e.species],spot=L.SPOTS[g.spot];
 var scene=R.drawScene(c,W,H,spot,T,{hideDepth:true});
 var tipC=R.drawBoat(c,W*0.70,scene.horizon+24,T,10,false,L.rodById(g.rod).hue);
 var cx=W*0.685,cy=H*0.485;
 var glow=c.createRadialGradient(cx,cy,10,cx,cy,330);
 glow.addColorStop(0,'hsla('+sp.hue+',95%,70%,0.5)');glow.addColorStop(1,'hsla('+sp.hue+',95%,70%,0)');
 c.fillStyle=glow;c.beginPath();c.arc(cx,cy,330,0,7);c.fill();
 var caughtLen=Math.min(500,340+sp.rarity*27);
 if(sp.rarity===6){c.save();c.translate(cx,cy);
   for(var rayI=0;rayI<12;rayI++){c.rotate(Math.PI/6);
     var rayG=c.createLinearGradient(0,0,360,0);
     rayG.addColorStop(0,'rgba(255,214,120,0.20)');rayG.addColorStop(1,'rgba(255,214,120,0)');
     c.fillStyle=rayG;c.beginPath();c.moveTo(40,-13);c.lineTo(360,-34);c.lineTo(360,34);c.lineTo(40,13);
     c.closePath();c.fill();}
   c.restore();}
 R.drawFish(c,sp,cx,cy,caughtLen,-1,T,{hooked:true,struggle:0.8,glow:true});
 R.drawLine(c,tipC,cx-caughtLen*0.475,cy,26,T); // over the body, hook in the mouth
 if(Math.random()<0.4)burst(cx+(Math.random()-0.5)*380,cy+(Math.random()-0.5)*150,2,'#ffd98a',110);
 topBar();
 R.panel(c,54,120,470,484,'rgba(5,20,34,0.92)','rgba(255,217,138,0.65)');
 if(sp.rarity===6){ // gold medal pinned on the ledger corner
   c.fillStyle='#c94f3d';c.beginPath();
   c.moveTo(508,138);c.lineTo(492,196);c.lineTo(516,182);c.lineTo(528,200);c.lineTo(540,140);
   c.closePath();c.fill();
   var medG=c.createRadialGradient(512,108,4,524,122,40);
   medG.addColorStop(0,'#ffe9a8');medG.addColorStop(0.62,'#ffcf3f');medG.addColorStop(1,'#c98a1e');
   c.fillStyle=medG;c.beginPath();c.arc(524,122,37,0,7);c.fill();
   c.strokeStyle='#8a5a10';c.lineWidth=3;c.beginPath();c.arc(524,122,37,0,7);c.stroke();
   c.strokeStyle='rgba(138,90,16,0.75)';c.lineWidth=2;c.beginPath();c.arc(524,122,29,0,7);c.stroke();
   R.txt(c,'★',524,124,36,'#8a5a10','center',900);}
 R.txt(c,sp.rarity===6?'★ BOSS LANDED!':'CAUGHT!',84,168,34,'#ffd98a','left',900);
 R.txt(c,sp.name,84,214,30,'#ffffff','left',900);
 R.txt(c,L.RARITY[sp.rarity]+' · '+e.weight.toFixed(1)+' kg'+(e.perfect?' · PERFECT HOOK':''),84,248,17,'#bfe9ff','left',700);
 var tide=L.tideAt(g);
 var lines=[['Base price',sp.base+'g/kg'],['Weight','× '+e.weight.toFixed(1)+' kg'],
   ['Tide '+tide.name,'× '+tide.price.toFixed(2)],['Combo ('+e.combo+' sweet-sec)','× '+(1+Math.min(e.combo,40)*0.02).toFixed(2)],
   ['Margin notes ('+(e.margin||0)+' clean surges)','× '+(1+(e.margin||0)*(L.rodById(e.rod||'harbor').marginStep||0.03)).toFixed(2)],
   ['Perfect hook',e.perfect?'× '+(L.rodById(e.rod||'harbor').perfectVal||1.25):'—'],
   ['Bait × rod',(e.bait?L.baitById(e.bait).name:'—')+' × '+L.rodById(e.rod||'harbor').name]];
 lines.forEach(function(ln,i){R.txt(c,ln[0],84,278+i*25,16,'#dff3ff','left',600);
   R.txt(c,ln[1],494,278+i*25,16,'#ffffff','right',800);});
 c.save();c.translate(438,170);c.rotate(-0.10);
 c.strokeStyle='rgba(255,110,90,0.95)';c.lineWidth=2.6;R.rr(c,-78,-18,156,36,8);c.stroke();
 R.txt(c,'ENTERED ✓',0,1,18,'#ffb0a0','center',900);c.restore();
 c.strokeStyle='rgba(255,217,138,0.6)';c.beginPath();c.moveTo(84,446);c.lineTo(494,446);c.stroke();
 R.txt(c,'LEDGER VALUE',84,474,17,'#9fc6dd','left',800);
 R.txt(c,e.value+'g',494,476,40,'#7dffb0','right',900);
 var holdWorth=g.hold.reduce(function(a,e2){return a+e2.value;},0);
 R.txt(c,'In the hold — sell at market ×'+(g.market[e.species]||1).toFixed(2)+' to bank '+L.sellPriceOf(g,e)+'g.',84,506,15,'#ffd98a','left',800);
 (function(){var paid=g.contracts.filter(function(k){return k.paid;});
   var bits=[];if((g.streak||0)>=2)bits.push('STREAK ×'+g.streak);
   if(paid.length)bits.push('CONTRACTS PAID +'+paid.reduce(function(a,k){return a+k.bonus;},0)+'g');
   if(bits.length)R.txt(c,bits.join('   ·   '),84,528,15,'#7dffb0','left',900);})();
 // goal bar: earned (gold) + hold (green) against the 60,000g marker, so
 // a hold that carries you over the line visibly crosses it
 var goalTotal=g.earned+holdWorth;
 var goalScale=L.GOAL_GOLD*1.08; // fixed scale: earned fills its true share of the goal
 var gbX=84,gbW=410,gbY=544;
 R.rr(c,gbX,gbY,gbW,20,10);c.fillStyle='rgba(4,16,28,0.9)';c.fill();
 var earnedW=gbW*L.clamp(g.earned/goalScale,0,1);
 var holdW=Math.min(gbW-earnedW,gbW*L.clamp(holdWorth/goalScale,0,1));
 if(earnedW>0){R.rr(c,gbX,gbY,Math.max(20,earnedW),20,10);c.fillStyle='#ffb04e';c.fill();}
 if(holdW>0){c.fillStyle='#46e68c';c.fillRect(gbX+earnedW,gbY,holdW,20);
   c.strokeStyle='rgba(6,60,34,0.55)';c.lineWidth=2;
   for(var hx=gbX+earnedW+8;hx<gbX+earnedW+holdW-4;hx+=14){
     c.beginPath();c.moveTo(hx,gbY+17);c.lineTo(hx+7,gbY+3);c.stroke();}}
 c.strokeStyle='rgba(255,255,255,0.65)';c.lineWidth=1.6;R.rr(c,gbX,gbY,gbW,20,10);c.stroke();
 var goalX=gbX+gbW*L.GOAL_GOLD/goalScale;
 c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();
 c.moveTo(goalX,gbY-7);c.lineTo(goalX,gbY+27);c.stroke();
 R.txt(c,'GOAL '+L.GOAL_GOLD+'g',goalX,gbY-16,13,'#ffffff','center',900);
 R.txt(c,g.earned+' earned',gbX,gbY+40,14,'#ffb04e','left',800);
 R.txt(c,'+ '+holdWorth+' in hold ('+g.hold.length+' fish) = '+goalTotal+'g',
   gbX+gbW,gbY+40,14,'#7dffb0','right',800);
 btn(W-386,H-150,330,68,(g.won&&g.day>=L.DAYS)?'FINAL LEDGER →':
   g.cast+1>=L.castsToday(g)?'TO MARKET →':'NEXT CAST →',caughtNext,{primary:true,size:25});
 coach(sp.rarity===6?'The old keeper of the books is yours. The ledger balances.':
   'Sell at the market when its price arrow is green — or hold for a contract.');
}
var BAIT_HUE={worm:28,shrimp:190,glow:48,fruit:320,meat:8,midge:24,honey:44,minnow:210,leech:275,moon:258};
function baitIcon(x,y,r,id,dim){
 var hue=BAIT_HUE[id]||200;
 c.save();c.translate(x,y);
 var g2=c.createRadialGradient(-r*0.3,-r*0.3,2,0,0,r);
 g2.addColorStop(0,'hsla('+hue+',85%,'+(dim?30:68)+'%,1)');
 g2.addColorStop(1,'hsla('+hue+',80%,'+(dim?16:38)+'%,1)');
 c.fillStyle=g2;c.beginPath();c.arc(0,0,r,0,7);c.fill();
 c.strokeStyle='hsla('+hue+',90%,82%,0.8)';c.lineWidth=1.6;c.stroke();
 c.strokeStyle=dim?'rgba(200,220,235,0.5)':'rgba(255,255,255,0.92)';
 c.fillStyle=c.strokeStyle;c.lineWidth=2.2;c.lineCap='round';
 if(id==='worm'||id==='leech'){c.beginPath();
   for(var i=0;i<=12;i++){var u=i/12,px=-r*0.55+u*r*1.1,py=Math.sin(u*9)*r*0.30;
     if(i===0)c.moveTo(px,py);else c.lineTo(px,py);}c.stroke();}
 else if(id==='shrimp'){c.beginPath();c.arc(0,0,r*0.48,0.6,5.4);c.stroke();
   c.beginPath();c.moveTo(r*0.3,-r*0.4);c.lineTo(r*0.72,-r*0.72);c.stroke();}
 else if(id==='glow'||id==='midge'){[-1,1].forEach(function(sg){c.beginPath();
   c.ellipse(sg*r*0.34,-r*0.16,r*0.36,r*0.20,sg*0.6,0,7);c.fill();});
   c.beginPath();c.ellipse(0,r*0.12,r*0.16,r*0.42,0,0,7);c.fill();}
 else if(id==='fruit'||id==='honey'){c.beginPath();c.arc(0,r*0.14,r*0.44,0,7);c.fill();
   c.beginPath();c.moveTo(0,-r*0.28);c.quadraticCurveTo(r*0.1,-r*0.62,r*0.42,-r*0.66);c.stroke();}
 else if(id==='meat'){c.beginPath();c.ellipse(-r*0.12,-r*0.08,r*0.46,r*0.36,0.6,0,7);c.fill();
   c.beginPath();c.moveTo(r*0.2,r*0.2);c.lineTo(r*0.58,r*0.58);c.stroke();
   c.beginPath();c.arc(r*0.64,r*0.52,r*0.15,0,7);c.fill();}
 else if(id==='minnow'){R.drawFish(c,L.SPECIES[0],0,0,r*1.7,-1,T,{struggle:0.4});}
 else if(id==='moon'){c.beginPath();c.arc(r*0.10,0,r*0.52,0.8,5.5);c.stroke();
   c.beginPath();c.arc(-r*0.28,0,r*0.40,1.1,5.2);c.stroke();}
 c.restore();
}
function rodDiff(r){ // what changes vs the rod in hand, in plain numbers
 var cur=L.rodById(g.rod);
 if(r.id===cur.id)return 'your current fight setup';
 var d=[],sw=L.sweetZone(g,r.id),csw=L.sweetZone(g,cur.id);
 if((r.maxDepth||0)!==(cur.maxDepth||0))d.push(((r.maxDepth||0)>(cur.maxDepth||0)?'+':'')+((r.maxDepth||0)-(cur.maxDepth||0))+'m reach');
 if((r.lineBonus||0)!==(cur.lineBonus||0))d.push('line +'+(r.lineBonus||0));
 if((r.rareMult||1)!==(cur.rareMult||1))d.push('Epic+ x'+(r.rareMult||1));
 if(sw[0]!==csw[0]||sw[1]!==csw[1])d.push('sweet '+sw[0]+'-'+sw[1]);
 function pct(label,a,b){if(a!==b)d.push(label+' '+(a>b?'+':'')+Math.round((a/b-1)*100)+'%');}
 pct('reel',r.reelMult||1,cur.reelMult||1);
 pct('surges',r.surgeMult||1,cur.surgeMult||1);
 pct('combo',r.comboRate||1,cur.comboRate||1);
 pct('hook drain',r.hookMult||1,cur.hookMult||1);
 pct('bites',r.biteSpeed||1,cur.biteSpeed||1);
 pct('value',r.valueMult||1,cur.valueMult||1);
 if((r.marginStep||0.03)!==(cur.marginStep||0.03))d.push('stamps +'+Math.round((r.marginStep||0.03)*100)+'%');
 if((r.perfectVal||1.25)!==(cur.perfectVal||1.25))d.push('perfect x'+(r.perfectVal||1.25));
 return 'vs '+cur.name+': '+(d.slice(0,2).join(' · ')||'same fight numbers');
}
function drawMarketStrip(){
 // slim economy strip under the stall: today's real price arrows (the
 // hold fish first), the open contract, and a sliver of harbor water.
 var y=586;
 R.panel(c,44,y,W-88,60,'rgba(10,40,62,0.92)','rgba(255,217,138,0.4)');
 R.txt(c,"TODAY'S MARKET",64,y+20,13,'#9fc6dd','left',800);
 var fvStrip=L.activeFavor(g);
 if(fvStrip)R.txt(c,'· FAVOR '+fvStrip.name,186,y+20,13.5,'#7dffb0','left',800);
 var movers=L.SPECIES.map(function(sp){return {sp:sp,m:g.market[sp.id]||1};})
   .sort(function(a,b){return b.m-a.m;});
 var picks=[];
 if(g.hold.length){var hs=L.SPECIES[g.hold[0].species];
   picks.push({sp:hs,m:g.market[hs.id]||1,tag:'in hold'});}
 picks.push({sp:movers[0].sp,m:movers[0].m,tag:'top price'});
 var seen={};picks=picks.filter(function(p){if(seen[p.sp.id])return false;seen[p.sp.id]=1;return true;});
 var x=64;
 picks.forEach(function(p){
   var up=p.m>=1,label=(up?'▲':'▼')+' '+p.sp.name+' ×'+p.m.toFixed(2)+' ('+p.tag+')';
   c.font='800 15px "Segoe UI",system-ui,sans-serif';
   var w=c.measureText(label).width+28;
   R.rr(c,x,y+30,w,24,12);c.fillStyle='rgba(6,24,38,0.85)';c.fill();
   c.strokeStyle=up?'rgba(125,255,176,0.6)':'rgba(255,154,122,0.6)';c.lineWidth=1.3;c.stroke();
   R.txt(c,label,x+w/2,y+43,15,up?'#7dffb0':'#ff9a7a','center',800);
   x+=w+10;});
 var ct=g.contracts.filter(function(k){return !k.paid;})[0];
 if(ct){var csp=L.SPECIES[ct.species];
   R.txt(c,'CONTRACT',x+6,y+20,13,'#9fc6dd','left',800);
   R.txt(c,csp.name+' '+ct.have+' / '+ct.need+' sold · bonus '+ct.bonus+'g',
     x+6,y+43,15.5,'#ffd98a','left',800);}
 // harbor sliver on the right: dock edge, lantern light, one fish on a line
 c.save();R.rr(c,W-268,y+4,220,52,10);c.clip();
 var wg=c.createLinearGradient(0,y,0,y+60);
 wg.addColorStop(0,'#14506e');wg.addColorStop(1,'#082a44');
 c.fillStyle=wg;c.fillRect(W-268,y,220,60);
 c.fillStyle='#6e451c';c.fillRect(W-268,y+2,220,6);
 var lg2=c.createRadialGradient(W-190,y+30,1,W-190,y+30,44);
 lg2.addColorStop(0,'rgba(255,205,130,0.5)');lg2.addColorStop(1,'rgba(255,205,130,0)');
 c.fillStyle=lg2;c.beginPath();c.ellipse(W-190,y+38,44,14,0,0,7);c.fill();
 R.drawFish(c,L.SPECIES[1],W-150,y+34,84,-1,T,{struggle:0.8});
 c.strokeStyle='#6e451c';c.lineWidth=3.4;c.lineCap='round';c.beginPath();
 c.moveTo(W-52,y+6);c.quadraticCurveTo(W-84,y-2,W-108,y+10);c.stroke();
 R.drawLine(c,{x:W-108,y:y+10},W-150-40,y+34,24,T);
 c.restore();
}
function drawDayLedger(x,y,w,h){
 // the book itself: cream page, ink entries, red stamp, day total.
 // Every sale lands here (logic.daySales); entries sum to the day total.
 var led=L.dayLedger(g);
 var pg=c.createLinearGradient(0,y,0,y+h);
 pg.addColorStop(0,'#f6ead0');pg.addColorStop(1,'#e8d5ae');
 R.rr(c,x,y,w,h,8);c.fillStyle=pg;c.fill();
 c.strokeStyle='rgba(138,90,30,0.75)';c.lineWidth=1.6;R.rr(c,x,y,w,h,8);c.stroke();
 c.strokeStyle='rgba(160,120,70,0.35)';c.lineWidth=1;c.beginPath();
 c.moveTo(x+10,y+h-7);c.lineTo(x+w-10,y+h-7);c.stroke();
 c.save();c.translate(x+82,y+h/2);c.rotate(-0.05);
 c.strokeStyle='rgba(196,52,36,0.9)';c.lineWidth=2;R.rr(c,-72,-13,144,26,5);c.stroke();
 R.txt(c,(g.freePlay?'FREE LEDGER':'DAY '+g.day+' LEDGER'),0,1,14,'#b03424','center',900);c.restore();
 var ink='#2a1c08';
 if(!led.entries.length&&!led.remainder){
   R.txt(c,'No sales yet today — sell from the hold and every line is stamped here.',x+172,y+h/2,15,ink,'left',700);
 }else{
   var parts=[];
   var earlier=led.entries.slice(0,-3).reduce(function(a,e){return a+e.price;},0)+led.remainder;
   if(earlier>0)parts.push('+'+Math.max(0,led.entries.length-3)+' earlier · '+earlier+'g');
   led.entries.slice(-3).forEach(function(e){
     parts.push(L.SPECIES[e.species].name+' '+e.weight.toFixed(1)+'kg +'+e.price+'g'+
       (e.bonus?' (contract +'+e.bonus+'g)':'')+' ✓');});
   var line=parts.join('  ·  ');
   c.font='700 15px "Segoe UI",system-ui,sans-serif';
   while(parts.length>1&&c.measureText(line).width>w-430){parts.shift();line='…  ·  '+parts.join('  ·  ');}
   R.txt(c,line,x+172,y+h/2,15,ink,'left',700);
 }
 R.txt(c,'DAY TOTAL +'+led.total+'g',x+w-18,y+h/2,17,'#14663a','right',900);
}
function drawMarket(){
 var spot=L.SPOTS[g.spot],scene=R.drawScene(c,W,H,spot,T,{hideDepth:true});
 c.fillStyle='rgba(3,12,22,0.55)';c.fillRect(0,0,W,H);
 topBar();
 R.panel(c,24,84,W-48,H-150,'rgba(5,20,34,0.94)');
 // stall awning: muted stripes + scalloped edge, lanterns hanging right
 c.save();R.rr(c,24,84,W-48,H-150,16);c.clip();
 for(var aw=0;aw<22;aw++){c.fillStyle=aw%2?'rgba(46,140,150,0.20)':'rgba(243,230,200,0.10)';
   c.fillRect(24+aw*57,84,57,22);
   c.beginPath();c.arc(24+aw*57+28,106,15,0,Math.PI);c.fill();}
 c.restore();
 [900,1042,1184].forEach(function(lx3,i){
   var ly=128+(i%2)*14;
   c.strokeStyle='rgba(200,220,235,0.6)';c.lineWidth=1.6;c.beginPath();
   c.moveTo(lx3,104);c.lineTo(lx3,ly-14);c.stroke();
   var lg3=c.createRadialGradient(lx3,ly,1,lx3,ly,40);
   lg3.addColorStop(0,'rgba(255,214,140,0.85)');lg3.addColorStop(1,'rgba(255,190,100,0)');
   c.fillStyle=lg3;c.beginPath();c.arc(lx3,ly,40,0,7);c.fill();
   c.fillStyle='#ffdf9e';R.rr(c,lx3-8,ly-12,16,24,5);c.fill();
   c.strokeStyle='#8a5a1e';c.lineWidth=1.6;R.rr(c,lx3-8,ly-12,16,24,5);c.stroke();});
 R.txt(c,'HARBOR MARKET — what the day was worth',48,118,26,'#ffd98a','left',900);
 drawDayLedger(48,130,W-96,36);
 [['sell','SELL HOLD'],['shop','BAITS + RODS'],['gear','GEAR'],['log','LOGBOOK']].forEach(function(tb,i){
   btn(48+i*196,174,184,42,tb[1],function(){ui.tab=tb[0];A.sfx.click();},
     {primary:ui.tab===tb[0],size:17});});
 if(ui.tab==='sell'){
   if(g.hold.length>4)R.txt(c,'+ '+(g.hold.length-4)+' more in the hold — SELL ALL clears them.',48,412,14,'#ffd98a','left',700);
   if(!g.hold.length)R.txt(c,'The hold is empty. Go catch something worth writing down.',48,268,19,'#dff3ff','left',600);
   g.hold.slice(0,4).forEach(function(e,i){
     var sp=L.SPECIES[e.species],y=228+i*56,mkt=g.market[e.species]||1;
     var price=L.sellPriceOf(g,e);
     R.rr(c,44,y,760,48,10);c.fillStyle='rgba(18,58,86,0.8)';c.fill();
     c.strokeStyle='rgba(140,220,255,0.3)';c.stroke();
     c.fillStyle=['#8fa5b5','#7dffb0','#4ecbff','#c792ff','#ffd98a','#ff9ad5','#ffd98a'][sp.rarity];
     R.rr(c,44,y+6,5,36,2.5);c.fill();
     if(e.margin)R.txt(c,'margin ×'+(1+e.margin*(L.rodById(e.rod||'harbor').marginStep||0.03)).toFixed(2),150,y+38,11.5,'#ffb0a0','left',800);
     R.drawFish(c,sp,104,y+24,74,-1,T+i,{struggle:0.5});
     R.txt(c,sp.name+' · '+e.weight.toFixed(1)+'kg',150,y+(e.margin?17:24),17,'#fff','left',800);
     R.txt(c,'ledger '+e.value+'g',420,y+24,15,'#bfe9ff','left',600);
     R.txt(c,(mkt>=1?'▲':'▼')+' market ×'+mkt.toFixed(2),540,y+24,15,mkt>=1?'#7dffb0':'#ff9a7a','left',800);
     btn(668,y+6,120,36,'SELL '+price+'g',function(){ui.confirmSleep=false;ui.confirmFinal=false;var p=L.sellEntry(g,i);A.sfx.coin();
       floater(720,y,'+'+p+'g','#ffd98a',26);save();},{primary:true,size:16});
   });
   if(g.hold.length){var holdTotal=g.hold.reduce(function(a,e){return a+L.sellPriceOf(g,e);},0);
     R.panel(c,44,420,760,64,'rgba(10,40,62,0.9)','rgba(255,217,138,0.45)');
     R.txt(c,'HOLD WORTH NOW',68,442,14,'#9fc6dd','left',800);
     R.txt(c,holdTotal+'g',68,468,30,'#ffd98a','left',900);
     R.txt(c,'Sell green arrows, hold red ones for tomorrow\'s market — or feed a contract.',250,455,15,'#dff3ff','left',600);}
   R.panel(c,44,492,760,96,'rgba(10,40,62,0.9)');
   R.txt(c,'BAITS',68,512,13,'#9fc6dd','left',800);
   R.txt(c,L.BAITS.slice(0,5).map(function(b){return b.name+' ×'+g.baits[b.id];}).join('  ·  '),68,532,14.5,'#dff3ff','left',700);
   R.txt(c,L.BAITS.slice(5).map(function(b){return b.name+' ×'+g.baits[b.id];}).join('  ·  ')+'   ·   ROD '+L.rodById(g.rod).name,68,552,14.5,'#ffd98a','left',700);
   var ownedGear=L.GEAR.filter(function(it){return g.gear[it.id];});
   R.txt(c,'GEAR '+(ownedGear.length?ownedGear.map(function(it){return it.name;}).join(' · '):'none yet — see GEAR tab')+
     '    ·    LOGBOOK '+Object.keys(g.log).length+' / 24 species',68,576,13,'#ffd98a','left',700);
   if(g.hold.length)btn(44,H-132,300,54,'SELL ALL',function(){ui.confirmSleep=false;ui.confirmFinal=false;var t=L.sellAll(g);A.sfx.coin();
     toast('Sold the whole hold for '+t+'g.');save();},{primary:true,size:20});
   // contracts
   R.panel(c,836,228,396,300,'rgba(10,40,62,0.9)','rgba(255,217,138,0.5)');
   R.txt(c,'CONTRACTS',860,256,19,'#ffd98a','left',900);
   g.contracts.forEach(function(ct,i){var sp=L.SPECIES[ct.species];
     R.drawFish(c,sp,900,306+i*78,64,-1,T+i,{struggle:0.5});
     R.txt(c,sp.name,944,292+i*78,16,'#fff','left',800);
     R.txt(c,ct.have+' / '+ct.need+' sold · bonus '+ct.bonus+'g'+(ct.paid?' · PAID ✓':''),944,318+i*78,14.5,
       ct.paid?'#7dffb0':'#bfe9ff','left',700);});
   R.txt(c,'Contracts pay when the fish sells.',860,510,13.5,'#9fc6dd','left',600);
 }else if(ui.tab==='shop'){
   R.panel(c,44,224,604,352,'rgba(10,40,62,0.9)');
   var baitPicks=L.recommendedBaits(g);
   var pickOf={};baitPicks.forEach(function(pk){pickOf[pk.id]=pk;});
   R.txt(c,'BAITS — ★ today\'s 3 picks for '+L.SPOTS[g.spot].name,64,248,17.5,'#ffd98a','left',900);
   L.BAITS.forEach(function(b,i){
     var cx=56+(i%2)*298,cy=256+Math.floor(i/2)*62,locked=!L.baitUnlocked(g,b);
     var hover=mouse.x>=cx&&mouse.x<=cx+288&&mouse.y>=cy&&mouse.y<=cy+56;
     var lift=hover&&!locked?-2:0;
     c.save();if(hover&&!locked){c.shadowColor='rgba(0,0,0,0.55)';c.shadowBlur=12;c.shadowOffsetY=4;}
     R.rr(c,cx,cy+lift,288,58,12);
     c.fillStyle=locked?'rgba(18,30,42,0.9)':hover?'rgba(30,84,118,0.95)':pickOf[b.id]?'rgba(16,54,82,0.95)':'rgba(13,42,66,0.78)';c.fill();c.restore();
     c.strokeStyle=locked?'rgba(120,150,175,0.30)':pickOf[b.id]?'rgba(255,207,63,0.95)':'hsla('+(BAIT_HUE[b.id]||200)+',85%,65%,'+(hover?0.95:0.32)+')';
     c.lineWidth=hover||pickOf[b.id]?2.4:1.1;R.rr(c,cx,cy+lift,288,58,12);c.stroke();
     if(pickOf[b.id]&&!locked)R.txt(c,'★',cx+13,cy+13+lift,16,'#ffcf3f','center',900);
     baitIcon(cx+34,cy+28+lift,22,b.id,locked);
     R.txt(c,b.name,cx+66,cy+15+lift,19,locked?'#8fa5b5':'#ffffff','left',800);
     if(!locked)R.txt(c,'×'+g.baits[b.id],cx+276,cy+15+lift,15,g.baits[b.id]?'#7dffb0':'#ff9a7a','right',900);
     if(locked)R.txt(c,'unlocks at '+b.unlock+'g earned',cx+66,cy+40+lift,13,'#7d8f9c','left',600);
     else R.txt(c,pickOf[b.id]?('★ '+pickOf[b.id].reason):BAIT_ONE[b.id],cx+66,cy+40+lift,pickOf[b.id]?13:14.5,pickOf[b.id]?'#ffdf8a':'#bfe9ff','left',700);
     if(locked)R.txt(c,'LOCKED',cx+276,cy+15+lift,12,'#7d8f9c','right',800);
     else btn(cx+196,cy+24+lift,84,28,'BUY '+L.baitPrice(g,b.id)+'g',function(){
       if(L.buyBait(g,b.id)){A.sfx.buy();L.advanceTutorial(g,5);save();}
       else{A.sfx.deny();toast('Not enough gold for '+b.name+' ('+L.baitPrice(g,b.id)+'g).');}},
       {size:13.5,primary:!!pickOf[b.id]&&g.gold>=L.baitPrice(g,b.id)});
   });
   R.panel(c,668,224,568,352,'rgba(10,40,62,0.9)','rgba(255,217,138,0.5)');
   R.txt(c,'RODS — pick one, it changes the fight',688,248,18,'#ffd98a','left',900);
   L.RODS.forEach(function(r,i){var y=258+i*45,owned=g.rods[r.id],eq=g.rod===r.id,locked=!L.rodUnlocked(g,r);
     R.rr(c,684,y,536,42,10);
     c.fillStyle=eq?'rgba(255,138,42,0.30)':owned?'rgba(30,80,50,0.55)':'rgba(18,58,86,0.8)';c.fill();
     c.strokeStyle=eq?'#ffb04e':'rgba(140,220,255,0.3)';c.lineWidth=eq?2.2:1.1;c.stroke();
     c.strokeStyle='hsl('+r.hue+',85%,65%)';c.lineWidth=4.4;c.lineCap='round';c.beginPath();
     c.moveTo(692,y+36);c.quadraticCurveTo(718,y+2,748,y+7);c.stroke();
     c.fillStyle='#c8a24e';c.beginPath();c.arc(705,y+29,5.5,0,7);c.fill();
     c.strokeStyle='rgba(248,254,255,0.85)';c.lineWidth=1.6;c.beginPath();
     c.moveTo(748,y+7);c.lineTo(748,y+25);c.stroke();
     c.beginPath();c.arc(744,y+25,4,0,Math.PI*1.25);c.stroke();
     R.txt(c,r.name,760,y+13,18.5,locked?'#8fa5b5':'#fff','left',800);
     R.txt(c,locked?'unlocks at '+r.unlock+'g earned':eq?r.short:rodDiff(r),
       760,y+32,14.5,locked?'#7d8f9c':eq?'#ffd98a':'#9fe8bb','left',700);
     if(eq)R.txt(c,'IN HAND ✓',1204,y+21,14,'#ffd98a','right',900);
     else if(owned)btn(1096,y+5,108,32,'EQUIP',function(){L.equipRod(g,r.id);A.sfx.click();L.advanceTutorial(g,5);toast(r.name+' in hand.');save();},{size:14});
     else if(locked)R.txt(c,'LOCKED',1204,y+21,13,'#7d8f9c','right',800);
     else btn(1084,y+5,120,32,'BUY '+r.cost+'g',function(){
       if(L.buyRod(g,r.id)){A.sfx.buy();L.advanceTutorial(g,5);toast(r.name+' bought and equipped.');save();}
       else{A.sfx.deny();toast('Not enough gold for '+r.name+'.');}},{size:13});
   });
 }else if(ui.tab==='gear'){
   R.txt(c,'GEAR — permanent upgrades (stacks with your rod)',48,244,18,'#ffd98a','left',900);
   L.GEAR.forEach(function(it,i){var x=48+(i%4)*300,y=262+Math.floor(i/4)*76,owned=g.gear[it.id];
     R.rr(c,x,y,288,68,12);c.fillStyle=owned?'rgba(30,80,50,0.7)':'rgba(18,58,86,0.85)';c.fill();
     c.strokeStyle=owned?'#46e68c':'rgba(140,220,255,0.35)';c.stroke();
     R.txt(c,it.name,x+14,y+19,16,'#fff','left',800);
     R.txt(c,it.desc,x+14,y+42,11.5,'#bfe9ff','left',600);
     if(owned)R.txt(c,'OWNED ✓',x+274,y+19,14,'#7dffb0','right',800);
     else if(L.GEAR_REQ[it.id]&&!g.gear[L.GEAR_REQ[it.id]])
       R.txt(c,'NEEDS '+(it.id==='line3'?'BRAIDED LINE':'BRASS REEL'),x+274,y+19,12,'#ff9a7a','right',800);
     else btn(x+204,y+22,72,30,it.cost+'g',function(){
       if(L.buyGear(g,it.id)){A.sfx.buy();toast(it.name+' fitted to the boat.');save();}
       else{A.sfx.deny();toast('Not enough gold for '+it.name+'.');}},{size:15});
   });
 }else{ drawLogbook(48,228,W-96,H-374); }
 if(ui.tab!=='sell')drawMarketStrip();
 var castsLeft=L.castsToday(g)-g.cast;
 if(g.day>=L.DAYS)btn(852,174,380,42,g.freePlay?'END FREE FISHING →':'FINAL LEDGER →',function(){
   if(g.hold.length&&!ui.confirmFinal){ui.confirmFinal=true;toast('Hold still has '+g.hold.length+' unsold fish — sell, or press FINAL LEDGER again.');return;}
   L.nextDay(g);save();ui.screen='end';},{primary:true,size:20});
 else if(castsLeft>0)btn(852,174,380,42,'BACK TO FISHING · CAST '+(g.cast+1)+' NEXT · '+castsLeft+' LEFT',function(){
   ui.screen='spot';g.phase='spot';},{primary:true,size:18});
 else btn(852,174,380,42,'SLEEP → DAY '+(g.day+1),function(){sleep();},{primary:true,size:20});
 coach(g.tutorial===5?'Tutorial 6/6: every temper has a counter bait — see BAITS + RODS.':
   ui.tab==='sell'?'Green market arrows pay above ledger. Contracts and tide decide when to sell.':
   ui.tab==='shop'?'Baits calm tempers, rods reshape the fight. Arrows in the strip are today\'s real prices.':
   ui.tab==='gear'?'Gear is permanent and stacks with your rod. The strip below is today\'s market.':
   'Every species you land is entered here. The strip below is today\'s market.');
 drawFavorModal();
}
function drawLogbook(x,y,w,h){
 var caughtN=Object.keys(g.log).length;
 R.txt(c,'ATLAS '+caughtN+' / 24 species · 6 waters · 10 baits · 7 rods · 11 harbor favors · caught '+g.caught+
   ' · streak ×'+(g.streak||0)+' · best combo '+g.bestCombo,x,y+8,17,'#dff3ff','left',800);
 L.SPECIES.forEach(function(sp,i){var cx=x+(i%6)*(w/6),cy=y+34+Math.floor(i/6)*((h-40)/4);
   var seen=g.log[sp.id]>0;
   R.rr(c,cx+4,cy,w/6-8,(h-40)/4-8,10);
   c.fillStyle=seen?'rgba(18,58,86,0.85)':'rgba(14,26,38,0.8)';c.fill();
   c.strokeStyle='rgba(140,220,255,0.25)';c.stroke();
   R.drawFish(c,sp,cx+w/12,cy+25,64,-1,T+i,{shadow:!seen,struggle:0.5});
   R.txt(c,seen?sp.name:'???',cx+w/12,cy+51,13.5,seen?'#fff':'#7d8f9c','center',800);
   R.txt(c,seen?'×'+g.log[sp.id]+' · best '+(g.records[sp.id]||0).toFixed(1)+'kg':L.SPOTS[sp.spot].name+' · '+sp.dLo+'–'+sp.dHi+'m',
     cx+w/12,cy+67,11,'#9fc6dd','center',600);});
}
function drawEnd(){
 var scene=R.drawScene(c,W,H,L.SPOTS[5],T);
 R.drawBoat(c,W*0.74,scene.horizon+22,T,20,false,L.rodById(g.rod).hue);
 R.drawFish(c,L.SPECIES[23],W*0.66,R.depthY(scene,H,66),440,-1,T,{glow:true,struggle:0.7});
 R.panel(c,64,96,600,500,'rgba(5,20,34,0.92)','rgba(255,217,138,0.65)');
 R.txt(c,'THE FINAL LEDGER',96,152,36,'#ffd98a','left',900);
 R.txt(c,L.grade(g),96,200,23,'#7dffb0','left',800);
 var rows=[['Total earned',g.earned+'g / '+L.GOAL_GOLD+'g'],['Gold in hand',g.gold+'g'],
  ['Fish caught',g.caught],['Species logged',Object.keys(g.log).length+' / 24'],
  ['Lines snapped',g.snapped],['Fish escaped',g.escaped],['Best combo',g.bestCombo+' sweet-sec'],
  ['Moon Leviathan',g.won?'LANDED ✓':'still out there']];
 rows.forEach(function(r,i){R.txt(c,r[0],96,246+i*34,17.5,'#dff3ff','left',600);
   R.txt(c,''+r[1],632,246+i*34,17.5,'#ffffff','right',800);});
 btn(96,522,250,54,'NEW VOYAGE',function(){newVoyage();},{primary:true,size:20});
 btn(366,522,250,54,'FREE FISHING',function(){g.ended=false;g.freePlay=true;g.day=L.DAYS;g.cast=0;g.dayEarned=0;g.daySales=[];
   L.rollFavorOffers(g);
   ui.confirmSleep=false;ui.confirmFinal=false;
   toast('Free fishing: ledger sealed, but free earnings keep unlocking baits, rods and spots.');
   ui.screen='spot';g.phase='spot';save();},{size:18});
}
function drawHelp(){
 c.fillStyle='rgba(2,10,18,0.78)';c.fillRect(0,0,W,H);
 R.panel(c,W/2-430,58,860,604,'rgba(5,20,34,0.97)','rgba(255,217,138,0.6)');
 R.txt(c,'HOW TO FISH THE LEDGER',W/2,100,30,'#ffd98a','center',900);
 var lines=[
  '1  Pick a spot. Deeper spots unlock as total earnings grow.',
  '2  Bait + rod + depth decide the bite. 10 baits, 7 rods: shrimp bite',
  '     fast and shallow, iron minnows hunt rarities, every temper has a',
  '     counter bait (named on the fight screen). Match bait tag = x2.6 bites.',
  '3  Cast, watch the shadow, strike on the gold ! Eels and squid feint',
  '     with a grey ? first. A fast PERFECT HOOK pays x1.25 (Moonbone x1.32).',
  '4  FIGHT: hold SPACE / mouse to reel. One big instruction tells you',
  '     HOLD or RELEASE with its numbers (peak, snap-in, sweet zone).',
  '     Ride a surge clean, released, for a MARGIN NOTE: +3% each',
  '     (+4% Moonbone), up to five, stamped live. Slack (<18) drains hook.',
  '5  VALUE = base x weight x tide x combo x margin x perfect x bait/rod.',
  '6  Sell at the market (green arrows pay above ledger), fill contracts,',
  '     buy gear. 7 days, 8 casts a day. Earn 60,000g or land the',
  '     Moon Leviathan (Lantern Abyss + Moon Pearl bait).',
  '7  From day 2, dawn offers 3 Harbor Favors: pick one (pay gold, take',
  '     the downside) or decline free. Keys 7/8/9 pick, 0 declines.',
  'Keys: 1-6 spots · 1-9,0 baits · up/down depth · SPACE cast/hook/reel',
  '        M market · L logbook · H help'];
 lines.forEach(function(s,i){R.txt(c,s,W/2-390,138+i*25,16,'#eaf7ff','left',600);});
 btn(W/2-60,596,220,50,'RESET TUTORIAL',function(){g.tutorial=0;ui.help=false;
   toast('Tutorial reset — step 1: pick your water.');save();},{size:17});
 btn(W/2+180,596,220,50,'CLOSE (H)',function(){ui.help=false;},{primary:true,size:18});
}
function drawLogOverlay(){
 c.fillStyle='rgba(2,10,18,0.78)';c.fillRect(0,0,W,H);
 R.panel(c,64,64,W-128,H-128,'rgba(5,20,34,0.97)','rgba(140,220,255,0.5)');
 R.txt(c,'LOGBOOK — 24 species of the tide',96,104,26,'#ffd98a','left',900);
 drawLogbook(96,128,W-192,H-300);
 btn(W/2-110,H-118,220,50,'CLOSE (L)',function(){ui.logOpen=false;},{primary:true,size:18});
}

// ---------- frame ----------
function frame(ts){
 requestAnimationFrame(frame);
 var dt=Math.min(0.05,(ts-lastTs)/1000||0.016);lastTs=ts;
 if(!SHOT)update(dt);else{T=2.4+Math.sin(ts/900)*0.001;}
 buttons=[];
 c.save();c.scale(DPR,DPR);
 if(ui.shake>0&&!REDUCED)c.translate((Math.random()-0.5)*ui.shake,(Math.random()-0.5)*ui.shake);
 if(ui.screen==='title')drawTitle();
 else if(ui.screen==='spot')drawSpot();
 else if(ui.screen==='aim'||ui.screen==='wait')drawAimWait();
 else if(ui.screen==='fight')drawFight();
 else if(ui.screen==='caught')drawCaught();
 else if(ui.screen==='market')drawMarket();
 else if(ui.screen==='end')drawEnd();
 // particles + floaters
 ui.rings.forEach(function(r){c.globalAlpha=0.55*(1-r.t/0.65);
   c.strokeStyle='rgba('+r.color+',1)';c.lineWidth=3;c.beginPath();
   c.ellipse(r.x,r.y,14+r.t*150,(14+r.t*150)*0.42,0,0,7);c.stroke();});c.globalAlpha=1;
 ui.particles.forEach(function(p){c.globalAlpha=1-p.t/p.life;c.fillStyle=p.color;
   c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill();});c.globalAlpha=1;
 ui.floaters.forEach(function(f){c.globalAlpha=1-f.t/1.6;
   R.txt(c,f.text,f.x,f.y,f.size,f.color,'center',900);});c.globalAlpha=1;
 if(ui.flash>0){c.fillStyle='rgba(255,240,200,'+(ui.flash*0.9)+')';c.fillRect(-20,-20,W+40,H+40);}
 toastDraw();
 if(ui.help)drawHelp();if(ui.logOpen)drawLogOverlay();
 c.restore();
}
// ---------- input ----------
function pos(e){var r=cv.getBoundingClientRect();
 return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
cv.addEventListener('pointermove',function(e){var p=pos(e);mouse.x=p.x;mouse.y=p.y;
 if(ui.screen==='aim'&&p.y>150&&p.y<H-250){
   var spot=L.SPOTS[g.spot],horizon=H*0.235;
   var maxD=spot.depth[1]+10+L.castMods(g,ui.bait).maxDepth;
   var d=Math.round((p.y-horizon)/(H-258-horizon)*maxD);
   ui.aimDepth=L.clamp(d,Math.max(2,spot.depth[0]-6),spot.depth[1]+10+L.castMods(g,ui.bait).maxDepth);}});
cv.addEventListener('pointerdown',function(e){A.ensure();var p=pos(e);mouse.x=p.x;mouse.y=p.y;mouse.down=true;
 if(ui.help||ui.logOpen){
   if(ui.help&&p.x>=W/2-60&&p.x<=W/2+160&&p.y>=596&&p.y<=646){
     g.tutorial=0;ui.help=false;toast('Tutorial reset — step 1: pick your water.');save();return;}
   var cy=ui.help?596:H-118;
   var cx0=ui.help?W/2+180:W/2-110;
   if(p.x>=cx0&&p.x<=cx0+220&&p.y>=cy&&p.y<=cy+50){ui.help=false;ui.logOpen=false;}
   return;}
 for(var i=buttons.length-1;i>=0;i--){var b=buttons[i];
   if(b.hold)continue;
   if(!b.disabled&&p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){b.action();return;}}
 if(ui.screen==='fight')ui.reeling=true;
 else if(ui.screen==='wait')hookAttempt();
});
window.addEventListener('pointerup',function(){mouse.down=false;ui.reeling=false;});
window.addEventListener('pointercancel',function(){mouse.down=false;ui.reeling=false;});
window.addEventListener('blur',function(){mouse.down=false;ui.reeling=false;});
window.addEventListener('keydown',function(e){
 if(e.repeat)return;
 A.ensure();
 if(e.code==='Space'){e.preventDefault();
   if(ui.help||ui.logOpen)return;
   if(ui.screen==='aim')cast();
   else if(ui.screen==='wait')hookAttempt();
   else if(ui.screen==='fight')ui.reeling=true;
   else if(ui.screen==='caught')caughtNext();
   else if(ui.screen==='spot')gotoAim();
   return;}
 var k=e.key.toLowerCase();
 if(favorPending()&&(ui.screen==='spot'||ui.screen==='market')){
   if(k>='7'&&k<='9'){var fid=g.favorOffers[+k-7];
     if(fid&&L.chooseFavor(g,fid)){A.sfx.buy();toast('Harbor Favor: '+L.favorById(fid).name);save();}
     else{A.sfx.deny();toast('Not enough gold for that favor.');}
     return;}
   if(k==='0'){if(L.declineFavor(g)){toast('No favor today.');save();}return;}}
 if(k==='h'){ui.help=!ui.help;return;}
 if(k==='l'){ui.logOpen=!ui.logOpen;return;}
 if(k==='m'&&g&&(ui.screen==='spot'||ui.screen==='aim')){ui.screen='market';g.phase='market';return;}
 if(ui.screen==='spot'&&k>='1'&&k<='6'){var i=+k-1;
   if(L.spotUnlocked(g,i)){g.spot=i;save();}else{A.sfx.deny();toast(L.SPOTS[i].name+' unlocks at '+L.SPOTS[i].unlock+'g earned (now '+L.unlockEarned(g)+'g).');}}
 if(ui.screen==='aim'){
   if(k>='0'&&k<='9')ui.bait=L.BAITS[(+k+9)%10].id;
   var spot2=L.SPOTS[g.spot];
   if(e.key==='ArrowUp')ui.aimDepth=Math.max(Math.max(2,spot2.depth[0]-6),ui.aimDepth-2);
   if(e.key==='ArrowDown')ui.aimDepth=Math.min(spot2.depth[1]+10+L.castMods(g,ui.bait).maxDepth,ui.aimDepth+2);
 }
 if(e.key==='Enter'&&ui.screen==='spot')gotoAim();
 if(e.key==='Escape'){ui.help=false;ui.logOpen=false;
   if(ui.screen==='aim'){ui.screen='spot';g.phase='spot';}}
});
window.addEventListener('keyup',function(e){if(e.code==='Space')ui.reeling=false;});
window.addEventListener('beforeunload',save);

// ---------- boot ----------
if(SHOT){stageShot(SHOT);}
else{var saved=load();g=saved||L.newGame(20261213);if(!saved)L.startDay(g);ui.screen='title';}
requestAnimationFrame(frame);
window.__tide={get g(){return g;},ui:ui,logic:L};
})();

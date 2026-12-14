// TIDE LEDGER renderer: procedural canvas art, no external assets.
// Lighting story: warm lantern + moon gold key from above, cool blue water
// ambient; saturation is budgeted to the hooked fish and one UI accent.
(function(root){'use strict';
var L=root.TideLogic;
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function txt(c,s,x,y,size,color,align,weight){c.save();c.fillStyle='rgba(2,10,18,0.55)';
 c.font=(weight||800)+' '+size+'px "Segoe UI",system-ui,sans-serif';c.textAlign=align||'left';c.textBaseline='middle';
 c.fillText(s,x,y+Math.max(1,size*0.06));c.fillStyle=color;c.fillText(s,x,y);c.restore();}
function panel(c,x,y,w,h,fill,stroke){c.save();c.shadowColor='rgba(0,0,0,0.5)';c.shadowBlur=18;c.shadowOffsetY=6;
 rr(c,x,y,w,h,16);c.fillStyle=fill||'rgba(6,24,38,0.85)';c.fill();c.restore();
 rr(c,x,y,w,h,16);c.strokeStyle=stroke||'rgba(140,220,255,0.35)';c.lineWidth=1.5;c.stroke();
 rr(c,x+3,y+3,w-6,h-6,13);c.strokeStyle='rgba(255,255,255,0.07)';c.lineWidth=1;c.stroke();}
function seeded(n){var a=(n*2654435761)>>>0;return function(){a=(a*1664525+1013904223)>>>0;return a/4294967296;};}
function hsl(h,s,l,a){return 'hsla('+(((h%360)+360)%360)+','+s+'%,'+l+'%,'+(a==null?1:a)+')';}

// ---- fish: parametric body, 7 silhouettes, species features, real shading ----
function bodyPath(c,sp,len,h,wag,t,struggle){
 var shape=sp.shape;
 c.beginPath();
 if(shape==='eel'||shape==='leviathan'){
   var pts=[],i,u;
   for(i=0;i<=14;i++){u=i/14;
     pts.push([len*0.52-len*u,
       Math.sin(t*3.6-u*5.2)*h*0.55*u*struggle,
       h*(shape==='leviathan'?0.52:0.40)*Math.sin(Math.PI*Math.min(1,0.10+u*0.98))*(1-u*0.62)]);}
   c.moveTo(pts[0][0]+len*0.05,pts[0][1]-pts[0][2]*0.4);
   for(i=0;i<=14;i++)c.quadraticCurveTo(pts[i][0]+len*0.04,pts[i][1]-pts[i][2],pts[i][0],pts[i][1]-pts[i][2]*0.94);
   for(i=14;i>=0;i--)c.quadraticCurveTo(pts[i][0]-len*0.04,pts[i][1]+pts[i][2],pts[i][0],pts[i][1]+pts[i][2]*0.94);
   c.closePath();return pts;
 }
 if(shape==='flat'){ // ray: wide wings, pointed snout
   c.moveTo(len*0.50,0);
   c.quadraticCurveTo(len*0.22,-h*0.52,-len*0.05,-h*0.86+wag*0.5);
   c.quadraticCurveTo(-len*0.34,-h*0.55+wag,-len*0.44,-h*0.08+wag);
   c.quadraticCurveTo(-len*0.34,h*0.55+wag,-len*0.05,h*0.86+wag*0.5);
   c.quadraticCurveTo(len*0.22,h*0.52,len*0.50,0);c.closePath();return null;
 }
 if(shape==='squid'){ // mantle tapering to a point at the tail end
   c.moveTo(len*0.46,-h*0.30);
   c.quadraticCurveTo(len*0.52,0,len*0.46,h*0.30);
   c.quadraticCurveTo(len*0.05,h*0.52,-len*0.30,h*0.16);
   c.quadraticCurveTo(-len*0.44,0,-len*0.30,-h*0.16);
   c.quadraticCurveTo(len*0.05,-h*0.52,len*0.46,-h*0.30);c.closePath();return null;
 }
 // slim / round / pike: head at +x, deep shoulder, narrow peduncle
 var deep=shape==='round'?1.18:shape==='pike'?0.82:0.95;
 var nose=shape==='pike'?len*0.50:len*0.47;
 c.moveTo(nose,-h*0.05);
 c.quadraticCurveTo(len*0.34,-h*0.42*deep,len*0.08,-h*0.50*deep);
 c.quadraticCurveTo(-len*0.18,-h*0.44*deep,-len*0.34,-h*0.13+wag*0.35);
 c.quadraticCurveTo(-len*0.40,wag*0.5,-len*0.34,h*0.13+wag*0.35);
 c.quadraticCurveTo(-len*0.18,h*0.46*deep,len*0.08,h*0.50*deep);
 c.quadraticCurveTo(len*0.34,h*0.40*deep,nose,h*0.08);
 c.quadraticCurveTo(nose+len*0.03,0,nose,-h*0.05);c.closePath();return null;
}
function finShape(c,x,y,dx,dy,curve){c.beginPath();c.moveTo(x,y);
 c.quadraticCurveTo(x+dx*0.55,y+dy*0.4+curve,x+dx,y+dy);
 c.quadraticCurveTo(x+dx*0.45,y+dy*0.75,x,y);c.closePath();}
function drawFish(c,sp,x,y,len,dir,t,opts){
 opts=opts||{};var struggle=opts.struggle||1;
 var h=len*(sp.shape==='flat'?0.58:sp.shape==='eel'?0.30:sp.shape==='leviathan'?0.30:
   sp.shape==='squid'?0.46:sp.shape==='round'?0.52:sp.shape==='pike'?0.34:0.42);
 var wag=Math.sin(t*6.5+(opts.phase||0))*len*0.045*struggle;
 // a hooked fish throws its whole body against the line, not a gentle swim
 var bend=Math.sin(t*3.1+(opts.phase||0))*(opts.hooked?0.085:0.045)*struggle;
 c.save();c.translate(x,y);c.scale(dir,1);c.rotate(bend*(dir>0?1:-1)*0+ bend);
 // soft contact shadow in the water below
 c.fillStyle='rgba(2,12,24,0.35)';c.beginPath();
 c.ellipse(-len*0.02,h*0.85,len*0.42,h*0.16,0,0,7);c.fill();
 if(sp.rarity>=3||opts.glow){var g=c.createRadialGradient(0,0,4,0,0,len*0.8);
  g.addColorStop(0,hsl(sp.hue,95,72,0.42));g.addColorStop(0.55,hsl(sp.hue,95,65,0.16));
  g.addColorStop(1,hsl(sp.hue,95,65,0));
  c.fillStyle=g;c.beginPath();c.arc(0,0,len*0.8,0,7);c.fill();}
 var dark=opts.shadow?0.42:1;
 // tail + fins behind body
 c.fillStyle=hsl(sp.hue+18,80,opts.shadow?30:52,0.92);
 if(sp.shape==='squid'){
   for(var k=-3;k<=3;k++){c.strokeStyle=hsl(sp.hue+10,75,opts.shadow?18:55,0.95);
     c.lineWidth=Math.max(2,len*0.028);c.lineCap='round';c.beginPath();
     c.moveTo(len*0.40,k*h*0.09);
     c.quadraticCurveTo(len*0.62,k*h*0.20+Math.sin(t*7+k)*len*0.03,
       len*0.78,k*h*0.30+Math.sin(t*7+k*1.3)*len*0.05);c.stroke();}
   finShape(c,-len*0.28,-h*0.10,-len*0.20,-h*0.34,wag*0.3);c.fill();
   finShape(c,-len*0.28,h*0.10,-len*0.20,h*0.34,-wag*0.3);c.fill();
 }else if(sp.shape==='flat'){
   c.strokeStyle=hsl(sp.hue+15,75,opts.shadow?18:50,0.95);
   c.lineWidth=Math.max(2,len*0.02);c.lineCap='round';c.beginPath();
   c.moveTo(-len*0.42,wag);c.quadraticCurveTo(-len*0.72,wag*1.8,-len*1.02,wag*2.6);c.stroke();
 }else if(sp.shape==='leviathan'){
   // great crescent tail fin, translucent indigo with a gold rim
   var tailG=c.createLinearGradient(-len*0.40,0,-len*0.72,0);
   tailG.addColorStop(0,hsl(232,72,opts.shadow?14:34,0.95));
   tailG.addColorStop(1,hsl(258,80,opts.shadow?12:52,0.82));
   c.fillStyle=tailG;c.beginPath();
   c.moveTo(-len*0.40,wag*0.4);
   c.quadraticCurveTo(-len*0.56,-h*0.48+wag,-len*0.67,-h*0.82+wag);
   c.quadraticCurveTo(-len*0.56,-h*0.28+wag*0.7,-len*0.58,wag*0.55);
   c.quadraticCurveTo(-len*0.56,h*0.28+wag*0.7,-len*0.67,h*0.82+wag);
   c.quadraticCurveTo(-len*0.56,h*0.48+wag,-len*0.40,wag*0.4);c.closePath();c.fill();
   c.strokeStyle=hsl(48,100,80,opts.shadow?0.15:0.55);c.lineWidth=Math.max(1.4,len*0.006);
   for(var tr2=-2;tr2<=2;tr2++){c.beginPath();c.moveTo(-len*0.42,wag*0.45);
     c.quadraticCurveTo(-len*0.55,tr2*h*0.26+wag,-len*0.64,tr2*h*0.38+wag);c.stroke();}
 }else if(sp.shape!=='eel'){
   // forked caudal fin with rays
   c.beginPath();c.moveTo(-len*0.33,wag*0.4);
   c.quadraticCurveTo(-len*0.52,-h*0.30+wag,-len*0.62,-h*0.58+wag);
   c.quadraticCurveTo(-len*0.50,-h*0.10+wag*0.7,-len*0.47,wag*0.55);
   c.quadraticCurveTo(-len*0.50,h*0.10+wag*0.7,-len*0.62,h*0.58+wag);
   c.quadraticCurveTo(-len*0.52,h*0.30+wag,-len*0.33,wag*0.4);c.closePath();c.fill();
   c.strokeStyle=hsl(sp.hue+40,85,78,0.5);c.lineWidth=1.2;
   for(var ry=-2;ry<=2;ry++){c.beginPath();c.moveTo(-len*0.36,wag*0.45);
     c.lineTo(-len*0.58,ry*h*0.24+wag);c.stroke();}
   // dorsal fin (marlin gets a sail)
   if(sp.id===13){var sailG=c.createLinearGradient(0,-h*0.78,0,-h*0.3);
     sailG.addColorStop(0,hsl(208,72,opts.shadow?16:42,0.45));
     sailG.addColorStop(1,hsl(202,78,opts.shadow?13:34,0.62));
     c.fillStyle=sailG;c.beginPath();
     c.moveTo(len*0.32,-h*0.32);
     c.quadraticCurveTo(len*0.16,-h*0.55,-len*0.02,-h*0.51);
     c.quadraticCurveTo(-len*0.18,-h*0.45,-len*0.34,-h*0.26);
     c.quadraticCurveTo(-len*0.04,-h*0.42,len*0.32,-h*0.32);c.closePath();c.fill();
     c.strokeStyle=hsl(210,88,84,0.55);c.lineWidth=1.2;
     for(var sr=0;sr<7;sr++){c.beginPath();c.moveTo(len*0.28-sr*len*0.085,-h*0.36);
       c.quadraticCurveTo(len*0.14-sr*len*0.07,-h*(0.60-sr*0.045),-len*0.02-sr*len*0.04,-h*0.38);c.stroke();}
   }else{finShape(c,len*0.12,-h*0.40,-len*0.30,-h*0.24,wag*0.2);c.fill();}
   finShape(c,-len*0.16,h*0.30,-len*0.20,h*0.30,-wag*0.2);c.fill(); // anal fin
 }
 // body with hue-shifted ramp: warm-lit back, saturated flank, pale belly
 var body=c.createLinearGradient(0,-h*0.62,0,h*0.62);
 if(sp.shape==='leviathan'&&!opts.shadow){
  body.addColorStop(0,hsl(228,78,20));body.addColorStop(0.34,hsl(216,82,34));
  body.addColorStop(0.68,hsl(198,76,44));body.addColorStop(1,hsl(46,52,66));
 }else{
 body.addColorStop(0,hsl(sp.hue-24,72,opts.shadow?34:70));
 body.addColorStop(0.34,hsl(sp.hue,84,opts.shadow?28:52));
 body.addColorStop(0.72,hsl(sp.hue+16,78,opts.shadow?22:40));
 body.addColorStop(1,hsl(sp.hue+38,55,opts.shadow?30:66));
 }
 var pts=bodyPath(c,sp,len,h,wag,t,struggle);
 c.fillStyle=body;c.fill();
 c.save();bodyPath(c,sp,len,h,wag,t,struggle);c.clip();
 // countershading + belly light
 var bl=c.createLinearGradient(0,-h*0.1,0,h*0.62);
 bl.addColorStop(0,'rgba(255,246,220,0)');bl.addColorStop(1,'rgba(255,246,220,'+(opts.shadow?0.05:0.34)+')');
 c.fillStyle=bl;c.fillRect(-len*0.7,0,len*1.4,h*0.7);
 var tl=c.createLinearGradient(0,-h*0.62,0,h*0.05);
 tl.addColorStop(0,'rgba(255,230,180,'+(opts.shadow?0.03:0.30)+')');tl.addColorStop(1,'rgba(255,230,180,0)');
 c.fillStyle=tl;c.fillRect(-len*0.7,-h*0.7,len*1.4,h*0.75);
 // pattern family by species id: bars / spots / ledger glyphs
 var rnd=seeded(sp.id*31+7);
 if(sp.shape==='leviathan'&&!opts.shadow){
   // dark saddle over the back, then three moon crescents down the flank
   var saddle=c.createLinearGradient(0,-h*0.62,0,h*0.10);
   saddle.addColorStop(0,'rgba(6,14,40,0.55)');saddle.addColorStop(1,'rgba(6,14,40,0)');
   c.fillStyle=saddle;c.fillRect(-len*0.72,-h*0.66,len*1.44,h*0.78);
   c.strokeStyle=hsl(210,90,86,0.20);c.lineWidth=1.6;
   for(var lsc=0;lsc<8;lsc++)for(var lsr=0;lsr<3;lsr++){
     c.beginPath();c.arc(len*0.36-lsc*len*0.105,-h*0.30+lsr*h*0.30+(lsc%2)*h*0.13,
       len*0.058,0.25,2.7);c.stroke();}
   for(var mc=0;mc<3;mc++){var mcx=len*0.24-mc*len*0.21,mcy=h*0.02+((mc%2)?h*0.10:-h*0.06);
     var mg2=c.createRadialGradient(mcx,mcy,1,mcx,mcy,h*0.30);
     mg2.addColorStop(0,'rgba(255,226,160,0.55)');mg2.addColorStop(1,'rgba(255,226,160,0)');
     c.fillStyle=mg2;c.beginPath();c.arc(mcx,mcy,h*0.30,0,7);c.fill();
     c.strokeStyle=hsl(48,100,86,0.95);c.lineWidth=Math.max(2.4,len*0.010);c.lineCap='round';
     c.beginPath();c.arc(mcx,mcy,h*0.20,0.75,5.15);c.stroke();
     c.strokeStyle=hsl(48,100,84,0.45);c.lineWidth=Math.max(1.2,len*0.005);
     c.beginPath();c.arc(mcx+h*0.07,mcy,h*0.135,0.95,4.95);c.stroke();}
 }
 if(sp.rarity>=5||sp.shape==='leviathan'){
   c.strokeStyle=hsl(48,100,78,opts.shadow?0.12:(sp.shape==='leviathan'?0.16:0.55));c.lineWidth=Math.max(1.3,len*0.006);
   for(var gi=0;gi<7;gi++){var gx=len*0.34-gi*len*0.105,gy=Math.sin(gi*1.7)*h*0.10;
     c.beginPath();c.moveTo(gx,gy-h*0.13);c.lineTo(gx,gy+h*0.13);
     c.moveTo(gx-len*0.025,gy-h*0.05);c.lineTo(gx+len*0.025,gy-h*0.05);
     c.moveTo(gx-len*0.02,gy+h*0.05);c.lineTo(gx+len*0.02,gy+h*0.05);c.stroke();}
 }else if(sp.id%3===0){
   c.fillStyle=hsl(sp.hue+170,85,80,opts.shadow?0.06:0.30);
   for(var bi=0;bi<5;bi++){c.save();c.translate(len*0.30-bi*len*0.155,0);c.rotate(0.30);
     rr(c,-len*0.030,-h*0.62,len*0.060,h*1.24,len*0.03);c.fill();c.restore();}
 }else if(sp.id%3===1){
   c.fillStyle=hsl(sp.hue+150,90,82,opts.shadow?0.06:0.34);
   for(var si=0;si<18;si++){c.beginPath();
     c.arc((rnd()-0.55)*len*0.85,(rnd()-0.5)*h*0.85,len*0.012+rnd()*len*0.022,0,7);c.fill();}
 }else if(sp.id%3===2){
   c.strokeStyle=hsl(sp.hue+140,88,82,opts.shadow?0.06:0.34);
   c.lineWidth=Math.max(1.6,len*0.012);c.lineCap='round';
   for(var ci2=0;ci2<5;ci2++){var chx=len*0.26-ci2*len*0.16;
     c.beginPath();c.moveTo(chx,-h*0.34);c.lineTo(chx+len*0.055,0);
     c.lineTo(chx,h*0.34);c.stroke();}
 }
 // specular streak along the back (lantern/moon key light)
 var spec=c.createLinearGradient(-len*0.4,0,len*0.45,0);
 spec.addColorStop(0,'rgba(255,244,214,0)');
 spec.addColorStop(0.55,'rgba(255,244,214,'+(opts.shadow?0.04:0.30)+')');
 spec.addColorStop(1,'rgba(255,244,214,0)');
 c.fillStyle=spec;c.beginPath();
 c.ellipse(len*0.02,-h*0.36,len*0.40,h*0.10,-0.04,0,7);c.fill();
 // scale rows: offset arcs catching the light
 c.strokeStyle=hsl(sp.hue-10,90,88,opts.shadow?0.05:0.26);c.lineWidth=1.3;
 for(var sc=0;sc<7;sc++)for(var srow=0;srow<4;srow++){
   c.beginPath();c.arc(len*0.34-sc*len*0.115,-h*0.34+srow*h*0.23+(sc%2)*h*0.10,len*0.062,0.25,2.7);c.stroke();}
 // lateral line
 c.strokeStyle=hsl(48,100,82,opts.shadow?0.10:0.55);c.lineWidth=Math.max(1.4,len*0.007);
 c.setLineDash([len*0.03,len*0.018]);c.beginPath();
 c.moveTo(len*0.40,-h*0.02);c.quadraticCurveTo(0,h*0.06,-len*0.38,wag*0.4);c.stroke();c.setLineDash([]);
 if(sp.shape==='eel'||sp.shape==='leviathan'){
   c.strokeStyle=hsl(sp.hue+30,80,80,opts.shadow?0.08:0.30);c.lineWidth=1.4;
   for(var ei=0;ei<9;ei++){var exx=len*0.36-ei*len*0.09;
     c.beginPath();c.arc(exx,Math.sin(t*3.6-ei*0.55)*h*0.18,h*0.42,-1.2,1.2);c.stroke();}}
 c.restore();
 if(sp.shape==='eel'){ // translucent dorsal fringe along the spine
   c.fillStyle=hsl(sp.hue+46,88,opts.shadow?20:64,0.75);c.beginPath();
   c.moveTo(len*0.34,-h*0.30);
   for(var fi=0;fi<=8;fi++){var fu=fi/8;
     c.quadraticCurveTo(len*0.34-len*fu*0.8,-h*(0.62+Math.sin(fu*9+t*4)*0.10),
       len*0.30-len*fu*0.8,-h*0.34);}
   c.closePath();c.fill();}
 // outline + rim light
 bodyPath(c,sp,len,h,wag,t,struggle);
 c.strokeStyle=hsl(sp.hue+20,70,opts.shadow?26:24,0.85);c.lineWidth=Math.max(1.6,len*0.010);c.stroke();
 c.strokeStyle=hsl(46,100,88,opts.shadow?0.12:0.8);c.lineWidth=Math.max(2,len*0.011);c.lineCap='round';
 c.beginPath();
 if(sp.shape==='eel'||sp.shape==='leviathan'&&pts){c.moveTo(len*0.48,-h*0.18);
   c.quadraticCurveTo(len*0.1,-h*0.46,-len*0.34,-h*0.10);}
 else{c.moveTo(len*0.44,-h*0.14);c.quadraticCurveTo(len*0.10,-h*0.56,-len*0.30,-h*0.18+wag*0.3);}
 c.stroke();
 // pectoral fin over the flank, animated
 if(sp.shape!=='eel'&&sp.shape!=='leviathan'&&sp.shape!=='flat'){
   var flap=Math.sin(t*8+(opts.phase||0))*h*0.10;
   c.fillStyle=hsl(sp.hue+12,80,opts.shadow?18:46,0.58);
   finShape(c,len*0.14,h*0.10,-len*0.19,h*0.27+flap,flap*0.4);c.fill();
   c.strokeStyle=hsl(sp.hue+70,90,84,0.55);c.lineWidth=1.1;
   for(var fr=0;fr<3;fr++){c.beginPath();c.moveTo(len*0.13,h*0.12);
     c.lineTo(-len*0.04+fr*len*0.012,h*(0.24+fr*0.04)+flap);c.stroke();}
 }
 if(sp.shape==='pike'){ // bill / snout
   var bill=sp.id===13?len*0.34:len*0.20;
   var bg2=c.createLinearGradient(len*0.4,0,len*0.4+bill,0);
   bg2.addColorStop(0,hsl(sp.hue,70,opts.shadow?18:44));bg2.addColorStop(1,hsl(sp.hue-20,60,opts.shadow?22:64));
   c.fillStyle=bg2;c.beginPath();c.moveTo(len*0.42,-h*0.10);
   c.lineTo(len*0.42+bill,0);c.lineTo(len*0.42,h*0.10);c.closePath();c.fill();}
 // species signatures
 if(sp.id===16){ // abyss angler lure
   c.strokeStyle=hsl(sp.hue,60,40);c.lineWidth=Math.max(2,len*0.014);c.beginPath();
   c.moveTo(len*0.30,-h*0.36);c.quadraticCurveTo(len*0.52,-h*0.85,len*0.66,-h*0.55);c.stroke();
   var lg=c.createRadialGradient(len*0.66,-h*0.52,1,len*0.66,-h*0.52,len*0.20);
   lg.addColorStop(0,'rgba(255,240,190,0.95)');lg.addColorStop(1,'rgba(255,220,140,0)');
   c.fillStyle=lg;c.beginPath();c.arc(len*0.66,-h*0.52,len*0.20,0,7);c.fill();
   c.fillStyle='#fff3c9';c.beginPath();c.arc(len*0.66,-h*0.52,Math.max(3,len*0.028),0,7);c.fill();}
 if(sp.id===6||sp.id===20||sp.id===8){ // koi/carp whiskers
   c.strokeStyle=hsl(44,80,82,0.9);c.lineWidth=Math.max(1.6,len*0.010);c.lineCap='round';
   [1,-1].forEach(function(sgn){c.beginPath();c.moveTo(len*0.44,sgn*h*0.08);
     c.quadraticCurveTo(len*0.60,sgn*h*0.22+Math.sin(t*5)*3,len*0.70,sgn*h*0.12);c.stroke();});}
 if(sp.shape==='leviathan'){ // dorsal moon-fin: indigo membrane, gold edge
   var maneG=c.createLinearGradient(0,-h*0.78,0,0);
   maneG.addColorStop(0,hsl(252,76,opts.shadow?16:44,0.94));
   maneG.addColorStop(0.7,hsl(232,80,opts.shadow?13:30,0.94));
   maneG.addColorStop(1,hsl(216,82,opts.shadow?11:24,0.94));
   c.fillStyle=maneG;c.beginPath();
   c.moveTo(len*0.40,-h*0.20);
   for(var ci=0;ci<7;ci++){var cx=len*0.40-ci*len*0.080;
     c.quadraticCurveTo(cx-len*0.028,-h*(0.58-ci*0.035),cx-len*0.080,-h*(0.40-ci*0.024));}
   c.quadraticCurveTo(-len*0.18,-h*0.08,len*0.40,-h*0.20);c.closePath();c.fill();
   // spine rays inside the membrane
   c.strokeStyle=hsl(258,90,78,opts.shadow?0.15:0.5);c.lineWidth=Math.max(1.2,len*0.005);
   for(var mi=0;mi<7;mi++){c.beginPath();c.moveTo(len*0.39-mi*len*0.080,-h*0.18);
     c.quadraticCurveTo(len*0.365-mi*len*0.080,-h*0.42,len*0.335-mi*len*0.080,-h*(0.58-mi*0.038));c.stroke();}
   // gold scalloped rim (the moonlight edge, not a cartoon mane)
   c.strokeStyle=hsl(48,100,82,opts.shadow?0.2:0.9);c.lineWidth=Math.max(2,len*0.007);c.lineCap='round';
   c.beginPath();c.moveTo(len*0.40,-h*0.20);
   for(var cj=0;cj<7;cj++){var cx2=len*0.40-cj*len*0.080;
     c.quadraticCurveTo(cx2-len*0.028,-h*(0.72-cj*0.045),cx2-len*0.080,-h*(0.44-cj*0.028));}
   c.stroke();
   // crown of three tall gold-tipped spines over the head: no other fish
   // in the book wears one, so the boss reads at thumbnail size
   for(var cs=0;cs<3;cs++){var csx=len*(0.42-cs*0.075),csTop=-h*(0.86-cs*0.13);
     var csG=c.createLinearGradient(0,csTop,0,-h*0.2);
     csG.addColorStop(0,hsl(48,100,opts.shadow?30:82,0.98));
     csG.addColorStop(0.45,hsl(258,80,opts.shadow?16:46,0.96));
     csG.addColorStop(1,hsl(228,80,opts.shadow?12:28,0.96));
     c.fillStyle=csG;c.beginPath();
     c.moveTo(csx,-h*0.18);
     c.quadraticCurveTo(csx-len*0.012,csTop+h*0.22,csx-len*0.045,csTop);
     c.quadraticCurveTo(csx-len*0.055,-h*0.30,csx-len*0.070,-h*0.16);
     c.closePath();c.fill();
     c.fillStyle=hsl(48,100,86,opts.shadow?0.25:0.98);c.beginPath();
     c.arc(csx-len*0.045,csTop,len*0.011,0,7);c.fill();}
   // long pectoral fin sweeping off the flank
   var flapL=Math.sin(t*2.6)*h*0.06;
   var pecG=c.createLinearGradient(len*0.16,h*0.05,-len*0.16,h*0.85);
   pecG.addColorStop(0,hsl(226,80,opts.shadow?14:38,0.92));
   pecG.addColorStop(1,hsl(262,82,opts.shadow?12:54,0.78));
   c.fillStyle=pecG;c.beginPath();
   c.moveTo(len*0.18,h*0.02);
   c.quadraticCurveTo(-len*0.02,h*0.55+flapL,-len*0.20,h*0.88+flapL);
   c.quadraticCurveTo(-len*0.02,h*0.42,len*0.06,h*0.20);
   c.quadraticCurveTo(len*0.12,h*0.10,len*0.18,h*0.02);c.closePath();c.fill();
   c.strokeStyle=hsl(48,100,80,opts.shadow?0.15:0.5);c.lineWidth=Math.max(1.2,len*0.005);
   for(var pf=0;pf<4;pf++){c.beginPath();c.moveTo(len*0.15,h*0.06);
     c.quadraticCurveTo(len*0.02-pf*len*0.03,h*(0.38+pf*0.10)+flapL,
       -len*0.05-pf*len*0.04,h*(0.62+pf*0.07)+flapL);c.stroke();}
 }
 // per-species signatures: silhouette first, so logbook/map icons differ
 c.save();if(opts.shadow)c.globalAlpha=0.45;
 (function(){var id=sp.id;
  if(id===0){c.fillStyle=hsl(48,100,80,0.9); // sprite sparkle row
    for(var i0=0;i0<5;i0++){c.beginPath();c.arc(len*0.30-i0*len*0.15,-h*0.05,len*0.020,0,7);c.fill();}}
  else if(id===1){c.fillStyle=hsl(28,85,42,0.95); // perch spiny dorsal
    for(var i1=0;i1<6;i1++){var x1=len*0.26-i1*len*0.10;
      c.beginPath();c.moveTo(x1,-h*0.38);c.lineTo(x1-len*0.03,-h*0.72);c.lineTo(x1-len*0.07,-h*0.36);c.closePath();c.fill();}}
  else if(id===2){ // guppy fan tail, translucent with rays
    c.fillStyle=hsl(48,95,66,0.55);c.beginPath();
    c.moveTo(-len*0.34,wag*0.4);
    c.quadraticCurveTo(-len*0.78,-h*0.85+wag,-len*0.82,wag);
    c.quadraticCurveTo(-len*0.78,h*0.85+wag,-len*0.34,wag*0.4);c.closePath();c.fill();
    c.strokeStyle=hsl(36,95,72,0.8);c.lineWidth=Math.max(1,len*0.008);
    for(var i2=-2;i2<=2;i2++){c.beginPath();c.moveTo(-len*0.36,wag*0.4);
      c.lineTo(-len*0.80,i2*h*0.34+wag);c.stroke();}
    c.fillStyle='#fff3c9';c.beginPath();c.arc(len*0.18,-h*0.28,len*0.035,0,7);c.fill();}
  else if(id===3){ // mudskipper eye bumps on stalks
    c.fillStyle=hsl(95,60,44,0.95);
    [[0.36,-0.46],[0.25,-0.52]].forEach(function(e3){
      c.beginPath();c.arc(len*e3[0],h*e3[1],len*0.045,0,7);c.fill();
      c.fillStyle='#0a1a10';c.beginPath();c.arc(len*e3[0]+len*0.015,h*e3[1]-len*0.01,len*0.020,0,7);c.fill();
      c.fillStyle=hsl(95,60,44,0.95);});}
  else if(id===4){ // glass eel: visible spine through glass
    c.fillStyle='rgba(230,255,250,0.85)';
    for(var i4=0;i4<8;i4++){c.beginPath();
      c.arc(len*0.34-i4*len*0.10,Math.sin(t*3.6-i4*0.55)*h*0.16,len*0.016,0,7);c.fill();}
    c.strokeStyle='rgba(220,255,248,0.7)';c.lineWidth=Math.max(1.2,len*0.010);c.beginPath();
    c.moveTo(len*0.42,-h*0.20);c.quadraticCurveTo(0,-h*0.34,-len*0.40,-h*0.06);c.stroke();}
  else if(id===5){ // kelp pike: kelp stripes + needle teeth
    c.strokeStyle=hsl(130,70,30,0.75);c.lineWidth=Math.max(1.6,len*0.022);c.lineCap='round';
    for(var i5=0;i5<4;i5++){var x5=len*0.18-i5*len*0.16;c.beginPath();
      c.moveTo(x5,-h*0.34);c.quadraticCurveTo(x5-len*0.03,0,x5,h*0.34);c.stroke();}
    c.fillStyle='rgba(245,250,255,0.95)';
    for(var t5=0;t5<4;t5++){var tx5=len*0.60-t5*len*0.045;
      c.beginPath();c.moveTo(tx5,h*0.02);c.lineTo(tx5-len*0.012,h*0.16);c.lineTo(tx5-len*0.024,h*0.02);c.closePath();c.fill();}}
  else if(id===6){c.fillStyle='rgba(255,250,235,0.75)'; // koi pale patches
    [[0.16,-0.14,0.10],[-0.08,0.10,0.12],[-0.26,-0.08,0.08]].forEach(function(p6){
      c.beginPath();c.ellipse(len*p6[0],h*p6[1],len*p6[2],h*p6[2]*1.5,0.4,0,7);c.fill();});}
  else if(id===7){c.fillStyle=hsl(160,55,30,0.95); // thornback spine thorns
    for(var i7=0;i7<5;i7++){var x7=len*0.30-i7*len*0.15;
      c.beginPath();c.moveTo(x7-len*0.035,-h*0.10);c.lineTo(x7,-h*0.34);c.lineTo(x7+len*0.035,-h*0.10);c.closePath();c.fill();}}
  else if(id===8){ // coin carp: stamped gold coins on the flank
    for(var i8=0;i8<3;i8++){var x8=len*0.20-i8*len*0.20,y8=(i8%2?h*0.12:-h*0.10);
      c.fillStyle=hsl(46,95,62,0.95);c.beginPath();c.arc(x8,y8,len*0.055,0,7);c.fill();
      c.strokeStyle=hsl(36,90,38,0.95);c.lineWidth=Math.max(1.2,len*0.009);
      c.beginPath();c.arc(x8,y8,len*0.038,0,7);c.stroke();
      c.beginPath();c.moveTo(x8,y8-len*0.03);c.lineTo(x8,y8+len*0.03);c.stroke();}}
  else if(id===9){ // ink squid: ink cloud trailing the mantle
    for(var i9=0;i9<6;i9++){var r9=len*(0.05+i9*0.018);
      c.fillStyle='rgba(38,16,64,'+(0.42-i9*0.05)+')';c.beginPath();
      c.arc(-len*0.48-i9*len*0.07,Math.sin(i9*1.7+t)*h*0.14,r9,0,7);c.fill();}}
  else if(id===10){ // ledger moray: ruled glyphs + grin teeth
    c.strokeStyle=hsl(48,100,80,0.85);c.lineWidth=Math.max(1.2,len*0.008);
    for(var i10=0;i10<5;i10++){var x10=len*0.26-i10*len*0.13;
      c.beginPath();c.moveTo(x10,-h*0.16);c.lineTo(x10,h*0.16);
      c.moveTo(x10-len*0.025,-h*0.06);c.lineTo(x10+len*0.025,-h*0.06);c.stroke();}
    c.fillStyle='rgba(245,250,255,0.95)';
    for(var t10=0;t10<4;t10++){var tx10=len*0.45-t10*len*0.035;
      c.beginPath();c.moveTo(tx10,0);c.lineTo(tx10-len*0.010,h*0.14);c.lineTo(tx10-len*0.020,0);c.closePath();c.fill();}}
  else if(id===11){ // brass grouper: thick lips + plate arcs
    c.strokeStyle=hsl(36,90,58,0.95);c.lineWidth=Math.max(2,len*0.030);c.lineCap='round';
    c.beginPath();c.arc(len*0.40,h*0.02,h*0.20,-1.2,1.2);c.stroke();
    c.strokeStyle=hsl(44,85,66,0.7);c.lineWidth=Math.max(1.4,len*0.012);
    for(var i11=0;i11<3;i11++){c.beginPath();
      c.arc(len*0.12-i11*len*0.18,0,h*0.34,-1.1,1.1);c.stroke();}}
  else if(id===12){ // moon tetra: neon stripe + crescent
    c.strokeStyle=hsl(190,100,78,0.95);c.lineWidth=Math.max(1.8,len*0.024);c.lineCap='round';
    c.beginPath();c.moveTo(len*0.42,-h*0.10);
    c.quadraticCurveTo(0,-h*0.20,-len*0.40,-h*0.02);c.stroke();
    c.strokeStyle=hsl(255,95,86,0.95);c.lineWidth=Math.max(1.6,len*0.016);
    c.beginPath();c.arc(len*0.05,h*0.14,h*0.17,0.8,5.4);c.stroke();}
  else if(id===13){ // silver marlin: bright vertical bars + sickle fin
    c.fillStyle='rgba(235,248,255,0.30)';
    for(var i13=0;i13<6;i13++){c.save();c.translate(len*0.26-i13*len*0.115,0);c.rotate(0.22);
      rr(c,-len*0.010,-h*0.40,len*0.020,h*0.80,len*0.010);c.fill();c.restore();}
    c.fillStyle=hsl(258,76,52,0.92);c.beginPath();
    c.moveTo(len*0.16,h*0.14);c.quadraticCurveTo(-len*0.02,h*0.52,-len*0.20,h*0.62);
    c.quadraticCurveTo(-len*0.08,h*0.42,len*0.04,h*0.26);c.closePath();c.fill();}
  else if(id===16){ // abyss angler: needle teeth + belly light row
    c.fillStyle='rgba(245,250,255,0.95)';
    for(var t16=0;t16<5;t16++){var tx16=len*0.44-t16*len*0.035;
      c.beginPath();c.moveTo(tx16,-h*0.02);c.lineTo(tx16-len*0.010,h*0.16);
      c.lineTo(tx16-len*0.020,-h*0.02);c.closePath();c.fill();}
    c.fillStyle='rgba(255,240,190,0.9)';
    for(var i16=0;i16<5;i16++){c.beginPath();
      c.arc(len*0.24-i16*len*0.13,h*0.30,len*0.018,0,7);c.fill();}}
  else if(id===14){ // coral queen: coral crown
    c.strokeStyle=hsl(320,85,66,0.98);c.lineCap='round';
    for(var i14=-2;i14<=2;i14++){c.lineWidth=Math.max(1.6,len*0.016);
      c.beginPath();c.moveTo(len*0.30+i14*len*0.035,-h*0.36);
      c.quadraticCurveTo(len*0.30+i14*len*0.07,-h*0.62,len*0.28+i14*len*0.10,-h*0.78);c.stroke();
      c.fillStyle=hsl(330,95,80,0.98);c.beginPath();
      c.arc(len*0.28+i14*len*0.10,-h*0.78,len*0.020,0,7);c.fill();}}
  else if(id===15){ // tide serpent: crest spikes + horn
    c.fillStyle=hsl(190,85,58,0.75);
    for(var i15=0;i15<6;i15++){var x15=len*0.32-i15*len*0.12;
      c.beginPath();c.moveTo(x15,-h*0.28);c.lineTo(x15-len*0.035,-h*0.50);c.lineTo(x15-len*0.085,-h*0.26);c.closePath();c.fill();}
    c.strokeStyle=hsl(48,95,76,0.95);c.lineWidth=Math.max(1.6,len*0.014);c.lineCap='round';
    c.beginPath();c.moveTo(len*0.38,-h*0.30);
    c.quadraticCurveTo(len*0.52,-h*0.62,len*0.62,-h*0.58);c.stroke();}
  else if(id===17){ // obsidian tuna: black back + sickle fin
    c.fillStyle='rgba(8,12,30,0.55)';c.beginPath();
    c.moveTo(len*0.44,-h*0.10);c.quadraticCurveTo(0,-h*0.58,-len*0.36,-h*0.08);
    c.quadraticCurveTo(0,-h*0.20,len*0.44,-h*0.10);c.closePath();c.fill();
    c.fillStyle=hsl(225,80,40,0.95);c.beginPath();
    c.moveTo(len*0.10,h*0.12);c.quadraticCurveTo(-len*0.10,h*0.72,-len*0.34,h*0.86);
    c.quadraticCurveTo(-len*0.12,h*0.40,len*0.02,h*0.24);c.closePath();c.fill();}
  else if(id===18){ // ghost sturgeon: diamond scutes + barbels
    c.fillStyle='rgba(225,242,248,0.9)';
    for(var i18=0;i18<6;i18++){var x18=len*0.28-i18*len*0.12;
      c.beginPath();c.moveTo(x18,-h*0.20);c.lineTo(x18+len*0.035,0);
      c.lineTo(x18,h*0.20);c.lineTo(x18-len*0.035,0);c.closePath();c.fill();}
    c.strokeStyle='rgba(225,242,248,0.9)';c.lineWidth=Math.max(1.2,len*0.009);c.lineCap='round';
    [1,-1].forEach(function(sg){c.beginPath();c.moveTo(len*0.42,sg*h*0.10);
      c.quadraticCurveTo(len*0.56,sg*h*0.30,len*0.64,sg*h*0.22);c.stroke();});}
  else if(id===19){ // starfall ray: stars on the wings
    c.fillStyle=hsl(48,100,84,0.95);
    [[0.18,-0.34],[-0.05,-0.48],[0.18,0.34],[-0.05,0.48],[-0.24,0]].forEach(function(p19){
      var sx=len*p19[0],sy=h*p19[1],sr=len*0.028;
      c.beginPath();for(var a19=0;a19<8;a19++){var rr19=a19%2?sr*0.42:sr;
        var an19=a19*Math.PI/4;c.lineTo(sx+Math.cos(an19)*rr19,sy+Math.sin(an19)*rr19);}
      c.closePath();c.fill();});}
  else if(id===20){ // void koi: swirl on the flank
    c.strokeStyle=hsl(300,90,80,0.9);c.lineWidth=Math.max(1.6,len*0.014);c.lineCap='round';
    c.beginPath();for(var a20=0;a20<=12;a20++){var u20=a20/12,an20=u20*9.4;
      var px20=len*0.02+Math.cos(an20)*len*0.11*u20,py20=Math.sin(an20)*h*0.30*u20;
      if(a20===0)c.moveTo(px20,py20);else c.lineTo(px20,py20);}c.stroke();}
  else if(id===21){ // crown leviathan: gold crown spikes
    c.fillStyle=hsl(46,98,62,0.98);
    for(var i21=0;i21<4;i21++){var x21=len*0.40-i21*len*0.075;
      c.beginPath();c.moveTo(x21,-h*0.30);c.lineTo(x21-len*0.028,-h*0.72);
      c.lineTo(x21-len*0.056,-h*0.30);c.closePath();c.fill();}
    c.fillRect(len*0.16,-h*0.34,len*0.27,h*0.09);}
  else if(id===22){ // eclipse eel: eclipsed disc on the flank
    c.fillStyle='rgba(10,8,34,0.92)';c.beginPath();c.arc(len*0.05,0,h*0.30,0,7);c.fill();
    c.strokeStyle=hsl(48,100,80,0.95);c.lineWidth=Math.max(1.8,len*0.014);
    c.beginPath();c.arc(len*0.05,0,h*0.30,0,7);c.stroke();
    c.strokeStyle=hsl(48,100,84,0.5);c.lineWidth=Math.max(1.2,len*0.008);
    c.beginPath();c.ellipse(len*0.05,0,h*0.52,h*0.13,-0.25,0,7);c.stroke();}
 })();
 c.restore();
 // gill plate, eye, jaw
 c.strokeStyle='rgba(4,20,34,0.5)';c.lineWidth=Math.max(1.6,len*0.012);c.beginPath();
 c.arc(len*0.24,0,h*0.36,-1.15,1.15);c.stroke();
 c.strokeStyle=hsl(46,100,86,0.35);c.lineWidth=1.2;c.beginPath();
 c.arc(len*0.255,0,h*0.36,-1.0,0.4);c.stroke();
 var ex=len*0.345,ey=-h*0.15,er=Math.max(2.0,len*(sp.shape==='leviathan'?0.019:0.016));
 if(sp.shape==='leviathan'){c.fillStyle='rgba(4,12,28,0.75)';
   c.beginPath();c.arc(ex,ey,er*1.75,0,7);c.fill();}
 c.fillStyle=sp.shape==='leviathan'?'#f7c948':'#f4fbff';
 c.beginPath();c.arc(ex,ey,er*1.45,0,7);c.fill();
 c.fillStyle=hsl(42,88,46);c.beginPath();c.arc(ex+er*0.25,ey,er*1.02,0,7);c.fill();
 c.fillStyle='#07131f';c.beginPath();c.arc(ex+er*0.38,ey,er*0.58,0,7);c.fill();
 c.fillStyle='#fff';c.beginPath();c.arc(ex+er*0.62,ey-er*0.42,er*0.30,0,7);c.fill();
 c.strokeStyle='rgba(4,20,34,0.55)';c.lineWidth=Math.max(1.4,len*0.009);c.beginPath();
 c.arc(ex,ey-er*0.25,er*1.55,Math.PI*1.08,Math.PI*1.92);c.stroke(); // brow lid
 var open=opts.hooked?(sp.shape==='leviathan'?h*0.24:h*0.17):h*0.045;
 c.fillStyle='rgba(60,14,22,0.9)';c.beginPath();
 c.moveTo(len*0.475,-open*0.35);
 c.quadraticCurveTo(len*0.40,open*0.55,len*0.335,open*0.30);
 c.quadraticCurveTo(len*0.42,-open*0.05,len*0.475,-open*0.35);c.closePath();c.fill();
 c.strokeStyle='rgba(4,20,34,0.65)';c.lineWidth=Math.max(1.5,len*0.010);c.beginPath();
 c.moveTo(len*0.475,-open*0.35);c.quadraticCurveTo(len*0.41,open*0.42,len*0.34,open*0.26);c.stroke();
 if(opts.hooked&&sp.shape==='leviathan'){
   c.fillStyle='rgba(245,250,255,0.95)';
   for(var ti=0;ti<5;ti++){var tx=len*0.462-ti*len*0.024,th2=open*(0.40-ti*0.04);
     c.beginPath();c.moveTo(tx,-open*0.30);c.lineTo(tx-len*0.009,-open*0.30+th2);
     c.lineTo(tx-len*0.018,-open*0.30);c.closePath();c.fill();}
   for(var tj=0;tj<4;tj++){var tx2=len*0.450-tj*len*0.024;
     c.beginPath();c.moveTo(tx2,open*0.34);c.lineTo(tx2-len*0.008,open*0.34-open*0.34);
     c.lineTo(tx2-len*0.016,open*0.34);c.closePath();c.fill();}}
 c.restore();
}

// ---- scene: dusk sky, moon glitter, layered water, spot props ----
function kelpStrand(c,x,baseY,height,t,hue,alpha,width){
 var sway=Math.sin(t*1.05+x*0.013)*height*0.10;
 c.strokeStyle=hsl(hue,62,26,alpha);c.lineWidth=width;c.lineCap='round';c.beginPath();
 c.moveTo(x,baseY);
 c.bezierCurveTo(x-sway*0.3,baseY-height*0.35,x+sway*0.7,baseY-height*0.7,x+sway,baseY-height);
 c.stroke();
 c.fillStyle=hsl(hue+14,66,34,alpha);
 for(var i=1;i<=4;i++){var u=i/4.6,lx=x+sway*u*u,ly=baseY-height*u;
   c.save();c.translate(lx,ly);c.rotate((i%2?0.75:-0.75)+Math.sin(t*1.4+x+i)*0.12);
   c.beginPath();c.ellipse(width*2.1,0,width*2.3,width*0.85,0,0,7);c.fill();c.restore();}
}
function coralHead(c,x,y,s,hue,alpha){
 c.save();c.translate(x,y);c.globalAlpha=alpha;
 for(var b=0;b<7;b++){var a=(b-3)*0.34;
   c.strokeStyle=hsl(hue+b*7,78,54);c.lineWidth=s*0.16;c.lineCap='round';c.beginPath();
   c.moveTo(0,0);c.quadraticCurveTo(Math.sin(a)*s*0.5,-s*0.55,Math.sin(a)*s*0.85,-s*(0.85-Math.abs(b-3)*0.10));
   c.stroke();
   c.fillStyle=hsl(hue+24,92,74);c.beginPath();
   c.arc(Math.sin(a)*s*0.85,-s*(0.85-Math.abs(b-3)*0.10),s*0.13,0,7);c.fill();}
 c.restore();}
function rockSil(c,x,y,w,h,hue,alpha){
 c.fillStyle=hsl(hue,55,13,alpha);c.beginPath();c.moveTo(x-w/2,y);
 c.lineTo(x-w*0.30,y-h*0.72);c.lineTo(x-w*0.08,y-h);c.lineTo(x+w*0.22,y-h*0.80);
 c.lineTo(x+w*0.44,y-h*0.38);c.lineTo(x+w/2,y);c.closePath();c.fill();
 c.strokeStyle=hsl(hue,80,72,alpha*0.35);c.lineWidth=2;c.beginPath();
 c.moveTo(x-w*0.30,y-h*0.72);c.lineTo(x-w*0.08,y-h);c.lineTo(x+w*0.22,y-h*0.80);c.stroke();}
function spotProps(c,W,H,spot,t,horizon){
 var rnd=seeded(spot.hue*3+11),i;
 if(spot.id==='shallows'){
   for(i=0;i<14;i++)kelpStrand(c,rnd()*W,H-8,50+rnd()*90,t,132,0.75,4.5);
 }else if(spot.id==='kelp'){
   for(i=0;i<22;i++)kelpStrand(c,(i/21)*W+(rnd()-0.5)*36,H-4,190+rnd()*230,t,146,0.55+rnd()*0.35,6);
 }else if(spot.id==='wreck'){ // drowned counting-house: columns, arch, coin spill
   c.fillStyle='rgba(16,34,52,0.88)';
   [0.10,0.30,0.78,0.93].forEach(function(u){var x=W*u;
     c.fillRect(x,H-268,34,238);c.fillRect(x-9,H-282,52,16);c.fillRect(x-9,H-44,52,14);});
   c.beginPath();c.arc(W*0.54,H-252,150,Math.PI,0);c.lineWidth=26;
   c.strokeStyle='rgba(16,34,52,0.88)';c.stroke();
   c.fillStyle='rgba(255,205,110,0.85)';
   for(i=0;i<26;i++){c.beginPath();c.ellipse(W*0.40+rnd()*W*0.30,H-34-rnd()*22,7,3.4,0,0,7);c.fill();}
   for(i=0;i<10;i++)kelpStrand(c,rnd()*W,H-8,70+rnd()*120,t,168,0.6,4.5);
 }else if(spot.id==='reef'){
   for(i=0;i<12;i++)coralHead(c,rnd()*W,H-16-rnd()*26,34+rnd()*46,308+rnd()*36,0.9);
   for(i=0;i<10;i++)kelpStrand(c,rnd()*W,H-8,60+rnd()*110,t,150,0.6,4.5);
 }else if(spot.id==='trench'){
   rockSil(c,W*0.03,H,300,430,238,0.95);rockSil(c,W*0.99,H,330,470,238,0.95);
   rockSil(c,W*0.16,H,210,240,232,0.7);rockSil(c,W*0.86,H,220,260,232,0.7);
   for(i=0;i<8;i++)coralHead(c,W*0.24+rnd()*W*0.52,H-14,22+rnd()*26,272,0.8);
 }else if(spot.id==='abyss'){ // lantern ruins: stone lanterns with real glow
   [0.12,0.34,0.68,0.90].forEach(function(u,j){var x=W*u,base=H-24,hh=120+j%2*54;
     c.fillStyle='rgba(20,26,52,0.92)';c.fillRect(x-13,base-hh,26,hh);
     c.fillRect(x-26,base-hh-14,52,14);
     var lg=c.createRadialGradient(x,base-hh+26,2,x,base-hh+26,86);
     lg.addColorStop(0,'rgba(255,214,140,0.9)');lg.addColorStop(1,'rgba(255,190,100,0)');
     c.fillStyle=lg;c.beginPath();c.arc(x,base-hh+26,86,0,7);c.fill();
     c.fillStyle='#ffe3a6';rr(c,x-11,base-hh+14,22,24,4);c.fill();});
   for(i=0;i<12;i++)kelpStrand(c,rnd()*W,H-8,80+rnd()*150,t,196,0.55,4.5);
 }
}
function drawScene(c,W,H,spot,t,opts){
 opts=opts||{};var horizon=H*0.235;
 var sky=c.createLinearGradient(0,0,0,horizon*1.25);
 sky.addColorStop(0,'#2b2a5e');sky.addColorStop(0.42,'#7a4468');
 sky.addColorStop(0.72,'#d96f47');sky.addColorStop(1,'#ffb35c');
 c.fillStyle=sky;c.fillRect(0,0,W,horizon+2);
 var rnd=seeded(99),i;
 for(i=0;i<110;i++){var sx=rnd()*W,sy=rnd()*horizon*0.86;
   c.globalAlpha=(0.10+rnd()*0.45)*(1-sy/horizon*0.7);c.fillStyle='#eaf4ff';
   var ss=rnd()<0.12?2.6:1.5;c.fillRect(sx,sy,ss,ss);}
 c.globalAlpha=1;
 // dusk cloud bands
 for(i=0;i<5;i++){var cy=horizon*(0.30+i*0.15),cw=W*(0.34+rnd()*0.4),cx=rnd()*W;
   var cg=c.createLinearGradient(cx-cw/2,0,cx+cw/2,0);
   cg.addColorStop(0,'rgba(255,170,140,0)');cg.addColorStop(0.5,'rgba(255,170,140,'+(0.10+i*0.025)+')');
   cg.addColorStop(1,'rgba(255,170,140,0)');
   c.fillStyle=cg;c.beginPath();c.ellipse(cx,cy,cw/2,7+i*2.4,0,0,7);c.fill();}
 // low sun glow on the horizon: peach sunset, not another night-blue entry
 var sunX=W*0.46,sunG=c.createRadialGradient(sunX,horizon,4,sunX,horizon,300);
 sunG.addColorStop(0,'rgba(255,214,140,0.95)');sunG.addColorStop(0.18,'rgba(255,166,88,0.55)');
 sunG.addColorStop(1,'rgba(255,140,70,0)');
 c.fillStyle=sunG;c.beginPath();c.arc(sunX,horizon,300,Math.PI,0);c.fill();
 c.fillStyle='#ffe3ae';c.beginPath();c.arc(sunX,horizon,34,Math.PI,0);c.fill();
 // moon + halo
 var mx=W*0.86,my=horizon*0.44;
 var mg=c.createRadialGradient(mx,my,4,mx,my,110);
 mg.addColorStop(0,'rgba(255,242,205,0.95)');mg.addColorStop(0.24,'rgba(255,226,165,0.42)');
 mg.addColorStop(1,'rgba(255,226,165,0)');
 c.fillStyle=mg;c.beginPath();c.arc(mx,my,110,0,7);c.fill();
 c.fillStyle='#fff3d6';c.beginPath();c.arc(mx,my,27,0,7);c.fill();
 c.fillStyle='rgba(216,186,138,0.55)';
 [[-8,-6,5],[7,4,4],[2,11,3],[-12,7,3]].forEach(function(m){c.beginPath();c.arc(mx+m[0],my+m[1],m[2],0,7);c.fill();});
 // far mountains + headland + lighthouse
 c.fillStyle='rgba(24,48,76,0.85)';c.beginPath();c.moveTo(0,horizon);
 c.lineTo(W*0.14,horizon-34);c.lineTo(W*0.30,horizon-12);c.lineTo(W*0.44,horizon-40);
 c.lineTo(W*0.58,horizon-14);c.lineTo(W*0.70,horizon);c.closePath();c.fill();
 c.fillStyle='#10263e';c.beginPath();c.moveTo(W*0.60,horizon);
 c.quadraticCurveTo(W*0.78,horizon-56,W*0.98,horizon-16);c.lineTo(W,horizon);c.closePath();c.fill();
 var lx=W*0.802;
 c.fillStyle='#e8e2d4';c.beginPath();c.moveTo(lx,horizon-34);c.lineTo(lx+4,horizon-92);
 c.lineTo(lx+16,horizon-92);c.lineTo(lx+20,horizon-34);c.closePath();c.fill();
 c.fillStyle='#c94f3d';c.fillRect(lx+2.6,horizon-80,14.8,10);c.fillRect(lx+1.4,horizon-58,17.2,10);
 c.fillStyle='#26303c';c.fillRect(lx+2,horizon-100,16,9);
 var beamA=Math.sin(t*0.32)*0.42;
 c.save();c.translate(lx+10,horizon-95);c.rotate(beamA);
 var bg=c.createLinearGradient(0,0,-380,0);
 bg.addColorStop(0,'rgba(255,240,190,0.42)');bg.addColorStop(1,'rgba(255,240,190,0)');
 c.fillStyle=bg;c.beginPath();c.moveTo(0,0);c.lineTo(-380,-30);c.lineTo(-380,30);c.closePath();c.fill();c.restore();
 c.fillStyle='#ffe9a8';c.beginPath();c.arc(lx+10,horizon-95,5.5,0,7);c.fill();
 // harbor lights on the far shore
 var rndH=seeded(5);
 for(i=0;i<16;i++){c.fillStyle='rgba(255,205,130,'+(0.5+rndH()*0.5)+')';
   c.fillRect(W*0.615+rndH()*W*0.33,horizon-8-rndH()*20,2.6,2.6);}
 // distant harbor boats, lantern-lit silhouettes
 [[0.16,1],[0.47,0.75],[0.68,0.9]].forEach(function(bt){
   var bx=W*bt[0]+Math.sin(t*0.4+bt[0]*9)*4,bs=bt[1];
   c.fillStyle='rgba(10,24,42,0.9)';c.beginPath();
   c.moveTo(bx-26*bs,horizon-2);c.lineTo(bx+26*bs,horizon-2);
   c.lineTo(bx+16*bs,horizon+5*bs);c.lineTo(bx-16*bs,horizon+5*bs);c.closePath();c.fill();
   c.strokeStyle='rgba(10,24,42,0.9)';c.lineWidth=2*bs;c.beginPath();
   c.moveTo(bx,horizon-2);c.lineTo(bx,horizon-24*bs);c.stroke();
   var bl2=c.createRadialGradient(bx,horizon-26*bs,1,bx,horizon-26*bs,16*bs);
   bl2.addColorStop(0,'rgba(255,214,140,0.9)');bl2.addColorStop(1,'rgba(255,190,100,0)');
   c.fillStyle=bl2;c.beginPath();c.arc(bx,horizon-26*bs,16*bs,0,7);c.fill();});
 // water body
 var wat=c.createLinearGradient(0,horizon,0,H);
 wat.addColorStop(0,hsl(spot.hue,70,31));wat.addColorStop(0.30,hsl(spot.hue,76,20));
 wat.addColorStop(0.68,hsl(spot.hue+18,82,12));wat.addColorStop(1,hsl(spot.hue+34,86,6));
 c.fillStyle=wat;c.fillRect(0,horizon,W,H-horizon);
 var warm=c.createLinearGradient(0,horizon,0,horizon+110);
 warm.addColorStop(0,'rgba(255,150,80,0.30)');warm.addColorStop(1,'rgba(255,150,80,0)');
 c.fillStyle=warm;c.fillRect(0,horizon,W,110);
 // moon glitter path
 var rndG=seeded(21);
 for(i=0;i<70;i++){var gy=horizon+6+rndG()*(H-horizon-90);
   var spread=16+(gy-horizon)*0.16,gx=mx+(rndG()-0.5)*spread*2+Math.sin(t*1.8+i)*5;
   c.fillStyle='rgba(255,232,180,'+(0.34*(1-(gy-horizon)/(H-horizon))+0.05)+')';
   c.beginPath();c.ellipse(gx,gy,4+rndG()*13,1.5,0,0,7);c.fill();}
 // god rays, soft-edged
 c.save();c.globalCompositeOperation='lighter';
 for(i=0;i<6;i++){var rx=W*(0.10+i*0.17)+Math.sin(t*0.35+i*1.7)*16;
  var rg=c.createLinearGradient(rx,horizon,rx+150,H);
  rg.addColorStop(0,'rgba(165,232,255,0.085)');rg.addColorStop(1,'rgba(165,232,255,0)');
  c.fillStyle=rg;c.beginPath();c.moveTo(rx,horizon);c.lineTo(rx+62,horizon);
  c.lineTo(rx+190,H);c.lineTo(rx+44,H);c.closePath();c.fill();}
 c.restore();
 // caustic shimmer bands
 c.save();c.globalCompositeOperation='lighter';
 var rndC=seeded(spot.hue+3);
 for(i=0;i<34;i++){var cx2=rndC()*W,cy2=horizon+24+rndC()*(H-horizon-150);
   c.strokeStyle='rgba(170,240,255,'+(0.05+rndC()*0.07)+')';c.lineWidth=2;
   c.beginPath();c.ellipse(cx2+Math.sin(t*0.9+i)*7,cy2,26+rndC()*54,5+rndC()*6,0,0.15,Math.PI-0.15);c.stroke();}
 c.restore();
 // surface: layered waves + foam sparkle
 for(var wl=0;wl<3;wl++){
  c.strokeStyle=wl===0?'rgba(205,246,255,0.85)':wl===1?'rgba(255,196,130,0.42)':'rgba(150,225,255,0.30)';
  c.lineWidth=2.6-wl*0.6;c.beginPath();
  for(var wx=0;wx<=W;wx+=7){var wy=horizon+wl*8+Math.sin(wx*0.021+t*(2.1-wl*0.4)+wl*2)*3.1+
      Math.sin(wx*0.006-t*1.25)*2.1;
    if(wx===0)c.moveTo(wx,wy);else c.lineTo(wx,wy);}
  c.stroke();}
 var rndF=seeded(13);
 c.fillStyle='rgba(235,252,255,0.75)';
 for(i=0;i<46;i++){var fx2=rndF()*W;
   c.globalAlpha=0.25+rndF()*0.6;c.beginPath();
   c.ellipse(fx2,horizon+Math.sin(fx2*0.021+t*2.1)*3.1,2+rndF()*5,1.2,0,0,7);c.fill();}
 c.globalAlpha=1;
 // depth bands + labels
 var maxD=(opts&&opts.maxD)||spot.depth[1]+16;
 c.font='700 12px "Segoe UI",system-ui,sans-serif';c.textAlign='right';
 for(var d=10;d<=maxD;d+=10){var yy=horizon+(H-horizon-46)*(d/maxD);
  c.strokeStyle='rgba(160,220,255,0.09)';c.lineWidth=1;c.beginPath();c.moveTo(0,yy);c.lineTo(W,yy);c.stroke();
  if(!opts.hideDepth){c.fillStyle='rgba(195,238,255,0.6)';c.fillText(d+'m',W-10,yy-7);}}
 // midground rocks, then spot props
 rockSil(c,W*0.045,H,240,150,spot.hue,0.55);
 rockSil(c,W*0.965,H,260,175,spot.hue,0.55);
 spotProps(c,W,H,spot,t,horizon);
 // seabed
 var rnd2=seeded(spot.hue);
 var sg=c.createLinearGradient(0,H-90,0,H);
 sg.addColorStop(0,hsl(spot.hue+24,52,17));sg.addColorStop(1,hsl(spot.hue+30,60,8));
 c.fillStyle=sg;c.beginPath();c.moveTo(0,H);
 for(var bx=0;bx<=W;bx+=34)c.lineTo(bx,H-24-Math.abs(Math.sin(bx*0.010+spot.hue))*40-rnd2()*12);
 c.lineTo(W,H);c.closePath();c.fill();
 for(i=0;i<40;i++){var px=rnd2()*W,py=H-14-rnd2()*38;
   c.fillStyle=hsl(spot.hue+40,40,26+rnd2()*18,0.8);c.beginPath();
   c.ellipse(px,py,3+rnd2()*7,2+rnd2()*3,rnd2(),0,7);c.fill();}
 for(i=0;i<6;i++){var stx=rnd2()*W,sty=H-20-rnd2()*22; // starfish
   c.fillStyle='hsla(28,88%,62%,0.9)';c.save();c.translate(stx,sty);c.rotate(rnd2()*3);
   c.beginPath();for(var sa=0;sa<10;sa++){var srad=sa%2?4:10,sang=sa*Math.PI/5;
     c.lineTo(Math.cos(sang)*srad,Math.sin(sang)*srad);}c.closePath();c.fill();c.restore();}
 // foreground kelp + coral (darker, larger = depth)
 for(i=0;i<7;i++)kelpStrand(c,rnd2()*W,H+6,80+rnd2()*140,t,152,0.82,6.5);
 for(i=0;i<6;i++)coralHead(c,rnd2()*W,H-6-rnd2()*14,26+rnd2()*28,322+rnd2()*24,0.88);
 // ambient fish + a small school
 for(i=0;i<5;i++){var sp=L.SPECIES[[0,1,5,8,13][i]];
  var afx=((t*(13+i*5)+i*270)%(W+340))-170,
      afy=horizon+76+((i*97)%Math.max(60,H-horizon-210));
  drawFish(c,sp,afx,afy,52+i*9,1,t+i,{shadow:true,struggle:0.5});}
 var schoolX=((t*26)%(W+420))-210,schoolY=horizon+120+Math.sin(t*0.7)*22;
 for(i=0;i<9;i++)drawFish(c,L.SPECIES[2],schoolX+(i%3)*44-Math.floor(i/3)*30,
   schoolY+Math.floor(i/3)*26+(i%3)*7,30,1,t+i*0.4,{shadow:true,struggle:0.8});
 // bubbles + plankton
 var rnd3=seeded(7);
 for(i=0;i<44;i++){var bxx=rnd3()*W,spd=12+rnd3()*24;
  var byy=horizon+((H-horizon)-((t*spd+rnd3()*(H-horizon))%(H-horizon)));
  c.strokeStyle='rgba(205,248,255,0.42)';c.lineWidth=1;c.beginPath();
  c.arc(bxx+Math.sin(t*2+i)*4,byy,1.4+rnd3()*3,0,7);c.stroke();
  c.fillStyle='rgba(255,255,255,0.5)';c.beginPath();
  c.arc(bxx+Math.sin(t*2+i)*4-1,byy-1,0.8,0,7);c.fill();}
 for(i=0;i<36;i++){c.fillStyle='rgba(190,240,255,'+(0.12+rnd3()*0.3)+')';
  c.beginPath();c.arc(rnd3()*W,horizon+rnd3()*(H-horizon-60),1.3,0,7);c.fill();}
 // vignette
 var vg=c.createRadialGradient(W/2,H*0.46,H*0.42,W/2,H*0.52,H*0.95);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(1,6,14,0.42)');
 c.fillStyle=vg;c.fillRect(0,0,W,H);
 return {horizon:horizon,maxD:maxD};
}
function depthY(scene,H,depth){return scene.horizon+(H-scene.horizon-46)*(depth/scene.maxD);}

// ---- boat + angler: the ledger keeper, rod bends with tension ----
function drawBoat(c,x,y,t,tension,casting,rodHue){
 var bob=Math.sin(t*1.55)*3,roll=Math.sin(t*1.25)*0.014;
 // reflection + lantern pool on the water
 c.save();c.translate(x,y+bob+52);
 var rp=c.createRadialGradient(0,0,6,0,0,190);
 rp.addColorStop(0,'rgba(255,196,110,0.34)');rp.addColorStop(1,'rgba(255,196,110,0)');
 c.fillStyle=rp;c.beginPath();c.ellipse(0,0,190,26,0,0,7);c.fill();
 c.fillStyle='rgba(10,26,44,0.45)';c.beginPath();c.ellipse(0,4,128,15,0,0,7);c.fill();
 c.strokeStyle='rgba(210,246,255,0.4)';c.lineWidth=2;
 for(var wi=0;wi<3;wi++){c.beginPath();
   c.ellipse(0,6+wi*7,120+wi*26+Math.sin(t*2.2+wi)*7,10+wi*5,0,0.15,Math.PI-0.15);c.stroke();}
 c.restore();
 c.save();c.translate(x,y+bob);c.scale(1.10,1.10);c.rotate(roll);
 // hull with planks, rim, bow lantern post
 var hg=c.createLinearGradient(0,-14,0,46);
 hg.addColorStop(0,'#9a5a30');hg.addColorStop(0.55,'#6e3c1c');hg.addColorStop(1,'#3c2010');
 c.fillStyle=hg;c.beginPath();
 c.moveTo(-102,-8);c.lineTo(112,-8);c.quadraticCurveTo(102,26,58,42);
 c.lineTo(-56,42);c.quadraticCurveTo(-94,28,-102,-8);c.closePath();c.fill();
 c.strokeStyle='#2a1608';c.lineWidth=2.6;c.stroke();
 c.save();c.beginPath();c.moveTo(-102,-8);c.lineTo(112,-8);
 c.quadraticCurveTo(102,26,58,42);c.lineTo(-56,42);c.quadraticCurveTo(-94,28,-102,-8);
 c.closePath();c.clip();
 for(var p=0;p<4;p++){c.strokeStyle='rgba(42,22,8,0.55)';c.lineWidth=1.6;c.beginPath();
   c.moveTo(-100,4+p*11);c.quadraticCurveTo(4,13+p*11,104,2+p*11);c.stroke();
   c.strokeStyle='rgba(255,205,150,0.20)';c.beginPath();
   c.moveTo(-100,6+p*11);c.quadraticCurveTo(4,15+p*11,104,4+p*11);c.stroke();}
 var sheen=c.createLinearGradient(-102,0,112,0);
 sheen.addColorStop(0,'rgba(255,190,110,0.20)');sheen.addColorStop(0.4,'rgba(255,190,110,0)');
 sheen.addColorStop(1,'rgba(120,200,255,0.14)');
 c.fillStyle=sheen;c.fillRect(-102,-8,214,52);c.restore();
 c.fillStyle='#d29a58';rr(c,-104,-17,218,11,5);c.fill();
 c.strokeStyle='#6e451c';c.lineWidth=1.8;rr(c,-104,-17,218,11,5);c.stroke();
 c.fillStyle='#7c4a22';c.fillRect(-104,-17,10,30); // stern post
 // lantern post + glowing lantern
 c.strokeStyle='#3a2410';c.lineWidth=4.5;c.lineCap='round';c.beginPath();
 c.moveTo(-84,-14);c.lineTo(-84,-70);c.quadraticCurveTo(-84,-80,-72,-80);c.stroke();
 var lg=c.createRadialGradient(-68,-66,2,-68,-66,74);
 lg.addColorStop(0,'rgba(255,214,130,0.95)');lg.addColorStop(0.4,'rgba(255,190,100,0.34)');
 lg.addColorStop(1,'rgba(255,180,80,0)');
 c.fillStyle=lg;c.beginPath();c.arc(-68,-66,74,0,7);c.fill();
 c.fillStyle='#5a3a16';rr(c,-78,-84,20,7,3);c.fill();
 var lamp=c.createLinearGradient(0,-78,0,-52);
 lamp.addColorStop(0,'#fff0bd');lamp.addColorStop(1,'#ffb84e');
 c.fillStyle=lamp;rr(c,-77,-78,18,26,5);c.fill();
 c.strokeStyle='#5a3a16';c.lineWidth=2;rr(c,-77,-78,18,26,5);c.stroke();
 c.beginPath();c.moveTo(-68,-78);c.lineTo(-68,-52);c.stroke();
 c.fillStyle='#fff7dc';c.beginPath();c.ellipse(-68,-64,4,7,0,0,7);c.fill();
 // crate, barrel, coiled rope, open ledger book with ruled lines + stamp
 c.fillStyle='#a8743c';c.fillRect(-62,-40,38,26);
 c.strokeStyle='#5f3c18';c.lineWidth=2;c.strokeRect(-62,-40,38,26);
 c.beginPath();c.moveTo(-62,-40);c.lineTo(-24,-14);c.moveTo(-24,-40);c.lineTo(-62,-14);c.stroke();
 c.fillStyle='#8a5a2e';c.beginPath();c.ellipse(-8,-24,13,17,0,0,7);c.fill();
 c.strokeStyle='#54340f';c.beginPath();c.ellipse(-8,-24,13,17,0,0,7);c.stroke();
 c.beginPath();c.moveTo(-21,-32);c.lineTo(5,-32);c.moveTo(-21,-16);c.lineTo(5,-16);c.stroke();
 c.strokeStyle='#c9a86a';c.lineWidth=3;
 for(var ri=0;ri<3;ri++){c.beginPath();c.ellipse(66,-12,15-ri*4,5-ri,0,0,7);c.stroke();}
 c.save();c.translate(-44,-46);c.rotate(-0.10);
 c.fillStyle='#f3e6c8';rr(c,-24,-13,48,26,3);c.fill();
 c.strokeStyle='#8a6a3a';c.lineWidth=1.6;rr(c,-24,-13,48,26,3);c.stroke();
 c.beginPath();c.moveTo(0,-13);c.lineTo(0,13);c.stroke();
 c.strokeStyle='rgba(90,110,150,0.75)';c.lineWidth=1.1;
 for(var li=0;li<4;li++){c.beginPath();c.moveTo(-20,-8+li*5.4);c.lineTo(-4,-8+li*5.4);
   c.moveTo(4,-8+li*5.4);c.lineTo(20,-8+li*5.4);c.stroke();}
 c.strokeStyle='rgba(196,60,48,0.9)';c.lineWidth=1.8;c.beginPath();
 c.arc(13,5,6.5,0,7);c.stroke();c.restore();
 // angler: boots, coat with shading, beard, hat, flowing scarf, two arms
 var lean=(tension||0)/100*0.15;
 c.save();c.translate(30,-14);c.rotate(lean);
 c.fillStyle='#2c2c34';rr(c,-11,-4,10,8,3);c.fill();rr(c,4,-4,10,8,3);c.fill(); // boots
 var coat=c.createLinearGradient(-16,0,20,0);
 coat.addColorStop(0,'#173f4e');coat.addColorStop(0.55,'#22657a');coat.addColorStop(1,'#12303e');
 c.fillStyle=coat;c.beginPath();
 c.moveTo(-14,0);c.quadraticCurveTo(-18,-34,-10,-56);
 c.quadraticCurveTo(0,-63,12,-57);c.quadraticCurveTo(20,-32,16,0);
 c.quadraticCurveTo(1,5,-14,0);c.closePath();c.fill();
 c.strokeStyle='rgba(6,24,34,0.7)';c.lineWidth=1.8;c.stroke();
 c.fillStyle='#c94f3d';c.fillRect(-13,-26,28,6); // belt
 c.fillStyle='#ffd98a';c.fillRect(-2,-26,7,6);
 c.strokeStyle='rgba(255,220,170,0.35)';c.lineWidth=2;c.beginPath();
 c.moveTo(-11,-52);c.quadraticCurveTo(-15,-28,-12,-4);c.stroke();
 // head in profile: face, nose, beard, eye
 c.fillStyle='#eab48c';c.beginPath();c.arc(4,-72,13,0,7);c.fill();
 c.beginPath();c.moveTo(15,-74);c.lineTo(21,-69);c.lineTo(14,-66);c.closePath();c.fill();
 c.fillStyle='#e8e2d4';c.beginPath();
 c.moveTo(8,-64);c.quadraticCurveTo(19,-60,15,-46);c.quadraticCurveTo(8,-52,4,-58);
 c.quadraticCurveTo(2,-63,8,-64);c.closePath();c.fill(); // beard
 c.fillStyle='#20303c';c.beginPath();c.arc(9,-74,1.9,0,7);c.fill();
 c.strokeStyle='#8a5a34';c.lineWidth=2;c.beginPath();c.arc(9,-77,4,Math.PI*1.1,Math.PI*1.8);c.stroke();
 c.fillStyle='#e8a13c';c.beginPath();c.ellipse(3,-83,23,6.5,0,0,7);c.fill(); // sou'wester brim
 var hat=c.createLinearGradient(0,-98,0,-82);
 hat.addColorStop(0,'#f6c453');hat.addColorStop(1,'#d98f26');
 c.fillStyle=hat;c.beginPath();c.arc(3,-84,13.5,Math.PI,0);c.closePath();c.fill();
 c.fillStyle='#c94f3d';c.fillRect(-11,-84,28,5);
 // scarf flowing behind
 c.fillStyle='#c94f3d';rr(c,-10,-62,26,9,4);c.fill();
 c.strokeStyle='#c94f3d';c.lineWidth=7;c.lineCap='round';c.beginPath();
 c.moveTo(-8,-56);
 c.quadraticCurveTo(-30,-50+Math.sin(t*3.1)*4,-42,-36+Math.sin(t*3.7)*5);c.stroke();
 c.strokeStyle='#e0664f';c.lineWidth=3;c.beginPath();
 c.moveTo(-8,-58);c.quadraticCurveTo(-28,-53+Math.sin(t*3.1)*4,-40,-39+Math.sin(t*3.7)*5);c.stroke();
 // arms reaching to the rod grip
 c.strokeStyle='#1d5468';c.lineWidth=10.5;c.lineCap='round';c.beginPath();
 c.moveTo(6,-50);c.quadraticCurveTo(28,-46,42,-36);c.stroke();
 c.strokeStyle='#17424f';c.lineWidth=9.5;c.beginPath();
 c.moveTo(2,-42);c.quadraticCurveTo(20,-34,34,-26);c.stroke();
 c.fillStyle='#eab48c';
 c.beginPath();c.arc(44,-35,6,0,7);c.fill();
 c.beginPath();c.arc(36,-25,5.4,0,7);c.fill();
 c.restore();
 // rod: tapered, guides, reel; bends toward the fish with tension
 var bend=(tension||0)/100;
 var tipX=182,tipY=-138+bend*82+(casting?Math.sin(t*9)*9:0);
 var gripX=66,gripY=-46;
 c.strokeStyle='#4a2c14';c.lineWidth=5.5;c.lineCap='round';c.beginPath();
 c.moveTo(gripX-14,gripY+9);c.lineTo(gripX+16,gripY-13);c.stroke(); // cork grip
 c.strokeStyle=rodHue==null?'#6e451c':'hsl('+rodHue+',70%,42%)';c.lineWidth=4.2;c.beginPath();
 c.moveTo(gripX,gripY);c.quadraticCurveTo(126,-126+bend*44,tipX,tipY);c.stroke();
 c.strokeStyle=rodHue==null?'rgba(255,238,205,0.8)':'hsla('+rodHue+',95%,78%,0.9)';c.lineWidth=1.4;c.beginPath();
 c.moveTo(gripX+3,gripY-4);c.quadraticCurveTo(128,-129+bend*44,tipX,tipY);c.stroke();
 c.strokeStyle='#d8dee8';c.lineWidth=1.6;
 [0.34,0.58,0.82].forEach(function(u){
   var qx=(1-u)*(1-u)*gripX+2*(1-u)*u*126+u*u*tipX;
   var qy=(1-u)*(1-u)*gripY+2*(1-u)*u*(-126+bend*44)+u*u*tipY;
   c.beginPath();c.arc(qx,qy+5,3.6,0,7);c.stroke();});
 // reel with spool + handle
 c.fillStyle='#c8a24e';c.beginPath();c.arc(74,-34,10,0,7);c.fill();
 c.fillStyle='#7c5c1e';c.beginPath();c.arc(74,-34,6,0,7);c.fill();
 c.fillStyle='#e8dcc0';c.beginPath();c.arc(74,-34,2.6,0,7);c.fill();
 c.strokeStyle='#8a8a9a';c.lineWidth=3;c.beginPath();
 c.moveTo(74,-34);c.lineTo(86,-24+Math.sin(t*(casting?14:2))*3);c.stroke();
 c.fillStyle='#3a3a44';c.beginPath();c.arc(88,-23+Math.sin(t*(casting?14:2))*3,4,0,7);c.fill();
 c.restore();
 return {x:x+tipX*1.10,y:y+bob+tipY*1.10};
}
function drawLine(c,tip,fx,fy,tension,t,opts){
 var sag=Math.max(0,44-(tension||0)*0.52);
 // the line hums in the sweet zone, shudders near the snap limit
 var vib=(opts&&opts.sweet)?Math.sin(t*30)*1.1:(tension>70?Math.sin(t*36)*1.6:0);
 var mx=(tip.x+fx)/2,my=Math.max(tip.y,fy)+sag*0.42+vib;
 c.strokeStyle='rgba(120,215,255,0.28)';c.lineWidth=6.5;c.lineCap='round';c.beginPath();
 c.moveTo(tip.x,tip.y);c.quadraticCurveTo(mx,my,fx,fy);c.stroke();
 c.strokeStyle='rgba(10,32,52,0.65)';c.lineWidth=4.6;c.beginPath();
 c.moveTo(tip.x,tip.y+1.6);c.quadraticCurveTo(mx,my+1.6,fx,fy+1.6);c.stroke();
 c.strokeStyle='rgba(248,254,255,0.98)';c.lineWidth=2.9;c.beginPath();
 c.moveTo(tip.x,tip.y);c.quadraticCurveTo(mx,my,fx,fy);c.stroke();
 if(tension>78){c.strokeStyle='rgba(255,92,66,'+(0.4+0.3*Math.sin(t*14))+')';c.lineWidth=3.6;
  c.beginPath();c.moveTo(tip.x,tip.y);c.quadraticCurveTo(mx,my,fx,fy);c.stroke();}
 if(opts&&opts.surgeSoon){ // energy running down the line before the surge
  c.strokeStyle='rgba(255,176,78,0.9)';c.lineWidth=3.4;c.setLineDash([16,20]);
  c.lineDashOffset=(opts.reduced?0:-t*160);
  c.beginPath();c.moveTo(tip.x,tip.y);c.quadraticCurveTo(mx,my,fx,fy);c.stroke();
  c.setLineDash([]);c.lineDashOffset=0;}
 // hook at the mouth: shank, bend, barb, glint
 c.strokeStyle='#eef6fc';c.lineWidth=3;c.lineCap='round';c.beginPath();
 c.moveTo(fx,fy-12);c.lineTo(fx,fy+2);
 c.arc(fx-6,fy+2,6,0,Math.PI*1.25);c.stroke();
 c.strokeStyle='#9fc6dd';c.lineWidth=2;c.beginPath();
 c.moveTo(fx-11,fy-3);c.lineTo(fx-7,fy+1);c.stroke();
 c.fillStyle='rgba(255,255,255,0.95)';c.beginPath();c.arc(fx+1,fy-9,1.8,0,7);c.fill();
}
root.TideRender={rr:rr,txt:txt,panel:panel,drawFish:drawFish,drawScene:drawScene,
 depthY:depthY,drawBoat:drawBoat,drawLine:drawLine,seeded:seeded,kelpStrand:kelpStrand,
 coralHead:coralHead};
})(window);

// TIDE LEDGER renderer: procedural canvas art, no external assets.
(function(root){'use strict';
var L=root.TideLogic;
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function txt(c,s,x,y,size,color,align,weight){c.fillStyle=color;c.font=(weight||800)+' '+size+'px "Segoe UI",system-ui,sans-serif';c.textAlign=align||'left';c.textBaseline='middle';c.fillText(s,x,y);}
function panel(c,x,y,w,h,fill,stroke){rr(c,x,y,w,h,14);c.fillStyle=fill||'rgba(6,24,38,0.82)';c.fill();c.strokeStyle=stroke||'rgba(140,220,255,0.35)';c.lineWidth=1.5;c.stroke();}
function seeded(n){var a=n*2654435761>>>0;return function(){a=a*1664525+1013904223>>>0;return a/4294967296;};}

// ---- fish: one parametric body, 8 silhouettes, rarity glow + pattern ----
function drawFish(c,sp,x,y,len,dir,t,opts){
 opts=opts||{};var h=len*(sp.shape==='flat'?0.62:sp.shape==='eel'||sp.shape==='leviathan'?0.30:sp.shape==='squid'?0.5:0.46);
 var wag=Math.sin(t*6+(opts.phase||0))*len*0.06*(opts.struggle||1);
 c.save();c.translate(x,y);c.scale(dir,1);
 if(sp.rarity>=3||opts.glow){var g=c.createRadialGradient(0,0,4,0,0,len*0.85);
  g.addColorStop(0,'hsla('+sp.hue+',95%,70%,0.5)');g.addColorStop(1,'hsla('+sp.hue+',95%,70%,0)');
  c.fillStyle=g;c.beginPath();c.arc(0,0,len*0.85,0,7);c.fill();}
 var body=c.createLinearGradient(0,-h/2,0,h/2);
 body.addColorStop(0,'hsl('+sp.hue+',78%,'+(opts.shadow?22:62)+'%)');
 body.addColorStop(0.55,'hsl('+sp.hue+',82%,'+(opts.shadow?16:46)+'%)');
 body.addColorStop(1,'hsl('+((sp.hue+40)%360)+',70%,'+(opts.shadow?12:30)+'%)');
 c.fillStyle=body;c.strokeStyle='hsla('+sp.hue+',90%,82%,0.85)';c.lineWidth=Math.max(1.5,len*0.012);
 c.beginPath();
 if(sp.shape==='eel'||sp.shape==='leviathan'){
   var pts=[];for(var i=0;i<=12;i++){var u=i/12;
     pts.push([len*0.5-len*u,Math.sin(t*4.2-u*5.6)*h*0.85*u*(opts.struggle||1),
       h*0.46*Math.sin(Math.PI*Math.min(1,0.12+u*0.95))*(1-u*0.55)]);}
   c.moveTo(pts[0][0]+len*0.04,pts[0][1]);
   for(var i2=0;i2<=12;i2++){var q=pts[i2];
     c.quadraticCurveTo(q[0]+len*0.045,q[1]-q[2],q[0],q[1]-q[2]*0.92);}
   for(var j=12;j>=0;j--){var q2=pts[j];
     c.quadraticCurveTo(q2[0]-len*0.045,q2[1]+q2[2],q2[0],q2[1]+q2[2]*0.92);}
   c.closePath();
 }else if(sp.shape==='flat'){
   c.moveTo(len*0.48,0);c.quadraticCurveTo(len*0.1,-h*0.85,-len*0.42,-h*0.15+wag);
   c.quadraticCurveTo(-len*0.55,0,-len*0.42,h*0.15+wag);c.quadraticCurveTo(len*0.1,h*0.85,len*0.48,0);c.closePath();
 }else if(sp.shape==='squid'){
   c.moveTo(len*0.5,0);c.quadraticCurveTo(len*0.15,-h*0.62,-len*0.18,-h*0.3);
   c.lineTo(-len*0.18,h*0.3);c.quadraticCurveTo(len*0.15,h*0.62,len*0.5,0);c.closePath();
 }else{ // slim / round / pike
   var nose=sp.shape==='pike'?len*0.58:len*0.5;
   c.moveTo(nose,0);c.quadraticCurveTo(len*0.18,-h*0.62,-len*0.3,-h*0.18+wag*0.4);
   c.quadraticCurveTo(-len*0.38,0,-len*0.3,h*0.18+wag*0.4);
   c.quadraticCurveTo(len*0.18,h*0.62,nose,0);c.closePath();
 }
 c.fill();c.stroke();
 // tail fin
 c.fillStyle='hsla('+sp.hue+',85%,58%,0.9)';c.beginPath();
 if(sp.shape==='squid'){for(var k=-2;k<=2;k++){c.moveTo(-len*0.16,k*h*0.12);
   c.quadraticCurveTo(-len*0.42,k*h*0.22+wag,-len*0.52,k*h*0.3+wag*1.4);
   c.quadraticCurveTo(-len*0.4,k*h*0.1,-len*0.16,k*h*0.16);} }
 else if(sp.shape==='flat'){c.moveTo(-len*0.42,0);c.quadraticCurveTo(-len*0.8,wag*1.6,-len*0.95,wag*2.2);
   c.lineWidth=Math.max(2,len*0.02);c.strokeStyle='hsla('+sp.hue+',85%,58%,0.9)';c.stroke();}
 else if(sp.shape!=='eel'&&sp.shape!=='leviathan'){c.moveTo(-len*0.3,0);c.lineTo(-len*0.58,-h*0.52+wag);c.lineTo(-len*0.48,wag*0.5);
   c.lineTo(-len*0.58,h*0.52+wag);c.closePath();c.fill();}
 // dorsal + side fin
 if(sp.shape!=='eel'&&sp.shape!=='leviathan'){
 c.fillStyle='hsla('+((sp.hue+50)%360)+',90%,64%,0.8)';c.beginPath();
 c.moveTo(len*0.05,-h*0.34);c.quadraticCurveTo(-len*0.08,-h*0.72,-len*0.26,-h*0.3);c.closePath();c.fill();
 c.beginPath();c.moveTo(len*0.1,h*0.08);
 c.quadraticCurveTo(-len*0.04,h*0.42+Math.sin(t*8)*h*0.06,-len*0.14,h*0.34);
 c.quadraticCurveTo(len*0.0,h*0.16,len*0.1,h*0.08);c.fill();}
 // pattern: stripes / spots by rarity
 c.save();c.clip();
 c.fillStyle='hsla('+((sp.hue+180)%360)+',90%,78%,'+(opts.shadow?0.08:0.35)+')';
 if(sp.rarity>=2){for(var s2=0;s2<4;s2++){c.save();c.translate(len*0.28-s2*len*0.17,0);c.rotate(0.35);
   c.fillRect(-len*0.035,-h*0.6,len*0.07,h*1.2);c.restore();}}
 else{var rnd=seeded(sp.id+7);for(var s3=0;s3<14;s3++){c.beginPath();
   c.arc((rnd()-0.5)*len*0.7,(rnd()-0.5)*h*0.7,len*0.02+rnd()*len*0.025,0,7);c.fill();}}
 // scale arcs + rim light
 c.strokeStyle='hsla('+sp.hue+',90%,86%,'+(opts.shadow?0.05:0.28)+')';c.lineWidth=1.4;
 for(var sc=0;sc<5;sc++)for(var sr2=0;sr2<3;sr2++){c.beginPath();
   c.arc(len*0.3-sc*len*0.15,-h*0.22+sr2*h*0.22,len*0.075,0.3,2.6);c.stroke();}
 c.strokeStyle='hsla('+sp.hue+',100%,90%,0.75)';c.lineWidth=Math.max(2,len*0.012);
 c.beginPath();c.moveTo(len*0.46,-h*0.1);c.quadraticCurveTo(len*0.1,-h*0.6,-len*0.3,-h*0.2);c.stroke();
 // belly light
 var bl=c.createLinearGradient(0,0,0,h/2);bl.addColorStop(0,'rgba(255,255,255,0)');bl.addColorStop(1,'rgba(255,255,230,0.35)');
 c.fillStyle=bl;c.fillRect(-len/2,0,len,h/2);c.restore();
 if(sp.shape==='pike'){c.fillStyle='hsl('+sp.hue+',70%,38%)';c.beginPath();
   c.moveTo(len*0.5,-h*0.07);c.lineTo(len*0.78,0);c.lineTo(len*0.5,h*0.07);c.closePath();c.fill();}
 // gill + eye + mouth
 c.strokeStyle='rgba(4,20,34,0.45)';c.lineWidth=Math.max(1.5,len*0.014);c.beginPath();
 c.arc(len*0.22,0,h*0.34,-1.1,1.1);c.stroke();
 var ex=len*0.34,ey=-h*0.13,er=Math.max(2,len*0.022);
 c.fillStyle='#fff';c.beginPath();c.arc(ex,ey,er*1.5,0,7);c.fill();
 c.fillStyle='#0a1622';c.beginPath();c.arc(ex+er*0.4,ey,er*0.85,0,7);c.fill();
 c.fillStyle='#fff';c.beginPath();c.arc(ex+er*0.7,ey-er*0.4,er*0.32,0,7);c.fill();
 c.strokeStyle='rgba(4,20,34,0.6)';c.beginPath();
 var open=opts.hooked?h*0.16:h*0.05;
 c.arc(len*0.46,open*0.4,Math.max(3,len*0.045),0.4,2.4);c.stroke();
 if(sp.shape==='leviathan'){ // crown of moonlight
   c.fillStyle='hsl(48,100%,72%)';c.beginPath();
   for(var ci=0;ci<5;ci++){var cx=len*0.34-ci*len*0.055;c.moveTo(cx,-h*0.16);c.lineTo(cx+len*0.022,-h*0.52);c.lineTo(cx+len*0.045,-h*0.16);}
   c.closePath();c.fill();}
 c.restore();
}

// ---- scene: sky, boat+angler, water column with parallax ----
function drawScene(c,W,H,spot,t,opts){
 opts=opts||{};var horizon=H*0.235;
 var sky=c.createLinearGradient(0,0,0,horizon*1.4);
 sky.addColorStop(0,'#0b1d3a');sky.addColorStop(0.6,'#274b73');sky.addColorStop(1,'#e8834f');
 c.fillStyle=sky;c.fillRect(0,0,W,horizon+2);
 // moon + stars
 var rnd=seeded(99);c.fillStyle='rgba(255,255,255,0.8)';
 for(var i=0;i<70;i++){var sx=rnd()*W,sy=rnd()*horizon*0.8;c.globalAlpha=0.25+rnd()*0.7;
   c.fillRect(sx,sy,2,2);}c.globalAlpha=1;
 var mg=c.createRadialGradient(W*0.86,horizon*0.42,4,W*0.86,horizon*0.42,90);
 mg.addColorStop(0,'rgba(255,240,200,0.95)');mg.addColorStop(0.25,'rgba(255,225,160,0.55)');mg.addColorStop(1,'rgba(255,225,160,0)');
 c.fillStyle=mg;c.beginPath();c.arc(W*0.86,horizon*0.42,90,0,7);c.fill();
 c.fillStyle='#fff3d6';c.beginPath();c.arc(W*0.86,horizon*0.42,26,0,7);c.fill();
 c.fillStyle='rgba(220,190,140,0.5)';c.beginPath();c.arc(W*0.855,horizon*0.40,5,0,7);c.arc(W*0.87,horizon*0.46,4,0,7);c.fill();
 // distant headland + lighthouse
 c.fillStyle='#12283f';c.beginPath();c.moveTo(W*0.62,horizon);
 c.quadraticCurveTo(W*0.78,horizon-52,W*0.97,horizon-18);c.lineTo(W,horizon);c.closePath();c.fill();
 c.fillStyle='#e8e2d4';c.fillRect(W*0.80,horizon-86,13,52);
 c.fillStyle='#c94f3d';c.fillRect(W*0.80,horizon-74,13,9);c.fillRect(W*0.80,horizon-54,13,9);
 var beamA=Math.sin(t*0.35)*0.5;
 c.save();c.translate(W*0.80+6,horizon-90);c.rotate(beamA);
 var bg=c.createLinearGradient(0,0,-340,0);bg.addColorStop(0,'rgba(255,240,190,0.5)');bg.addColorStop(1,'rgba(255,240,190,0)');
 c.fillStyle=bg;c.beginPath();c.moveTo(0,0);c.lineTo(-340,-26);c.lineTo(-340,26);c.closePath();c.fill();c.restore();
 c.fillStyle='#ffe9a8';c.beginPath();c.arc(W*0.80+6,horizon-90,5,0,7);c.fill();
 // water
 var wat=c.createLinearGradient(0,horizon,0,H);
 wat.addColorStop(0,'hsl('+spot.hue+',72%,30%)');wat.addColorStop(0.35,'hsl('+spot.hue+',78%,19%)');
 wat.addColorStop(1,'hsl('+((spot.hue+30)%360)+',85%,7%)');
 c.fillStyle=wat;c.fillRect(0,horizon,W,H-horizon);
 // god rays
 c.save();c.globalCompositeOperation='lighter';
 for(var rI=0;rI<5;rI++){var rx=W*(0.18+rI*0.19)+Math.sin(t*0.4+rI)*14;
  var rg=c.createLinearGradient(rx,horizon,rx+120,H);
  rg.addColorStop(0,'rgba(160,230,255,0.16)');rg.addColorStop(1,'rgba(160,230,255,0)');
  c.fillStyle=rg;c.beginPath();c.moveTo(rx,horizon);c.lineTo(rx+54,horizon);
  c.lineTo(rx+190,H);c.lineTo(rx+40,H);c.closePath();c.fill();}
 c.restore();
 // surface waves
 c.strokeStyle='rgba(190,240,255,0.75)';c.lineWidth=2.5;c.beginPath();
 for(var wx=0;wx<=W;wx+=8){var wy=horizon+Math.sin(wx*0.02+t*2.2)*3.2+Math.sin(wx*0.005-t*1.3)*2;
  if(wx===0)c.moveTo(wx,wy);else c.lineTo(wx,wy);}c.stroke();
 c.strokeStyle='rgba(255,190,120,0.5)';c.lineWidth=1.6;c.beginPath();
 for(var wx2=0;wx2<=W;wx2+=10){var wy2=horizon+7+Math.sin(wx2*0.016-t*1.8)*2.6;
  if(wx2===0)c.moveTo(wx2,wy2);else c.lineTo(wx2,wy2);}c.stroke();
 // depth bands + labels (right edge)
 var maxD=spot.depth[1]+16;
 c.font='700 12px "Segoe UI",system-ui,sans-serif';c.textAlign='right';
 for(var d=10;d<=maxD;d+=10){var yy=horizon+(H-horizon-46)*(d/maxD);
  c.strokeStyle='rgba(160,220,255,0.10)';c.lineWidth=1;c.beginPath();c.moveTo(0,yy);c.lineTo(W,yy);c.stroke();
  c.fillStyle='rgba(190,235,255,0.55)';c.fillText(d+'m',W-10,yy-7);}
 // seabed: rocks, kelp, coral (parallax silhouettes)
 var rnd2=seeded(spot.hue);
 c.fillStyle='hsl('+spot.hue+',60%,10%)';c.beginPath();c.moveTo(0,H);
 for(var bx=0;bx<=W;bx+=40)c.lineTo(bx,H-26-Math.abs(Math.sin(bx*0.011+spot.hue))*46-rnd2()*14);
 c.lineTo(W,H);c.closePath();c.fill();
 for(var kI=0;kI<26;kI++){var kx=rnd2()*W,kh=60+rnd2()*150,sway=Math.sin(t*1.1+kx)*10;
  c.strokeStyle='hsla('+(140+rnd2()*40)+',70%,'+(22+rnd2()*18)+'%,0.85)';
  c.lineWidth=5+rnd2()*5;c.lineCap='round';c.beginPath();c.moveTo(kx,H-18);
  c.quadraticCurveTo(kx+sway*0.4,H-18-kh*0.55,kx+sway,H-18-kh);c.stroke();
  c.fillStyle='hsla(150,75%,38%,0.8)';
  for(var lf=1;lf<=3;lf++){c.beginPath();c.ellipse(kx+sway*lf/3.4,H-18-kh*lf/3.4,13,5,0.6,0,7);c.fill();}}
 for(var cI=0;cI<16;cI++){var cx2=rnd2()*W,cy=H-30-rnd2()*36;
  c.fillStyle='hsla('+(300+rnd2()*50)+',85%,62%,0.9)';
  for(var br=0;br<5;br++){c.beginPath();c.ellipse(cx2+(br-2)*8,cy-Math.abs(br-2)*-7-8,5,13,(br-2)*0.4,0,7);c.fill();}}
 // ambient fish silhouettes
 for(var aI=0;aI<5;aI++){var sp=L.SPECIES[[0,1,5,8,13][aI]];
  var fx=((t*(14+aI*5)+aI*260)%(W+320))-160, fy=horizon+70+((aI*97)%Math.max(60,H-horizon-190));
  drawFish(c,sp,fx,fy,54+aI*9,1,t+aI,{shadow:true,struggle:0.5});}
 // bubbles + plankton sparkle
 var rnd3=seeded(7);
 for(var bI=0;bI<40;bI++){var bxx=rnd3()*W,byy=H-((t*(12+rnd3()*22)+rnd3()*H)%(H-horizon));
  c.strokeStyle='rgba(200,245,255,0.4)';c.lineWidth=1;c.beginPath();
  c.arc(bxx+Math.sin(t*2+bI)*4,horizon+byy%(H-horizon),1.5+rnd3()*3,0,7);c.stroke();}
 return {horizon:horizon,maxD:maxD};
}
function depthY(scene,H,depth){return scene.horizon+(H-scene.horizon-46)*(depth/scene.maxD);}

// boat + angler, rod bends with tension; returns rod tip
function drawBoat(c,x,y,t,tension,casting){
 var bob=Math.sin(t*1.6)*3;c.save();c.translate(x,y+bob);c.scale(1.22,1.22);c.rotate(Math.sin(t*1.3)*0.012);
 // hull
 var hg=c.createLinearGradient(0,-6,0,44);hg.addColorStop(0,'#8a4b2a');hg.addColorStop(1,'#4c2812');
 c.fillStyle=hg;c.beginPath();c.moveTo(-96,-4);c.lineTo(104,-4);c.quadraticCurveTo(88,34,44,42);
 c.lineTo(-52,42);c.quadraticCurveTo(-88,30,-96,-4);c.closePath();c.fill();
 c.strokeStyle='#2e1808';c.lineWidth=2.5;c.stroke();
 c.fillStyle='#c98a4b';c.fillRect(-96,-12,200,10);
 c.strokeStyle='rgba(60,32,12,0.55)';c.lineWidth=1.5;
 for(var p=0;p<3;p++){c.beginPath();c.moveTo(-88+p*4,8+p*11);c.quadraticCurveTo(0,16+p*11,92-p*6,6+p*11);c.stroke();}
 // lantern post + glow
 c.strokeStyle='#3a2410';c.lineWidth=4;c.beginPath();c.moveTo(-78,-10);c.lineTo(-78,-64);c.stroke();
 var lg=c.createRadialGradient(-78,-72,2,-78,-72,58);
 lg.addColorStop(0,'rgba(255,205,110,0.95)');lg.addColorStop(1,'rgba(255,180,80,0)');
 c.fillStyle=lg;c.beginPath();c.arc(-78,-72,58,0,7);c.fill();
 c.fillStyle='#ffd98a';rr(c,-86,-84,16,22,4);c.fill();c.strokeStyle='#5a3a16';c.lineWidth=2;c.stroke();
 // crate + barrels
 c.fillStyle='#a06a34';c.fillRect(-58,-34,34,24);c.strokeStyle='#5f3c18';c.strokeRect(-58,-34,34,24);
 c.beginPath();c.moveTo(-58,-34);c.lineTo(-24,-10);c.moveTo(-24,-34);c.lineTo(-58,-10);c.stroke();
 // angler: coat, hat, scarf, arms to rod
 var lean=(tension||0)/100*0.16;
 c.save();c.translate(28,-12);c.rotate(lean);
 c.fillStyle='#1d4e5e';c.beginPath();c.moveTo(-13,2);c.quadraticCurveTo(-16,-44,-6,-58);
 c.lineTo(12,-58);c.quadraticCurveTo(20,-30,15,2);c.closePath();c.fill(); // coat
 c.fillStyle='#e8b48c';c.beginPath();c.arc(3,-70,12.5,0,7);c.fill();      // face
 c.fillStyle='#f2c14e';c.beginPath();c.ellipse(3,-80,21,6,0,0,7);c.fill(); // hat brim
 c.beginPath();c.arc(3,-82,12,Math.PI,0);c.fill();                        // hat top
 c.fillStyle='#c94f3d';c.fillRect(-8,-60,24,8);                           // scarf
 c.strokeStyle='#c94f3d';c.lineWidth=6;c.lineCap='round';c.beginPath();
 c.moveTo(-6,-54);c.quadraticCurveTo(-24,-44+Math.sin(t*3)*3,-34,-30+Math.sin(t*3.4)*4);c.stroke();
 c.strokeStyle='#1d4e5e';c.lineWidth=10;c.beginPath();c.moveTo(8,-50);
 c.quadraticCurveTo(30,-44,44,-34);c.stroke();                           // front arm
 c.fillStyle='#e8b48c';c.beginPath();c.arc(46,-33,6,0,7);c.fill();
 c.restore();
 // rod: bends toward fish with tension
 var bend=(tension||0)/100, tipX=28+150, tipY=-12-128+bend*74+(casting?Math.sin(t*9)*8:0);
 c.strokeStyle='#5a3a1c';c.lineWidth=4.5;c.lineCap='round';c.beginPath();
 c.moveTo(62,-44);c.quadraticCurveTo(120,-120+bend*40,tipX,tipY);c.stroke();
 c.strokeStyle='rgba(255,240,210,0.75)';c.lineWidth=1.4;c.beginPath();
 c.moveTo(66,-48);c.quadraticCurveTo(122,-122+bend*40,tipX,tipY);c.stroke();
 c.fillStyle='#d8d8e2';c.beginPath();c.arc(72,-52,8,0,7);c.fill();
 c.fillStyle='#8a8a9a';c.beginPath();c.arc(72,-52,3.5,0,7);c.fill();
 c.restore();
 return {x:x+tipX*1.22,y:y+bob+tipY*1.22};
}
function drawLine(c,tip,fx,fy,tension,t){
 var sag=Math.max(0,46-(tension||0)*0.55);
 c.strokeStyle='rgba(240,250,255,0.92)';c.lineWidth=2;c.beginPath();c.moveTo(tip.x,tip.y);
 c.quadraticCurveTo((tip.x+fx)/2,Math.max(tip.y,fy)+sag*0.4,fx,fy);c.stroke();
 if(tension>78){c.strokeStyle='rgba(255,90,70,'+(0.35+0.3*Math.sin(t*14))+')';c.lineWidth=3.4;
  c.beginPath();c.moveTo(tip.x,tip.y);c.quadraticCurveTo((tip.x+fx)/2,Math.max(tip.y,fy)+sag*0.4,fx,fy);c.stroke();}
 // bobber at surface crossing
 c.fillStyle='#ff5a3c';c.beginPath();c.arc(fx,Math.min(fy,tip.y+150),0.1,0,7);c.fill();
}
root.TideRender={rr:rr,txt:txt,panel:panel,drawFish:drawFish,drawScene:drawScene,depthY:depthY,drawBoat:drawBoat,drawLine:drawLine,seeded:seeded};
})(window);

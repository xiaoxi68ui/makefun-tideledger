// Procedural WebAudio: layered harbor score + SFX. No audio files.
(function(root){'use strict';
var ctx=null,master=null,musicGain=null,sfxGain=null,muted=false,musicMuted=false,step=0,timer=null,tensionLevel=0;
function ensure(){if(ctx){if(ctx.state==='suspended')ctx.resume();return true;}try{ctx=new (window.AudioContext||window.webkitAudioContext)();
 master=ctx.createGain();master.gain.value=muted?0:0.9;master.connect(ctx.destination);
 musicGain=ctx.createGain();musicGain.gain.value=0.34;musicGain.connect(master);
 sfxGain=ctx.createGain();sfxGain.gain.value=0.8;sfxGain.connect(master);startScore();return true;}catch(e){return false;}}
function tone(f,t0,dur,type,vol,dest,slide){if(!ctx)return;var o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t0+dur);
 g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+0.015);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
 o.connect(g);g.connect(dest||sfxGain);o.start(t0);o.stop(t0+dur+0.05);}
function noise(t0,dur,vol,fc){if(!ctx)return;var n=ctx.sampleRate*dur,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
 for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);var s=ctx.createBufferSource();s.buffer=b;
 var f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=fc||900;f.Q.value=0.8;
 var g=ctx.createGain();g.gain.value=vol;s.connect(f);f.connect(g);g.connect(sfxGain);s.start(t0);}
var CHORDS=[[110,164.8,261.6,329.6],[87.3,130.8,220,261.6],[98,146.8,246.9,293.7],[82.4,123.5,196,246.9]];
var PENTA=[220,261.6,293.7,329.6,392,440,523.3];
function startScore(){if(timer||!ctx)return;timer=setInterval(function(){if(muted||musicMuted||!ctx)return;
 var t=ctx.currentTime+0.05,ch=CHORDS[Math.floor(step/8)%4];
 if(step%8===0)ch.forEach(function(f){tone(f,t,3.6,'triangle',0.05,musicGain);tone(f*2,t,3.6,'sine',0.012,musicGain);});
 if(step%2===0&&Math.random()<0.72)tone(PENTA[Math.floor(Math.random()*PENTA.length)],t,0.9,'sine',0.045,musicGain);
 if(step%16===12)tone(659.3,t,1.6,'sine',0.03,musicGain); // distant harbor bell
 if(tensionLevel>0.72&&step%2===0)tone(55,t,0.18,'sine',0.16,musicGain); // heartbeat when line strains
 step++;},460);}
var SFX={
 cast:function(){if(!ensure())return;var t=ctx.currentTime;noise(t,0.35,0.12,1400);tone(880,t,0.3,'sine',0.03,sfxGain,320);},
 splash:function(){if(!ensure())return;var t=ctx.currentTime;noise(t,0.4,0.2,700);noise(t+0.05,0.3,0.1,1800);},
 bite:function(){if(!ensure())return;var t=ctx.currentTime;tone(1174,t,0.12,'square',0.05);tone(1568,t+0.09,0.16,'square',0.05);},
 hook:function(){if(!ensure())return;var t=ctx.currentTime;tone(523,t,0.14,'triangle',0.12);tone(784,t+0.07,0.2,'triangle',0.12);noise(t,0.25,0.16,900);},
 reel:function(){if(!ensure())return;var t=ctx.currentTime;tone(1100+tensionLevel*900+Math.random()*200,t,0.03,'square',0.018);},
 tick:function(){if(!ensure())return;var t=ctx.currentTime;tone(1568,t,0.07,'square',0.045);tone(1568,t+0.16,0.07,'square',0.045);},
 sweet:function(){if(!ensure())return;var t=ctx.currentTime;tone(1046,t,0.16,'sine',0.05);tone(1318,t+0.07,0.2,'sine',0.04);},
 surge:function(){if(!ensure())return;var t=ctx.currentTime;tone(98,t,0.5,'sawtooth',0.07,sfxGain,65);noise(t,0.45,0.1,420);},
 margin:function(n){if(!ensure())return;var t=ctx.currentTime;noise(t,0.08,0.16,2400);tone(880*Math.pow(1.059,(n||1)*2),t+0.03,0.22,'triangle',0.1);tone(1320*Math.pow(1.059,(n||1)*2),t+0.1,0.3,'sine',0.07);},
 combo:function(n){if(!ensure())return;var t=ctx.currentTime;tone(660*Math.pow(1.059,Math.min(n,12)),t,0.16,'triangle',0.07);},
 snap:function(){if(!ensure())return;var t=ctx.currentTime;noise(t,0.12,0.3,2600);tone(180,t,0.5,'sawtooth',0.1,sfxGain,50);},
 escape:function(){if(!ensure())return;var t=ctx.currentTime;tone(392,t,0.4,'sine',0.09,sfxGain,196);noise(t,0.35,0.12,600);},
 caught:function(rarity){if(!ensure())return;var t=ctx.currentTime,base=523*Math.pow(1.059,(rarity||0)*2);
   [0,4,7,12].forEach(function(s,i){tone(base*Math.pow(2,s/12),t+i*0.11,0.5,'triangle',0.11);});
   noise(t,0.5,0.14,800);if(rarity>=3)[16,19,24].forEach(function(s,i){tone(base*Math.pow(2,s/12),t+0.45+i*0.12,0.7,'sine',0.08);});},
 coin:function(){if(!ensure())return;var t=ctx.currentTime;tone(1568,t,0.09,'square',0.05);tone(2093,t+0.07,0.22,'square',0.05);},
 buy:function(){if(!ensure())return;var t=ctx.currentTime;tone(784,t,0.12,'triangle',0.1);tone(1046,t+0.08,0.2,'triangle',0.1);},
 deny:function(){if(!ensure())return;var t=ctx.currentTime;tone(196,t,0.18,'square',0.06);},
 click:function(){if(!ensure())return;tone(900,ctx.currentTime,0.05,'sine',0.04);},
 win:function(){if(!ensure())return;var t=ctx.currentTime;[523,659,784,1046,784,1046,1318].forEach(function(f,i){tone(f,t+i*0.16,0.8,'triangle',0.12);});}
};
root.TideAudio={ensure:ensure,sfx:SFX,
 setTension:function(v){tensionLevel=v;},
 toggleMute:function(){muted=!muted;if(master)master.gain.value=muted?0:0.9;return muted;},
 toggleMusic:function(){musicMuted=!musicMuted;return musicMuted;},
 isMuted:function(){return muted;}};
})(window);

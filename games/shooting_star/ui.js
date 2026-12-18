/* ==================== SHOOTING STAR: screens, drawing, sound ==================== */
var SS=(function(){
'use strict';
var C=SSCore,KEY='ss_v1',ST,STEP=1/60;
var COLORS=C.COLORS;

/* ---------- saved data ---------- */
function load(){
  var raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}
  var r=C.migrate(raw);
  if(r.recovered&&raw){try{localStorage.setItem(KEY+'_unreadable',raw.slice(0,200000))}catch(e){}}
  ST=r.state;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}}
load();

/* ---------- words ---------- */
var TX={
  play:['Play','खेलो'],endless:['Endless','अनंत'],daily:['Today','आज की चुनौती'],ships:['Ships','रॉकेट'],ach:['Trophies','ट्रॉफ़ी'],parents:['Parents','माता-पिता'],
  pick:['Who is playing today?','आज कौन खेल रहा है?'],resume:['Play','खेलो'],restart:['Start again','फिर से'],map:['Levels','लेवल'],home:['Home','होम'],
  next:['Next','अगला'],replay:['Again','फिर से'],finish:['Finish','खत्म'],help:['Make it easier','आसान करो'],skip:['Skip','आगे बढ़ो'],
  wonderful:['Wonderful!','शानदार!'],greatTry:['Great try!','अच्छी कोशिश!'],newBest:['New best!','नया रिकॉर्ड!'],use:['Fly it','चुनो'],using:['Flying','उड़ रहा है'],
  unlock:['Unlock','खोलो'],relaxed:['Relaxed','आराम से'],challenge:['Challenge','चुनौती'],best:['Best','सबसे अच्छा'],ok:['OK','ठीक है'],
  breakTitle:['Time for a break!','आराम का समय!'],breakText:['Your stars are saved. See you next time!','तुम्हारे तारे सुरक्षित हैं। फिर मिलेंगे!'],
  dailyDone:['Done today!','आज पूरा!'],paused:['Paused','रुका हुआ'],ask:['Ask a grown-up to change this','बदलने के लिए किसी बड़े से पूछो'],
  coinsWon:['coins','सिक्के'],levelWord:['Level','लेवल'],thanks:['Thank you, friend!','धन्यवाद दोस्त!'],ready:['Ready?','तैयार?']
};
function hi(){return ST.prefs.lang==='hi'}
function T(k){var v=TX[k];return v?(hi()?v[1]:v[0]):k}
function L2(line){return hi()?line.hi:line.en}
function applyLang(){var n=document.querySelectorAll('[data-t]'),i;for(i=0;i<n.length;i++)n[i].textContent=T(n[i].getAttribute('data-t'))}

/* ---------- voice, sound, haptics ---------- */
var hiVoiceWeb=null;
function webHindi(){if(hiVoiceWeb!==null)return hiVoiceWeb;try{var v=speechSynthesis.getVoices();hiVoiceWeb=v.some(function(x){return /^hi/i.test(x.lang)})}catch(e){hiVoiceWeb=false}return hiVoiceWeb}
function speak(line,kidV){
  if(!soundOn||!RC.settings.narration||!ST.prefs.voice||!line)return;
  $('ssLive').textContent=L2(line);
  try{
    if(hi()&&line.hi){
      if(typeof RCVoiceUI==='object'&&RCVoiceUI.play(line.hi,function(){hindiTts(line)}))return;
      if(hindiTts(line))return;
    }
    if(kidV)kid(line.en);else say(line.en);
  }catch(e){}
}
/* the phone's Hindi voice; false when the browser has none */
function hindiTts(line){
  if(window.Android&&Android.speakLang){Android.speakLang(line.hi,'hi-IN',line.en);return true}
  if(window.speechSynthesis&&webHindi()){speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(line.hi);u.lang='hi-IN';u.rate=.9;u.pitch=1.2;u.volume=RC.voiceVolume();speechSynthesis.speak(u);return true}
  return false;
}
function hush(){if(typeof RCVoiceUI==='object')RCVoiceUI.stop();try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}try{if(window.Android&&Android.stopSpeech)Android.stopSpeech()}catch(e){}}
function fx(f,t,d,v){if(ST.prefs.effects)tone(f,t,d,v)}
function buzzSoft(){if(!ST.prefs.effects)return;var a=ac();if(!a)return;try{var n=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.setValueAtTime(330,n);o.frequency.exponentialRampToValueAtTime(220,n+.18);g.gain.setValueAtTime(.12,n);g.gain.exponentialRampToValueAtTime(.001,n+.2);o.connect(g);g.connect(RC.audio.out(a));o.start(n);o.stop(n+.22)}catch(e){}}
function popSnd(){if(!ST.prefs.effects||!soundOn)return;bloop()}
function chime(){fx(784,0,.12,.18);fx(988,.08,.12,.18);fx(1175,.16,.18,.18)}
function hap(k){if(ST.prefs.haptics)vib(k)}
var music={t:null,i:0};
var TUNE=[523,659,784,659,587,698,880,698,523,659,784,1047,988,784,659,587];
function musicOn(){
  if(music.t||!ST.prefs.music||!soundOn)return;
  music.t=setInterval(function(){
    var a=ac();if(!a||!ST.prefs.music||!soundOn)return;
    try{var n=a.currentTime,o=a.createOscillator(),g=a.createGain(),f=TUNE[music.i++%TUNE.length];
      o.type='sine';o.frequency.setValueAtTime(f/2,n);g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(.035,n+.05);g.gain.exponentialRampToValueAtTime(.0001,n+.5);
      o.connect(g);g.connect(RC.audio.out(a));o.start(n);o.stop(n+.55)}catch(e){}
  },520);
}
function musicOff(){if(music.t){clearInterval(music.t);music.t=null}}

/* ---------- screen time (shared by Shooting Star and Colour Sort) ---------- */
var lastTouch=0;
document.addEventListener(window.PointerEvent?'pointerdown':'touchstart',function(){lastTouch=Date.now()},true);
function today(){return C.dateKey(new Date())}
function overLimit(){return C.timeLeft(ST,today())<=0}
var tSave=0;
function accrue(sec){C.addTime(ST,today(),sec);tSave+=sec;if(tSave>=10){tSave=0;save()}if(overLimit())showBreak()}
setInterval(function(){if(scr==='sort'&&!document.hidden&&Date.now()-lastTouch<60000&&$('ssBreak').className.indexOf('hidden')>=0)accrue(1)},1000);
function showBreak(){
  if(scr==='ssPlay'&&G.g){pauseGame(true)}
  save();musicOff();
  var b=$('ssBreak');if(b.className.indexOf('hidden')<0)return;
  b.innerHTML='<div class="ssBox"><div style="font-size:16vmin">🌙</div><h2>'+T('breakTitle')+'</h2><p>'+T('breakText')+'</p>'+
    '<div class="ssRow"><button class="ssBtn go" id="ssBrOk">🏠 '+T('ok')+'</button><button class="ssBtn grey" id="ssBrPar">👪 '+T('parents')+'</button></div></div>';
  b.className='ssOver';
  speak(C.LINES.breakT);hap('ok');
  $('ssBrOk').onclick=function(){b.className='ssOver hidden';stopLoop();G.g=null;show('games')};
  $('ssBrPar').onclick=function(){b.className='ssOver hidden';stopLoop();G.g=null;openParent('break')};
}

/* ---------- drawing ---------- */
var cv=null,cx=null,dpr=1,W=0,H=0,S=0,bgCache=null,parts=[],tw=0;
function sizeCanvas(){
  cv=$('ssCv');var w=cv.clientWidth||window.innerWidth,h=cv.clientHeight||window.innerHeight;
  dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cx=cv.getContext('2d');cx.setTransform(dpr,0,0,dpr,0,0);
  W=w;H=h;S=Math.min(W,H);bgCache=null;
}
function worldOf(L){return C.WORLDS[(L.worldId||1)-1]}
function makeBg(w){
  var c=document.createElement('canvas');c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);
  var x=c.getContext('2d'),g,i,r=C.rng(w.id*99);x.setTransform(dpr,0,0,dpr,0,0);
  g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,w.bg[0]);g.addColorStop(1,w.bg[1]);x.fillStyle=g;x.fillRect(0,0,W,H);
  for(i=0;i<90;i++){x.globalAlpha=.3+r()*.7;x.fillStyle='#fff';x.beginPath();x.arc(r()*W,r()*H,.6+r()*1.6,0,7);x.fill()}
  x.globalAlpha=.9;
  // two smiling planets
  planet(x,W*.9,H*.82,S*.2,w.planet);planet(x,W*.07,H*.3,S*.08,'rgba(255,255,255,.7)');
  x.globalAlpha=1;return c;
}
function planet(x,px,py,pr,col){
  x.save();x.fillStyle=col;x.beginPath();x.arc(px,py,pr,0,7);x.fill();
  x.globalAlpha=.25;x.fillStyle='#000';x.beginPath();x.arc(px+pr*.25,py+pr*.25,pr*.9,0,7);x.fill();
  x.globalAlpha=.5;x.strokeStyle='#fff';x.lineWidth=pr*.08;x.beginPath();x.ellipse(px,py,pr*1.5,pr*.35,-.3,0,7);x.stroke();x.restore();
}
function starPath(x,y,r,ri,n){n=n||5;cx.beginPath();for(var i=0;i<n*2;i++){var a=-Math.PI/2+i*Math.PI/n,rr=i%2?ri:r;cx[i?'lineTo':'moveTo'](x+Math.cos(a)*rr,y+Math.sin(a)*rr)}cx.closePath()}
function shapePath(sh,x,y,r){
  cx.beginPath();
  if(sh==='circle'){cx.arc(x,y,r,0,7)}
  else if(sh==='square'){var k=r*.86;roundRect(x-k,y-k,2*k,2*k,r*.25)}
  else if(sh==='tri'){cx.moveTo(x,y-r);cx.lineTo(x+r*.95,y+r*.72);cx.lineTo(x-r*.95,y+r*.72);cx.closePath()}
  else if(sh==='diamond'){cx.moveTo(x,y-r);cx.lineTo(x+r*.8,y);cx.lineTo(x,y+r);cx.lineTo(x-r*.8,y);cx.closePath()}
  else if(sh==='heart'){cx.moveTo(x,y+r*.85);cx.bezierCurveTo(x-r*1.3,y-r*.1,x-r*.6,y-r*1.1,x,y-r*.4);cx.bezierCurveTo(x+r*.6,y-r*1.1,x+r*1.3,y-r*.1,x,y+r*.85);cx.closePath()}
  else if(sh==='star'){starPath(x,y,r,r*.5)}
  else if(sh==='moon'){cx.arc(x,y,r,.6,Math.PI*2-.6,false);cx.arc(x+r*.55,y,r*.75,Math.PI*2-1.1,1.1,true);cx.closePath()}
}
function roundRect(x,y,w,h,r){cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function face(x,y,r,sleepy){
  cx.save();cx.fillStyle='#3a2a20';cx.strokeStyle='#3a2a20';cx.lineWidth=Math.max(1.5,r*.09);cx.lineCap='round';
  if(sleepy){cx.beginPath();cx.arc(x-r*.3,y-r*.05,r*.13,0.1,Math.PI-.1);cx.stroke();cx.beginPath();cx.arc(x+r*.3,y-r*.05,r*.13,.1,Math.PI-.1);cx.stroke()}
  else{cx.beginPath();cx.arc(x-r*.28,y-r*.12,r*.1,0,7);cx.fill();cx.beginPath();cx.arc(x+r*.28,y-r*.12,r*.1,0,7);cx.fill()}
  cx.beginPath();cx.arc(x,y+r*.08,r*.24,.25,Math.PI-.25);cx.stroke();
  cx.globalAlpha=.35;cx.fillStyle='#ff6b9a';cx.beginPath();cx.arc(x-r*.5,y+r*.15,r*.12,0,7);cx.fill();cx.beginPath();cx.arc(x+r*.5,y+r*.15,r*.12,0,7);cx.fill();
  cx.restore();
}
function shine(x,y,r){cx.save();cx.globalAlpha=.45;cx.fillStyle='#fff';cx.beginPath();cx.ellipse(x-r*.35,y-r*.42,r*.22,r*.12,-.6,0,7);cx.fill();cx.restore()}
function drawTarget(t,x,y,r,o){
  o=o||{};
  if(t.kind==='star'||t.kind==='special'||t.kind==='rare'||t.kind==='dots'){
    var col=t.kind==='special'?'#ffd23f':t.kind==='rare'?null:COLORS[t.col].c;
    if(t.kind==='rare'){var gr=cx.createLinearGradient(x-r,y-r,x+r,y+r);['#ff5a5f','#ffd23f','#35c96a','#3a8dff','#a66bff'].forEach(function(c,i){gr.addColorStop(i/4,c)});col=gr}
    if(t.kind==='special'||t.kind==='rare'){cx.save();cx.globalAlpha=.35+.2*Math.sin(tw*6);cx.fillStyle='#fff6a8';cx.beginPath();cx.arc(x,y,r*1.5,0,7);cx.fill();cx.restore()}
    cx.save();cx.lineJoin='round';starPath(x,y,r,r*.55);cx.fillStyle=col;cx.fill();cx.lineWidth=Math.max(2,r*.1);cx.strokeStyle='rgba(60,30,10,.55)';cx.stroke();cx.restore();
    shine(x,y,r*.8);
    if(t.kind==='dots'){cx.fillStyle='#3a2a20';var n=t.dots,ps=[[0,0]];if(n===2)ps=[[-.22,0],[.22,0]];if(n===3)ps=[[-.24,.1],[.24,.1],[0,-.22]];if(n===4)ps=[[-.2,-.18],[.2,-.18],[-.2,.18],[.2,.18]];
      ps.forEach(function(p){cx.beginPath();cx.arc(x+p[0]*r,y+p[1]*r+r*.05,r*.11,0,7);cx.fill()})}
    else if(t.kind==='star'&&!o.noSym){cx.save();cx.fillStyle='rgba(255,255,255,.92)';shapePath(COLORS[t.col].sym,x,y+r*.08,r*.24);cx.fill();cx.restore()}
    if(t.kind!=='dots'&&o.faces!==false&&r>14&&t.kind!=='star')face(x,y+r*.05,r*.55);
    if(t.kind==='star'&&r>14&&o.faces!==false){cx.save();cx.fillStyle='#3a2a20';cx.beginPath();cx.arc(x-r*.2,y-r*.18,r*.06,0,7);cx.arc(x+r*.2,y-r*.18,r*.06,0,7);cx.fill();cx.restore()}
  }else if(t.kind==='shape'){
    cx.save();shapePath(t.shape,x,y,r);cx.fillStyle=COLORS[t.col].c;cx.fill();cx.lineWidth=Math.max(2,r*.1);cx.strokeStyle='rgba(60,30,10,.55)';cx.lineJoin='round';cx.stroke();cx.restore();
    shine(x,y,r*.8);if(r>14)face(x,y+(t.shape==='tri'?r*.2:0),r*.55);
  }else if(t.kind==='emoji'){
    cx.save();cx.fillStyle='rgba(255,255,255,.88)';cx.beginPath();cx.arc(x,y,r,0,7);cx.fill();cx.lineWidth=Math.max(2,r*.08);cx.strokeStyle=t.catchOnly?'#ffd23f':'rgba(255,255,255,.6)';cx.stroke();
    cx.font=Math.round(r*1.38)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(t.e,x,y+r*.06);cx.restore();
    if(t.catchOnly){cx.save();cx.font=Math.round(r*.6)+'px sans-serif';cx.textAlign='center';cx.fillText('🧺',x+r*.75,y+r*.75);cx.restore()}
  }else if(t.kind==='num'){
    cx.save();cx.fillStyle=['#ff5a5f','#3a8dff','#35c96a','#ff9f2e','#a66bff'][t.n%5];cx.beginPath();cx.arc(x,y,r,0,7);cx.fill();cx.lineWidth=Math.max(2,r*.1);cx.strokeStyle='#fff';cx.stroke();
    cx.fillStyle='#fff';cx.font='bold '+Math.round(r*1.15)+'px "Comic Sans MS","Chalkboard SE",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(String(t.n),x,y+r*.06);cx.restore();
  }else if(t.kind==='cloud'||t.kind==='obst'){
    var ob=t.kind==='obst';cx.save();cx.fillStyle=ob?'#b9b3e6':'#ffffff';cx.globalAlpha=ob?.95:.92;
    cx.beginPath();cx.arc(x-r*.45,y+r*.1,r*.55,0,7);cx.arc(x+r*.45,y+r*.1,r*.55,0,7);cx.arc(x,y-r*.2,r*.65,0,7);cx.arc(x,y+r*.25,r*.55,0,7);cx.fill();
    if(!ob){cx.globalAlpha=.6;cx.fillStyle='#d9c7ff';cx.beginPath();cx.arc(x+r*.5,y+r*.3,r*.2,0,7);cx.fill()}
    cx.restore();face(x,y+r*.05,r*.62,ob);
    if(ob&&o.z!==false){cx.save();cx.fillStyle='rgba(255,255,255,.8)';cx.font='bold '+Math.round(r*.45)+'px sans-serif';cx.fillText('z',x+r*.7,y-r*.6-Math.sin(tw*2)*3);cx.restore()}
  }
}
function drawShip(x,y,r,def,o){
  o=o||{};cx.save();
  var body=def.body,fin=def.fin;
  if(def.rainbow){var gr=cx.createLinearGradient(x-r,y,x+r,y);['#ff5a5f','#ffd23f','#35c96a','#3a8dff','#a66bff'].forEach(function(c,i){gr.addColorStop(i/4,c)});body=gr}
  // flame (soft)
  if(!o.still){var fl=1+(ST.prefs.reduced?0:Math.sin(tw*30)*.12);cx.fillStyle='#ffb627';cx.beginPath();cx.moveTo(x-r*.28,y+r*.55);cx.quadraticCurveTo(x,y+r*(1.25*fl),x+r*.28,y+r*.55);cx.fill();
    cx.fillStyle='#fff3a8';cx.beginPath();cx.moveTo(x-r*.14,y+r*.55);cx.quadraticCurveTo(x,y+r*(.95*fl),x+r*.14,y+r*.55);cx.fill()}
  // fins
  cx.fillStyle=fin;cx.beginPath();cx.moveTo(x-r*.45,y+r*.05);cx.quadraticCurveTo(x-r*.95,y+r*.4,x-r*.8,y+r*.75);cx.lineTo(x-r*.35,y+r*.5);cx.closePath();cx.fill();
  cx.beginPath();cx.moveTo(x+r*.45,y+r*.05);cx.quadraticCurveTo(x+r*.95,y+r*.4,x+r*.8,y+r*.75);cx.lineTo(x+r*.35,y+r*.5);cx.closePath();cx.fill();
  // body
  cx.fillStyle=body;cx.beginPath();cx.moveTo(x,y-r);cx.bezierCurveTo(x+r*.62,y-r*.55,x+r*.55,y+r*.45,x+r*.38,y+r*.62);cx.lineTo(x-r*.38,y+r*.62);cx.bezierCurveTo(x-r*.55,y+r*.45,x-r*.62,y-r*.55,x,y-r);cx.fill();
  cx.lineWidth=Math.max(2,r*.06);cx.strokeStyle='rgba(60,30,10,.45)';cx.stroke();
  if(def.id==='dino'){cx.fillStyle=fin;for(var k=-1;k<=1;k++){cx.beginPath();cx.moveTo(x+k*r*.18-r*.08,y-r*.62+Math.abs(k)*r*.12);cx.lineTo(x+k*r*.18,y-r*.82+Math.abs(k)*r*.12);cx.lineTo(x+k*r*.18+r*.08,y-r*.62+Math.abs(k)*r*.12);cx.fill()}}
  if(def.id==='turbo'){cx.fillStyle=fin;cx.fillRect(x-r*.42,y+r*.28,r*.84,r*.1)}
  if(def.id==='sparkle'){cx.fillStyle='#fff';starPath(x,y+r*.38,r*.13,r*.06);cx.fill()}
  // window with a smiling pilot face
  cx.fillStyle='#d8f3ff';cx.beginPath();cx.arc(x,y-r*.18,r*.3,0,7);cx.fill();cx.lineWidth=Math.max(2,r*.07);cx.strokeStyle='#fff';cx.stroke();
  if(def.id==='sunny'){cx.strokeStyle=fin;cx.lineWidth=Math.max(1.5,r*.05);for(var a=0;a<8;a++){var an=a*Math.PI/4;cx.beginPath();cx.moveTo(x+Math.cos(an)*r*.36,y-r*.18+Math.sin(an)*r*.36);cx.lineTo(x+Math.cos(an)*r*.44,y-r*.18+Math.sin(an)*r*.44);cx.stroke()}}
  cx.restore();face(x,y-r*.16,r*.27);
  shine(x,y-r*.3,r*.5);
}
function emit(x,y,c,n){
  var max=ST.prefs.reduced?16:70;n=ST.prefs.reduced?Math.min(4,n):n;
  for(var i=0;i<n&&parts.length<max;i++){var a=Math.random()*6.28,v=(.15+Math.random()*.35)*S;parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.6+Math.random()*.4,c:c||'#fff',s:2+Math.random()*3})}
}

/* ---------- game screen ---------- */
var G={g:null,raf:0,last:0,acc:0,paused:false,ov:false,mode:null,L:null,tut:0,lastProg:0,hintT:0,endT:0,ended:false,once:{},helpNext:false,challenge:false,touch:null,lastShown:''};
function stopLoop(){if(G.raf){cancelAnimationFrame(G.raf);G.raf=0}musicOff()}
function startLoop(){if(G.raf)return;G.last=performance.now();G.acc=0;G.raf=requestAnimationFrame(loop)}
function loop(ts){
  G.raf=0;if(scr!=='ssPlay'||!G.g)return;
  var dt=(ts-G.last)/1000;G.last=ts;if(!(dt>0))dt=0;if(dt>.25)dt=.25;
  tw+=dt;
  var running=!G.paused&&!G.ov&&G.g.state==='playing';
  if(running){
    G.acc+=dt;var n=0;
    while(G.acc>=STEP&&n<6){G.g.step(STEP);G.acc-=STEP;n++}
    if(n>=6)G.acc=0;
    accrue(dt);
    G.hintT+=dt;
    if(G.g.progress()!==G.lastProg){G.lastProg=G.g.progress();G.hintT=0}
    if(G.hintT>15&&G.g.T.id!=='champion'&&!G.tut){G.hintT=0;speak(C.promptFor(G.g.ob,gName()))}
  }
  handleEvents();
  if(G.tut)tutStep();
  for(var i=parts.length-1;i>=0;i--){var p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=S*.4*dt;p.life-=dt;if(p.life<=0)parts.splice(i,1)}
  draw();
  if(G.g&&G.g.state!=='playing'&&!G.ended){G.endT+=dt;if(G.endT>.9)endAttempt()}
  if(scr==='ssPlay'&&G.g)G.raf=requestAnimationFrame(loop);
}
function gName(){var L=G.L;return L&&L.guardianRules?[L.guardianRules.name,L.guardianRules.hi]:null}
function handleEvents(){
  var g=G.g;if(!g)return;
  g.events.forEach(function(e){
    if(e.t==='good'){emit(e.x,e.y,e.c,14);popSnd();hap('tap');
      if(g.ob.type==='count'&&g.ob.sub==='n'&&g.ob.prog>0&&g.ob.prog<=12)speak({en:C.NUM_EN[g.ob.prog],hi:C.NUM_HI[g.ob.prog]},true);
      else if(g.ob.type==='logic'&&g.ob.sub==='asc'&&!G.tut){var k=(g.ob.prog-1)%g.ob.n+1;speak({en:C.NUM_EN[k],hi:C.NUM_HI[k]},true)}}
    else if(e.t==='wrong'){buzzSoft();G.wrongs=(G.wrongs||0)+1;if(G.wrongs%3===0&&g.T.id==='little')speak(C.promptFor(g.ob,gName()))}
    else if(e.t==='soft'){emit(e.x,e.y,'#fff',4);fx(520,0,.08,.12)}
    else if(e.t==='poof'){emit(e.x,e.y,e.c,8)}
    else if(e.t==='fizz'){if(!ST.prefs.reduced&&Math.random()<.5)emit(e.x,e.y,'rgba(200,240,255,.8)',2)}
    else if(e.t==='bump'){fx(260,0,.18,.14);hap(e.hurt?'bad':'tap')}
    else if(e.t==='shield'){fx(900,0,.12,.15)}
    else if(e.t==='special'){emit(e.x,e.y,'#ffd23f',20);chime();hap('ok')}
    else if(e.t==='power'){var P=C.POWERS[e.k];if(P)speak({en:P.en+'!',hi:P.hi+'!'},true);chime()}
    else if(e.t==='phase'){fx(660,0,.15);setTimeout(function(){if(G.g===g)speak(C.promptFor(g.ob,gName()))},400)}
    else if(e.t==='round'){speak({en:'Remember!',hi:'याद रखो!'})}
    else if(e.t==='seqgo'){speak(C.LINES.seqGo)}
    else if(e.t==='win'){partyNoise();hap('win')}
  });
  g.events.length=0;
}
function draw(){
  var g=G.g;if(!g||!cx)return;
  var w=worldOf(G.L);
  if(!bgCache||bgCache._w!==w.id){bgCache=makeBg(w);bgCache._w=w.id}
  cx.setTransform(1,0,0,1,0,0);cx.drawImage(bgCache,0,0);cx.setTransform(dpr,0,0,dpr,0,0);
  var i,t;
  // guardian friend
  if(G.L.guardianRules){var gx=W/2,gy=S*.13,gr=S*.11;cx.save();cx.fillStyle=w.planet;cx.globalAlpha=.95;cx.beginPath();cx.arc(gx,gy,gr,0,7);cx.fill();cx.restore();
    face(gx,gy,gr*.85,false);if(g.state==='won'){cx.save();cx.font=Math.round(gr*.7)+'px sans-serif';cx.textAlign='center';cx.fillText('💖',gx+gr*1.1,gy);cx.restore()}}
  drawGoal(g);
  // targets
  for(i=0;i<g.targets.length;i++){t=g.targets[i];if(!t.alive)continue;
    var wx=t.shy>0&&!ST.prefs.reduced?Math.sin(t.shy*40)*S*.012:0;
    if(t.cue&&g.cues&&g.isGood(t)){cx.save();cx.globalAlpha=.35+(ST.prefs.reduced?0:.2*Math.sin(tw*5));cx.strokeStyle='#fff';cx.lineWidth=3;cx.beginPath();cx.arc(t.x,t.y,t.r*1.35,0,7);cx.stroke();cx.restore()}
    drawTarget(t,t.x+wx,t.y,t.r);
  }
  // bubbles
  for(i=0;i<g.bubbles.length;i++){var b=g.bubbles[i];if(!b.alive)continue;
    var left=b.y0!=null?1-(b.y0-b.y)/g.reach():1;
    cx.save();cx.globalAlpha=.75*Math.max(.15,Math.min(1,left*3));cx.fillStyle='rgba(160,230,255,.35)';cx.strokeStyle='#e9fbff';cx.lineWidth=2;cx.beginPath();cx.arc(b.x,b.y,b.r,0,7);cx.fill();cx.stroke();
    cx.globalAlpha=.9;cx.fillStyle='#fff';cx.beginPath();cx.arc(b.x-b.r*.35,b.y-b.r*.35,b.r*.25,0,7);cx.fill();cx.restore()}
  // ship
  var s=g.ship;
  if(g.power.shield>0){cx.save();cx.globalAlpha=.3;cx.fillStyle='#9be7ff';cx.beginPath();cx.arc(s.x,s.y,s.r*1.3,0,7);cx.fill();cx.globalAlpha=.8;cx.strokeStyle='#fff';cx.lineWidth=2;cx.stroke();cx.restore()}
  cx.save();if(s.inv>0)cx.globalAlpha=ST.prefs.reduced?.7:(.55+.45*Math.abs(Math.sin(tw*8)));drawShip(s.x,s.y,s.r,g.shipDef);cx.restore();
  if(s.shimmer>0){emit(s.x+(Math.random()-.5)*s.r,s.y,'#fff6a8',1)}
  // sparkles
  for(i=0;i<parts.length;i++){var p=parts[i];cx.save();cx.globalAlpha=Math.max(0,p.life);cx.fillStyle=p.c;starPath(p.x,p.y,p.s*1.8,p.s*.7,4);cx.fill();cx.restore()}
  // HUD text
  var sc=String(g.score);if(G.lastShown!==sc+'|'+g.lives+'|'+Object.keys(g.power).join()){G.lastShown=sc+'|'+g.lives+'|'+Object.keys(g.power).join();
    $('ssScore').textContent='⭐ '+sc;
    $('ssLives').textContent=g.hasLives?new Array(Math.max(0,g.lives)+1).join('💖'):'';
    $('ssPow').textContent=Object.keys(g.power).map(function(k){return C.POWERS[k]?C.POWERS[k].e:''}).join(' ')}
}
function pill(x,y,w,h){cx.save();cx.fillStyle='rgba(255,255,255,.92)';cx.beginPath();roundRect(x,y,w,h,h/2);cx.fill();cx.restore()}
function goalSample(o){
  switch(o.type){
    case 'color':return {kind:'star',col:o.target};
    case 'shape':return {kind:'shape',shape:o.target,col:1};
    case 'count':return o.sub==='n'?{kind:'star',col:2}:{kind:'dots',dots:o.target,col:2};
    case 'collect':return {kind:'emoji',e:'🍭',catchOnly:o.sub==='catch'};
    case 'match':return {kind:'emoji',e:C.DINO[o.target].e};
    case 'choice':return {kind:'emoji',e:C.CATS[o.target].e[0]};
    case 'clear':return {kind:'cloud'};
    case 'any':return {kind:'star',col:3};
    case 'logic':if(o.sub==='asc')return {kind:'num',n:o.prog%o.n+1};if(o.sub==='even')return {kind:'num',n:2};return null;
  }
  return null;
}
function drawGoal(g){
  var o=g.ob,h=S*.13,y=W<H?S*.17:S*.025,r=h*.36,cxm=W/2,txt,i;
  if(G.L.guardianRules)y=W<H?S*.3:S*.26;
  if(g.endless){txt=String(g.stats.good)}else txt=o.prog+' / '+o.need;
  if(o.type==='pattern'){
    var strip=[],k;for(k=-3;k<0;k++){var idx=o.shown+o.prog+k;strip.push(o.map[o.pat[((idx%o.pat.length)+o.pat.length)%o.pat.length]])}
    var pw=h*4.9+h*1.6;pill(cxm-pw/2,y,pw,h);
    for(i=0;i<3;i++)drawTarget({kind:'emoji',e:strip[i]},cxm-pw/2+h*.62+i*h*1.02,y+h/2,r);
    cx.save();cx.fillStyle='#ff5a5f';cx.font='bold '+Math.round(h*.72)+'px "Comic Sans MS",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('?',cxm-pw/2+h*3.7,y+h/2+2);
    cx.fillStyle='#3b2a8a';cx.font='bold '+Math.round(h*.42)+'px "Comic Sans MS",sans-serif';cx.fillText(txt,cxm+pw/2-h*1,y+h/2+2);cx.restore();
    if(g.cues)drawTarget({kind:'emoji',e:C.OB.pattern.want(o,o.prog)},cxm-pw/2+h*3.7,y+h*1.25,r*.55);
    return;
  }
  if(o.type==='sequence'){
    var n=o.len,sz=o.lookT>0?S*.12:h*.75,gap=sz*1.25,tot=n*gap,x0=W/2-tot/2+gap/2,yy=o.lookT>0?H*.42:y+h/2;
    if(o.lookT>0){cx.save();cx.fillStyle='rgba(255,255,255,.18)';cx.beginPath();roundRect(W/2-tot/2-sz*.4,yy-sz*1.1,tot+sz*.8,sz*2.2,sz*.5);cx.fill();cx.restore()}
    else pill(x0-gap/2-h*.2,y,tot+h*.4,h);
    for(i=0;i<n;i++){
      var show=o.lookT>0||i<o.idx;
      if(show)drawTarget({kind:'star',col:o.seq[i]},x0+i*gap,yy,sz*.45,{faces:o.lookT>0});
      else{cx.save();cx.fillStyle=i===o.idx?'#ffd23f':'#c9c4e8';cx.beginPath();cx.arc(x0+i*gap,yy,sz*.32,0,7);cx.fill();
        if(i===o.idx&&g.assist>=1){cx.globalAlpha=.35;drawTarget({kind:'star',col:o.seq[i]},x0+i*gap,yy,sz*.4,{faces:false})}
        cx.restore();cx.save();cx.fillStyle='#3b2a8a';cx.font='bold '+Math.round(sz*.4)+'px sans-serif';cx.textAlign='center';cx.textBaseline='middle';if(i!==o.idx||g.assist<1)cx.fillText('?',x0+i*gap,yy+1);cx.restore()}
    }
    return;
  }
  var sample=goalSample(o),pw2=h*3.6;
  if(o.type==='logic'&&o.sub==='not'){pw2=h*4.2;pill(cxm-pw2/2,y,pw2,h);drawTarget({kind:'star',col:o.not},cxm-pw2/2+h*.6,y+h/2,r,{faces:false});
    cx.save();cx.strokeStyle='#ff5a5f';cx.lineWidth=h*.08;cx.beginPath();cx.moveTo(cxm-pw2/2+h*.25,y+h*.2);cx.lineTo(cxm-pw2/2+h*.95,y+h*.8);cx.stroke();cx.restore();
    drawTarget({kind:'star',col:(o.not+1)%6},cxm-pw2/2+h*1.5,y+h/2,r*.8,{faces:false})}
  else{pill(cxm-pw2/2,y,pw2,h);if(sample)drawTarget(sample,cxm-pw2/2+h*.62,y+h/2,r)}
  cx.save();cx.fillStyle='#3b2a8a';cx.font='bold '+Math.round(h*.46)+'px "Comic Sans MS","Chalkboard SE",sans-serif';cx.textAlign='center';cx.textBaseline='middle';
  cx.fillText(txt,cxm+pw2/2-h*1.3,y+h/2+2);cx.restore();
  // phase dots for multi-step levels
  var ph=G.L.phases.length;if(ph>1){for(i=0;i<ph;i++){cx.save();cx.fillStyle=i<g.phaseIdx?'#35c96a':i===g.phaseIdx?'#ffd23f':'rgba(255,255,255,.4)';cx.beginPath();cx.arc(cxm-(ph-1)*S*.018+i*S*.036,y+h+S*.025,S*.011,0,7);cx.fill();cx.restore()}}
}

/* touch: relative drag keeps the rocket visible above the finger; a quick tap glides it there */
function ptX(e){var r=cv.getBoundingClientRect();return (e.clientX-r.left)/r.width*W}
function onDown(e){
  if(!G.g||G.paused||G.ov){return}
  if(G.touch!=null)return; // ignore a second finger
  G.touch=e.pointerId!=null?e.pointerId:'m';
  var x=ptX(e);G.dragFrom=x;G.shipFrom=G.g.ship.x;G.moved=false;G.downT=performance.now();
  e.preventDefault();
}
function onMove(e){
  if(G.touch==null||(e.pointerId!=null&&e.pointerId!==G.touch)||!G.g)return;
  var x=ptX(e),d=x-G.dragFrom;if(Math.abs(d)>S*.02)G.moved=true;
  if(G.moved){G.g.ship.glide=false;G.g.ship.tx=G.shipFrom+d*1.15;if(G.tut===1)G.tutDist=(G.tutDist||0)+Math.abs(d)}
  e.preventDefault();
}
function onUp(e){
  if(G.touch==null||(e.pointerId!=null&&e.pointerId!==G.touch))return;
  if(G.g&&!G.moved){G.g.ship.glide=true;G.g.ship.tx=ptX(e)}
  G.touch=null;
}

/* ---------- starting, pausing and ending a level ---------- */
function shipNow(){return ST.ships.cur||'bubbles'}
function newGame(L,extra){
  sizeCanvas();
  var tid=L.skillTrack,opt={seed:(Math.random()*1e9)|0,W:W,H:H,ship:shipNow(),assist:C.assistFor(ST,tid),relaxed:ST.prefs.relaxed||G.helpNext,challenge:G.challenge};
  if(extra)for(var k in extra)opt[k]=extra[k];
  G.helpNext=false;
  return new C.Game(L,opt);
}
function play(L,mode){
  if(overLimit()){showBreak();return}
  G.L=L;G.mode=mode;G.ended=false;G.endT=0;G.paused=false;G.wrongs=0;G.lastProg=0;G.hintT=0;parts=[];G.touch=null;
  show('ssPlay');
  G.g=newGame(L);
  var tid=L.skillTrack;
  if(!ST.tut[tid]&&mode==='classic'){startTutorial();return}
  intro();
}
function intro(){
  var g=G.g,p=C.promptFor(g.def.phases[0],gName()),ov=$('ssOv');
  G.ov=true;
  var lvl=typeof G.L.id==='number'?T('levelWord')+' '+G.L.id:G.mode==='daily'?'📅 '+T('daily'):'♾️ '+T('endless');
  ov.innerHTML='<div class="ssBox" id="ssIntroBox"><p style="font-size:4vmin;margin:0">'+lvl+'</p><canvas id="ssIntroIcon" width="300" height="300"></canvas><div id="ssIntroTxt">'+L2(p)+'</div>'+
    '<div class="ssRow"><button class="ssBtn go" id="ssIntroGo">'+RC.icon('play')+' '+T('play')+'</button></div></div>';
  ov.className='ssOver';
  var ic=$('ssIntroIcon'),save2=cx,sW=W,sH=H,sS=S;cx=ic.getContext('2d');W=300;H=300;S=300;
  var smp=g.ob.type==='pattern'?{kind:'emoji',e:C.OB.pattern.want(g.ob,0)}:g.ob.type==='sequence'?{kind:'star',col:g.ob.seq[0]}:goalSample(g.ob)||{kind:'star',col:1};
  if(g.ob.type==='logic'&&g.ob.sub==='not')smp={kind:'star',col:(g.ob.not+2)%6};
  cx.clearRect(0,0,300,300);drawTarget(smp,150,150,110);cx=save2;W=sW;H=sH;S=sS;
  speak(p);startLoop();
  var go=function(){if(!G.ov)return;ov.className='ssOver hidden';ov.innerHTML='';G.ov=false;G.last=performance.now();G.acc=0;fx(660,0,.15);musicOn();
    if(G.mode==='classic'&&G.L.guardianRules)setTimeout(function(){speak({en:'Let\'s help '+G.L.guardianRules.name+'!',hi:G.L.guardianRules.hi+' की मदद करें!'})},300)};
  $('ssIntroGo').onclick=go;
  ov.onclick=function(e){if(e.target===ov)go()};
  clearTimeout(G.introT);G.introT=setTimeout(function(){if(ST.track==='little'||G.L.skillTrack==='little')go()},4500);
}
/* first-time interactive tutorial: move, then watch the rocket pop two friendly stars */
function startTutorial(){
  var tid=G.L.skillTrack,T0=C.TRACKS.little;
  var def={id:'tut',worldId:1,skillTrack:tid,stage:'intro',phases:[{type:'any',need:2}],targetCount:2,spawnPattern:'straight',spawnInterval:[9,9],speedRange:[T0.speed[0]*.8,T0.speed[0]*.8],
    targetSizeRange:[T0.size[1],T0.size[1]],obstacleRules:{rate:0,hp:1},assistBounds:{min:0,max:2},goodRatio:1,optionalTimeLimit:null,timeFails:false,rewards:{firstClear:0,perfect:0,guardian:0}};
  G.realL=G.L;G.L=def;G.g=newGame(def,{relaxed:true});G.g.hasLives=false;G.g.spawnT=999;G.tut=1;G.tutDist=0;
  $('ssTipLayer').innerHTML='<div class="ssHand">👆</div><div class="ssTipTxt">'+L2(C.LINES.slide)+'</div>';
  speak(C.LINES.slide);startLoop();
}
function tutStep(){
  var g=G.g;
  if(G.tut===1&&G.tutDist>S*.35){G.tut=2;$('ssTipLayer').innerHTML='<div class="ssTipTxt">'+L2(C.LINES.auto)+'</div>';speak(C.LINES.auto);
    setTimeout(function(){if(G.tut!==2)return;var t=g.spawn({kind:'star',col:2});t.x=t.x0=g.ship.x;t.vy=H*.1;t.cue=true;g.spawnT=3.5;$('ssTipLayer').innerHTML='<div class="ssTipTxt">'+L2(C.LINES.popOne)+'</div>';speak(C.LINES.popOne)},2600)}
  if(G.tut===2&&g.state==='won'){G.tut=0;$('ssTipLayer').innerHTML='';ST.tut[G.realL.skillTrack]=1;save();speak(C.LINES.effort,true);
    G.ended=true;setTimeout(function(){if(scr!=='ssPlay')return;G.L=G.realL;G.ended=false;G.endT=0;parts=[];G.g=newGame(G.L);intro()},1500)}
}
function pauseGame(silent){
  if(!G.g||G.paused||G.ended)return;
  if(G.ov){hush();musicOff();save();return} // intro or mode card is already showing and the game is not running
  G.paused=true;hush();musicOff();save();
  if(silent==='quiet')return;
  var ov=$('ssOv'),endless=G.mode==='endless';
  ov.innerHTML='<div class="ssBox"><h2>'+RC.icon('pause')+' '+T('paused')+'</h2><div class="ssRow"><button class="ssBtn go" id="ssRes">'+RC.icon('play')+' '+T('resume')+'</button></div>'+
    '<div class="ssRow"><button class="ssBtn soft" id="ssRst">'+RC.icon('again')+' '+T('restart')+'</button>'+(endless?'<button class="ssBtn" id="ssFin">'+RC.icon('flag')+' '+T('finish')+'</button>':'<button class="ssBtn" id="ssMapB">'+RC.icon('map')+' '+T('map')+'</button>')+
    '<button class="ssBtn grey" id="ssHomeB">'+RC.icon('home')+' '+T('home')+'</button><button class="ssBtn grey" id="ssMute" aria-label="Sound on or off">'+RC.icon(soundOn?'sound':'mute')+'</button><button class="ssBtn grey" id="ssSet" aria-label="Settings">'+RC.icon('gear')+'</button></div></div>';
  ov.className='ssOver';ov.onclick=null;
  $('ssRes').onclick=resume;
  $('ssRst').onclick=function(){ov.className='ssOver hidden';G.paused=false;play(G.realL&&G.tut?G.realL:G.L,G.mode)};
  if(endless)$('ssFin').onclick=function(){ov.className='ssOver hidden';G.paused=false;G.g.state='lost';G.g.reason='finish';endAttempt()};
  else $('ssMapB').onclick=function(){leave();openMap()};
  $('ssHomeB').onclick=function(){leave();openHome()};
  $('ssSet').onclick=function(){RC.ui.openSettings()};
  $('ssMute').onclick=function(){RC.audio.setMuted(!RC.audio.isMuted());this.innerHTML=RC.icon(soundOn?'sound':'mute');if(soundOn)tone(600,0,.12)};
}
function resume(){if(overLimit()){showBreak();return}var ov=$('ssOv');ov.className='ssOver hidden';ov.innerHTML='';G.paused=false;G.last=performance.now();G.acc=0;G.touch=null;musicOn();startLoop()}
function leave(){if(G.tut){G.tut=0;$('ssTipLayer').innerHTML=''}$('ssOv').className='ssOver hidden';stopLoop();hush();if(G.g&&G.g.state==='playing'&&G.mode==='endless'){var gg=G.g;C.recordEndless(ST,G.L.skillTrack,gg.score,gg.stats.good)}G.g=null;G.paused=false;save()}
function endAttempt(){
  if(G.ended)return;G.ended=true;musicOff();
  var g=G.g,sum=g.summary(),L=G.L,dk=today(),out,html='',tid=L.skillTrack,adapt=null,coins=0,ach=[],newBest=false;
  if(G.mode==='classic'){out=C.recordLevel(ST,L,sum);adapt=C.adapt(ST,tid,L.id,sum);if(sum.won)C.noteLevel(ST,dk,sum.stars);coins=out.coins;ach=out.ach;newBest=out.newBest}
  else if(G.mode==='daily'){out=C.recordDaily(ST,L,sum,dk);coins=out.coins;ach=out.ach;if(sum.won)C.noteLevel(ST,dk,sum.stars)}
  else{out=C.recordEndless(ST,tid,sum.score,sum.good);coins=out.coins;ach=out.ach;newBest=out.newBest}
  save();
  var won=sum.won||G.mode==='endless',ov=$('ssOv');
  if(sum.won)RC.activityDone();
  if(won){
    var st='';for(var i=1;i<=3;i++)st+='<span class="'+(G.mode==='endless'||i<=sum.stars?'':'off')+'" style="animation-delay:'+(i*.25)+'s">⭐</span>';
    html+='<div class="ssBox"><h2>'+(L.guardianRules?'💖 '+T('thanks'):T('wonderful'))+'</h2><div class="ssStars">'+(G.mode==='endless'?'🫧':st)+'</div>';
  }else{
    html+='<div class="ssBox"><h2>🌈 '+T('greatTry')+'</h2><div style="font-size:12vmin">🚀</div>';
  }
  html+='<p>⭐ '+sum.score+(newBest?' &nbsp;🏅 '+T('newBest'):'')+(G.mode==='endless'?' &nbsp;('+T('best')+' '+(ST.endless[tid]||0)+')':'')+'</p>';
  if(coins)html+='<p>🪙 +'+coins+' '+T('coinsWon')+'</p>';
  ach.forEach(function(x){html+='<p>'+x.a.e+' '+(hi()?x.a.hi:x.a.en)+'</p>'});
  var next=null;
  if(G.mode==='classic'&&typeof L.id==='number'&&L.id<C.TRACKS[tid].last&&(sum.won||ST.skipped[L.id]))next=L.id+1;
  html+='<div class="ssRow"><button class="ssBtn soft" id="ssAgain">'+RC.icon('again')+' '+T('replay')+'</button>'+(next?'<button class="ssBtn go" id="ssNext">▶ '+T('next')+'</button>':'')+
    '<button class="ssBtn" id="ssToMap">'+(G.mode==='classic'?RC.icon('map')+' '+T('map'):RC.icon('home')+' '+T('home'))+'</button></div>';
  if(adapt&&adapt.offerHelp&&!sum.won)html+='<div class="ssRow"><button class="ssBtn grey" id="ssHelp">🤝 '+T('help')+'</button><button class="ssBtn grey" id="ssSkip">⏭️ '+T('skip')+'</button></div>';
  html+='</div>';
  ov.innerHTML=html;ov.className='ssOver';ov.onclick=null;
  if(won){speak(L.guardianRules?C.LINES.thanks:C.LINES.effort,true);fireworks()}else speak(C.LINES.tryAgain,true);
  $('ssAgain').onclick=function(){ov.className='ssOver hidden';play(L,G.mode)};
  if(next)$('ssNext').onclick=function(){ov.className='ssOver hidden';play(C.LEVELS[next-1],'classic')};
  $('ssToMap').onclick=function(){leave();if(G.mode==='classic')openMap();else openHome()};
  if($('ssHelp')){$('ssHelp').onclick=function(){G.helpNext=true;ov.className='ssOver hidden';play(L,G.mode)};
    $('ssSkip').onclick=function(){ST.skipped[L.id]=1;save();ov.className='ssOver hidden';play(C.LEVELS[L.id],'classic')}}
}
function fireworks(){var i;for(i=0;i<5;i++)(function(k){setTimeout(function(){if(G.g)emit(W*(.2+.6*Math.random()),H*(.2+.4*Math.random()),COLORS[k%6].c,24)},k*250)})(i)}

/* ---------- menus ---------- */
function setCoins(){var c=C.coins(ST);$('ssCoins').textContent='🪙 '+c;$('ssCoins2').textContent='🪙 '+c}
function openHome(){
  applyLang();setCoins();
  var t=ST.track?C.TRACKS[ST.track]:null;
  $('ssTrackPill').textContent=t?t.emoji+' '+(hi()?t.hi:t.name):'🙂';
  $('ssDailyMark').textContent=ST.daily.done[today()]!=null?'✅':'';
  show('ssHome');
}
function openTrack(then){
  var box=$('ssTrackList');box.innerHTML='';applyLang();
  C.TRACK_IDS.forEach(function(id){
    var t=C.TRACKS[id],b=document.createElement('button'),lock=ST.prefs.lockTrack&&ST.track&&ST.track!==id;
    b.className='ssTrackC'+(ST.track===id?' on':'')+(lock?' lock':'');b.setAttribute('aria-label',t.name+', ages '+t.ages+(lock?', locked by a grown-up':''));
    b.innerHTML='<span>'+t.emoji+'</span><b>'+(hi()?t.hi:t.name)+'</b><small>'+(lock?'🔒':t.ages)+'</small>';
    b.onclick=function(){
      if(lock){buzzSoft();speak({en:TX.ask[0],hi:TX.ask[1]});return}
      var first=!ST.track;ST.track=id;
      if(first)ST.prefs.voice=t.voiceDefault;
      save();fx(660,0,.12);speak({en:t.name,hi:t.hi});
      if(then)then();else openHome();
    };
    box.appendChild(b);
  });
  show('ssTrack');speak(C.LINES.pick);
}
function openMap(){
  if(!ST.track){openTrack(openMap);return}
  var T0=C.TRACKS[ST.track],list=$('ssMapList'),cur=null,stars=0;list.innerHTML='';
  $('ssMapTtl').textContent=T0.emoji+' '+(hi()?T0.hi:T0.name);
  for(var w=Math.floor((T0.first-1)/10);w<=Math.floor((T0.last-1)/10);w++){
    var W0=C.WORLDS[w],row=document.createElement('div');row.className='ssWorld';
    row.innerHTML='<div class="ssWName"><span>'+W0.emoji+'</span>'+(hi()?W0.hi:W0.name)+'</div><div class="ssLvs"></div>';
    var lv=row.lastChild;
    for(var i=1;i<=10;i++)(function(id){
      var L=C.LEVELS[id-1],rec=ST.levels[id],open=C.isUnlocked(ST,id),done=rec&&rec.done,b=document.createElement('button');
      if(rec)stars+=rec.stars||0;
      b.className='ssLv'+(done?' done':open?' open':' lock');
      b.setAttribute('aria-label',T('levelWord')+' '+id+(done?', '+rec.stars+' stars':open?'':', locked'));
      b.innerHTML=open?('<b>'+id+'</b>'+(done?'<i>'+new Array((rec.stars||0)+1).join('⭐')+'</i>':'')+(L.guardianRules?'<u>🌙</u>':'')):'🔒';
      b.onclick=function(){if(open){fx(520,0,.1);play(L,'classic')}else{buzzSoft();hap('bad')}};
      lv.appendChild(b);if(open&&!done&&!cur)cur=b;
    })(w*10+i);
    list.appendChild(row);
  }
  $('ssMapStars').textContent='⭐ '+stars;
  show('ssMap');
  var wrap=$('ssMapWrap');wrap.scrollTop=cur?Math.max(0,cur.offsetTop-wrap.clientHeight/2):0;
}
function openEndless(){
  if(!ST.track){openTrack(openEndless);return}
  var tid=ST.track;
  if(tid==='little'){G.challenge=false;play(C.endlessLevel(tid),'endless');return}
  // older players pick relaxed or challenge (with lives)
  show('ssPlay');sizeCanvas();G.L=C.endlessLevel(tid);G.g=newGame(G.L);G.ov=true;G.mode='endless';G.ended=false;startLoop();
  var ov=$('ssOv');ov.innerHTML='<div class="ssBox"><h2>♾️ '+T('endless')+'</h2><p>'+T('best')+': ⭐ '+(ST.endless[tid]||0)+'</p><div class="ssRow"><button class="ssBtn go" id="ssEr">🌙 '+T('relaxed')+'</button><button class="ssBtn soft" id="ssEc">💖 '+T('challenge')+'</button></div>'+
    '<div class="ssRow"><button class="ssBtn grey" id="ssEb">🏠 '+T('home')+'</button></div></div>';
  ov.className='ssOver';
  $('ssEr').onclick=function(){G.challenge=false;ov.className='ssOver hidden';G.ov=false;play(C.endlessLevel(tid),'endless')};
  $('ssEc').onclick=function(){G.challenge=true;ov.className='ssOver hidden';G.ov=false;play(C.endlessLevel(tid),'endless')};
  $('ssEb').onclick=function(){leave();openHome()};
}
function openDaily(){
  if(!ST.track){openTrack(openDaily);return}
  play(C.dailyLevel(ST.track,today()),'daily');
}
var shipCv=[];
function openShips(){
  var box=$('ssShipList'),c=C.coins(ST);box.innerHTML='';setCoins();applyLang();
  C.SHIPS.forEach(function(sh){
    var own=ST.ships.owned.indexOf(sh.id)>=0,cur=ST.ships.cur===sh.id,d=document.createElement('div');
    d.className='ssShip'+(cur?' cur':'');
    d.innerHTML='<canvas width="220" height="220" aria-hidden="true"></canvas><b>'+(hi()?sh.hi:sh.name)+'</b><small>'+(hi()?sh.aHi:sh.ability)+'</small>'+
      (own?'':'<div class="ssBar" aria-hidden="true"><i style="width:'+Math.min(100,Math.round(c/sh.cost*100))+'%"></i></div>')+
      '<button class="'+(cur?'on':own?'':c>=sh.cost?'':'no')+'" aria-label="'+sh.name+'">'+(cur?'🚀 '+T('using'):own?T('use'):'🪙 '+sh.cost+' '+T('unlock'))+'</button>';
    var k=d.querySelector('canvas').getContext('2d'),sv=cx;cx=k;var oW=W,oH=H,oS=S;W=H=S=220;drawShip(110,118,80,sh,{still:true});cx=sv;W=oW;H=oH;S=oS;
    d.querySelector('button').onclick=function(){
      if(cur)return;
      if(own){ST.ships.cur=sh.id;save();fx(660,0,.12);speak({en:sh.name,hi:sh.hi});openShips();return}
      var r=C.buyShip(ST,sh.id);
      if(r==='ok'){C.checkAchievements(ST);save();chime();speak({en:sh.name+'! '+'Wonderful!',hi:sh.hi+'! शानदार!'},true);openShips()}
      else{buzzSoft();speak({en:'Collect more coins by playing levels!',hi:'लेवल खेलकर और सिक्के जमा करो!'})}
    };
    box.appendChild(d);
  });
  show('ssShips');
}
function openAch(){
  var box=$('ssAchList');box.innerHTML='';applyLang();
  C.ACH.forEach(function(a){var d=document.createElement('div'),got=!!ST.ach[a.id];d.className='ssAch'+(got?'':' off');
    d.innerHTML='<span>'+(got?a.e:'🔒')+'</span><div><b>'+(hi()?a.hi:a.en)+'</b><small>🪙 '+a.coins+(got?' ✅':'')+'</small></div>';box.appendChild(d)});
  show('ssAch');
}

/* ---------- Parents' Zone: grown-up check, then a PIN only the parent knows ---------- */
var gate={mode:null,buf:'',q:null,first:null,fails:0,until:0,after:null};
function openParent(after){gate.after=after||null;gate.pass=gate.cancel=null;gate.from=scr;gate.open=false;gate.buf='';$('ssPZ').className='hidden';$('ssGate').className='';
  if(!ST.pin){gate.mode='adult';gate.q=C.adultQuestion(null,false)}else gate.mode='pin';
  drawGate();show('ssParent')}
/* the same grown-up check, for other parts of the app: run onPass, then stay where we were */
function gateFor(onPass,onCancel){openParent();gate.pass=onPass;gate.cancel=onCancel}
function passed(){
  if(gate.pass){var f=gate.pass;gate.pass=gate.cancel=null;show(gate.from);f();return}
  gate.open=true;openZone();
}
/* the Parents' Zone opened from Settings returns to the screen it came from, and to a paused game;
   from the other Shooting Star screens it returns to Shooting Star's home, which redraws with the new settings */
function openParents(){var from=scr;openParent(from==='ssPlay'||from.indexOf('ss')!==0?from:null)}
function closeParent(){
  if(gate.pass){var c=gate.cancel;gate.pass=gate.cancel=null;show(gate.from);if(c)c();return}
  var wasOpen=gate.open;gate.open=false;
  if(gate.after==='break')show('games');else if(gate.after)show(gate.after);else openHome();
  if(wasOpen)RC.parentLeft();
}
function drawGate(){
  var g=$('ssGate'),msg='',locked=Date.now()<gate.until;
  if(gate.mode==='adult')msg='Grown-ups: to set up the Parents\' Zone, type the answer to <b>'+gate.q.q+'</b>';
  else if(gate.mode==='forgot')msg='Forgot the PIN? Type the answer to <b>'+gate.q.q+'</b> to make a new one. Progress is kept.';
  else if(gate.mode==='new1')msg='Choose a 4-digit PIN that your child does not know.';
  else if(gate.mode==='new2')msg='Type the same PIN again.';
  else msg='Enter your Parents\' Zone PIN.';
  if(locked)msg='Too many tries. Please wait a minute.';
  var dots=gate.mode==='adult'||gate.mode==='forgot'?(gate.buf||'&nbsp;'):(new Array(gate.buf.length+1).join('●')+new Array(5-gate.buf.length).join('○'));
  var keys='';for(var i=1;i<=9;i++)keys+='<button class="ssKey" data-k="'+i+'">'+i+'</button>';
  keys+='<button class="ssKey" data-k="0">0</button><button class="ssKey" data-k="del" aria-label="Delete">⌫</button><button class="ssKey" data-k="ok" aria-label="Done">✔️</button>';
  g.innerHTML='<p id="ssGateQ">'+msg+'</p><div id="ssGateDots" aria-live="polite">'+dots+'</div><div class="ssKeys">'+keys+'</div>'+
    (gate.mode==='pin'?'<button class="ssLink" id="ssForgot">Forgot PIN?</button>':'')+
    '<p class="ssNote" style="max-width:120vmin;text-align:center">This check keeps settings away from little fingers. It is not a legal consent step, and no account or personal details are needed.</p>';
  var ks=g.querySelectorAll('.ssKey');for(i=0;i<ks.length;i++)ks[i].onclick=function(){if(Date.now()<gate.until)return;key(this.getAttribute('data-k'))};
  if($('ssForgot'))$('ssForgot').onclick=function(){gate.mode='forgot';gate.q=C.adultQuestion(null,true);gate.buf='';drawGate()};
}
function key(k){
  var digits=gate.mode==='adult'||gate.mode==='forgot'?4:4;
  if(k==='del'){gate.buf=gate.buf.slice(0,-1);drawGate();return}
  if(k!=='ok'){if(gate.buf.length<digits)gate.buf+=k;drawGate();if(gate.mode==='pin'&&gate.buf.length===4)key('ok');return}
  if(gate.mode==='adult'||gate.mode==='forgot'){
    if(parseInt(gate.buf,10)===gate.q.a){gate.mode='new1';gate.buf=''}else{fail();gate.q=C.adultQuestion(null,gate.mode==='forgot');gate.buf=''}
  }else if(gate.mode==='new1'){if(gate.buf.length===4){gate.first=gate.buf;gate.mode='new2'}gate.buf=''}
  else if(gate.mode==='new2'){if(gate.buf===gate.first){ST.pin=C.makePin(gate.buf);save();gate.buf='';passed();return}gate.mode='new1';gate.buf=''}
  else if(gate.mode==='pin'){if(C.checkPin(ST.pin,gate.buf)){gate.buf='';gate.fails=0;passed();return}fail();gate.buf=''}
  drawGate();
}
function fail(){buzzSoft();gate.fails++;if(gate.fails>=5){gate.fails=0;gate.until=Date.now()+60000;setTimeout(drawGate,60500)}}
function opt(label,vals,cur,set){
  var h='<div class="ssSet"><span>'+label+'</span><span class="ssOpts">';
  vals.forEach(function(v){h+='<button class="ssOpt'+(String(v[0])===String(cur)?' on':'')+'" data-set="'+set+'" data-v="'+v[0]+'">'+v[1]+'</button>'});
  return h+'</span></div>';
}
function openZone(){
  $('ssGate').className='hidden';var z=$('ssPZ');z.className='';
  var p=ST.prefs,dk=today(),act=ST.activity[dk]||{sec:0,levels:0,stars:0},yn=[[1,'On'],[0,'Off']];
  var days=Object.keys(ST.activity).sort().slice(-7).reverse(),rows='';
  days.forEach(function(d){var a=ST.activity[d];rows+='<tr><td>'+d+'</td><td>'+Math.round(a.sec/60)+' min</td><td>'+a.levels+'</td><td>'+a.stars+'</td></tr>'});
  var h='<div class="ssSec"><h3>Today</h3><p class="ssNote" style="font-size:3.6vmin">Played '+Math.round(act.sec/60)+' of '+(p.limit?p.limit+' minutes':'unlimited')+
    ' (Colour Sort + Shooting Star) · '+act.levels+' Shooting Star levels · '+act.stars+' stars · 🪙 '+C.coins(ST)+'</p></div>';
  h+='<div class="ssSec"><h3>Play time</h3>'+opt('Daily limit for the games',[[5,'5 min'],[10,'10'],[15,'15'],[20,'20'],[30,'30'],[0,'No limit']],p.limit,'limit')+
    '<p class="ssNote">Counts only active play in the two games, on this device, and resets each day. When time is up the game saves and shows a friendly break screen.</p></div>';
  h+='<div class="ssSec"><h3>Player</h3>'+opt('Skill track',C.TRACK_IDS.map(function(id){var t=C.TRACKS[id];return [id,t.emoji+' '+t.name+' ('+t.ages+')']}),ST.track,'track')+
    opt('Lock the track (child cannot switch)',yn,p.lockTrack?1:0,'lockTrack')+
    opt('Adapt difficulty automatically',yn,p.adaptive?1:0,'adaptive')+opt('Relaxed mode (slower, no lives, no timers)',yn,p.relaxed?1:0,'relaxed')+
    '<p class="ssNote">Ages are only a guide. Adapting looks only at recent results in this game (misses, bumps, finishes) and is stored on this device.</p></div>';
  h+='<div class="ssSec"><h3>Sound and comfort</h3>'+opt('Voice language',[['en','English'],['hi','हिन्दी']],p.lang,'lang')+opt('Voice',yn,p.voice?1:0,'voice')+opt('Music',yn,p.music?1:0,'music')+
    opt('Sound effects',yn,p.effects?1:0,'effects')+opt('Gentle vibration',yn,p.haptics?1:0,'haptics')+opt('Reduced motion',yn,p.reduced?1:0,'reduced')+
    '<p class="ssNote">Hindi voice uses the phone\'s own Hindi text-to-speech. If the phone has no Hindi voice installed, it speaks English instead.</p></div>';
  h+='<div class="ssSec"><h3>Last 7 days</h3><table class="ssTbl"><tr><th>Day</th><th>Play time</th><th>Levels</th><th>Stars</th></tr>'+(rows||'<tr><td colspan="4">Nothing yet</td></tr>')+'</table></div>';
  h+='<div class="ssSec"><h3>Privacy</h3><p class="ssNote">Shooting Star works offline. It has no ads, no purchases, no accounts, no chat and no tracking. Progress stays on this device only. '+
    'Privacy policy: vijaysahu12.github.io/little_painter</p></div>';
  h+='<div class="ssSec"><h3>Reset</h3><div class="ssSet"><span>Erase Shooting Star progress, coins and ships (settings and PIN stay)</span><button class="ssOpt" id="ssReset">Reset…</button></div>'+
    '<div class="ssSet"><span>Change the PIN</span><button class="ssOpt" id="ssNewPin">Change PIN</button></div></div>';
  z.innerHTML=h;
  var bs=z.querySelectorAll('[data-set]');
  for(var i=0;i<bs.length;i++)bs[i].onclick=function(){
    var k=this.getAttribute('data-set'),v=this.getAttribute('data-v');
    if(k==='limit')p.limit=parseInt(v,10);else if(k==='track')ST.track=v;else if(k==='lang')p.lang=v;else p[k]=v==='1';
    if(k==='music'&&!p.music)musicOff();
    save();applyLang();var y=z.scrollTop;openZone();z.scrollTop=y;
  };
  $('ssReset').onclick=function(){
    if(this.getAttribute('data-sure')){var keep={prefs:ST.prefs,pin:ST.pin,track:ST.track,tut:ST.tut,activity:ST.activity};ST=C.freshState();for(var k in keep)ST[k]=keep[k];save();this.textContent='Done ✓';this.removeAttribute('data-sure');return}
    this.setAttribute('data-sure','1');this.textContent='Tap again to erase';this.style.background='#ff5a5f';this.style.color='#fff';
  };
  $('ssNewPin').onclick=function(){gate.mode='new1';gate.buf='';$('ssPZ').className='hidden';$('ssGate').className='';drawGate()};
}

/* ---------- app going to the background: pause, save, stop speech ---------- */
function onHide(){if(scr==='ssPlay'&&G.g&&G.g.state==='playing'&&!G.ended)pauseGame();else if(G.g)hush();musicOff();save()}
function onShow(){G.last=performance.now();G.acc=0;if(scr==='ssPlay'&&G.g&&overLimit())showBreak()}
document.addEventListener('visibilitychange',function(){if(document.hidden)onHide();else onShow()});
window.addEventListener('pagehide',onHide);
var prevPause=window.onAppPause,prevResume=window.onAppResume;
window.onAppPause=function(){onHide();if(prevPause)prevPause()};
window.onAppResume=function(){onShow();if(prevResume)prevResume()};
window.addEventListener('resize',function(){if(scr==='ssPlay'&&G.g){var oW=W,oH=H;sizeCanvas();if(oW&&oH){var g=G.g,fx2=W/oW,fy=H/oH;g.W=W;g.H=H;g.S=S;g.ship.y=H-S*.17;g.ship.r=S*.085;g.ship.x*=fx2;g.ship.tx=g.ship.x;g.targets.forEach(function(t){t.x*=fx2;t.x0*=fx2;t.y*=fy})}}});

/* ---------- orientation: Shooting Star may turn upright, the rest of the app stays sideways ---------- */
var orientNow='landscape';
function orient(id){
  var m=String(id||'').indexOf('ss')===0?'any':'landscape';
  if(m===orientNow)return;orientNow=m;
  try{if(window.Android&&Android.setOrientation)Android.setOrientation(m)}catch(e){}
}

/* ---------- wiring ---------- */
function init(){
  // games list: second card
  var b=document.createElement('button');b.className='gcard ssCard';b.setAttribute('aria-label','Shooting Star');
  b.innerHTML='<div class="ssPrev">🚀<i style="left:-6vmin;top:-2vmin">⭐</i><i style="right:-5vmin;top:1vmin">🌟</i></div><span>Shooting Star</span>';
  b.onclick=function(){tone(520,0,.12);say('Shooting Star');if(overLimit()){showBreak();return}openHome()};
  $('glist').appendChild(b);
  var c=$('ssCv'),ev=window.PointerEvent;
  c.addEventListener(ev?'pointerdown':'touchstart',function(e){onDown(ev?e:fixT(e))},{passive:false});
  c.addEventListener(ev?'pointermove':'touchmove',function(e){onMove(ev?e:fixT(e))},{passive:false});
  window.addEventListener(ev?'pointerup':'touchend',function(e){onUp(ev?e:fixT(e))});
  window.addEventListener(ev?'pointercancel':'touchcancel',function(e){onUp(ev?e:fixT(e))});
  function fixT(e){var t=e.changedTouches[0];return {clientX:t.clientX,clientY:t.clientY,pointerId:t.identifier,preventDefault:function(){e.preventDefault()}}}
  $('ssPause').onclick=function(){if(G.tut){leave();openHome();return}pauseGame()};
  $('ssHBack').onclick=function(){tone(440,0,.12);show('games')};
  $('ssTBack').onclick=function(){tone(440,0,.12);openHome()};
  $('ssMBack').onclick=$('ssSBack').onclick=$('ssABack').onclick=function(){tone(440,0,.12);openHome()};
  $('ssPBack').onclick=function(){tone(440,0,.12);closeParent()};
  $('ssGoPlay').onclick=function(){fx(620,0,.12);openMap()};
  $('ssGoEndless').onclick=openEndless;$('ssGoDaily').onclick=openDaily;$('ssGoShips').onclick=openShips;$('ssGoAch').onclick=openAch;
  $('ssGoParent').onclick=function(){openParent()};
  $('ssTrackPill').onclick=function(){openTrack()};
  applyLang();
  if(window.speechSynthesis&&speechSynthesis.addEventListener)try{speechSynthesis.addEventListener('voiceschanged',function(){hiVoiceWeb=null})}catch(e){}
}
/* Android back button for these screens */
function back(){
  if($('ssBreak').className.indexOf('hidden')<0){$('ssBrOk').click();return true}
  if(scr==='ssPlay'){if(G.tut){leave();openHome();return true}if(G.ended||G.ov){leave();G.mode==='classic'?openMap():openHome();return true}if(G.paused){resume();return true}pauseGame();return true}
  if(scr==='ssMap'||scr==='ssShips'||scr==='ssAch'||scr==='ssTrack'){openHome();return true}
  if(scr==='ssParent'){$('ssPBack').click();return true}
  if(scr==='ssHome'){show('games');return true}
  return false;
}
return {init:init,gate:gateFor,openParents:openParents,back:back,orient:orient,overLimit:overLimit,showBreak:showBreak,state:function(){return ST},G:G,openHome:openHome,openMap:openMap,play:play,save:save};
})();

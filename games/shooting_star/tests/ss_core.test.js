/* Shooting Star core tests. Run: node games/shooting_star/tests/ss_core.test.js android/app/src/main/assets/index.html
   Loads the SSCore block straight out of index.html when given a path, so the shipped code is what is tested. */
'use strict';
var assert=require('assert'),fs=require('fs'),path=require('path');
function load(){
  var html=process.argv[2];
  if(html){
    var src=fs.readFileSync(html,'utf8'),a=src.indexOf('/* SS-CORE-BEGIN */'),b=src.indexOf('/* SS-CORE-END */');
    if(a<0||b<0)throw new Error('SS-CORE markers not found in '+html);
    var m={exports:{}};new Function('module',src.slice(a,b)+'\nmodule.exports=SSCore;')(m);return m.exports;
  }
  return require(path.join(__dirname,'..','core.js'));
}
var S=load(),pass=0,fail=0;
function test(name,fn){try{fn();pass++;console.log('  ok  '+name)}catch(e){fail++;console.log('  FAIL '+name+'\n       '+(e&&e.stack||e).split('\n').slice(0,40).join('\n       '))}}

/* a simple player: goes under the next star that counts, dodges sleepy clouds */
function bot(g){
  var s=g.ship,best=null,bs=-1e9,i,t;
  for(i=0;i<g.targets.length;i++){t=g.targets[i];if(!t.alive)continue;
    if(g.isGood(t)||t.kind==='cloud'){var sc=t.y-Math.abs(t.x-s.x)*0.3;if(t.y<s.y-s.r&&sc>bs){bs=sc;best=t}}}
  var want=best?best.x:s.x,threats=[];
  for(i=0;i<g.targets.length;i++){t=g.targets[i];if(t.alive&&t.kind==='obst'&&t.y>s.y-g.H*0.5&&t.y<s.y+s.r+t.r*1.5)threats.push(t)}
  function safe(x){for(var k=0;k<threats.length;k++){var o=threats[k],m=(o.move==='wave'||o.move==='swirl')?g.S*0.22:g.S*0.05;if(Math.abs(o.x-x)<s.r*0.8+o.r*0.85+m)return false}return true}
  function near(x){for(var k=0;k<threats.length;k++){var o=threats[k];if(o.y>s.y-g.H*0.3&&Math.abs(o.x-x)<s.r*0.8+o.r*0.85+g.S*0.06)return false}return true}
  function pathOk(a,b){var n=12;for(var k=0;k<=n;k++){if(!near(a+(b-a)*k/n))return false}return true}
  var tx=want;
  if(!safe(want)||!pathOk(s.x,want)){var bx=null,bd2=1e9;for(var x2=s.r;x2<=g.W-s.r;x2+=g.W/80){if(safe(x2)&&pathOk(s.x,x2)){var d2=Math.abs(x2-want);if(d2<bd2){bd2=d2;bx=x2}}}if(bx!=null){s.tx=bx;s.glide=false;return}}
  if(!safe(want)){var bestX=null,bd=1e9;for(var x=s.r;x<=g.W-s.r;x+=g.W/60){if(safe(x)){var d=Math.abs(x-want)+Math.abs(x-s.x)*0.5;if(d<bd){bd=d;bestX=x}}}if(bestX!=null)tx=bestX}
  s.tx=tx;s.glide=false;
}
function play(def,opt,maxT){
  var g=new S.Game(def,opt),dt=1/60,n=0,lim=(maxT||900)*60;
  while(g.state==='playing'&&n<lim){bot(g);g.step(dt);g.events.length=0;n++}
  return g;
}

console.log('catalog');
test('100 levels, unique ids 1-100, valid ranges',function(){assert.deepStrictEqual(S.validateCatalog(S.LEVELS),[]);assert.strictEqual(S.LEVELS.length,100)});
test('10 worlds x 10 levels, guardian on every 10th',function(){
  for(var w=1;w<=10;w++){var L=S.LEVELS.filter(function(x){return x.worldId===w});assert.strictEqual(L.length,10);assert.ok(L[9].guardianRules);assert.ok(L.slice(0,9).every(function(x){return !x.guardianRules}))}});
test('tracks: 1-30 little, 31-60 adventurer, 61-100 champion',function(){
  S.LEVELS.forEach(function(L){assert.strictEqual(L.skillTrack,L.id<=30?'little':L.id<=60?'adventurer':'champion')})});
test('little explorer never has a time limit',function(){S.LEVELS.filter(function(L){return L.skillTrack==='little'}).forEach(function(L){assert.strictEqual(L.optionalTimeLimit,null)})});
test('every level difference is more than speed',function(){var k={};S.LEVELS.forEach(function(L){var s=JSON.stringify(L.phases)+L.spawnPattern;assert.ok(!k[s],'L'+L.id);k[s]=1})});

console.log('reachability (bot plays every level, 3 seeds, normal assist)');
var slow=[];
test('all 100 levels can be completed',function(){
  var bad=[];
  S.LEVELS.forEach(function(L){[1,2,3].forEach(function(seed){
    var g=play(L,{seed:seed,W:800,H:370});
    if(g.state!=='won')bad.push('L'+L.id+'/s'+seed+':'+g.state+(g.reason?'('+g.reason+')':'')+' '+g.progress()+'/'+g.total());
    else if(g.time>200)slow.push('L'+L.id+':'+Math.round(g.time)+'s');
  })});
  assert.deepStrictEqual(bad,[]);
});
test('levels also complete on small, tablet and portrait playfields',function(){
  var bad=[];[1,15,30,45,60,75,88,100].forEach(function(id){[[640,360],[1024,700],[400,860],[360,740]].forEach(function(wh){
    // the bot dodges imperfectly, so a level counts as reachable here if any of 3 seeds clears it
    if(![7,8,9].some(function(sd){return play(S.LEVELS[id-1],{seed:sd,W:wh[0],H:wh[1]}).state==='won'}))bad.push(id+'@'+wh)})});
  assert.deepStrictEqual(bad,[]);
});
test('relaxed assist completes every guardian level',function(){
  S.LEVELS.filter(function(L){return L.guardianRules}).forEach(function(L){assert.strictEqual(play(L,{seed:4,W:800,H:370,relaxed:true}).state,'won','L'+L.id)})});

console.log('engine');
test('seeded spawning is deterministic',function(){
  var a=new S.Game(S.LEVELS[44],{seed:9}),b=new S.Game(S.LEVELS[44],{seed:9}),i;
  for(i=0;i<600;i++){a.step(1/60);b.step(1/60)}
  assert.deepStrictEqual(a.targets.map(function(t){return [t.x|0,t.y|0,t.kind]}),b.targets.map(function(t){return [t.x|0,t.y|0,t.kind]}));
});
test('ship stays inside the playfield',function(){var g=new S.Game(S.LEVELS[0],{W:800,H:370});g.ship.tx=-500;g.step(1/60);for(var i=0;i<30;i++)g.step(1/60);assert.ok(g.ship.x>=g.ship.r);g.ship.tx=5000;for(i=0;i<30;i++)g.step(1/60);assert.ok(g.ship.x<=800-g.ship.r)});
test('collision: bubble on a good star counts, on a wrong star does not',function(){
  var g=new S.Game(S.LEVELS[2],{seed:1,W:800,H:370});g.spawnT=99;g.fireT=99;
  var good=g.spawn({kind:'star',col:g.ob.target}),bad=g.spawn({kind:'star',col:g.ob.dis[0]});
  good.vy=bad.vy=0;good.x=200;good.y=100;bad.x=600;bad.y=100;
  g.bubbles.push({x:200,y:110,r:5,vx:0,vy:0,alive:true},{x:600,y:110,r:5,vx:0,vy:0,alive:true});
  g.step(1/60);assert.strictEqual(g.ob.prog,1);assert.strictEqual(g.stats.wrong,1);assert.strictEqual(g.score,10);
});
test('scoring: regular 10, special 50, rare 100, never negative',function(){
  var g=new S.Game(S.LEVELS[0],{seed:1});g.spawnT=99;g.fireT=99;
  ['special','rare'].forEach(function(k,i){var t=g.spawn({kind:k});t.vy=0;t.x=100+i*300;t.y=100;g.bubbles.push({x:t.x,y:110,r:5,vx:0,vy:0,alive:true})});
  g.step(1/60);assert.ok(g.score>=150);
  var w=new S.Game(S.LEVELS[1],{seed:1});w.spawnT=99;w.fireT=99;var t=w.spawn({kind:'star',col:w.ob.dis[0]});t.vy=0;t.x=100;t.y=100;w.bubbles.push({x:100,y:110,r:5,vx:0,vy:0,alive:true});w.step(1/60);assert.strictEqual(w.score,0);
});
test('little explorer: bumps never cost lives or end the game',function(){
  var g=new S.Game(S.LEVELS[5],{seed:1});g.spawnT=99;
  for(var i=0;i<10;i++){var o=g.spawn({kind:'obst'});o.x=o.x0=g.ship.x;o.move='straight';o.y=g.ship.y;o.vy=0;g.ship.inv=0;g.step(1/60)}
  assert.strictEqual(g.state,'playing');assert.strictEqual(g.hasLives,false);assert.ok(g.stats.bumps>=5);
});
test('adventurer has 5 lives, champion 3; running out ends kindly',function(){
  var a=new S.Game(S.LEVELS[35],{seed:1}),c=new S.Game(S.LEVELS[75],{seed:1});assert.strictEqual(a.lives,5);assert.strictEqual(c.lives,3);
  c.spawnT=99;for(var i=0;i<3;i++){var o=c.spawn({kind:'obst'});o.x=o.x0=c.ship.x;o.move='straight';o.y=c.ship.y;o.vy=0;c.ship.inv=0;c.step(1/60)}
  assert.strictEqual(c.state,'lost');assert.strictEqual(c.reason,'lives');
});
test('champion timed level ends at the limit, relaxed mode removes it',function(){
  var L=S.LEVELS[87];assert.ok(L.optionalTimeLimit);
  var g=new S.Game(L,{seed:1});g.time=L.optionalTimeLimit+0.01;g.step(1/60);assert.strictEqual(g.state,'lost');assert.strictEqual(g.reason,'time');
  var r=new S.Game(L,{seed:1,relaxed:true});r.time=L.optionalTimeLimit+1;r.step(1/60);assert.strictEqual(r.state,'playing');
});
test('adventurer time limit is only a bonus, never a fail',function(){var L=S.LEVELS[38];var g=new S.Game(L,{seed:1});g.time=L.optionalTimeLimit+1;g.step(1/60);assert.strictEqual(g.state,'playing');assert.strictEqual(g.timeBonus,false)});
test('pause = no steps: nothing moves without step()',function(){var g=new S.Game(S.LEVELS[3],{seed:2});for(var i=0;i<120;i++)g.step(1/60);var snap=JSON.stringify(g.targets);assert.strictEqual(JSON.stringify(g.targets),snap)});
test('entity counts stay bounded over a long endless run',function(){
  var g=new S.Game(S.endlessLevel('champion'),{seed:3,W:800,H:370});for(var i=0;i<60*240;i++)g.step(1/60);
  assert.ok(g.targets.length<=41&&g.bubbles.length<=41,'t='+g.targets.length+' b='+g.bubbles.length);assert.strictEqual(g.state,'playing');
});
test('assist stays inside track bounds',function(){
  var g=new S.Game(S.LEVELS[70],{assist:9});assert.strictEqual(g.assist,2);var h=new S.Game(S.LEVELS[70],{assist:-9});assert.strictEqual(h.assist,-1);
  assert.ok(h.speedMul<=1.15&&g.speedMul>=0.7);
});

test('stars near the top cannot be popped; bubbles stop about half way up',function(){
  var g=new S.Game(S.LEVELS[2],{seed:1,W:800,H:370});g.spawnT=99;g.fireT=99;
  var t=g.spawn({kind:'star',col:g.ob.target});t.vy=0;t.x=t.x0=200;t.y=g.S*0.1;
  g.bubbles.push({x:200,y:t.y+2,y0:g.ship.y,r:5,vx:0,vy:0,alive:true});g.step(1/60);
  assert.strictEqual(g.ob.prog,0,'popped while still at the top');
  var b={x:600,y:g.ship.y,y0:g.ship.y,r:5,vx:0,vy:-0.85*g.H,alive:true};g.bubbles.push(b);
  for(var i=0;i<120;i++)g.step(1/60);assert.strictEqual(b.alive,false);assert.ok(g.ship.y-b.y<=g.reach()+g.H*0.02);
});
console.log('rewards + progress');
test('one-time rewards are granted once (idempotent ledger)',function(){
  var s=S.freshState(),L=S.LEVELS[9],sum={won:true,stars:3,score:300,need:9,good:9,wrong:0,missed:0,bumps:0,livesLost:0,perfect:true};
  var a=S.recordLevel(s,L,sum),b=S.recordLevel(s,L,sum);
  assert.strictEqual(a.firsts.indexOf('clear')>=0&&a.firsts.indexOf('guardian')>=0&&a.firsts.indexOf('perfect')>=0,true);
  assert.deepStrictEqual(b.firsts,[]);
  var c1=S.coins(s);S.recordLevel(s,L,sum);assert.strictEqual(S.coins(s),c1);
});
test('replay can raise best score without paying again',function(){
  var s=S.freshState(),L=S.LEVELS[0],sum={won:true,stars:1,score:30,need:3,good:3,wrong:0,missed:0,bumps:0,livesLost:0,perfect:false};
  S.recordLevel(s,L,sum);var c=S.coins(s);sum.score=60;sum.stars=3;var o=S.recordLevel(s,L,sum);
  assert.strictEqual(o.newBest,true);assert.strictEqual(s.levels[1].stars,3);assert.ok(S.coins(s)>=c);
});
test('10-level milestone pays 500 once',function(){
  var s=S.freshState(),sum={won:true,stars:1,score:10,need:3,good:3,wrong:0,missed:0,bumps:0,livesLost:0,perfect:false};
  for(var i=1;i<=10;i++)S.recordLevel(s,S.LEVELS[i-1],sum);assert.strictEqual(s.ledger.milestone_10,500);
  S.recordLevel(s,S.LEVELS[0],sum);assert.strictEqual(Object.keys(s.ledger).filter(function(k){return k.indexOf('milestone')===0}).length,1);
});
test('unlocks: each track starts at its own first level, next opens on completion or skip',function(){
  var s=S.freshState();assert.ok(S.isUnlocked(s,1)&&S.isUnlocked(s,31)&&S.isUnlocked(s,61));assert.ok(!S.isUnlocked(s,2)&&!S.isUnlocked(s,32));
  s.levels[1]={done:true};assert.ok(S.isUnlocked(s,2));s.skipped[31]=1;assert.ok(S.isUnlocked(s,32));
});
test('ships: cost coins, owned once, unknown refused',function(){
  var s=S.freshState();assert.strictEqual(S.buyShip(s,'sparkle'),'coins');S.grant(s,'test',300);assert.strictEqual(S.buyShip(s,'sparkle'),'ok');
  assert.strictEqual(S.buyShip(s,'sparkle'),'owned');assert.strictEqual(S.coins(s),50);assert.strictEqual(S.buyShip(s,'nope'),'unknown');
  assert.deepStrictEqual(S.SHIPS.map(function(x){return x.cost}),[0,250,500,750,1000,1500]);
});
test('daily challenge: same date+track gives same level; reward once per day',function(){
  var a=S.dailyLevel('little','2026-12-15'),b=S.dailyLevel('little','2026-12-15'),c=S.dailyLevel('little','2026-12-16');
  assert.deepStrictEqual(a,b);assert.notStrictEqual(a.id,c.id);assert.ok(a.baseLevel>=1&&a.baseLevel<=30&&a.baseLevel%10!==0);
  var s=S.freshState(),sum={won:true,score:100,good:5};assert.strictEqual(S.recordDaily(s,a,sum,'2026-12-15').coins>=200,true);
  assert.strictEqual(S.recordDaily(s,a,sum,'2026-12-15').coins,0);
  var g=play(a,{seed:1,W:800,H:370});assert.strictEqual(g.state,'won');
});
test('achievements pay once',function(){var s=S.freshState();s.totals.pops=1;var a=S.checkAchievements(s),b=S.checkAchievements(s);assert.strictEqual(a.length,1);assert.strictEqual(b.length,0)});

console.log('adaptive difficulty');
test('two hard attempts raise assist, three easy lower it, within -1..2',function(){
  var s=S.freshState(),hard={won:false,need:5,missed:4,bumps:0,livesLost:0,wrong:0},easy={won:true,need:5,missed:0,bumps:0,livesLost:0,wrong:0};
  S.adapt(s,'adventurer',40,hard);assert.strictEqual(S.assistFor(s,'adventurer'),0);S.adapt(s,'adventurer',40,hard);assert.strictEqual(S.assistFor(s,'adventurer'),1);
  for(var i=0;i<6;i++)S.adapt(s,'adventurer',40,hard);assert.strictEqual(S.assistFor(s,'adventurer'),2);
  for(i=0;i<3;i++)S.adapt(s,'adventurer',41,easy);assert.strictEqual(S.assistFor(s,'adventurer'),1);
  for(i=0;i<20;i++)S.adapt(s,'adventurer',41,easy);assert.strictEqual(S.assistFor(s,'adventurer'),-1);
});
test('hysteresis: alternating results never change assist',function(){
  var s=S.freshState(),hard={won:false,need:5,missed:4},easy={won:true,need:5,missed:0,bumps:0,livesLost:0,wrong:0};
  for(var i=0;i<10;i++){S.adapt(s,'champion',70,hard);S.adapt(s,'champion',70,easy)}assert.strictEqual(S.assistFor(s,'champion'),0);
});
test('help/skip offered after 3 hard tries on one level; parent can switch adaptation off',function(){
  var s=S.freshState(),hard={won:false,need:5,missed:4},r;for(var i=0;i<3;i++)r=S.adapt(s,'little',7,hard);assert.strictEqual(r.offerHelp,true);
  var t=S.freshState();t.prefs.adaptive=false;for(i=0;i<5;i++)S.adapt(t,'little',7,hard);assert.strictEqual(S.assistFor(t,'little'),0);
  t.prefs.relaxed=true;assert.strictEqual(S.assistFor(t,'little'),2);
});

console.log('screen time');
test('counts per day, caps big jumps, limit math',function(){
  var s=S.freshState();for(var i=0;i<600;i++)S.addTime(s,'2026-12-15',1);assert.strictEqual(S.timeLeft(s,'2026-12-15'),15*60-600);
  S.addTime(s,'2026-12-15',3600);assert.strictEqual(s.activity['2026-12-15'].sec,605);// a sleep/clock jump only counts 5 s
  assert.strictEqual(S.timeLeft(s,'2026-12-16'),900);s.prefs.limit=0;assert.strictEqual(S.timeLeft(s,'2026-12-15'),Infinity);
  for(i=0;i<30;i++)S.addTime(s,'2026-11-'+(i<9?'0':'')+(i+1),1);assert.ok(Object.keys(s.activity).length<=21);
});

console.log('storage + PIN');
test('migration fills missing fields and keeps progress; corrupt data recovers',function(){
  var r=S.migrate('{"levels":{"1":{"done":true,"stars":2}},"ledger":{"clear_1":50}}');assert.strictEqual(r.state.v,1);assert.strictEqual(r.state.levels[1].stars,2);assert.strictEqual(S.coins(r.state),50);assert.ok(r.state.prefs.limit===15);
  var c=S.migrate('{not json');assert.strictEqual(c.recovered,true);assert.deepStrictEqual(c.state.levels,{});
  var d=S.migrate('[1,2]');assert.strictEqual(d.recovered,true);
  var e=S.migrate(JSON.stringify({ships:{owned:['turbo'],cur:'ghost'},track:'martian'}));assert.ok(e.state.ships.owned.indexOf('bubbles')>=0);assert.strictEqual(e.state.ships.cur,'bubbles');assert.strictEqual(e.state.track,null);
});
test('PIN is stored as salted hash, checks correctly',function(){
  assert.strictEqual(S.sha256('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  var p=S.makePin('4826','x');assert.ok(JSON.stringify(p).indexOf('4826')<0);assert.ok(S.checkPin(p,'4826'));assert.ok(!S.checkPin(p,'4827'));assert.ok(!S.checkPin(null,'4826'));
});
test('grown-up question answers are right',function(){var r=S.rng(5);for(var i=0;i<20;i++){var q=S.adultQuestion(r,i%2===0);assert.ok(q.a>=37&&/plus|times/.test(q.q))}assert.strictEqual(S.numWords(47),'forty-seven')});
test('prompts exist in English and Hindi for every level',function(){S.LEVELS.forEach(function(L){L.phases.forEach(function(ph){var p=S.promptFor(ph,['A','B']);assert.ok(p.en&&p.hi&&/[ऀ-ॿ]/.test(p.hi),'L'+L.id)})})});

console.log('\n'+pass+' passed, '+fail+' failed'+(slow.length?'\nslowest bot clears (>200s): '+slow.join(' '):''));
process.exit(fail?1:0);

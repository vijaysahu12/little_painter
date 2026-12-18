'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),vm=require('vm');
var h=require('./helpers');
function load(){return require('../modules/voice/core.js')}

test('sums are read as words, so 6 + 7 and 6 x 7 never share a recording',function(){
  var V=load();
  assert.strictEqual(V.spoken('What is 6 × 7?'),'What is 6 times 7?');
  assert.strictEqual(V.spoken('12 ÷ 3 = ____'),'12 divided by 3 equals blank');
  assert.strictEqual(V.spoken('2,345 + 5 − 1'),'2345 plus 5 minus 1');
  assert.notStrictEqual(V.key('6 + 7'),V.key('6 × 7'));
  assert.strictEqual(V.key('🎉 Yay! It\'s FUN…'),V.key("yay it's fun"));
  assert.strictEqual(V.key('शाबाश, बहुत बढ़िया!'),'शाबाश बहुत बढ़िया');
});

test('a line is played whole when recorded, else sentence by sentence',function(){
  var V=load(),c={};
  c[V.key('Red')]='r.m4a';c[V.key('Super!')]='s.m4a';
  c[V.key('Yippee! Awesome champ!')]='y.m4a';c[V.key('A for Apple')]='a.m4a';
  assert.deepStrictEqual(V.plan('Red! Super!',c),['r.m4a','s.m4a']);
  assert.deepStrictEqual(V.plan('A for Apple! Yippee! Awesome champ!',c),['a.m4a','y.m4a']);
  assert.strictEqual(V.plan('Red! Something new!',c),null);
  assert.strictEqual(V.plan('',c),null);
  c[V.key('It is 7.5 cm.')]='d.m4a';
  assert.deepStrictEqual(V.plan('It is 7.5 cm.',c),['d.m4a']);
});

function fakeEnv(clips){
  var env={made:[],quiets:0,clips:function(){return clips},volume:function(){return 0.5},quiet:function(){env.quiets++},
    Audio:function(src){var a={src:src,volume:1,played:0,paused:0,play:function(){a.played++},pause:function(){a.paused++}};env.made.push(a);return a}};
  return env;
}

test('clips play one after another at the voice volume, and the phone voice is silenced',function(){
  var V=load(),env=fakeEnv({red:'r.m4a',super:'s.m4a'}),p=V.player(env),failed=0;
  assert.strictEqual(p.play('Red! Super!',function(){failed++}),true);
  assert.strictEqual(env.made.length,1);assert.strictEqual(env.made[0].src,'voice/r.m4a');
  assert.strictEqual(env.made[0].volume,0.5);assert.strictEqual(env.made[0].played,1);assert.strictEqual(env.quiets,1);
  env.made[0].onended();
  assert.strictEqual(env.made[1].src,'voice/s.m4a');assert.strictEqual(failed,0);
});

test('stop and a newer line cut the old one off for good',function(){
  var V=load(),env=fakeEnv({red:'r.m4a',super:'s.m4a',blue:'b.m4a'}),p=V.player(env);
  p.play('Red! Super!');p.stop();
  assert.strictEqual(env.made[0].paused,1);
  env.made[0].onended();assert.strictEqual(env.made.length,1);
  p.play('Red! Super!');p.play('Blue');
  env.made[1].onended();
  assert.deepStrictEqual(env.made.map(function(a){return a.src}),['voice/r.m4a','voice/r.m4a','voice/b.m4a']);
});

test('no recording, or one that will not play, falls back to the phone voice exactly once',function(){
  var V=load(),env=fakeEnv({red:'r.m4a'}),p=V.player(env),n=0;
  assert.strictEqual(p.play('Unknown words',function(){n++}),false);
  assert.strictEqual(n,0);
  assert.strictEqual(p.play('Red',function(){n++}),true);
  env.made[0].onerror();env.made[0].onerror();
  assert.strictEqual(n,1);
});

/* the page's own speaking functions, taken out of the built page */
function fn(html,name){
  var i=html.indexOf('\nfunction '+name+'('),d=0,j=html.indexOf('{',i);
  assert.ok(i>=0,name+' is missing');
  for(;j<html.length;j++){if(html[j]==='{')d++;else if(html[j]==='}'){d--;if(!d)break}}
  return html.slice(i,j+1);
}
function page(){return fs.readFileSync(h.buildCopy(),'utf8')}
function speakers(recorded,soundOn){
  var log=[],env={soundOn:soundOn!==false,RC:{settings:{narration:true},voiceVolume:function(){return 1}},
    RCVoiceUI:{play:function(t){log.push('clip?'+t);return recorded}},
    window:{Android:{speak:function(t){log.push('tts '+t)},speakKid:function(t){log.push('kid '+t)}}}};
  env.Android=env.window.Android;
  vm.createContext(env);var html=page();
  vm.runInContext(fn(html,'say')+fn(html,'kid'),env);
  return {env:env,log:log};
}

test('say and kid use the recording, and the phone voice only without one',function(){
  var a=speakers(true);a.env.say('Red');a.env.kid('Yay!');
  assert.deepStrictEqual(a.log,['clip?Red','clip?Yay!']);
  var b=speakers(false);b.env.say('Red');b.env.kid('Yay!');
  assert.deepStrictEqual(b.log,['clip?Red','tts Red','clip?Yay!','kid Yay!']);
  var c=speakers(true,false);c.env.say('Red');c.env.kid('Yay!');
  assert.deepStrictEqual(c.log,[]);
});

test('Hindi Shooting Star lines try the recording first, then the Hindi phone voice',function(){
  [true,false].forEach(function(recorded){
    var log=[],env={soundOn:true,RC:{settings:{narration:true},voiceVolume:function(){return 1}},ST:{prefs:{voice:true}},
      $:function(){return {}},hi:function(){return true},L2:function(l){return l.hi},
      RCVoiceUI:{play:function(t){log.push('clip?'+t);return recorded}},
      window:{Android:{speakLang:function(t,l){log.push(l+' '+t)}}}};
    env.Android=env.window.Android;vm.createContext(env);
    var html=page();
    vm.runInContext(fn(html,'hindiTts')+fn(html,'speak'),env);
    env.speak({en:'Great!',hi:'शाबाश!'});
    assert.deepStrictEqual(log,recorded?['clip?शाबाश!']:['clip?शाबाश!','hi-IN शाबाश!']);
  });
});

test('every hush stops a recording, and the page loads the list of recordings',function(){
  var html=page();
  assert.ok(/function hush\(\)\{[^\n]*RCVoiceUI\.stop\(\)/.test(html));
  var at=html.indexOf('RC.hush=function(){');
  assert.ok(html.slice(at,at+200).indexOf('RCVoiceUI.stop()')>=0);
  assert.ok(html.indexOf('<script src="voice/manifest.js"></script>')>0);
});

test('the iPhone app ships the voice folder',function(){
  var p=fs.readFileSync(path.join(h.ROOT,'ios/LittlePainter.xcodeproj/project.pbxproj'),'utf8');
  assert.ok(/lastKnownFileType = folder; name = voice; path = \.\.\/android\/app\/src\/main\/assets\/voice;/.test(p));
  assert.ok(/\/\* voice in Resources \*\/ = \{isa = PBXBuildFile/.test(p));
  assert.strictEqual(p.split('/* voice in Resources */').length-1,2,'declared and listed in the resources step');
});

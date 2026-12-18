'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs');
var h=require('./helpers'),core=require('../modules/shell/core.js');

function fakeCtx(){
  var ctx={destination:{name:'dest'},made:0,createGain:function(){ctx.made++;var n={gain:{value:1},to:null,connect:function(x){n.to=x}};return n}};
  return ctx;
}
function bus(s){
  var changes=[],settings=Object.assign({},core.RCSettings.DEFAULTS,s||{});
  var a=core.RCAudio.create(settings,function(){changes.push(Object.assign({},settings))});
  return {a:a,s:settings,changes:changes};
}

test('one master gain per audio context, set to volume squared',function(){
  var b=bus({volume:0.5}),ctx=fakeCtx(),n=b.a.out(ctx);
  assert.strictEqual(b.a.out(ctx),n);assert.strictEqual(ctx.made,1);
  assert.strictEqual(n.to,ctx.destination);assert.strictEqual(n.gain.value,0.25);
});
test('muting silences sounds already routed and reports the change',function(){
  var b=bus({volume:0.8}),n=b.a.out(fakeCtx());
  b.a.setMuted(true);
  assert.strictEqual(n.gain.value,0);assert.strictEqual(b.a.isMuted(),true);assert.strictEqual(b.changes.length,1);
  b.a.setMuted(false);
  assert.ok(Math.abs(n.gain.value-0.64)<1e-9);assert.strictEqual(b.a.isMuted(),false);
});
test('moving the slider while muted unmutes; zero counts as muted',function(){
  var b=bus({muted:true});
  b.a.setVolume(0.3);assert.strictEqual(b.s.muted,false);assert.strictEqual(b.s.volume,0.3);
  b.a.setVolume(0);assert.strictEqual(b.a.isMuted(),true);
  b.a.setVolume(9);assert.strictEqual(b.s.volume,1);
});
test('unmuting at zero volume brings back an audible level',function(){
  var b=bus({volume:0,muted:false});
  b.a.setMuted(false);assert.strictEqual(b.s.volume,0.8);assert.strictEqual(b.a.isMuted(),false);
});
test('every sound in the app goes through the master gain',function(){
  var html=fs.readFileSync(h.buildCopy(),'utf8'),direct=html.match(/\.connect\([\w$.]*\.destination\)/g)||[];
  assert.strictEqual(direct.length,1,'direct connections: '+direct.length);
  var shell=h.rcBlocks(html).filter(function(b){return b.name==='RC-SHELL-CORE'})[0].body;
  assert.ok(/\.connect\([\w$.]*\.destination\)/.test(shell));
});
test('both phone apps accept the voice volume',function(){
  var java=fs.readFileSync(h.ROOT+'/android/app/src/main/java/com/littlepainter/kids/MainActivity.java','utf8');
  var swift=fs.readFileSync(h.ROOT+'/ios/LittlePainter/LittlePainterApp.swift','utf8');
  assert.ok(/public void setVoiceVolume\(/.test(java));
  assert.strictEqual((java.match(/tts\.speak\([^;]*voiceParams\(\)/g)||[]).length,3);
  assert.ok(/setVoiceVolume:function/.test(swift));assert.ok(/name: "voiceVolume"/.test(swift));
});

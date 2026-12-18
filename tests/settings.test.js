'use strict';
var test=require('node:test'),assert=require('node:assert');
var h=require('./helpers'),core=require('../modules/shell/core.js');
function store(init,broken){return core.RCStore.create(h.fakeStorage(init,broken))}
var S=function(){return core.RCSettings};
var DEF={v:1,volume:0.8,muted:false,narration:true,vibration:true,grade:null};

test('no saved settings gives defaults',function(){assert.deepStrictEqual(S().load(store()),DEF)});
test('corrupt JSON gives defaults',function(){assert.deepStrictEqual(S().load(store({rc_settings_v1:'{oops'})),DEF)});
test('wrong types in saved settings are ignored field by field',function(){
  var s=S().load(store({rc_settings_v1:'{"v":1,"volume":"loud","muted":"yes","narration":false}'}));
  assert.strictEqual(s.volume,0.8);assert.strictEqual(s.muted,false);assert.strictEqual(s.narration,false);
});
test('the old mute flag is carried over',function(){assert.strictEqual(S().load(store({lp_snd:'0'})).muted,true)});
test('new settings win over the old mute flag',function(){
  assert.strictEqual(S().load(store({lp_snd:'0',rc_settings_v1:'{"v":1,"muted":false}'})).muted,false);
});
test('volume is clamped, squared for the ear, and zero when muted',function(){
  assert.strictEqual(S().load(store({rc_settings_v1:'{"v":1,"volume":7}'})).volume,1);
  assert.strictEqual(S().load(store({rc_settings_v1:'{"v":1,"volume":-2}'})).volume,0);
  assert.strictEqual(S().gain(0.5),0.25);
  assert.strictEqual(S().effectiveVolume({volume:0.8,muted:true}),0);
  assert.strictEqual(S().effectiveVolume({volume:0.8,muted:false}),0.8);
});
test('save writes settings and keeps the old flag in step',function(){
  var mem=h.fakeStorage(),st=core.RCStore.create(mem),s=S().load(st);
  s.muted=true;S().save(st,s);
  assert.strictEqual(S().load(st).muted,true);assert.strictEqual(mem.m.lp_snd,'0');
});
test('blocked storage never throws',function(){
  var st=store({},true);
  assert.deepStrictEqual(S().load(st),DEF);
  S().save(st,DEF);st.remove('x');
  assert.strictEqual(st.get('x',5),5);
});

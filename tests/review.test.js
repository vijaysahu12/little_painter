'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs');
var h=require('./helpers'),core=require('../modules/shell/core.js');
var DAY=864e5,now=1000*DAY;
function st(o){return Object.assign({installedAt:now-3*DAY,sessions:3,completed:5,lastAskedAt:null},o||{})}

test('the rating sheet waits for launches, finished activities, days and a long gap',function(){
  var ask=function(s){return core.RCReview.shouldAsk(s,now)};
  assert.strictEqual(ask(st()),true);
  assert.strictEqual(ask(st({sessions:2})),false);
  assert.strictEqual(ask(st({completed:4})),false);
  assert.strictEqual(ask(st({installedAt:now-2*DAY})),false);
  assert.strictEqual(ask(st({lastAskedAt:now-119*DAY})),false);
  assert.strictEqual(ask(st({lastAskedAt:now-120*DAY})),true);
});
test('launches, finished activities and asks are remembered',function(){
  var store=core.RCStore.create(h.fakeStorage()),R=core.RCReview;
  R.session(store,now);R.session(store,now+DAY);R.completed(store,now+DAY);R.asked(store,now+2*DAY);
  assert.deepStrictEqual(R.load(store,now+9*DAY),{installedAt:now,sessions:2,completed:1,lastAskedAt:now+2*DAY});
});
test('junk in the saved rating data starts afresh',function(){
  var store=core.RCStore.create(h.fakeStorage({rc_review_v1:'{"sessions":"many"}'}));
  assert.deepStrictEqual(core.RCReview.load(store,now),{installedAt:now,sessions:0,completed:0,lastAskedAt:null});
});
test('feedback is kept on the device, trimmed to 500 characters, newest twenty only',function(){
  var store=core.RCStore.create(h.fakeStorage()),F=core.RCFeedback,i;
  assert.strictEqual(F.add(store,{stars:0,text:'   '},now),null);
  var e=F.add(store,{stars:9,text:new Array(700).join('a')},now);
  assert.strictEqual(e.stars,5);assert.strictEqual(e.text.length,500);
  for(i=0;i<25;i++)F.add(store,{stars:4,text:'n'+i},now+i);
  var all=store.get('rc_feedback_v1',[]);assert.strictEqual(all.length,20);assert.strictEqual(all[19].text,'n24');
});
test('both phone apps offer review, store page and email',function(){
  var java=fs.readFileSync(h.ROOT+'/android/app/src/main/java/com/littlepainter/kids/MainActivity.java','utf8');
  var swift=fs.readFileSync(h.ROOT+'/ios/LittlePainter/LittlePainterApp.swift','utf8');
  var gradle=fs.readFileSync(h.ROOT+'/android/app/build.gradle','utf8'),props=fs.readFileSync(h.ROOT+'/android/gradle.properties','utf8');
  ['requestReview','openStorePage','composeEmail'].forEach(function(f){
    assert.ok(new RegExp('public \\w+ '+f+'\\(').test(java),'java '+f);assert.ok(swift.indexOf(f+':function')>0,'swift '+f);
  });
  assert.ok(gradle.indexOf("com.google.android.play:review:2.0.2")>0);
  assert.ok(/^android\.useAndroidX=true$/m.test(props));
});

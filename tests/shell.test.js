'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs');
var h=require('./helpers'),core=require('../modules/shell/core.js');

test('the platform is detected, with iOS recognised although it also defines window.Android',function(){
  var p=core.RCPlatform.detect;
  assert.strictEqual(p({webkit:{messageHandlers:{}},Android:{}}),'ios');
  assert.strictEqual(p({Android:{}}),'android');
  assert.strictEqual(p({}),'web');
});
test('the Android app can be closed from the page',function(){
  var java=fs.readFileSync(h.ROOT+'/android/app/src/main/java/com/littlepainter/kids/MainActivity.java','utf8');
  assert.ok(/public void exitApp\(\)/.test(java));assert.ok(/finishAndRemoveTask\(\)/.test(java));
});
test('the built page has the exit question, settings and quick mute on each activity rail',function(){
  var html=fs.readFileSync(h.buildCopy(),'utf8');
  ['rcDialog','rcSettings','rcGear','rcExit','rcVol','rcSound','rcNarr','rcVib'].forEach(function(id){
    assert.ok(html.indexOf('id="'+id+'"')>0,id+' missing');
  });
  assert.ok(html.indexOf('Are you sure you want to exit?')>0);
  assert.strictEqual((html.split('<script>\n/* ====')[0].match(/class="tool rcMute"/g)||[]).length,3);
});

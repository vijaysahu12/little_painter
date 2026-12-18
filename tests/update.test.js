'use strict';
/* a newer version in the store, and the way to rate the app */
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
var h=require('./helpers');
var U=require('../modules/shell/core.js').RCUpdate;
function read(p){return fs.readFileSync(path.join(h.ROOT,p),'utf8')}

test('a store version is newer only when a number in it is bigger',function(){
  [['3.0','2.9'],['2.10','2.9'],['3.0.1','3.0'],['10.0','9.9']].forEach(function(c){
    assert.strictEqual(U.newer(c[0],c[1]),true,c.join(' > '));
  });
  [['2.9','2.9'],['2.7','3.0'],['3','3.0'],['3.0.0','3.0'],['','3.0'],['abc','3.0'],[undefined,'3.0'],['4.0',undefined],['4.0-beta','3.0']]
    .forEach(function(c){assert.strictEqual(U.newer(c[0],c[1]),false,String(c))});
});
test('the App Store id is set, so iPhones show the rate button and can open the update',function(){
  assert.ok(/iosAppId:'6846786761'/.test(read('modules/shell/ui.js')));
});
test('Android offers Google Play\'s own immediate update',function(){
  assert.ok(/com\.google\.android\.play:app-update:2\.1\.0/.test(read('android/app/build.gradle')));
  var java=read('android/app/src/main/java/com/littlepainter/kids/MainActivity.java');
  assert.ok(/AppUpdateType\.IMMEDIATE/.test(java));
  assert.ok(/DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS/.test(java),'an interrupted update is picked up again');
  assert.ok(!/android\.permission\.INTERNET/.test(read('android/app/src/main/AndroidManifest.xml')));
});
test('iPhones ask the App Store which version is out, and tell the page',function(){
  var swift=read('ios/LittlePainter/LittlePainterApp.swift');
  assert.ok(/itunes\.apple\.com\/lookup\?bundleId=/.test(swift));
  assert.ok(/RC\.updateAvailable/.test(swift));
  assert.ok(/checkForUpdate/.test(swift)&&/updatePage/.test(swift));
});
test('the privacy policy says the app asks the store about updates',function(){
  ['docs/index.html','store/privacy_policy.html','modules/shell/ui.html'].forEach(function(f){
    assert.ok(/when a new version of the app is out/i.test(read(f)),f);
  });
});

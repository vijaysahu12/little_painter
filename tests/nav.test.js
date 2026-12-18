'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs');
var h=require('./helpers'),core=require('../modules/shell/core.js');

function app(){
  var n=core.RCNav.create();
  n.register('start',{parent:null});n.register('games',{parent:'start'});n.register('levels',{parent:'games'});
  return n;
}
test('back walks up to the start screen, then gives up',function(){
  var n=app();n.go('levels');
  assert.strictEqual(n.back(),true);assert.strictEqual(n.current(),'games');
  assert.strictEqual(n.back(),true);assert.strictEqual(n.current(),'start');
  assert.strictEqual(n.back(),false);
});
test('a screen can handle back itself',function(){
  var n=app(),called=0;n.register('sort',{parent:'levels',onBack:function(){called++}});n.go('sort');
  assert.strictEqual(n.back(),true);assert.strictEqual(called,1);assert.strictEqual(n.parentOf('sort'),'levels');
});
test('back closes the top dialog and stays on the screen',function(){
  var n=app(),closed=[];n.go('games');
  n.pushOverlay(function(){closed.push('a')});n.pushOverlay(function(){closed.push('b')});
  assert.strictEqual(n.hasOverlay(),true);
  n.back();assert.deepStrictEqual(closed,['b']);assert.strictEqual(n.current(),'games');
  n.back();assert.deepStrictEqual(closed,['b','a']);assert.strictEqual(n.hasOverlay(),false);
});
test('a second Back tap within 300 ms is ignored',function(){
  var t=core.RCTap.create(300);
  assert.strictEqual(t.allow(1000),true);assert.strictEqual(t.allow(1200),false);assert.strictEqual(t.allow(1301),true);
});
test('every screen but the start screen has one Back button, and no old home buttons remain',function(){
  var html=fs.readFileSync(h.buildCopy(),'utf8').split('<!-- RC-SHELL-HTML-BEGIN -->')[0];
  var parts=html.split(/<div id="([A-Za-z]+)" class="screen[^"]*">/),i,seen=[];
  for(i=1;i<parts.length;i+=2){
    var id=parts[i],n=(parts[i+1].match(/class="[^"]*\brcBack\b/g)||[]).length;seen.push(id);
    assert.strictEqual(n,id==='start'?0:1,id+' has '+n);
  }
  assert.ok(seen.length>=13,seen.join(','));
  assert.ok(!/id="(hBack|gBack|tHome|bHome|ssHBack|ssTBack)"[^>]*>🏠/.test(html));
});

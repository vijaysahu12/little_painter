'use strict';
var test=require('node:test'),assert=require('node:assert');
var h=require('./helpers');
var P=require('../modules/learn/core.js').RCProgress,Q=require('../modules/quiz/core.js').RCQuiz;
var RCStore=require('../modules/shell/core.js').RCStore;
function sum(percent,stars){return {score:percent,max:100,percent:percent,stars:stars,answers:[]}}

test('the best score never goes down',function(){
  var s=P.record(P.empty(),'t1',sum(80,2),60000,5);
  s=P.record(s,'t1',sum(40,0),1000,6);
  assert.strictEqual(P.best(s,'t1').percent,80);assert.strictEqual(P.best(s,'t1').stars,2);assert.strictEqual(P.best(s,'t1').timeMs,60000);
  s=P.record(s,'t1',sum(100,3),70000,7);
  assert.strictEqual(P.best(s,'t1').stars,3);assert.strictEqual(P.best(s,'t1').at,7);
  assert.strictEqual(P.best(s,'none'),null);
});
test('a story reopens at its saved panel, and from the start once finished',function(){
  var s=P.panel(P.empty(),'t1','journey',3,false);
  assert.strictEqual(P.resume(s,'t1','journey'),3);assert.strictEqual(P.resume(s,'t1','mystery'),0);
  s=P.panel(s,'t1','journey',5,true);
  assert.strictEqual(P.resume(s,'t1','journey'),0);assert.strictEqual(P.finished(s,'t1','journey'),true);
  s=P.panel(s,'t1','journey',2,false);
  assert.strictEqual(P.finished(s,'t1','journey'),true,'reading again keeps the tick');
});
test('questions answered wrong are remembered until answered right',function(){
  var s=P.answers(P.empty(),'t1',[{id:'q1',correct:false},{id:'q2',correct:false},{id:'q3',correct:true}]);
  assert.deepStrictEqual(P.wrong(s,'t1'),['q1','q2']);
  s=P.answers(s,'t1',[{id:'q1',correct:true},{id:'q3',correct:false}]);
  assert.deepStrictEqual(P.wrong(s,'t1'),['q2','q3']);
});
test('saved progress that is junk starts empty',function(){
  ['{oops','7','null','{"v":1,"topics":5}','"x"'].forEach(function(raw){
    var s=P.load(RCStore.create(h.fakeStorage({rc_progress_v1:raw})));
    assert.deepStrictEqual(s,P.empty(),raw);
  });
  var store=RCStore.create(h.fakeStorage({rc_progress_v1:'{"v":1,"topics":{"t1":null}}'}));
  var s=P.record(P.load(store),'t1',sum(50,1),10,1);P.save(store,s);
  assert.strictEqual(P.best(P.load(store),'t1').stars,1);
});
test('practice gives ten questions with last time\'s wrong ones first',function(){
  var qs=[],i;for(i=0;i<20;i++)qs.push({id:'q'+i,type:i%3?'mcq':'recall',options:['a','b','c','d'],answer:'a',text:{en:'____'}});
  var got=Q.practice({questions:qs},['q7','q15','gone'],{count:10,rng:function(){return .3}});
  assert.strictEqual(got.length,10);
  assert.deepStrictEqual(got.slice(0,2).map(function(q){return q.id}).sort(),['q15','q7']);
  assert.strictEqual(new Set(got.map(function(q){return q.id})).size,10);
});
test('the summary lists each answered question',function(){
  var s=Q.session([{id:'a',type:'mcq',answer:'x'},{id:'b',type:'mcq',answer:'x'}]);
  Q.answer(s,'x');Q.next(s);Q.answer(s,'y');
  assert.deepStrictEqual(Q.summary(s).answers,[{id:'a',correct:true},{id:'b',correct:false}]);
});

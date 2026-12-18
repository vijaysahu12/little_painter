'use strict';
var test=require('node:test'),assert=require('node:assert');
var Q=require('../modules/quiz/core.js').RCQuiz;
function recall(answer,extra){return Object.assign({type:'recall',answer:answer,accept:[],strict:false},extra||{})}
function right(a,typed,extra){return Q.check(recall(a,extra),typed)}

test('case, spaces, a leading article and a final full stop are ignored',function(){
  assert.deepStrictEqual(right('Uttarakhand','  uttarakhand '),{correct:true,almost:false,correctAnswer:'Uttarakhand'});
  assert.strictEqual(right('Ganga','the Ganga').correct,true);
  assert.strictEqual(right('New Delhi','new   delhi.').correct,true);
});
test('one slip in a long word counts, and is marked so the spelling is shown',function(){
  ['uttrakhand','uttarakhandd','uttarakhamd','uttarkahand'].forEach(function(t){
    var r=right('Uttarakhand',t);assert.strictEqual(r.correct,true,t);assert.strictEqual(r.almost,true,t);
  });
  assert.strictEqual(right('Himachal Pradesh','himachal pradsh').correct,true);
  assert.strictEqual(right('Uttarakhand','uttrakand').correct,false);
  assert.strictEqual(right('India','indai').correct,false);
  assert.strictEqual(right('Uttar Pradesh','utar pradesh').correct,false,'short word must be exact');
});
test('spelling questions allow no slips',function(){
  assert.strictEqual(right('receive','recieve',{strict:true}).correct,false);
});
test('number words match digits; numbers are never fuzzy',function(){
  assert.strictEqual(right('12','twelve').correct,true);
  assert.strictEqual(right('12','13').correct,false);
  assert.strictEqual(right('100000','100001').correct,false);
  assert.strictEqual(right('twelve','12').correct,true);
});
test('other accepted answers and empty input',function(){
  assert.strictEqual(right('Mumbai','bombay',{accept:['Bombay']}).correct,true);
  assert.strictEqual(right('Mumbai','   ').correct,false);
});
test('multiple choice is exact',function(){
  var q={type:'mcq',answer:'Shimla',options:['Shimla','Agra']};
  assert.strictEqual(Q.check(q,'Shimla').correct,true);assert.strictEqual(Q.check(q,'Agra').correct,false);
});
test('stars at 50, 70 and 90 per cent',function(){
  assert.deepStrictEqual([49,50,70,90].map(Q.stars),[0,1,2,3]);
});
test('the mix and longest typed answer follow the class',function(){
  assert.deepStrictEqual(Q.mix(1),{mcq:4,recall:2,letters:8});
  assert.deepStrictEqual(Q.mix(3),{mcq:5,recall:3,letters:16});
  assert.deepStrictEqual(Q.mix(10),{mcq:6,recall:4,letters:24});
});
function topic(){
  var qs=[],i;
  for(i=0;i<6;i++)qs.push({id:'m'+i,type:'mcq',text:{en:'m'+i},options:['a','b','c','d'],answer:'a'});
  for(i=0;i<4;i++)qs.push({id:'r'+i,type:'recall',text:{en:'r'+i},answer:'b'});
  qs[0].textByStory={journey:{en:'told as a journey'}};
  return {questions:qs};
}
function rng(){var s=7;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
test('a quiz has the asked mix, multiple choice first, shuffled, with story wording',function(){
  var t=topic(),qs=Q.build(t,'journey',{rng:rng(),mcq:6,recall:3});
  assert.deepStrictEqual(qs.map(function(q){return q.type}),['mcq','mcq','mcq','mcq','mcq','mcq','recall','recall','recall']);
  assert.notDeepStrictEqual(qs.slice(0,6).map(function(q){return q.id}),['m0','m1','m2','m3','m4','m5']);
  assert.strictEqual(qs.filter(function(q){return q.id==='m0'})[0].text.en,'told as a journey');
  assert.strictEqual(t.questions[0].text.en,'m0','the topic itself is not changed');
  assert.deepStrictEqual(qs[0].options.slice().sort(),['a','b','c','d']);
  assert.strictEqual(Q.build(t,'mystery',{rng:rng(),mcq:20,recall:20}).length,10);
});
test('a session scores each question once: 10 for a choice, 15 for typing',function(){
  var s=Q.session([{type:'mcq',answer:'a'},{type:'recall',answer:'b'}]);
  assert.strictEqual(Q.answer(s,'x').correct,false);
  assert.strictEqual(Q.answer(s,'a'),null,'no second try');
  assert.strictEqual(Q.next(s),true);
  assert.strictEqual(Q.answer(s,'b').correct,true);
  assert.strictEqual(Q.next(s),false);assert.strictEqual(s.done,true);
  assert.deepStrictEqual(Q.summary(s),{score:15,max:25,percent:60,stars:1,right:1,total:2,answers:[{id:undefined,correct:false},{id:undefined,correct:true}]});
});

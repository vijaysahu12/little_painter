'use strict';
/* the Class 3 pilot: what the plan promises, checked on the lesson sources */
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
var h=require('./helpers');
var RCStory=require('../modules/story/core.js').RCStory,Q=require('../modules/quiz/core.js').RCQuiz;

function topics(subject){
  var dir=path.join(h.ROOT,'content_src/g3',subject);
  return fs.readdirSync(dir).filter(function(f){return /\.json$/.test(f)}).map(function(f){return JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))});
}
var all=topics('maths').concat(topics('gk'));

test('the pilot is 5 Maths and 5 GK topics, 30 stories and 200 questions',function(){
  assert.strictEqual(topics('maths').length,5);assert.strictEqual(topics('gk').length,5);
  var stories=0,questions=0;
  all.forEach(function(t){stories+=t.stories.length;questions+=t.questions.length});
  assert.strictEqual(stories,30);assert.strictEqual(questions,200);
});
test('each topic has three angles that all teach what is tested',function(){
  all.forEach(function(t){
    assert.deepStrictEqual(t.stories.map(function(s){return s.angle}),['journey','everyday','mystery'],t.id);
    assert.deepStrictEqual(RCStory.validateTopic(t),[],t.id);
  });
});
test('each topic can fill homework and practice without repeating itself',function(){
  all.forEach(function(t){
    var mcq=t.questions.filter(function(q){return q.type==='mcq'}),recall=t.questions.filter(function(q){return q.type==='recall'});
    assert.ok(mcq.length>=10&&recall.length>=6,t.id+' has '+mcq.length+' mcq, '+recall.length+' recall');
    var texts=t.questions.map(function(q){return q.text.en.toLowerCase()});
    assert.strictEqual(new Set(texts).size,texts.length,t.id+' repeats a question');
    t.questions.forEach(function(q){
      assert.ok(q.explain&&q.explain.en,t.id+' '+q.id+' has no explanation');
      assert.ok(Q.check(q,q.answer),t.id+' '+q.id+' does not accept its own answer');
    });
  });
});
test('every written sum has the right answer',function(){
  var n=0;
  topics('maths').forEach(function(t){
    t.questions.forEach(function(q){
      var m=/^(\d+) ([×÷+−]) (\d+) = ____/.exec(q.text.en);
      if(!m)return;
      var a=+m[1],b=+m[3],want={'×':a*b,'÷':a/b,'+':a+b,'−':a-b}[m[2]];n++;
      assert.strictEqual(q.answer.replace(/,/g,''),String(want),t.id+' '+q.id+': '+q.text.en);
    });
  });
  assert.ok(n>=10,'only '+n+' written sums');
});

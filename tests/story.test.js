'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
var h=require('./helpers');
var core=require('../modules/story/core.js'),art=require('../modules/story/puppets.js');
var S=core.RCStory,A=art.RCArt;
function story(n){var p=[];for(var i=0;i<n;i++)p.push({bg:'home',caption:{en:'x'},facts:[]});return {id:'journey',panels:p}}

test('open, next and prev walk the panels; done only after the last one',function(){
  var s=S.open(story(3),0);
  assert.deepStrictEqual(s,{storyId:'journey',i:0,n:3,done:false});
  assert.strictEqual(S.prev(s).i,0);
  s=S.next(S.next(s));assert.strictEqual(s.i,2);assert.strictEqual(s.done,false);
  s=S.next(s);assert.strictEqual(s.done,true);assert.strictEqual(s.i,2);
  assert.strictEqual(S.prev(s).done,false);
});
test('a saved panel outside the story starts from the beginning',function(){
  assert.strictEqual(S.open(story(3),2).i,2);
  [3,99,-1,'x',undefined,1.5].forEach(function(v){assert.strictEqual(S.open(story(3),v).i,0,String(v))});
});
test('a fact that no panel teaches is reported',function(){
  var t={facts:{f1:'a',f2:'b'},questions:[{id:'q1',fact:'f1'},{id:'q2',fact:'f2'}],
    stories:[{id:'journey',panels:[{facts:['f1']}]},{id:'mystery',panels:[{facts:['f1','f2']}]}]};
  var problems=S.validateTopic(t);
  assert.strictEqual(problems.length,1);assert.ok(/journey/.test(problems[0])&&/f2/.test(problems[0]),problems[0]);
  t.stories[0].panels[0].facts.push('f2');assert.deepStrictEqual(S.validateTopic(t),[]);
});
test('every character, pose and background the content tool allows can be drawn',function(){
  var py=fs.readFileSync(path.join(h.ROOT,'tools/build_content.py'),'utf8');
  function list(name){return py.match(new RegExp('^'+name+' = \\(([\\s\\S]*?)\\)$','m'))[1].match(/[a-z]+/g)}
  assert.deepStrictEqual(A.PUPPETS,list('PUPPETS'));assert.deepStrictEqual(A.POSES,list('POSES'));
  assert.deepStrictEqual(A.BACKGROUNDS,list('BACKGROUNDS'));
  var seen={};
  A.PUPPETS.forEach(function(p){A.POSES.forEach(function(pose){
    var g=A.puppet(p,pose);assert.ok(/^<g[\s>]/.test(g)&&/<\/g>$/.test(g)&&g.length>200&&!/undefined|NaN/.test(g),p+' '+pose);
    assert.ok(!seen[g],p+' '+pose+' looks the same as '+seen[g]);seen[g]=p+' '+pose;
  })});
  var bgs={};
  A.BACKGROUNDS.forEach(function(b){var g=A.background(b);assert.ok(g.length>100&&!/undefined|NaN/.test(g),b);assert.ok(!bgs[g],b);bgs[g]=1});
});
test('a panel becomes one picture; text in content cannot inject markup',function(){
  var svg=A.panel({bg:'park',actors:[{puppet:'girl',pose:'wave',x:120,y:260,enter:'slide'}],
    props:[{emoji:'<img src=x>',x:300,y:200,size:40}]});
  assert.ok(svg.indexOf('viewBox="0 0 400 300"')>0);
  assert.ok(svg.indexOf('rcA-slide')>0);assert.strictEqual(svg.indexOf('<img'),-1);
  assert.strictEqual(A.panel({bg:'nowhere'}).indexOf('undefined'),-1);
});
test('movement stops when the phone asks for less motion',function(){
  var css=fs.readFileSync(path.join(h.ROOT,'modules/story/ui.css'),'utf8');
  assert.ok(/prefers-reduced-motion:\s*reduce[^}]*\{[^}]*animation:\s*none/.test(css));
});

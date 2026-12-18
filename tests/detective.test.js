'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
var h=require('./helpers'),D=require('../modules/detective/core.js');

function good(){
  return {id:'t',level:1,title:'Who took the mango?',intro:'The mango is gone!',
    scene:{bg:'home',props:[{emoji:'🥭',x:320,y:70,size:40}]},
    suspects:[{id:'monkey',name:'Golu the monkey',art:'🐒'},{id:'dog',name:'Bruno the dog',art:'🐕'},{id:'cat',name:'Mini the cat',art:'🐈'}],
    clues:[{id:'peel',text:'A mango peel is up in the tree.',spot:{x:320,y:60,r:30},rulesOut:['dog']},
           {id:'milk',text:'The milk bowl is still full.',spot:{x:120,y:300,r:30},rulesOut:['cat']}],
    culprit:'monkey',explain:'Only the monkey can climb the tree.'};
}

test('a case with every other suspect ruled out is fine',function(){
  assert.deepStrictEqual(D.validate(good()),[]);
});
test('validate catches a suspect nobody rules out, and a culprit who is ruled out',function(){
  var c=good();c.clues[0].rulesOut=[];
  assert.ok(D.validate(c).some(function(e){return /dog/.test(e)}),'dog is never ruled out');
  c=good();c.clues[0].rulesOut=['monkey','dog'];
  assert.ok(D.validate(c).some(function(e){return /monkey/.test(e)}),'the culprit is ruled out');
});
test('validate catches unknown names and repeated ids',function(){
  var c=good();c.clues[1].rulesOut=['parrot'];
  assert.ok(D.validate(c).length);
  c=good();c.clues[1].id='peel';
  assert.ok(D.validate(c).length);
  c=good();c.culprit='parrot';
  assert.ok(D.validate(c).length);
});

test('accusing before every clue is found asks the child to look again',function(){
  var c=good(),r=D.accuse(c,['peel'],'monkey');
  assert.strictEqual(r.correct,false);assert.strictEqual(r.needClues,1);
  assert.strictEqual(D.accuse(c,[],'monkey').needClues,2);
});
test('with every clue found, the culprit is right and anyone else is cleared by a clue',function(){
  var c=good(),all=['peel','milk'];
  var r=D.accuse(c,all,'monkey');
  assert.strictEqual(r.correct,true);assert.strictEqual(r.needClues,0);assert.strictEqual(r.reason,c.explain);
  r=D.accuse(c,all,'dog');
  assert.strictEqual(r.correct,false);assert.strictEqual(r.needClues,0);
  assert.strictEqual(r.reason,'A mango peel is up in the tree.');
  assert.strictEqual(D.accuse(c,all,'cat').reason,'The milk bowl is still full.');
});
test('a clue is found by tapping near its spot, and only once',function(){
  var c=good(),g=D.create(c);
  assert.strictEqual(D.look(g,320,60),'peel');
  assert.strictEqual(D.look(g,320,60),null,'the same clue is not found twice');
  assert.deepStrictEqual(g.found,['peel']);
  assert.strictEqual(D.look(g,10,10),null,'nothing hidden there');
  assert.strictEqual(D.look(g,140,290),'milk','near enough counts');
  assert.strictEqual(D.left(g),0);
});

test('every shipped case passes the same checks',function(){
  var dir=path.join(h.ROOT,'content_src/detective'),seen={};
  var list=JSON.parse(fs.readFileSync(path.join(dir,'cases.json'),'utf8'));
  assert.ok(list.length>=5,'only '+list.length+' cases');
  list.forEach(function(c){
    assert.ok(!seen[c.id],'twice: '+c.id);seen[c.id]=1;
    assert.deepStrictEqual(D.validate(c),[],c.id);
    assert.ok(c.suspects.length>=3&&c.suspects.length<=4,c.id+' suspects');
    assert.ok(c.title&&c.intro&&c.explain,c.id+' words');
    c.clues.forEach(function(k){
      assert.ok(k.spot.r>=28,c.id+' '+k.id+' is too small to tap');
      assert.ok(k.spot.x-k.spot.r>=0&&k.spot.x+k.spot.r<=D.W&&k.spot.y-k.spot.r>=0&&k.spot.y+k.spot.r<=D.H,c.id+' '+k.id+' is off the picture');
    });
    (c.scene.props||[]).forEach(function(p){
      assert.ok(p.x>=0&&p.x<=D.W&&p.y>=0&&p.y<=D.H,c.id+' a picture is off the scene');
    });
    var words=JSON.stringify(c).toLowerCase();
    ['blood','dead','kill','die','gun','knife','police','jail','steal','thief','ghost','scary'].forEach(function(w){
      assert.ok(words.indexOf(w)<0,c.id+' uses the frightening word "'+w+'"');
    });
  });
  var w={};new Function('window',fs.readFileSync(path.join(h.ROOT,'android/app/src/main/assets/content/detective.js'),'utf8'))(w);
  assert.deepStrictEqual(w.RC_DETECTIVE,list,'run python3 tools/build_content.py');
});

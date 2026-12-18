'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
var h=require('./helpers'),X=require('../modules/crossword/core.js');

test('VIJAY and VIVEK cross at the I',function(){
  var l=X.layout(['VIJAY','VIVEK'],1,{max:7});
  assert.ok(l);assert.deepStrictEqual(X.validate(l),[]);
  var cells={};
  l.words.forEach(function(w){for(var i=0;i<w.w.length;i++){var k=(w.r+(w.dir==='d'?i:0))+','+(w.c+(w.dir==='a'?i:0));(cells[k]=cells[k]||[]).push(i)}});
  var cross=Object.keys(cells).filter(function(k){return cells[k].length===2});
  assert.strictEqual(cross.length,1);assert.deepStrictEqual(cells[cross[0]],[1,1]);
});
test('words with no shared letter, or too big for the grid, give nothing',function(){
  assert.strictEqual(X.layout(['CAT','DOG'],1,{max:7}),null);
  assert.strictEqual(X.layout(['ELEPHANT','TIGER'],1,{max:7}),null);
});
test('validate notices a clash and letters that run together',function(){
  assert.ok(X.validate({rows:2,cols:3,words:[{w:'CAT',r:0,c:0,dir:'a'},{w:'DOG',r:0,c:0,dir:'d'}]}).length);
  assert.ok(X.validate({rows:2,cols:3,words:[{w:'CAT',r:0,c:0,dir:'a'},{w:'CAT',r:1,c:0,dir:'a'}]}).length);
});

function puzzle(level){return {id:'t',category:'animals',level:level,words:[{w:'VIJAY',clue:'a'},{w:'VIVEK',clue:'b'}]}}
function solve(g,word,skip){
  var w=g.words[word],done=null,i;
  for(i=0;i<w.cells.length;i++){
    var k=w.cells[i];if(g.cells[k].locked)continue;
    if(i===skip)continue;
    X.pick(g,k);done=X.put(g,g.cells[k].letter);
  }
  return done;
}
test('easy puzzles start with the crossing letter filled; harder ones do not',function(){
  var e=X.create(puzzle('easy'),1),m=X.create(puzzle('medium'),1);
  function given(g){return Object.keys(g.cells).filter(function(k){return g.cells[k].locked}).length}
  assert.strictEqual(given(e),1);assert.strictEqual(given(m),0);
});
test('a wrong letter can be changed; a right word locks; the last word finishes the puzzle',function(){
  var g=X.create(puzzle('medium'),1),k=g.words[0].cells[0];
  X.pick(g,k);var r=X.put(g,'Z');
  assert.strictEqual(g.cells[k].value,'Z');assert.strictEqual(g.cells[k].locked,false);assert.deepStrictEqual(r.done,[]);
  X.pick(g,k);X.put(g,g.cells[k].letter);
  r=solve(g,0);
  assert.deepStrictEqual(r.done,[0]);assert.strictEqual(r.complete,false);
  g.words[0].cells.forEach(function(c){assert.ok(g.cells[c].locked)});
  assert.strictEqual(X.pick(g,k),false);
  r=solve(g,1);
  assert.deepStrictEqual(r.done,[1]);assert.strictEqual(r.complete,true);assert.strictEqual(X.stars(g),3);
});
test('the next empty square of the word is picked after each letter',function(){
  var g=X.create(puzzle('medium'),1),w=g.words[0];
  X.pick(g,w.cells[0]);X.put(g,g.cells[w.cells[0]].letter);
  assert.strictEqual(g.sel,w.cells[1]);
});
test('hints fill a letter and cost stars',function(){
  var g=X.create(puzzle('medium'),1),r=X.hint(g);
  assert.ok(g.cells[r.cell].locked);assert.strictEqual(X.stars(g),2);
  X.hint(g);assert.strictEqual(X.stars(g),2);
  X.hint(g);assert.strictEqual(X.stars(g),1);
});
test('the letter row has every letter needed plus spare ones by level',function(){
  [['easy',0],['medium',2],['hard',4]].forEach(function(t){
    var g=X.create(puzzle(t[0]),3),b=X.bank(g),need={};
    Object.keys(g.cells).forEach(function(k){if(!g.cells[k].locked)need[g.cells[k].letter]=1});
    Object.keys(need).forEach(function(c){assert.ok(b.indexOf(c)>=0,c+' missing')});
    assert.strictEqual(b.length,Object.keys(need).length+t[1]);
    assert.strictEqual(b.length,b.filter(function(c,i){return b.indexOf(c)===i}).length);
  });
});

test('every shipped puzzle fits its level, has a clue for each word and can be laid out',function(){
  var dir=path.join(h.ROOT,'content_src/crossword'),seen={},cats={};
  var list=JSON.parse(fs.readFileSync(path.join(dir,'puzzles.json'),'utf8'));
  assert.ok(list.length>=12);
  list.forEach(function(p){
    var L=X.LEVELS[p.level];assert.ok(L,p.id);assert.ok(!seen[p.id]);seen[p.id]=1;cats[p.category]=1;
    assert.ok(p.words.length>=L.min&&p.words.length<=L.max,p.id+' word count');
    p.words.forEach(function(w){assert.ok(/^[A-Z]{3,10}$/.test(w.w)&&w.clue,p.id+' '+w.w);if(p.level==='easy')assert.ok(w.pic,p.id+' picture '+w.w)});
    [1,2,3,4,5].forEach(function(seed){
      var g=X.create(p,seed);assert.ok(g,p.id+' cannot be laid out, seed '+seed);
      assert.deepStrictEqual(X.validate(g.layout),[],p.id);
    });
  });
  ['names','animals','fruits','places','olympiad'].forEach(function(c){assert.ok(cats[c],'no '+c+' puzzle')});
  var w={};new Function('window',fs.readFileSync(path.join(h.ROOT,'android/app/src/main/assets/content/crossword.js'),'utf8'))(w);
  assert.deepStrictEqual(w.RC_CROSSWORD,list,'run python3 tools/build_content.py');
});

'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
var h=require('./helpers'),V=require('../modules/voice/core.js');
var VOICE=path.join(h.ROOT,'android/app/src/main/assets/voice');
function lines(){return require('../tools/voice/collect.js')()}
function packs(){
  var out=[];global.RC={content:{addPack:function(p){out.push(p)}}};
  ['g3-gk','g3-maths'].forEach(function(n){
    var f=path.join(h.ROOT,'android/app/src/main/assets/content',n+'.js');
    delete require.cache[require.resolve(f)];require(f);
  });
  delete global.RC;return out;
}

test('the list holds every kind of line the app speaks, once each',function(){
  var list=lines(),keys={},clips={};
  list.forEach(function(l){
    assert.ok(l.key&&l.text,'empty line');assert.strictEqual(l.key,V.key(l.text));
    assert.ok(!keys[l.key],'twice: '+l.text);keys[l.key]=1;clips[l.key]='x';
    assert.ok(l.lang==='en'||l.lang==='hi');
    assert.ok(!/[{}<>]|undefined|\[object/.test(l.text),'broken line: '+l.text);
  });
  ['Red','Sky blue','Alphabets','Numbers','A for Apple','Z for Zebra','Ten','Painting','Games','Colour Sort','Shooting Star',
   'Learn','General knowledge','Yay!','Level 7','Level 7 done!','Red! Super!','A for Apple! Yippee! Awesome champ!',
   'Ten! Hip hip hurray!','Correct! Well done!','Good try!','Pop the circles!','Help Shape Owl! Clear the magic clouds!',
   'Let\'s help Shape Owl!','Sunny! Wonderful!','Ask a grown-up to change this','seven','Shield!',
   'शाबाश, बहुत बढ़िया!','आज कौन खेल रहा है?','सात'].forEach(function(s){
    assert.ok(V.plan(s,clips),'not listed: '+s);
  });
});

test('every question, answer and story line in the lessons is listed',function(){
  var clips={},n=0;lines().forEach(function(l){clips[l.key]='x'});
  packs().forEach(function(p){p.topics.forEach(function(t){
    t.questions.forEach(function(q){
      var texts=[q.text.en],k;for(k in q.textByStory||{})texts.push(q.textByStory[k].en);
      texts.forEach(function(s){n++;assert.ok(V.plan(s.replace('____','blank'),clips),'question: '+s)});
      var why=q.explain&&q.explain.en?' '+q.explain.en:'';
      assert.ok(V.plan('The answer is '+q.answer+'.'+why,clips),'answer of: '+q.text.en);
    });
    (t.stories||[]).forEach(function(s){s.panels.forEach(function(x){n++;assert.ok(V.plan(x.caption.en,clips),'story: '+x.caption.en)})});
  })});
  assert.ok(n>300,'only '+n);
});

test('every line has a recording that the page knows about',function(){
  var src=fs.readFileSync(path.join(VOICE,'manifest.js'),'utf8'),w={};
  new Function('window',src)(w);
  var missing=lines().filter(function(l){var f=w.RC_VOICE[l.key];return !f||!fs.existsSync(path.join(VOICE,f))});
  assert.strictEqual(missing.length,0,missing.length+' lines have no recording, first: '+(missing[0]||{}).text);
});

test('every crossword word and clue is listed',function(){
  var clips={};lines().forEach(function(l){clips[l.key]='x'});
  var list=JSON.parse(fs.readFileSync(path.join(h.ROOT,'content_src/crossword/puzzles.json'),'utf8'));
  list.forEach(function(p){p.words.forEach(function(w){
    assert.ok(V.plan(w.clue,clips),'clue: '+w.clue);assert.ok(V.plan(w.w.toLowerCase(),clips),'word: '+w.w);
  })});
});

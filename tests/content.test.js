'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),vm=require('vm');
var h=require('./helpers');
var SAMPLE=path.join(h.ROOT,'content_src/g3/gk/states.json');
var OUT=path.join(h.ROOT,'android/app/src/main/assets/content');

function sample(){return JSON.parse(fs.readFileSync(SAMPLE,'utf8'))}
function tmp(){return fs.mkdtempSync(path.join(os.tmpdir(),'rcc-'))}
function run(src,out){return cp.spawnSync('python3',[path.join(h.ROOT,'tools/build_content.py'),'--src',src,'--out',out],{encoding:'utf8'})}
function build(topics){
  var src=tmp(),out=tmp(),dir=path.join(src,'g3/gk');fs.mkdirSync(dir,{recursive:true});
  topics.forEach(function(t,i){fs.writeFileSync(path.join(dir,'t'+i+'.json'),typeof t==='string'?t:JSON.stringify(t))});
  var r=run(src,out);r.out=out;return r;
}
function rejects(change,why){
  var t=sample();change(t);var r=build([t]);
  assert.notStrictEqual(r.status,0,'should reject: '+why);
  assert.ok(r.stderr.indexOf('t0.json')>=0&&r.stderr.indexOf(t.id)>=0,'names file and topic: '+r.stderr);
  assert.ok(r.stderr.toLowerCase().indexOf(why)>=0,'expected "'+why+'" in: '+r.stderr);
  assert.deepStrictEqual(fs.readdirSync(r.out),[],'nothing is written when a topic is wrong');
}

test('the sample topic builds into a pack and a manifest',function(){
  var r=build([sample()]);assert.strictEqual(r.status,0,r.stderr);
  var got={},ctx={RC:{content:{addPack:function(p){got.pack=p},setManifest:function(m){got.man=m}}}};
  vm.runInNewContext(fs.readFileSync(path.join(r.out,'g3-gk.js'),'utf8'),ctx);
  vm.runInNewContext(fs.readFileSync(path.join(r.out,'manifest.js'),'utf8'),ctx);
  assert.strictEqual(got.pack.id,'g3-gk');
  assert.strictEqual(got.pack.topics[0].id,'g3-gk-north-states');
  assert.strictEqual(got.man[0].pack,'g3-gk');assert.strictEqual(got.man[0].title.en,'Three northern states');
});
test('the checked-in content matches content_src',function(){
  var out=tmp(),r=run(path.join(h.ROOT,'content_src'),out);assert.strictEqual(r.status,0,r.stderr);
  assert.deepStrictEqual(fs.readdirSync(OUT).sort(),fs.readdirSync(out).sort());
  fs.readdirSync(out).forEach(function(f){assert.strictEqual(fs.readFileSync(path.join(OUT,f),'utf8'),fs.readFileSync(path.join(out,f),'utf8'),f+' is stale')});
});
test('a story must teach every fact the questions test',function(){
  rejects(function(t){t.stories[0].panels.forEach(function(p){p.facts=p.facts.filter(function(f){return f!=='f3'})})},'f3');
});
test('multiple choice needs four different options with the answer among them',function(){
  rejects(function(t){t.questions[0].options.pop()},'4 different options');
  rejects(function(t){t.questions[0].options[1]=t.questions[0].options[0]},'4 different options');
  rejects(function(t){t.questions[0].answer='Delhi'},'4 different options');
});
test('every question sentence has exactly one blank',function(){
  rejects(function(t){t.questions[0].text.en='The capital is Lucknow.'},'____');
  rejects(function(t){t.questions[0].textByStory={journey:{en:'____ and ____'}}},'____');
});
test('captions and panel counts stay within the class limits',function(){
  rejects(function(t){t.stories[0].panels[0].caption.en=new Array(12).join('very long ')},'caption');
  rejects(function(t){t.stories[1].panels.splice(0,2)},'panels');
  rejects(function(t){var p=t.stories[0].panels;while(p.length<9)p.push(p[p.length-1])},'panels');
});
test('ids are unique and the art exists',function(){
  rejects(function(t){t.questions[1].id=t.questions[0].id},'duplicate');
  rejects(function(t){t.stories[1].id=t.stories[0].id},'duplicate');
  rejects(function(t){t.stories[0].panels[0].bg='moon'},'background');
  rejects(function(t){t.stories[0].panels[0].actors[0].puppet='robot'},'puppet');
  rejects(function(t){t.stories[0].panels[0].actors[0].pose='fly'},'pose');
  var r=build([sample(),sample()]);assert.notStrictEqual(r.status,0);assert.ok(/duplicate/i.test(r.stderr),r.stderr);
});
test('a typed answer must be possible on the on-screen keypad',function(){
  var typed=function(a){return function(t){t.questions.filter(function(q){return q.type==='recall'})[0].answer=a}};
  rejects(typed('9 November'),'keypad');
  rejects(typed('Jammu and Kashmir state'),'keypad');
});
test('a file that is not JSON is reported by name',function(){
  var r=build(['{oops']);assert.notStrictEqual(r.status,0);assert.ok(r.stderr.indexOf('t0.json')>=0,r.stderr);
});

/* ---------- loading in the app ---------- */
var RCContent=require(path.join(h.ROOT,'modules/learn/core.js')).RCContent;
function fakePage(){
  var asked=[],timers=[];
  var env={inject:function(src,done){asked.push({src:src,done:done})},
    setTimeout:function(fn,ms){timers.push({fn:fn,ms:ms,on:true});return timers.length-1},
    clearTimeout:function(i){timers[i].on=false}};
  return {env:env,asked:asked,timers:timers};
}
var PACK={id:'g3-gk',topics:[{id:'a',grade:3,subject:'gk'}]};
test('a pack loads once and is then remembered',async function(){
  var page=fakePage(),c=RCContent.create(page.env),p=c.load('g3-gk');
  assert.strictEqual(page.asked[0].src,'content/g3-gk.js');
  c.addPack(PACK);page.asked[0].done(true);
  assert.strictEqual((await p).id,'g3-gk');assert.strictEqual(page.timers[0].on,false);
  await c.load('g3-gk');assert.strictEqual(page.asked.length,1);
});
test('a missing, broken or silent pack fails, and can be tried again',async function(){
  var page=fakePage(),c=RCContent.create(page.env);
  var missing=c.load('g3-gk');page.asked[0].done(false);await assert.rejects(missing);
  var broken=c.load('g3-gk');page.asked[1].done(true);await assert.rejects(broken);
  var silent=c.load('g3-gk');assert.strictEqual(page.timers[2].ms,5000);page.timers[2].fn();await assert.rejects(silent);
  var again=c.load('g3-gk');assert.strictEqual(page.asked.length,4);c.addPack(PACK);page.asked[3].done(true);await again;
});
test('pack names cannot point outside the content folder',async function(){
  var page=fakePage(),c=RCContent.create(page.env);
  await assert.rejects(c.load('../secret'));assert.strictEqual(page.asked.length,0);
});
test('the topic list comes from the manifest, filtered and in order',async function(){
  var page=fakePage(),c=RCContent.create(page.env),p=c.manifest();
  assert.strictEqual(page.asked[0].src,'content/manifest.js');
  c.setManifest([{id:'b',pack:'g3-gk',grade:3,subject:'gk',order:2},{id:'m',pack:'g2-maths',grade:2,subject:'maths',order:1},{id:'a',pack:'g3-gk',grade:3,subject:'gk',order:1}]);
  page.asked[0].done(true);
  assert.deepStrictEqual((await p).map(function(t){return t.id}),['m','a','b']);
  assert.deepStrictEqual(c.topics(3,'gk').map(function(t){return t.id}),['a','b']);
});
test('the built page has a Learn tile and a Learn screen with Back',function(){
  var html=fs.readFileSync(h.buildCopy(),'utf8'),part=html.split('<!-- RC-LEARN-HTML-BEGIN -->')[1];
  assert.ok(html.indexOf('id="goLearn"')>0,'Learn tile');
  assert.ok(part,'learn markup missing');part=part.split('<!-- RC-LEARN-HTML-END -->')[0];
  assert.strictEqual((part.match(/class="rcBack/g)||[]).length,1);
  ['rcLearn','rcTopics','rcLearnMsg'].forEach(function(id){assert.ok(part.indexOf('id="'+id+'"')>0,id)});
});
test('the iPhone project ships the content folder',function(){
  var p=fs.readFileSync(path.join(h.ROOT,'ios/LittlePainter.xcodeproj/project.pbxproj'),'utf8');
  var ref=p.match(/(\w{24}) \/\* content \*\/ = \{isa = PBXFileReference; lastKnownFileType = folder; name = content; path = \.\.\/android\/app\/src\/main\/assets\/content; sourceTree = SOURCE_ROOT; \};/);
  assert.ok(ref,'folder reference');
  var file=p.match(new RegExp('(\\w{24}) /\\* content in Resources \\*/ = \\{isa = PBXBuildFile; fileRef = '+ref[1]));
  assert.ok(file,'build file');
  var phase=p.split('/* Begin PBXResourcesBuildPhase section */')[1].split('/* End PBXResourcesBuildPhase section */')[0];
  assert.ok(phase.indexOf(file[1])>0,'listed in Resources');
});

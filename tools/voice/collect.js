#!/usr/bin/env node
/* Lists every line the app can speak, so that each one can be recorded.
   node tools/voice/collect.js            writes tools/voice/lines.json
   Run it again after changing pictures, lessons or game words. */
'use strict';
var fs=require('fs'),path=require('path'),vm=require('vm');
var ROOT=path.join(__dirname,'..','..'),ASSETS=path.join(ROOT,'android/app/src/main/assets');
var V=require(path.join(ROOT,'modules/voice/core.js'));

function read(p){return fs.readFileSync(path.join(ROOT,p),'utf8')}

/* the source text of the array or object that starts at or after `from` */
function block(src,from){
  var i=from,d=0,q,start=-1;
  for(;i<src.length;i++){
    var c=src[i];
    if(c==='/'&&src[i+1]==='*'){i=src.indexOf('*/',i+2)+1;continue}
    if(c==="'"||c==='"'){q=c;for(i++;src[i]!==q;i++)if(src[i]==='\\')i++;continue}
    if(c==='['||c==='{'){if(start<0)start=i;d++}
    else if(c===']'||c==='}'){d--;if(!d)return src.slice(start,i+1)}
  }
  throw new Error('no end for the block at '+from);
}
function at(src,mark){var i=src.indexOf(mark);if(i<0)throw new Error('not found: '+mark);return i}
function data(src,mark){return vm.runInNewContext('('+block(src,at(src,mark))+')')}
function literals(src,re){var out=[],m;while((m=re.exec(src)))out.push(vm.runInNewContext("'"+m[1]+"'"));return out}

module.exports=function collect(){
  var page=read('android/app/src/main/assets/index.html'),seen={},list=[];
  function add(text,lang){
    var k=V.key(text);
    if(!k||seen[k])return;
    seen[k]=1;list.push({text:V.spoken(text),key:k,lang:lang||(/[\u0900-\u097F]/.test(text)?'hi':'en')});
  }

  /* fixed words written straight into say() and kid() */
  literals(page,/\b(?:say|kid)\('((?:\\.|[^'\\\n])*)'\)/g).forEach(function(s){add(s)});
  ['Well done!','Good try!','Good going!','Nice!','Keep going champ!','Super!','Good going champ!','Wow!'].forEach(function(s){add(s)});

  /* painting, numbers and Colour Sort */
  data(page,'var CATS=[').forEach(function(c){add(c.say||c.name)});
  data(page,'var COLORS=[').forEach(function(c){add(c[1])});
  data(page,'var SC=[').forEach(function(c){add(c[1]);add(c[1]+'!')});
  var pics=block(page,at(page,'var PICS=['));
  literals(pics,/\bname:'((?:\\.|[^'\\\n])*)'/g).forEach(function(s){add(s)});
  data(page,"[['A','Apple'").forEach(function(a){add(a[0]+' for '+a[1])});
  data(page,'var NUMS=[').forEach(function(n){if(n)add(n.w)});
  data(page,'var PRAISE=[').concat(data(page,'var WINS=[')).forEach(function(s){add(s)});
  data(page,'var LEVELS=[[').forEach(function(l,i){add('Level '+(i+1));add('Level '+(i+1)+' done!')});

  /* Learn */
  var names=data(read('modules/learn/ui.js'),'NAMES={');
  Object.keys(names).forEach(function(k){add(names[k])});
  var topics=[];
  var sandbox={window:{},RC:{content:{addPack:function(p){topics=topics.concat(p.topics)}}}};
  vm.createContext(sandbox);
  fs.readdirSync(path.join(ASSETS,'content')).sort().forEach(function(f){
    if(f!=='manifest.js'&&/\.js$/.test(f))vm.runInContext(fs.readFileSync(path.join(ASSETS,'content',f),'utf8'),sandbox);
  });
  sandbox.window.RC_CROSSWORD=sandbox.window.RC_CROSSWORD||[];
  sandbox.window.RC_ART=sandbox.window.RC_ART||[];
  topics.forEach(function(t){
    t.questions.forEach(function(q){
      add(q.text.en.replace('____','blank'));
      Object.keys(q.textByStory||{}).forEach(function(k){add(q.textByStory[k].en.replace('____','blank'))});
      add('The answer is '+q.answer+'.');
      if(q.explain&&q.explain.en)add(q.explain.en);
    });
    (t.stories||[]).forEach(function(s){s.panels.forEach(function(p){add(p.caption.en)})});
  });

  /* the colour guide names */
  [sandbox.window.RC_ART,sandbox.window.RC_FOLK].forEach(function(set){
    (set||[]).forEach(function(p){(p.palette||[]).forEach(function(c){add(c[1])})});
  });

  /* the folk art of India */
  (sandbox.window.RC_FOLK||[]).forEach(function(d){add(d.say||d.name);add(d.name);add('Indian art')});

  /* crossword: each clue, and each word said as a word rather than as letters */
  (sandbox.window.RC_CROSSWORD||[]).forEach(function(p){p.words.forEach(function(w){
    add(w.clue);add(w.w.charAt(0)+w.w.slice(1).toLowerCase());
  })});

  /* detective: what the child is told, and the names to choose from */
  (sandbox.window.RC_DETECTIVE||[]).forEach(function(c){
    add(c.title);add(c.intro);add('Detective VJ');
    c.suspects.forEach(function(s){add(s.name);add('Not '+s.name+'.');add('Yes! '+s.name+'.')});
    c.clues.forEach(function(k){add(k.text);add(k.text+' Now, who did it?')});
    add(c.explain);
  });
  for(var n=1;n<=4;n++)add('Look again! '+n+(n===1?' clue is':' clues are')+' still hidden.');

  /* Shooting Star, in English and Hindi */
  var C=require(path.join(ROOT,'games/shooting_star/core.js')),ui=read('games/shooting_star/ui.js');
  function both(o){add(o.en,'en');add(o.hi,'hi')}
  function prompt(ph,g){both(C.promptFor(ph,g))}
  Object.keys(C.LINES).forEach(function(k){both(C.LINES[k])});
  var re=/\{en:'((?:\\.|[^'\\\n])*)',hi:'((?:\\.|[^'\\\n])*)'\}/g,m;
  while((m=re.exec(ui)))both({en:vm.runInNewContext("'"+m[1]+"'"),hi:vm.runInNewContext("'"+m[2]+"'")});
  var ask=data(ui,'ask:[');both({en:ask[0],hi:ask[1]});
  C.TRACK_IDS.forEach(function(id){both({en:C.TRACKS[id].name,hi:C.TRACKS[id].hi})});
  C.SHIPS.forEach(function(s){both({en:s.name,hi:s.hi});both({en:s.name+'! Wonderful!',hi:s.hi+'! शानदार!'})});
  Object.keys(C.POWERS).forEach(function(k){both({en:C.POWERS[k].en+'!',hi:C.POWERS[k].hi+'!'})});
  C.WORLDS.forEach(function(w){
    both({en:'Let\'s help '+w.guardian+'!',hi:w.gHi+' की मदद करें!'});
    prompt({type:'clear'},[w.guardian,w.gHi]);
  });
  C.NUM_EN.forEach(function(n,i){if(i)both({en:n,hi:C.NUM_HI[i]})});
  var i,n;
  for(i=0;i<C.COLORS.length;i++){prompt({type:'color',target:i});prompt({type:'logic',sub:'not',not:i})}
  Object.keys(C.SHAPE_WORDS).forEach(function(k){prompt({type:'shape',target:k})});
  for(n=1;n<C.NUM_EN.length;n++){prompt({type:'count',sub:'n',need:n});prompt({type:'count',sub:'dots',target:n})}
  C.DINO.forEach(function(d,j){prompt({type:'match',target:j})});
  Object.keys(C.CATS).forEach(function(k){prompt({type:'choice',target:k})});
  [{type:'collect',sub:'catch'},{type:'collect',sub:'pop'},{type:'pattern'},{type:'sequence'},
   {type:'logic',sub:'asc'},{type:'logic',sub:'even'},{type:'clear'},{type:'free'}].forEach(function(p){prompt(p,null)});
  return list;
};

if(require.main===module){
  var list=module.exports();
  fs.writeFileSync(path.join(__dirname,'lines.json'),JSON.stringify(list,null,0).replace(/\},\{/g,'},\n{')+'\n');
  var words=list.reduce(function(a,l){return a+l.text.split(' ').length},0);
  console.log(list.length+' lines ('+list.filter(function(l){return l.lang==='hi'}).length+' Hindi), '+words+' words');
}

/* ==================== SHOOTING STAR: core (no DOM) ====================
   Everything here is plain data + pure logic so it can be unit-tested in Node:
   level catalog, objectives, the simulation, rewards ledger, ships, achievements,
   daily challenge, adaptive difficulty, screen-time accounting, PIN hashing, storage
   migration. The screens and canvas drawing live in the SS-UI block below it. */
var SSCore=(function(){
'use strict';
var VERSION=1;

/* ---------- small helpers ---------- */
function rng(seed){var a=(seed>>>0)||1;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function hashStr(s){var h=2166136261>>>0,i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0}
function lerp(a,b,t){return a+(b-a)*t}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function pickR(r,a){return a[Math.floor(r()*a.length)]}
function dateKey(d){d=d||new Date();var m=d.getMonth()+1,dd=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(dd<10?'0':'')+dd}

/* ---------- skill tracks (age bands are only suggestions) ---------- */
var TRACKS={
  little:    {id:'little',    name:'Little Explorer', hi:'नन्हा खोजी',        ages:'3–5', first:1, last:30, lives:0, speed:[0.10,0.18],spawn:[1.4,2.2], size:[0.14,0.20],obst:0.10,timeMode:'none',    voiceDefault:true, emoji:'🐣'},
  adventurer:{id:'adventurer',name:'Space Adventurer',hi:'अंतरिक्ष यात्री',    ages:'6–7', first:31,last:60, lives:5, speed:[0.18,0.30],spawn:[0.9,1.5], size:[0.10,0.15],obst:0.16,timeMode:'optional',voiceDefault:true, emoji:'🚀'},
  champion:  {id:'champion',  name:'Galaxy Champion', hi:'गैलेक्सी चैंपियन', ages:'8–10',first:61,last:100,lives:3, speed:[0.25,0.45],spawn:[0.55,1.1],size:[0.07,0.13],obst:0.20,timeMode:'bounded', voiceDefault:false,emoji:'🏆'}
};
var TRACK_IDS=['little','adventurer','champion'];
function trackOf(id){return id<=30?'little':id<=60?'adventurer':'champion'}

/* ---------- art vocabulary (all drawn in code or system emoji; no outside images) ---------- */
var COLORS=[
  {k:'red',   c:'#ff5a5f',sym:'heart',  en:'red',   hi:'लाल',    hiO:'लाल'},
  {k:'blue',  c:'#3a8dff',sym:'circle', en:'blue',  hi:'नीला',   hiO:'नीले'},
  {k:'yellow',c:'#ffd23f',sym:'tri',    en:'yellow',hi:'पीला',   hiO:'पीले'},
  {k:'green', c:'#35c96a',sym:'square', en:'green', hi:'हरा',    hiO:'हरे'},
  {k:'purple',c:'#a66bff',sym:'diamond',en:'purple',hi:'बैंगनी', hiO:'बैंगनी'},
  {k:'orange',c:'#ff9f2e',sym:'moon',   en:'orange',hi:'नारंगी', hiO:'नारंगी'}
];
var CI={r:0,b:1,y:2,g:3,p:4,o:5};
var SHAPES={c:'circle',s:'square',t:'tri',h:'heart',x:'star',d:'diamond'};
var SHAPE_WORDS={circle:['circle','circles','गोला','गोले'],square:['square','squares','चौकोर','चौकोर'],tri:['triangle','triangles','तिकोना','तिकोने'],
  heart:['heart','hearts','दिल','दिल'],star:['star','stars','तारा','तारे'],diamond:['diamond','diamonds','हीरा','हीरे'],moon:['moon','moons','चाँद','चाँद']};
var CANDY=['🍬','🍭','🧁','🍩','🍪','🍓'];
var DINO=[{e:'🦕',en:'dinos',hi:'डायनासोर'},{e:'🥚',en:'eggs',hi:'अंडे'},{e:'🌿',en:'leaves',hi:'पत्ते'},{e:'🦴',en:'bones',hi:'हड्डियाँ'},{e:'🌸',en:'flowers',hi:'फूल'},{e:'🐢',en:'turtles',hi:'कछुए'}];
var OCEAN=['🐟','🐚','🐙','🐠','🦀','🐳'];
var CATS={
  fruit:  {en:'fruits',hi:'फल',e:['🍎','🍌','🍇','🍓','🍊']},
  vehicle:{en:'vehicles',hi:'गाड़ियाँ',e:['🚗','🚌','🚲','🚂','⛵']},
  animal: {en:'animals',hi:'जानवर',e:['🐶','🐱','🐰','🐼','🐸']},
  fly:    {en:'things that fly',hi:'उड़ने वाली चीज़ें',e:['🦋','🐦','🎈','✈️','🪁']},
  wear:   {en:'clothes',hi:'कपड़े',e:['👕','👟','🧢','🧦','👗']}
};
var NUM_EN=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
var NUM_HI=['शून्य','एक','दो','तीन','चार','पाँच','छह','सात','आठ','नौ','दस','ग्यारह','बारह'];

/* ---------- worlds ---------- */
var WORLDS=[
  {id:1, key:'rainbow',name:'Rainbow Galaxy',  hi:'इंद्रधनुष गैलेक्सी',obj:'color',   bg:['#2a1b6e','#6f3db0'],planet:'#ff8ad8',emoji:'🌈',guardian:'Rainbow Moon',   gHi:'इंद्रधनुषी चाँद'},
  {id:2, key:'shape',  name:'Shape Planet',    hi:'आकार ग्रह',          obj:'shape',   bg:['#123a6b','#2f7fb8'],planet:'#ffd23f',emoji:'🔷',guardian:'Shape Owl',      gHi:'आकार उल्लू'},
  {id:3, key:'magic',  name:'Magic Stars',     hi:'जादुई तारे',          obj:'count',   bg:['#1b1446','#3b2a8a'],planet:'#9be7ff',emoji:'✨',guardian:'Star Fairy',     gHi:'तारा परी'},
  {id:4, key:'candy',  name:'Candy Universe',  hi:'कैंडी ब्रह्मांड',     obj:'collect', bg:['#5a1a5e','#c2489a'],planet:'#ffe0f0',emoji:'🍭',guardian:'Candy Cloud',    gHi:'कैंडी बादल'},
  {id:5, key:'dino',   name:'Dinosaur Planet', hi:'डायनासोर ग्रह',       obj:'match',   bg:['#163f2a','#3f8f4f'],planet:'#ffb74d',emoji:'🦕',guardian:'Grandpa Dino',   gHi:'दादा डायनासोर'},
  {id:6, key:'ocean',  name:'Ocean Galaxy',    hi:'समुद्री गैलेक्सी',    obj:'pattern', bg:['#0b2f5a','#1a7fa8'],planet:'#7ff0e0',emoji:'🐠',guardian:'Wise Whale',     gHi:'समझदार व्हेल'},
  {id:7, key:'robot',  name:'Robot World',     hi:'रोबोट दुनिया',        obj:'choice',  bg:['#24303f','#4c6a85'],planet:'#9fd3ff',emoji:'🤖',guardian:'Helper Bot',     gHi:'मददगार रोबोट'},
  {id:8, key:'mystery',name:'Mystery Planet',  hi:'रहस्य ग्रह',          obj:'sequence',bg:['#2d1240','#6a2f86'],planet:'#c9a0ff',emoji:'🔮',guardian:'Puzzle Cat',     gHi:'पहेली बिल्ली'},
  {id:9, key:'cosmic', name:'Cosmic Adventure',hi:'कॉस्मिक सफ़र',        obj:'logic',   bg:['#0e1a3d','#2d4a9a'],planet:'#ffcf6e',emoji:'🪐',guardian:'Comet Captain',  gHi:'धूमकेतु कप्तान'},
  {id:10,key:'infinity',name:'Infinity Galaxy',hi:'अनंत गैलेक्सी',       obj:'mixed',   bg:['#1a0f3a','#5b2a8f'],planet:'#ffffff',emoji:'♾️',guardian:'Galaxy Queen',   gHi:'गैलेक्सी रानी'}
];

/* ---------- the 100 level designs, written out per world ----------
   Row order inside each world: 1 introduce, 2-4 practice, 5-7 mix, 8-9 consolidate, 10 guardian.
   Columns depend on the world's objective (see buildPhase). Pattern = how targets move. */
var DESIGN={
  color:[ // [target colour, distractor colours, count, movement]
    ['b','',3,'straight'],['r','b',4,'straight'],['y','rb',5,'straight'],['g','ry',5,'drift'],['b','rgy',6,'drift'],
    ['r','bgy',6,'wave'],['p','rbo',6,'drift'],['o','rbgy',7,'wave'],['g','rbyp',8,'wave'],['r','by',5,'drift']],
  shape:[ // [target shape, distractor shapes, count, movement]
    ['c','',3,'straight'],['s','c',4,'straight'],['t','cs',5,'straight'],['h','ct',5,'drift'],['x','csh',6,'drift'],
    ['d','cst',6,'wave'],['t','csdh',6,'drift'],['h','csdx',7,'wave'],['s','cthdx',8,'wave'],['x','ct',5,'drift']],
  count:[ // ['n', how many to pop] or ['d', dots wanted, count, distractor dots]
    ['n',3,'straight'],['n',4,'straight'],['n',5,'drift'],['d',1,3,'2','straight'],['d',2,4,'13','drift'],
    ['d',3,4,'12','drift'],['n',6,'wave'],['d',2,5,'13','wave'],['d',3,5,'124','wave'],['n',5,'drift']],
  collect:[ // [pop | catch, count, movement]
    ['pop',6,'straight'],['pop',8,'zigzag'],['catch',5,'straight'],['catch',7,'drift'],['pop',10,'swirl'],
    ['catch',8,'zigzag'],['pop',11,'swirl'],['catch',9,'swirl'],['pop',14,'zigzag'],['pop',8,'drift']],
  match:[ // [target item, distractor items, count, movement]
    [1,'',5,'straight'],[0,'1',6,'drift'],[2,'01',6,'drift'],[3,'24',7,'wave'],[4,'013',8,'zigzag'],
    [5,'234',8,'wave'],[1,'0245',9,'swirl'],[0,'1235',10,'zigzag'],[2,'01345',10,'swirl'],[5,'12',7,'drift']],
  pattern:[ // [pattern, steps, movement]
    ['AB',4,'straight'],['AB',6,'drift'],['AAB',6,'drift'],['ABB',6,'wave'],['ABC',6,'drift'],
    ['ABC',9,'wave'],['AABB',8,'zigzag'],['ABCD',8,'wave'],['ABAC',8,'swirl'],['ABC',6,'drift']],
  choice:[ // [category, distractor categories, count, movement]
    ['fruit','vehicle',6,'straight'],['animal','fruit',7,'drift'],['vehicle','animal',8,'drift'],['fly','wear',8,'wave'],['fruit','animal,vehicle',9,'zigzag'],
    ['wear','fly,fruit',9,'wave'],['animal','vehicle,fly',10,'swirl'],['fly','animal,fruit,wear',10,'zigzag'],['vehicle','fruit,fly,wear',12,'swirl'],['fruit','vehicle,wear',8,'drift']],
  sequence:[ // [length, rounds, seconds to look, movement]
    [2,2,3,'straight'],[2,3,3,'drift'],[3,2,3.5,'drift'],[3,3,3.5,'wave'],[3,3,3,'zigzag'],
    [4,2,4,'drift'],[4,3,4,'wave'],[4,3,3.5,'swirl'],[5,2,4.5,'zigzag'],[3,2,3.5,'drift']],
  logic:[ // ['asc', up to] | ['even', count] | ['not', colour, count]
    ['asc',5,'straight'],['even',6,'drift'],['not','r',8,'drift'],['asc',7,'wave'],['even',8,'zigzag'],
    ['not','b',10,'wave'],['asc',9,'swirl'],['even',10,'swirl'],['asc',10,'zigzag'],['asc',6,'drift']]
};
/* Infinity Galaxy: each level combines earlier skills, phase by phase. */
var INFINITY=[
  [['color','g','rby',6],['shape','h','cst',5]],
  [['count','d',2,5,'13'],['match',4,'013',6]],
  [['pattern','ABC',6],['choice','animal','fruit,fly',6]],
  [['logic','asc',6],['collect','catch',6]],
  [['sequence',3,2,3.5],['color','p','rboy',6]],
  [['logic','not','g',7],['pattern','AABB',8]],
  [['choice','fly','vehicle,wear',7],['logic','even',6],['shape','d','cthx',6]],
  [['match',0,'12345',7],['sequence',4,2,4],['collect','pop',8]],
  [['pattern','ABCD',8],['logic','asc',8],['color','o','rbgyp',7]],
  [['color','b','rgy',5],['pattern','ABC',6],['logic','asc',6],['sequence',3,2,3.5]]
];
var STAGES=['intro','practice','practice','practice','mix','mix','mix','consolidate','consolidate','guardian'];

/* one objective phase from a design row */
function buildPhase(obj,row){
  var p={type:obj};
  if(obj==='color'){p.target=CI[row[0]];p.dis=row[1].split('').filter(Boolean).map(function(c){return CI[c]});p.need=row[2]}
  else if(obj==='shape'){p.target=SHAPES[row[0]];p.dis=row[1].split('').filter(Boolean).map(function(c){return SHAPES[c]});p.need=row[2]}
  else if(obj==='count'){if(row[0]==='n'){p.sub='n';p.need=row[1]}else{p.sub='d';p.target=row[1];p.need=row[2];p.dis=row[3].split('').map(Number)}}
  else if(obj==='collect'){p.sub=row[0];p.need=row[1]}
  else if(obj==='match'){p.target=row[0];p.dis=String(row[1]).split('').filter(Boolean).map(Number);p.need=row[2]}
  else if(obj==='pattern'){p.pat=row[0];p.need=row[1]}
  else if(obj==='choice'){p.target=row[0];p.dis=row[1].split(',');p.need=row[2]}
  else if(obj==='sequence'){p.len=row[0];p.rounds=row[1];p.look=row[2];p.need=row[0]*row[1]}
  else if(obj==='logic'){p.sub=row[0];if(p.sub==='asc'){p.n=row[1];p.need=row[1]}else if(p.sub==='even'){p.need=row[1]}else{p.not=CI[row[1]];p.need=row[2]}}
  return p;
}
function moveOf(obj,row){var m=row[row.length-1];return typeof m==='string'&&/^(straight|drift|wave|zigzag|swirl)$/.test(m)?m:'drift'}

function buildLevel(id){
  var w=WORLDS[Math.floor((id-1)/10)],s=(id-1)%10,stage=STAGES[s],tid=trackOf(id),T=TRACKS[tid];
  var idx=id-T.first,len=T.last-T.first,p=len?idx/len:0;
  var phases,move;
  if(w.obj==='mixed'){
    phases=INFINITY[s].map(function(r){return buildPhase(r[0],r.slice(1))});
    move=['drift','wave','zigzag','swirl','wave','drift','zigzag','swirl','wave','drift'][s];
  }else{
    var row=DESIGN[w.obj][s];phases=[buildPhase(w.obj,row)];move=moveOf(w.obj,row);
  }
  // longer levels for older tracks (the design rows give the little-explorer size); intro levels stay short
  var mult=stage==='intro'?1:{little:1.5,adventurer:2.5,champion:3}[tid];
  phases.forEach(function(ph){
    if(mult===1)return;
    if(ph.type==='sequence'){ph.rounds=Math.max(ph.rounds,Math.round(ph.rounds*mult*0.8));ph.need=ph.len*ph.rounds}
    else if(ph.type==='logic'&&ph.sub==='asc'){var k=Math.max(1,Math.round(mult*0.8));ph.need=ph.n*k}
    else if(ph.type==='count'&&ph.sub==='n'){ph.need=Math.min(10,Math.round(ph.need*mult))}
    else{ph.need=Math.round(ph.need*mult*(phases.length>1?0.6:1))}
  });
  var guardian=null;
  if(stage==='guardian'){guardian={name:w.guardian,hi:w.gHi,clouds:tid==='little'?4:tid==='adventurer'?6:8};phases.push({type:'clear',need:guardian.clouds})}
  var sp=[lerp(T.speed[0],T.speed[1],p*0.85),lerp(T.speed[0],T.speed[1],Math.min(1,p*0.85+0.15))];
  var si=[lerp(T.spawn[1],T.spawn[0],p*0.8),lerp(T.spawn[1],T.spawn[0],Math.min(1,p*0.8+0.2))].sort(function(a,b){return a-b});
  var sz=[lerp(T.size[1],T.size[0],p*0.7),T.size[1]-(T.size[1]-T.size[0])*p*0.4].sort(function(a,b){return a-b});
  var obstRate=stage==='intro'?0:T.obst*(stage==='practice'?0.6:stage==='mix'?0.9:1)*(tid==='little'?0.5:1);
  var total=phases.reduce(function(a,ph){return a+ph.need},0);
  var timeLimit=null;
  if(T.timeMode!=='none'&&(stage==='consolidate'||stage==='guardian')){timeLimit=Math.round(30+total*(tid==='champion'?7:9))}
  var goodRatio={intro:1,practice:0.65,mix:0.5,consolidate:0.45,guardian:0.55}[stage];
  return {
    id:id,worldId:w.id,skillTrack:tid,stage:stage,objectiveType:w.obj,
    targetCount:total,targetTypes:phases.map(function(ph){return ph.type}),
    phases:phases,spawnPattern:move,spawnInterval:si,speedRange:sp,targetSizeRange:sz,
    obstacleRules:{rate:obstRate,hp:tid==='little'?1:2},
    assistBounds:{min:-1,max:2},goodRatio:goodRatio,
    optionalTimeLimit:timeLimit,timeFails:T.timeMode==='bounded',
    rewards:{firstClear:50,perfect:100,guardian:guardian?250:0},
    tutorialKey:s===0?w.key:null,guardianRules:guardian,assetTheme:w.key
  };
}
var LEVELS=[];(function(){for(var i=1;i<=100;i++)LEVELS.push(buildLevel(i))})();

/* ---------- validation of the catalog ---------- */
function validateCatalog(levels){
  var errs=[],seen={};
  if(levels.length!==100)errs.push('count '+levels.length);
  levels.forEach(function(L,i){
    var where='L'+L.id;
    if(L.id!==i+1)errs.push(where+' id order');
    if(seen[L.id])errs.push(where+' duplicate');seen[L.id]=1;
    if(!WORLDS[L.worldId-1])errs.push(where+' world');
    if(trackOf(L.id)!==L.skillTrack)errs.push(where+' track');
    var T=TRACKS[L.skillTrack];
    if(!(L.speedRange[0]>=T.speed[0]-1e-9&&L.speedRange[1]<=T.speed[1]+1e-9&&L.speedRange[0]<=L.speedRange[1]))errs.push(where+' speed');
    if(!(L.spawnInterval[0]>=T.spawn[0]-1e-9&&L.spawnInterval[1]<=T.spawn[1]+1e-9))errs.push(where+' spawn');
    if(!(L.targetSizeRange[0]>=T.size[0]-1e-9&&L.targetSizeRange[1]<=T.size[1]+1e-9))errs.push(where+' size');
    if(!(L.targetCount>0))errs.push(where+' count');
    ['firstClear','perfect','guardian'].forEach(function(k){if(!(L.rewards[k]>=0))errs.push(where+' reward '+k)});
    if((L.id%10===0)!==!!L.guardianRules)errs.push(where+' guardian');
    L.phases.forEach(function(ph){
      if(!OB[ph.type])errs.push(where+' objective '+ph.type);
      if(!(ph.need>0&&ph.need<60))errs.push(where+' need');
      if(ph.type==='color'&&(ph.target==null||ph.dis.indexOf(ph.target)>=0))errs.push(where+' colour target');
      if(ph.type==='shape'&&(!ph.target||ph.dis.indexOf(ph.target)>=0))errs.push(where+' shape target');
      if(ph.type==='match'&&(!DINO[ph.target]||ph.dis.indexOf(ph.target)>=0))errs.push(where+' match target');
      if(ph.type==='choice'&&(!CATS[ph.target]||ph.dis.some(function(d){return !CATS[d]||d===ph.target})))errs.push(where+' choice');
      if(ph.type==='count'&&ph.sub==='d'&&ph.dis.indexOf(ph.target)>=0)errs.push(where+' dots');
      if(ph.type==='logic'&&ph.sub==='asc'&&ph.n>12)errs.push(where+' asc');
      if(ph.type==='pattern'&&!/^[A-D]+$/.test(ph.pat))errs.push(where+' pattern');
      if(ph.type==='sequence'&&(ph.len>COLORS.length))errs.push(where+' seq');
    });
  });
  // no two levels identical (not just "same level faster")
  var sig={};levels.forEach(function(L){var k=JSON.stringify(L.phases)+L.spawnPattern;if(sig[k])errs.push('L'+L.id+' duplicates L'+sig[k]);sig[k]=L.id});
  return errs;
}

/* ---------- objectives ----------
   Each objective decides which targets count ("good"), what a good and a distractor target
   look like, and how progress moves. A distractor hit is never a penalty. */
function colorProps(i){return {kind:'star',col:i}}
var OB={
  color:{init:function(){},
    good:function(g,o){return colorProps(o.target)},
    bad:function(g,o){return o.dis.length?colorProps(pickR(g.r,o.dis)):null},
    isGood:function(g,o,t){return t.kind==='star'&&t.col===o.target}},
  shape:{init:function(){},
    good:function(g,o){return {kind:'shape',shape:o.target,col:Math.floor(g.r()*COLORS.length)}},
    bad:function(g,o){return o.dis.length?{kind:'shape',shape:pickR(g.r,o.dis),col:Math.floor(g.r()*COLORS.length)}:null},
    isGood:function(g,o,t){return t.kind==='shape'&&t.shape===o.target}},
  count:{init:function(){},
    good:function(g,o){return o.sub==='n'?{kind:'star',col:Math.floor(g.r()*COLORS.length)}:{kind:'dots',dots:o.target,col:2}},
    bad:function(g,o){return o.sub==='d'?{kind:'dots',dots:pickR(g.r,o.dis),col:2}:null},
    isGood:function(g,o,t){return o.sub==='n'?t.kind==='star':(t.kind==='dots'&&t.dots===o.target)}},
  collect:{init:function(){},
    good:function(g,o){return {kind:'emoji',e:pickR(g.r,CANDY),catchOnly:o.sub==='catch'}},
    bad:function(){return null},
    isGood:function(g,o,t){return t.kind==='emoji'&&CANDY.indexOf(t.e)>=0}},
  match:{init:function(){},
    good:function(g,o){return {kind:'emoji',e:DINO[o.target].e}},
    bad:function(g,o){return o.dis.length?{kind:'emoji',e:DINO[pickR(g.r,o.dis)].e}:null},
    isGood:function(g,o,t){return t.kind==='emoji'&&t.e===DINO[o.target].e}},
  pattern:{init:function(g,o){
      var letters=[],i,pool=OCEAN.slice(),r=g.r;
      for(i=0;i<o.pat.length;i++)if(letters.indexOf(o.pat[i])<0)letters.push(o.pat[i]);
      o.map={};letters.forEach(function(L){var k=Math.floor(r()*pool.length);o.map[L]=pool.splice(k,1)[0]});
      o.extra=pool[Math.floor(r()*pool.length)];
      o.shown=o.pat.length; // items already shown in the strip before the first "?"
    },
    want:function(o,k){return o.map[o.pat[(o.shown+k)%o.pat.length]]},
    good:function(g,o){return {kind:'emoji',e:OB.pattern.want(o,o.prog)}},
    bad:function(g,o){var w=OB.pattern.want(o,o.prog),c=[],k;for(k in o.map)if(o.map[k]!==w)c.push(o.map[k]);c.push(o.extra);return {kind:'emoji',e:pickR(g.r,c)}},
    isGood:function(g,o,t){return t.kind==='emoji'&&t.e===OB.pattern.want(o,o.prog)}},
  choice:{init:function(){},
    good:function(g,o){return {kind:'emoji',e:pickR(g.r,CATS[o.target].e)}},
    bad:function(g,o){return {kind:'emoji',e:pickR(g.r,CATS[pickR(g.r,o.dis)].e)}},
    isGood:function(g,o,t){return t.kind==='emoji'&&CATS[o.target].e.indexOf(t.e)>=0}},
  sequence:{init:function(g,o){o.round=0;OB.sequence.newRound(g,o)},
    newRound:function(g,o){var pool=[0,1,2,3,4,5],s=[],i;for(i=0;i<o.len;i++)s.push(pool.splice(Math.floor(g.r()*pool.length),1)[0]);o.seq=s;o.idx=0;o.lookT=o.look*(g.assist>0?1.3:1)},
    good:function(g,o){return o.lookT>0?null:colorProps(o.seq[o.idx])},
    bad:function(g,o){if(o.lookT>0)return null;var c=[0,1,2,3,4,5].filter(function(i){return i!==o.seq[o.idx]});return colorProps(pickR(g.r,c))},
    isGood:function(g,o,t){return o.lookT<=0&&t.kind==='star'&&t.col===o.seq[o.idx]},
    onGood:function(g,o){o.idx++;if(o.idx>=o.len&&o.prog<o.need){o.round++;OB.sequence.newRound(g,o);g.clearTargets();g.ev('round')}},
    tick:function(g,o,dt){if(o.lookT>0){o.lookT-=dt;if(o.lookT<=0)g.ev('seqgo')}}},
  logic:{init:function(){},
    good:function(g,o){
      if(o.sub==='asc')return {kind:'num',n:o.prog%o.n+1};
      if(o.sub==='even')return {kind:'num',n:pickR(g.r,[2,4,6,8,10])};
      return colorProps(pickR(g.r,[0,1,2,3,4,5].filter(function(i){return i!==o.not})))},
    bad:function(g,o){
      if(o.sub==='asc'){var c=[],i;for(i=1;i<=o.n;i++)if(i!==o.prog%o.n+1)c.push(i);return c.length?{kind:'num',n:pickR(g.r,c)}:null}
      if(o.sub==='even')return {kind:'num',n:pickR(g.r,[1,3,5,7,9])};
      return colorProps(o.not)},
    isGood:function(g,o,t){
      if(o.sub==='asc')return t.kind==='num'&&t.n===o.prog%o.n+1;
      if(o.sub==='even')return t.kind==='num'&&t.n%2===0;
      return t.kind==='star'&&t.col!==o.not}},
  clear:{init:function(){},
    good:function(){return {kind:'cloud',hp:2,fromTop:true}},
    bad:function(){return null},
    isGood:function(g,o,t){return t.kind==='cloud'}},
  any:{init:function(){},
    good:function(g){return {kind:'star',col:Math.floor(g.r()*COLORS.length)}},
    bad:function(){return null},
    isGood:function(g,o,t){return t.kind==='star'}}
};
/* needs a particular target next (order matters): make sure it is always reachable */
function strictOrder(o){return o.type==='sequence'||o.type==='pattern'||(o.type==='logic'&&o.sub==='asc')}

/* ---------- ships ---------- */
var SHIPS=[
  {id:'bubbles',name:'Bubbles',hi:'बबल्स',  cost:0,   body:'#ff6b6b',fin:'#ffd23f',ability:'Friendly starter ship',            aHi:'प्यारा पहला रॉकेट'},
  {id:'sparkle',name:'Sparkle',hi:'स्पार्कल',cost:250, body:'#b07cff',fin:'#7fe0f5',ability:'Bigger bubbles',                 aHi:'बड़े बुलबुले'},
  {id:'sunny',  name:'Sunny',  hi:'सनी',    cost:500, body:'#ffb627',fin:'#ff6b6b',ability:'Blows bubbles a little faster',   aHi:'थोड़े तेज़ बुलबुले'},
  {id:'dino',   name:'Dino',   hi:'डीनो',    cost:750, body:'#4cc46a',fin:'#ffe066',ability:'Starts with a bubble shield',     aHi:'शुरू में सुरक्षा कवच'},
  {id:'turbo',  name:'Turbo',  hi:'टर्बो',   cost:1000,body:'#3a8dff',fin:'#ff9f2e',ability:'Glides quickly to your finger',   aHi:'तेज़ी से उँगली तक पहुँचे'},
  {id:'rainbow',name:'Rainbow',hi:'रेनबो',   cost:1500,body:'#ff5fa2',fin:'#5ad1ff',ability:'Two bubbles at a time',           aHi:'एक साथ दो बुलबुले',rainbow:true}
];
function shipById(id){for(var i=0;i<SHIPS.length;i++)if(SHIPS[i].id===id)return SHIPS[i];return SHIPS[0]}
var POWERS={shield:{e:'🛡️',en:'Shield',hi:'कवच'},slow:{e:'🐢',en:'Slow motion',hi:'धीमी चाल'},wide:{e:'🫧',en:'Wide bubbles',hi:'चौड़े बुलबुले'},
  magnet:{e:'🧲',en:'Star magnet',hi:'तारा चुंबक'},bonus:{e:'🌟',en:'Bonus stars',hi:'बोनस तारे'},speed:{e:'⚡',en:'Speed help',hi:'तेज़ मदद'},life:{e:'💖',en:'Extra life',hi:'एक और जान'}};

/* ---------- the simulation ----------
   Logical playfield W x H (CSS pixels); speeds are fractions of the playfield per second,
   so it behaves the same on any screen. Call step(dt) with a fixed dt (1/60). */
function Game(def,opt){
  opt=opt||{};
  var T=TRACKS[def.skillTrack||opt.track||'little'];
  this.def=def;this.T=T;this.r=rng(opt.seed||1);
  this.W=opt.W||800;this.H=opt.H||400;this.S=Math.min(this.W,this.H);
  this.assist=opt.relaxed?2:clamp(opt.assist||0,def.assistBounds?def.assistBounds.min:-1,def.assistBounds?def.assistBounds.max:2);
  this.relaxed=!!opt.relaxed;this.endless=!!def.endless;
  var a=this.assist;
  this.speedMul=clamp(1-0.15*a,0.7,1.15);
  this.hitMul=1.15+0.15*Math.max(0,a)+(T.id==='little'?0.15:0);
  this.obstMul=clamp(1-0.35*Math.max(0,a)+(a<0?0.15:0),0.2,1.2);
  this.spawnMul=clamp(1+0.12*a,0.85,1.3);
  this.cues=a>=1||T.id==='little';
  this.ship={x:this.W/2,y:this.H-this.S*0.17,r:this.S*0.085,tx:this.W/2,glide:false,inv:0,shimmer:0};
  this.shipDef=shipById(opt.ship||'bubbles');
  this.targets=[];this.bubbles=[];this.events=[];
  this.score=0;this.time=0;this.fireT=0.3;this.spawnT=0.6;this.state='playing';
  this.lives=T.lives?T.lives:0;this.maxLives=this.lives;this.hasLives=!!T.lives&&!this.relaxed&&!(this.endless&&!opt.challenge);
  if(!this.hasLives)this.lives=0;
  this.stats={good:0,wrong:0,missed:0,bumps:0,livesLost:0,special:0};
  this.power={};this.timeBonus=true;this.ramp=0;
  if(this.shipDef.id==='dino')this.power.shield=999;
  if(this.shipDef.id==='turbo')this.power.speed=10;
  this.phaseIdx=-1;this.donePrev=0;this.nextPhase();
}
var GP=Game.prototype;
GP.ev=function(t,x){var e=x||{};e.t=t;this.events.push(e)};
GP.nextPhase=function(){
  this.phaseIdx++;
  var ph=this.def.phases[this.phaseIdx];
  this.ob=JSON.parse(JSON.stringify(ph));this.ob.prog=0;
  OB[this.ob.type].init(this,this.ob);
  this.sinceGood=0;
  if(this.phaseIdx>0){this.clearTargets();this.ev('phase',{i:this.phaseIdx})}
};
GP.clearTargets=function(){var g=this;this.targets.forEach(function(t){if(t.alive&&t.kind!=='obst'){t.alive=false;g.ev('poof',{x:t.x,y:t.y,c:'#fff'})}})};
GP.progress=function(){var d=0,i;for(i=0;i<this.phaseIdx;i++)d+=this.def.phases[i].need;return d+this.ob.prog};
GP.total=function(){return this.def.targetCount};
GP.isGood=function(t){return t.alive&&t.kind!=='obst'&&t.kind!=='special'&&t.kind!=='rare'&&OB[this.ob.type].isGood(this,this.ob,t)};
GP.speedNow=function(){var s=this.def.speedRange,v=lerp(s[0],s[1],this.r());if(this.endless)v=Math.min(this.T.speed[1],v*(1+this.ramp));return v*this.speedMul*(this.power.slow>0?0.5:1)};
GP.spawn=function(props){
  var S=this.S,sz=this.def.targetSizeRange,r=lerp(sz[0],sz[1],this.r())*S*0.5;
  if(props.kind==='obst')r=S*(this.T.id==='little'?0.07:0.06);
  if(props.kind==='cloud')r=Math.max(r,S*0.075);
  if(props.kind==='special'||props.kind==='rare')r=S*0.06;
  var t={alive:true,x:r+this.r()*(this.W-2*r),y:-r,r:r,vy:this.speedNow()*this.H,vx:0,age:0,shy:0,hp:1,phase:this.r()*6.28,id:this.r()};
  for(var k in props)t[k]=props[k];
  if(props.fromTop){t.x=this.W*0.5+(this.r()-0.5)*this.W*0.5;t.y=this.S*0.18;t.vy*=0.7}
  var m=this.def.spawnPattern;
  if(m==='drift')t.vx=(this.r()-0.5)*0.12*this.W;
  else if(m==='zigzag')t.vx=(this.r()<0.5?-1:1)*0.18*this.W*(0.6+this.r()*0.4);
  t.move=m;t.x0=t.x;
  if(t.kind==='obst'){t.hp=this.def.obstacleRules.hp+1;t.move='straight';t.vx=(this.r()-0.5)*0.04*this.W;t.vy*=0.8}
  this.targets.push(t);return t;
};
GP.aliveCount=function(f){var n=0;for(var i=0;i<this.targets.length;i++){var t=this.targets[i];if(t.alive&&(!f||f(t)))n++}return n};
GP.doSpawn=function(){
  var o=this.ob,O=OB[o.type],g=this,r=this.r();
  if(this.aliveCount()>=14)return;
  if(!this.endless&&this.def.obstacleRules.rate>0&&r<this.def.obstacleRules.rate*this.obstMul&&o.type!=='clear'){this.spawn({kind:'obst'});return}
  if(this.r()<(this.def.stage==='intro'?0.02:0.045)){this.spawn({kind:this.r()<0.2?'rare':'special'});return}
  var goodOnScreen=this.aliveCount(function(t){return g.isGood(t)});
  var wantGood=goodOnScreen===0||this.sinceGood>=2||this.r()<(this.def.goodRatio||0.6);
  if(strictOrder(o)&&goodOnScreen>0&&this.r()<0.5)wantGood=false;
  var p=wantGood?O.good(this,o):O.bad(this,o);
  if(!p)p=O.good(this,o);
  if(!p)return; // e.g. sequence "look" time
  if(this.cues&&wantGood)p.cue=true;
  this.spawn(p);
  this.sinceGood=wantGood?0:this.sinceGood+1;
};
GP.fire=function(){
  var s=this.ship,S=this.S,br=S*0.035*(this.shipDef.id==='sparkle'?1.25:1)*(this.power.wide>0?1.35:1),vy=-0.85*this.H,g=this;
  function b(dx,vx){g.bubbles.push({x:s.x+dx,y:s.y-s.r*0.9,y0:s.y-s.r*0.9,r:br,vx:vx||0,vy:vy,alive:true})}
  if(this.power.wide>0){b(0,0);b(-s.r*0.5,-0.22*this.H);b(s.r*0.5,0.22*this.H)}
  else if(this.shipDef.rainbow){b(-s.r*0.35);b(s.r*0.35)}
  else b(0);
  this.ev('fire');
};
GP.give=function(k){
  if(k==='bonus'){for(var i=0;i<4;i++)this.spawn({kind:'special'})}
  else if(k==='life'){if(this.hasLives&&this.lives<this.maxLives+2)this.lives++}
  else this.power[k]=k==='shield'?999:8;
  this.ev('power',{k:k});
};
GP.hitGood=function(t){
  t.alive=false;var o=this.ob;
  if(t.kind==='cloud'&&t.hp>1){t.hp--;t.alive=true;t.shy=0.25;this.ev('soft',{x:t.x,y:t.y});return}
  o.prog++;this.stats.good++;this.score+=10;
  this.ev('good',{x:t.x,y:t.y,c:t.col!=null?COLORS[t.col].c:'#fff',n:this.progress()});
  if(OB[o.type].onGood)OB[o.type].onGood(this,o);
  if(o.prog>=o.need){
    if(this.endless){o.prog=0;return}
    if(this.phaseIdx+1<this.def.phases.length)this.nextPhase();
    else{this.state='won';this.ev('win')}
  }
};
GP.step=function(dt){
  if(this.state!=='playing')return;
  var g=this,s=this.ship,W=this.W,H=this.H,i,t,b,k;
  this.time+=dt;
  if(this.endless){this.ramp=Math.min(0.4,Math.floor(this.time/30)*0.05)}
  for(k in this.power){if(k!=='shield'){this.power[k]-=dt;if(this.power[k]<=0)delete this.power[k]}}
  if(OB[this.ob.type].tick)OB[this.ob.type].tick(this,this.ob,dt);
  // time
  var lim=this.def.optionalTimeLimit;
  if(lim&&!this.relaxed&&this.time>lim){
    if(this.def.timeFails){this.state='lost';this.reason='time';this.ev('lose',{why:'time'});return}
    this.timeBonus=false;
  }
  // ship
  if(s.tx!=null){
    var fast=this.power.speed>0||this.shipDef.id==='turbo';
    if(s.glide){var mv=(fast?2.4:1.5)*W*dt;s.x+=clamp(s.tx-s.x,-mv,mv)}
    else s.x+=(s.tx-s.x)*Math.min(1,dt*(fast?30:22));
  }
  s.x=clamp(s.x,s.r,W-s.r);
  if(s.inv>0)s.inv-=dt;if(s.shimmer>0)s.shimmer-=dt;
  // fire
  this.fireT-=dt;
  if(this.fireT<=0){this.fire();this.fireT=0.35*(this.shipDef.id==='sunny'?0.85:1)}
  // spawn
  this.spawnT-=dt;
  if(this.spawnT<=0){
    this.doSpawn();
    var si=this.def.spawnInterval;this.spawnT=lerp(si[0],si[1],this.r())*this.spawnMul*(this.endless?1/(1+this.ramp):1);
    if(strictOrder(this.ob)&&!this.aliveCount(function(t){return g.isGood(t)}))this.spawnT=Math.min(this.spawnT,0.4);
  }
  // targets
  for(i=0;i<this.targets.length;i++){
    t=this.targets[i];if(!t.alive)continue;
    t.age+=dt;if(t.shy>0)t.shy-=dt;
    var vy=t.vy*(this.power.slow>0&&t.kind!=='obst'?0.5:1);
    t.y+=vy*dt;
    if(t.move==='wave'){t.x=t.x0+Math.sin(t.age*1.6+t.phase)*this.S*0.12}
    else if(t.move==='swirl'){t.x=t.x0+Math.sin(t.age*2.2+t.phase)*this.S*0.2}
    else{t.x+=t.vx*dt}
    if(this.power.magnet>0&&this.isGood(t)){t.x+=clamp(s.x-t.x,-1,1)*0.35*W*dt;t.x0=t.x}
    if(t.x<t.r){t.x=t.r;t.vx=Math.abs(t.vx);t.x0=Math.max(t.x0,t.r+this.S*0.2)}
    if(t.x>W-t.r){t.x=W-t.r;t.vx=-Math.abs(t.vx);t.x0=Math.min(t.x0,W-t.r-this.S*0.2)}
    // ship contact
    var dx=t.x-s.x,dy=t.y-s.y,rr=t.r*0.85+s.r*0.8;
    if(dx*dx+dy*dy<rr*rr){
      if(t.kind==='obst'){
        t.alive=false;this.ev('poof',{x:t.x,y:t.y,c:'#c9b8ff'});
        if(s.inv>0)continue;
        this.stats.bumps++;
        if(this.power.shield>0){delete this.power.shield;s.inv=1;this.ev('shield');continue}
        if(this.hasLives){this.lives--;this.stats.livesLost++;s.inv=1.5;this.ev('bump',{hurt:true});
          if(this.lives<=0){this.state='lost';this.reason='lives';this.ev('lose',{why:'lives'});return}}
        else{s.shimmer=0.8;s.inv=0.8;this.ev('bump',{hurt:false})}
        continue;
      }
      if(t.catchOnly&&this.isGood(t)){this.hitGood(t);if(this.state!=='playing')return;continue}
    }
    if(t.y-t.r>H){
      t.alive=false;
      if(this.isGoodDead(t))this.stats.missed++;
    }
  }
  // bubbles
  for(i=0;i<this.bubbles.length;i++){
    b=this.bubbles[i];if(!b.alive)continue;
    if(this.power.speed>0){var best=null,bd=1e9;for(k=0;k<this.targets.length;k++){t=this.targets[k];if(this.isGood(t)&&t.y<b.y){var d=Math.abs(t.x-b.x);if(d<bd){bd=d;best=t}}}
      if(best&&bd<this.S*0.3)b.vx+=clamp(best.x-b.x,-1,1)*this.W*1.2*dt}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.y<-b.r||b.x<-b.r||b.x>W+b.r){b.alive=false;continue}
    // bubbles only reach about half way up, so stars are seen falling before they can be popped
    if(b.y0!=null&&b.y0-b.y>this.reach()){b.alive=false;this.ev('fizz',{x:b.x,y:b.y});continue}
    for(k=0;k<this.targets.length;k++){
      t=this.targets[k];if(!t.alive||t.catchOnly||t.y<this.S*0.2+t.r*0.5)continue; // not yet fully in view
      var hx=t.x-b.x,hy=t.y-b.y,hr=t.r*this.hitMul+b.r;
      if(hx*hx+hy*hy>=hr*hr)continue;
      b.alive=false;
      if(t.kind==='obst'){t.hp--;t.shy=0.25;if(t.hp<=0){t.alive=false;this.score+=5;this.ev('poof',{x:t.x,y:t.y,c:'#c9b8ff'})}else this.ev('soft',{x:t.x,y:t.y})}
      else if(t.kind==='special'||t.kind==='rare'){
        t.alive=false;this.stats.special++;this.score+=t.kind==='rare'?100:50;
        this.ev('special',{x:t.x,y:t.y,rare:t.kind==='rare'});
        var list=['shield','slow','wide','magnet','bonus','speed'];if(this.hasLives)list.push('life');
        if(t.kind==='rare'||this.r()<0.6)this.give(pickR(this.r,list));
      }
      else if(this.isGood(t)){this.hitGood(t);if(this.state!=='playing')return}
      else{t.shy=0.45;this.stats.wrong++;this.ev('wrong',{x:t.x,y:t.y})}
      break;
    }
  }
  if(this.targets.length>40)this.targets=this.targets.filter(function(t){return t.alive});
  if(this.bubbles.length>40)this.bubbles=this.bubbles.filter(function(b){return b.alive});
};
GP.reach=function(){return this.H*0.52};
GP.isGoodDead=function(t){t.alive=true;var r=this.isGood(t);t.alive=false;return r};
/* end-of-attempt summary used by rewards, stars and adaptation */
GP.summary=function(){
  var st=this.stats,need=this.total(),won=this.state==='won',stars=0;
  if(won){stars=1;
    var clean=this.hasLives?st.livesLost===0:st.bumps<=1;if(clean)stars++;
    if(st.missed+st.wrong<=Math.max(2,Math.round(need*0.3))&&this.timeBonus)stars++;}
  return {won:won,stars:stars,score:this.score,need:need,good:st.good,wrong:st.wrong,missed:st.missed,bumps:st.bumps,livesLost:st.livesLost,
    perfect:won&&(this.hasLives?st.livesLost===0:stars===3),time:Math.round(this.time),reason:this.reason||null};
};

/* ---------- endless + daily levels ---------- */
function endlessLevel(tid){
  var T=TRACKS[tid];
  return {id:'endless-'+tid,worldId:tid==='little'?3:tid==='adventurer'?6:10,skillTrack:tid,stage:'mix',objectiveType:'any',endless:true,
    targetCount:999999,phases:[{type:'any',need:999999}],spawnPattern:tid==='little'?'drift':'wave',spawnInterval:[T.spawn[0]*1.1,T.spawn[1]],
    speedRange:[T.speed[0],lerp(T.speed[0],T.speed[1],0.5)],targetSizeRange:[lerp(T.size[0],T.size[1],0.4),T.size[1]],
    obstacleRules:{rate:0,hp:1},assistBounds:{min:-1,max:2},goodRatio:1,optionalTimeLimit:null,timeFails:false,rewards:{firstClear:0,perfect:0,guardian:0},assetTheme:'magic'};
}
function dailyLevel(tid,dk){
  var T=TRACKS[tid],r=rng(hashStr(dk+'|'+tid)),base=T.first+Math.floor(r()*(T.last-T.first+1));
  // never the guardian; pick a mix/consolidate-style row of that world
  if(base%10===0)base--;
  var L=JSON.parse(JSON.stringify(LEVELS[base-1]));
  L.id='daily-'+dk+'-'+tid;L.daily=true;L.baseLevel=base;L.optionalTimeLimit=null;L.timeFails=false;
  L.spawnPattern=pickR(r,['drift','wave','zigzag','swirl']);
  L.rewards={firstClear:0,perfect:0,guardian:0,daily:200};
  return L;
}

/* ---------- saved progress ---------- */
function freshState(){
  return {v:VERSION,track:null,prefs:{lang:'en',voice:true,music:true,effects:true,haptics:false,reduced:false,adaptive:true,relaxed:false,lockTrack:false,limit:15},
    levels:{},skipped:{},ledger:{},spent:{},ships:{owned:['bubbles'],cur:'bubbles'},endless:{},daily:{done:{}},adaptive:{},ach:{},activity:{},pin:null,tut:{},totals:{stars:0,pops:0,levels:0}};
}
function migrate(raw){
  var s;
  try{s=typeof raw==='string'?JSON.parse(raw):raw}catch(e){return {state:freshState(),recovered:true}}
  if(!s||typeof s!=='object'||Array.isArray(s))return {state:freshState(),recovered:raw!=null};
  var f=freshState(),k;
  // v0 (no version) and v1 share the same shape; fill anything missing without dropping data
  for(k in f){if(s[k]==null||typeof s[k]!==typeof f[k])s[k]=f[k]}
  for(k in f.prefs)if(s.prefs[k]==null)s.prefs[k]=f.prefs[k];
  if(!Array.isArray(s.ships.owned))s.ships.owned=['bubbles'];
  if(s.ships.owned.indexOf('bubbles')<0)s.ships.owned.unshift('bubbles');
  if(s.ships.owned.indexOf(s.ships.cur)<0)s.ships.cur='bubbles';
  if(TRACK_IDS.indexOf(s.track)<0)s.track=null;
  s.v=VERSION;
  return {state:s,recovered:false};
}

/* ---------- coins: every grant has a unique id, so it can only happen once ---------- */
function grant(s,id,amount){if(s.ledger[id]!=null||!(amount>0))return 0;s.ledger[id]=amount;return amount}
function coins(s){var t=0,k;for(k in s.ledger)t+=s.ledger[k];for(k in s.spent)t-=s.spent[k];return t}
function buyShip(s,id){
  var sh=shipById(id);if(sh.id!==id)return 'unknown';
  if(s.ships.owned.indexOf(id)>=0)return 'owned';
  if(coins(s)<sh.cost)return 'coins';
  s.spent['ship_'+id]=sh.cost;s.ships.owned.push(id);s.ships.cur=id;return 'ok';
}

var ACH=[
  {id:'first_pop',  e:'⭐',en:'First star popped',       hi:'पहला तारा फोड़ा',        coins:100, test:function(s){return s.totals.pops>=1}},
  {id:'first_level',e:'🎈',en:'First level finished',     hi:'पहला लेवल पूरा',         coins:100, test:function(s){return s.totals.levels>=1}},
  {id:'ten_levels', e:'🔟',en:'10 levels finished',       hi:'10 लेवल पूरे',            coins:300, test:function(s){return distinctDone(s)>=10}},
  {id:'guardian',   e:'🌙',en:'Helped a guardian friend', hi:'एक दोस्त की मदद की',      coins:200, test:function(s){return LEVELS.some(function(L){return L.guardianRules&&s.levels[L.id]&&s.levels[L.id].done})}},
  {id:'stars_100',  e:'🌟',en:'100 level stars',          hi:'100 लेवल तारे',           coins:500, test:function(s){return totalStars(s)>=100}},
  {id:'pops_500',   e:'🫧',en:'500 stars popped',         hi:'500 तारे फोड़े',          coins:400, test:function(s){return s.totals.pops>=500}},
  {id:'daily',      e:'📅',en:'Played a daily challenge', hi:'आज की चुनौती खेली',       coins:100, test:function(s){return Object.keys(s.daily.done).length>=1}},
  {id:'ships_3',    e:'🚀',en:'3 ships in your hangar',   hi:'3 रॉकेट जमा',             coins:300, test:function(s){return s.ships.owned.length>=3}},
  {id:'world_all',  e:'🏆',en:'Finished a whole track',   hi:'पूरा ट्रैक खत्म',          coins:1000,test:function(s){return TRACK_IDS.some(function(tid){var T=TRACKS[tid];for(var i=T.first;i<=T.last;i++)if(!(s.levels[i]&&s.levels[i].done))return false;return true})}}
];
function distinctDone(s){var n=0,k;for(k in s.levels)if(s.levels[k].done)n++;return n}
function totalStars(s){var n=0,k;for(k in s.levels)n+=s.levels[k].stars||0;return n}
function checkAchievements(s){
  var got=[];
  ACH.forEach(function(a){if(!s.ach[a.id]&&a.test(s)){s.ach[a.id]=Date.now();var c=grant(s,'ach_'+a.id,a.coins);got.push({a:a,coins:c})}});
  return got;
}

/* record a finished Classic level; returns what was earned (each one-time reward only once) */
function recordLevel(s,L,sum){
  var id=L.id,rec=s.levels[id]||{done:false,best:0,stars:0,plays:0},out={coins:0,firsts:[],newBest:false,ach:[]};
  rec.plays++;s.totals.pops+=sum.good;s.levels[id]=rec;
  if(sum.won){
    if(!rec.done){rec.done=true;s.totals.levels++}
    if(sum.score>rec.best){rec.best=sum.score;out.newBest=true}
    rec.stars=Math.max(rec.stars,sum.stars);
    var c;
    c=grant(s,'clear_'+id,L.rewards.firstClear);if(c){out.coins+=c;out.firsts.push('clear')}
    if(sum.perfect){c=grant(s,'perfect_'+id,L.rewards.perfect);if(c){out.coins+=c;out.firsts.push('perfect')}}
    if(L.guardianRules){c=grant(s,'guardian_'+L.worldId,L.rewards.guardian);if(c){out.coins+=c;out.firsts.push('guardian')}}
    var m=Math.floor(distinctDone(s)/10);
    for(var k=1;k<=m;k++){c=grant(s,'milestone_'+k*10,500);if(c){out.coins+=c;out.firsts.push('milestone')}}
    delete s.skipped[id];
  }
  s.levels[id]=rec;
  out.ach=checkAchievements(s);out.ach.forEach(function(x){out.coins+=x.coins});
  return out;
}
function recordDaily(s,L,sum,dk){
  var out={coins:0,ach:[]};s.totals.pops+=sum.good;
  if(sum.won){var c=grant(s,'daily_'+dk,200);out.coins+=c;s.daily.done[dk]=Math.max(s.daily.done[dk]||0,sum.score)}
  out.ach=checkAchievements(s);out.ach.forEach(function(x){out.coins+=x.coins});return out;
}
function recordEndless(s,tid,score,pops){s.totals.pops+=pops||0;var b=s.endless[tid]||0,nb=score>b;if(nb)s.endless[tid]=score;var ach=checkAchievements(s);return {newBest:nb,best:Math.max(b,score),ach:ach,coins:ach.reduce(function(a,x){return a+x.coins},0)}}

/* which levels can be played: each track starts at its own first level */
function isUnlocked(s,id){
  var T=TRACKS[trackOf(id)];
  if(id===T.first)return true;
  var p=s.levels[id-1];return !!((p&&p.done)||s.skipped[id-1]);
}

/* ---------- adaptive difficulty (local, per track, with hysteresis) ---------- */
function adaptiveFor(s,tid){if(!s.adaptive[tid])s.adaptive[tid]={assist:0,hard:0,easy:0,fails:{}};return s.adaptive[tid]}
function classify(sum){
  if(!sum.won||sum.missed>sum.need*0.6||sum.bumps>=3)return 'hard';
  if(sum.livesLost===0&&sum.missed<=sum.need*0.25&&sum.wrong<=2)return 'easy';
  return 'ok';
}
function adapt(s,tid,levelId,sum){
  var a=adaptiveFor(s,tid),c=classify(sum),before=a.assist;
  if(c==='hard'){a.hard++;a.easy=0;a.fails[levelId]=(a.fails[levelId]||0)+1}
  else if(c==='easy'){a.easy++;a.hard=0}
  if(sum.won)delete a.fails[levelId];
  if(s.prefs.adaptive){
    if(a.hard>=2){a.assist=Math.min(2,a.assist+1);a.hard=0}
    if(a.easy>=3){a.assist=Math.max(-1,a.assist-1);a.easy=0}
  }
  return {kind:c,assist:a.assist,changed:a.assist!==before,offerHelp:(a.fails[levelId]||0)>=3};
}
function assistFor(s,tid){if(s.prefs.relaxed)return 2;if(!s.prefs.adaptive)return 0;return adaptiveFor(s,tid).assist}

/* ---------- screen time: only active play, counted per local day ---------- */
function addTime(s,dk,sec){
  if(!(sec>0))return;sec=Math.min(sec,5);// never more than 5 s from a single tick (sleep / clock jumps)
  var d=s.activity[dk]||(s.activity[dk]={sec:0,levels:0,stars:0});d.sec+=sec;
  var keys=Object.keys(s.activity).sort();while(keys.length>21)delete s.activity[keys.shift()];
}
function noteLevel(s,dk,stars){var d=s.activity[dk]||(s.activity[dk]={sec:0,levels:0,stars:0});d.levels++;d.stars+=stars}
function timeLeft(s,dk){var lim=s.prefs.limit;if(!lim)return Infinity;var d=s.activity[dk];return lim*60-(d?d.sec:0)}

/* ---------- parent PIN: salted, iterated SHA-256, never stored as plain digits ---------- */
function sha256(ascii){
  function rr(v,a){return(v>>>a)|(v<<(32-a))}
  var mp=Math.pow,mw=mp(2,32),i,j,res='',words=[],bl=ascii.length*8,hash=[],k=[],pc=0,isC={};
  for(var c=2;pc<64;c++){if(!isC[c]){for(i=0;i<313;i+=c)isC[i]=c;hash[pc]=(mp(c,.5)*mw)|0;k[pc++]=(mp(c,1/3)*mw)|0}}
  hash=hash.slice(0,8);
  ascii+='\x80';while(ascii.length%64-56)ascii+='\x00';
  for(i=0;i<ascii.length;i++){j=ascii.charCodeAt(i);words[i>>2]|=j<<((3-i)%4)*8}
  words[words.length]=((bl/mw)|0);words[words.length]=(bl);
  for(j=0;j<words.length;){
    var w=words.slice(j,j+=16),oh=hash;hash=hash.slice(0,8);
    for(i=0;i<64;i++){
      var w15=w[i-15],w2=w[i-2],a=hash[0],e=hash[4];
      var t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
      var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(t1+t2)|0].concat(hash);hash[4]=(hash[4]+t1)|0;
    }
    for(i=0;i<8;i++)hash[i]=(hash[i]+oh[i])|0;
  }
  for(i=0;i<8;i++)for(j=3;j+1;j--){var b=(hash[i]>>(j*8))&255;res+=((b<16)?0:'')+b.toString(16)}
  return res;
}
function hashPin(pin,salt){var h=salt+':'+pin;for(var i=0;i<500;i++)h=sha256(h+':'+salt);return h}
function makePin(pin,saltSrc){var salt=sha256(String(saltSrc||Math.random())+String(Date.now())).slice(0,16);return {salt:salt,hash:hashPin(pin,salt)}}
function checkPin(rec,pin){return !!rec&&hashPin(pin,rec.salt)===rec.hash}
/* grown-up check before making or resetting a PIN: two-digit sums written in words */
var WORDS20=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
var TENS=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function numWords(n){if(n<20)return WORDS20[n];var t=Math.floor(n/10),u=n%10;return TENS[t]+(u?'-'+WORDS20[u]:'')}
function adultQuestion(r,hard){
  r=r||Math.random;
  if(hard){var a=12+Math.floor(r()*8),b=4+Math.floor(r()*5);return {q:numWords(a)+' times '+numWords(b),a:a*b}}
  var x=23+Math.floor(r()*50),y=14+Math.floor(r()*30);return {q:numWords(x)+' plus '+numWords(y),a:x+y};
}

/* ---------- words for voice + screen (English / Hindi) ---------- */
function promptFor(ph,gName){
  var en,hi,C;
  switch(ph.type){
    case 'color':C=COLORS[ph.target];var sw=SHAPE_WORDS[C.sym];en='Find the '+C.en+' stars with the '+sw[0]+'!';hi=C.hiO+' तारे ढूँढो, जिन पर '+sw[2]+' बना है!';break;
    case 'shape':var w=SHAPE_WORDS[ph.target];en='Pop the '+w[1]+'!';hi=w[3]+' फोड़ो!';break;
    case 'count':if(ph.sub==='n'){en='Pop '+NUM_EN[ph.need]+' stars. Let\'s count!';hi=NUM_HI[ph.need]+' तारे फोड़ो। चलो गिनें!'}
      else{en='Find the stars with '+NUM_EN[ph.target]+(ph.target===1?' little dot!':' little dots!');hi=NUM_HI[ph.target]+' बिंदु वाले तारे ढूँढो!'}break;
    case 'collect':if(ph.sub==='catch'){en='Catch the candies with your rocket!';hi='अपने रॉकेट से कैंडी पकड़ो!'}else{en='Pop the yummy candies!';hi='मीठी कैंडी फोड़ो!'}break;
    case 'match':var D=DINO[ph.target];en='Pop the '+D.en+'!';hi=D.hi+' फोड़ो!';break;
    case 'pattern':en='What comes next? Pop it!';hi='आगे क्या आएगा? उसे फोड़ो!';break;
    case 'choice':var K=CATS[ph.target];en='Pop the '+K.en+'!';hi=K.hi+' फोड़ो!';break;
    case 'sequence':en='Remember the colours in order!';hi='रंगों का क्रम याद रखो!';break;
    case 'logic':if(ph.sub==='asc'){en='Pop the numbers in order: one, two, three!';hi='नंबर क्रम से फोड़ो: एक, दो, तीन!'}
      else if(ph.sub==='even'){en='Pop the even numbers: two, four, six!';hi='सम संख्याएँ फोड़ो: दो, चार, छह!'}
      else{C=COLORS[ph.not];en='Pop every star that is not '+C.en+'!';hi=C.hi+' को छोड़कर बाकी सब तारे फोड़ो!'}break;
    case 'clear':en='Help '+(gName?gName[0]:'our friend')+'! Clear the magic clouds!';hi='जादुई बादल हटाओ और '+(gName?gName[1]:'दोस्त')+' की मदद करो!';break;
    default:en='Pop as many stars as you like!';hi='जितने चाहो उतने तारे फोड़ो!';
  }
  return {en:en,hi:hi};
}
var LINES={
  slide:{en:'Slide your finger to guide your rocket!',hi:'उँगली सरकाकर अपना रॉकेट चलाओ!'},
  auto:{en:'Your rocket blows bubbles all by itself!',hi:'तुम्हारा रॉकेट अपने आप बुलबुले छोड़ता है!'},
  popOne:{en:'Pop the smiling star!',hi:'मुस्कुराते तारे को फोड़ो!'},
  effort:{en:'Wonderful effort!',hi:'शाबाश, बहुत बढ़िया!'},
  again:{en:'Ready for another adventure?',hi:'एक और सफ़र के लिए तैयार?'},
  tryAgain:{en:'Great try! Let\'s play again!',hi:'अच्छी कोशिश! चलो फिर से खेलें!'},
  seqGo:{en:'Now pop them in the same order!',hi:'अब उसी क्रम में फोड़ो!'},
  breakT:{en:'Time for a break! Your stars are saved.',hi:'अब थोड़ा आराम करते हैं! तुम्हारे तारे सुरक्षित हैं।'},
  thanks:{en:'Thank you, friend! You did it!',hi:'धन्यवाद दोस्त! तुमने कर दिखाया!'},
  oops:{en:'Not that one. Try another!',hi:'वो नहीं, कोई दूसरा आज़माओ!'},
  pick:{en:'Who is playing today?',hi:'आज कौन खेल रहा है?'}
};

return {VERSION:VERSION,rng:rng,hashStr:hashStr,dateKey:dateKey,clamp:clamp,TRACKS:TRACKS,TRACK_IDS:TRACK_IDS,trackOf:trackOf,COLORS:COLORS,SHAPE_WORDS:SHAPE_WORDS,
  DINO:DINO,OCEAN:OCEAN,CATS:CATS,CANDY:CANDY,NUM_EN:NUM_EN,NUM_HI:NUM_HI,WORLDS:WORLDS,LEVELS:LEVELS,buildLevel:buildLevel,validateCatalog:validateCatalog,OB:OB,
  strictOrder:strictOrder,SHIPS:SHIPS,shipById:shipById,POWERS:POWERS,Game:Game,endlessLevel:endlessLevel,dailyLevel:dailyLevel,freshState:freshState,migrate:migrate,
  grant:grant,coins:coins,buyShip:buyShip,ACH:ACH,checkAchievements:checkAchievements,distinctDone:distinctDone,totalStars:totalStars,recordLevel:recordLevel,
  recordDaily:recordDaily,recordEndless:recordEndless,isUnlocked:isUnlocked,adaptiveFor:adaptiveFor,classify:classify,adapt:adapt,assistFor:assistFor,
  addTime:addTime,noteLevel:noteLevel,timeLeft:timeLeft,sha256:sha256,hashPin:hashPin,makePin:makePin,checkPin:checkPin,adultQuestion:adultQuestion,numWords:numWords,
  promptFor:promptFor,LINES:LINES};
})();
if(typeof module!=='undefined')module.exports=SSCore;

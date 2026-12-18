/* the story art kit: simple characters and places drawn in code, 400 x 300. No page access here. */
var RCArt=(function(){
  var PUPPETS=['girl','boy','woman','man','grandmother','grandfather','detective'];
  var POSES=['stand','walk','wave','think','cheer'];
  var BACKGROUNDS=['home','school','city','village','mountains','river','market','office','bus','train','park','night'];
  var SKIN='#f2b98a',INK='#3a2a20';

  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function rect(x,y,w,h,fill,r){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(r||0)+'" fill="'+fill+'"/>'}
  function circle(x,y,r,fill){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'}
  function path(d,fill){return '<path d="'+d+'" fill="'+fill+'"/>'}
  function line(d,colour,w){return '<path d="'+d+'" fill="none" stroke="'+colour+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'}

  /* ---------- characters: feet at 0,0, head upwards ---------- */
  var LOOK={
    girl:{size:.82,top:'#ec5f8e',low:'#ec5f8e',hair:'#3a2416',dress:true},
    boy:{size:.82,top:'#3f9be8',low:'#2d4a78',hair:'#3a2416'},
    woman:{size:1,top:'#7b4fd6',low:'#7b4fd6',hair:'#2b1a10',dress:true},
    man:{size:1.04,top:'#2e9e6b',low:'#37474f',hair:'#2b1a10'},
    grandmother:{size:.94,top:'#c2577a',low:'#c2577a',hair:'#d8d8de',dress:true},
    grandfather:{size:.98,top:'#8d6e63',low:'#5d4037',hair:'#d8d8de'},
    detective:{size:1,top:'#b8863b',low:'#4e3b24',hair:'#3a2416'}
  };
  /* hand positions: left and right arm from the shoulders */
  var ARMS={
    stand:['M-16 -78 L-28 -48','M16 -78 L28 -48'],
    walk:['M-16 -78 L-32 -60','M16 -78 L24 -46'],
    wave:['M-16 -78 L-28 -48','M16 -78 L34 -92 L32 -116'],
    think:['M-16 -78 L-28 -48','M16 -78 L30 -62 L10 -92'],
    cheer:['M-16 -78 L-36 -112','M16 -78 L36 -112']
  };
  function puppet(name,pose){
    var k=LOOK[name]||LOOK.boy,a=ARMS[pose]||ARMS.stand,s='';
    s+=line(pose==='walk'?'M-7 -38 L-20 -2 M7 -38 L20 -4':'M-9 -38 L-10 -2 M9 -38 L10 -2',k.dress?SKIN:k.low,10);
    s+=line(pose==='walk'?'M-25 -1 L-15 -1 M17 -3 L27 -3':'M-15 -1 L-6 -1 M6 -1 L15 -1',INK,6);
    s+=k.dress?path('M-15 -82 Q0 -88 15 -82 L26 -30 Q0 -22 -26 -30 Z',k.top)
              :rect(-17,-86,34,52,k.top,11)+rect(-17,-48,34,16,k.low,5);
    s+=line(a[0],k.top,9)+line(a[1],k.top,9);
    var hl=a[0].split('L').pop().trim().split(' '),hr=a[1].split('L').pop().trim().split(' ');
    s+=circle(hl[0],hl[1],5.5,SKIN)+circle(hr[0],hr[1],5.5,SKIN);
    /* hair behind the head */
    if(name==='woman')s+=path('M-22 -108 Q-26 -138 0 -138 Q26 -138 22 -108 L24 -82 L-24 -82 Z',k.hair);
    if(name==='girl')s+=circle(-22,-110,9,k.hair)+circle(22,-110,9,k.hair);
    if(name==='grandmother')s+=circle(0,-135,10,k.hair);
    s+=circle(0,-108,21,SKIN);
    /* hair on top */
    s+=path(name==='grandfather'?'M-21 -110 Q-22 -128 -10 -126 Q-18 -118 -17 -106 Z M21 -110 Q22 -128 10 -126 Q18 -118 17 -106 Z'
                                :'M-21 -108 Q-24 -133 0 -132 Q24 -133 21 -108 Q12 -122 0 -121 Q-14 -122 -21 -108 Z',k.hair);
    s+=circle(-7,-108,2.6,INK)+circle(7,-108,2.6,INK);
    s+=pose==='cheer'?path('M-8 -100 Q0 -88 8 -100 Z','#9b3b30')
      :pose==='think'?line('M-4 -97 L5 -97',INK,2.4):line('M-7 -99 Q0 -92 7 -99',INK,2.4);
    if(name==='grandmother'||name==='grandfather')
      s+='<g fill="none" stroke="'+INK+'" stroke-width="1.6"><circle cx="-7" cy="-108" r="6"/><circle cx="7" cy="-108" r="6"/><path d="M-1 -108 L1 -108"/></g>';
    if(name==='grandfather')s+=line('M-9 -100 Q-4 -104 0 -101 Q4 -104 9 -100','#d8d8de',4);
    if(name==='detective')s+=rect(-28,-128,56,7,'#6d4c2b',3)+path('M-18 -127 Q-16 -148 0 -146 Q16 -148 18 -127 Z','#8a6436')
      +'<circle cx="'+(+hl[0]-6)+'" cy="'+(+hl[1]+8)+'" r="9" fill="#d8f1ff" stroke="'+INK+'" stroke-width="3"/>';
    return '<g transform="scale('+k.size+')" data-pose="'+esc(pose)+'">'+s+'</g>';
  }

  /* ---------- places ---------- */
  function sky(colour){return rect(0,0,400,300,colour)}
  function ground(colour,y){return rect(0,y||228,400,300-(y||228),colour)}
  function sun(){return circle(352,44,24,'#ffd54f')}
  function cloud(x,y){return circle(x,y,16,'#fff')+circle(x+18,y-7,20,'#fff')+circle(x+38,y,15,'#fff')}
  function tree(x,y){return rect(x-6,y-44,12,44,'#8d5a2b')+circle(x,y-60,28,'#4caf50')+circle(x-18,y-44,18,'#43a047')+circle(x+18,y-44,18,'#43a047')}
  function house(x,y,w,wall,roof){
    return rect(x,y,w,228-y,wall)+path('M'+(x-10)+' '+y+' L'+(x+w/2)+' '+(y-42)+' L'+(x+w+10)+' '+y+' Z',roof)
      +rect(x+w/2-13,186,26,42,'#7a4a26',3)+rect(x+10,y+14,22,22,'#bfe6ff',3)+rect(x+w-32,y+14,22,22,'#bfe6ff',3);
  }
  function windows(x,y,cols,rows,colour){
    var s='',i,j;for(i=0;i<cols;i++)for(j=0;j<rows;j++)s+=rect(x+i*24,y+j*28,14,18,colour,2);return s;
  }
  var PLACE={
    home:function(){return sky('#ffe9c9')+ground('#c98f5a')+rect(34,44,90,70,'#8fd3ff',6)+line('M79 44 L79 114 M34 79 L124 79','#fff',5)
      +rect(270,50,70,52,'#fff',4)+path('M276 96 L296 70 L310 86 L320 76 L334 96 Z','#66bb6a')+rect(150,196,100,12,'#a1673a',4)+line('M160 208 L160 228 M240 208 L240 228','#a1673a',7)},
    school:function(){return sky('#bfe6ff')+sun()+house(100,100,200,'#ffcc80','#d84315')+circle(200,82,10,'#fff')
      +line('M200 82 L200 75 M200 82 L205 85',INK,2)+ground('#9ccc65')+line('M346 228 L346 130','#666',4)+rect(346,130,34,22,'#ff7043')},
    city:function(){return sky('#c9e8ff')+cloud(70,50)+rect(20,90,80,138,'#90a4ae')+windows(32,102,3,4,'#e3f2fd')
      +rect(112,60,70,168,'#7986cb')+windows(122,74,2,5,'#e8eaf6')+rect(290,100,90,128,'#a1887f')+windows(304,114,3,3,'#fff8e1')
      +ground('#78909c')+line('M10 268 L60 268 M110 268 L160 268 M210 268 L260 268 M310 268 L360 268','#fff',5)},
    village:function(){return sky('#cdeeff')+sun()+house(40,150,80,'#ffe0b2','#a1562a')+house(270,162,70,'#f8bbd0','#7b4a2a')
      +tree(190,228)+ground('#a5d66a')+path('M160 300 Q200 250 196 228 L212 228 Q230 262 260 300 Z','#d7b98a')},
    mountains:function(){return sky('#bfe0ff')+cloud(280,48)+path('M-10 228 L90 70 L190 228 Z','#8d8fa8')+path('M62 115 L90 70 L118 115 L102 108 L90 120 L76 108 Z','#fff')
      +path('M110 228 L250 46 L400 228 Z','#6f7493')+path('M214 92 L250 46 L288 92 L268 84 L252 100 L234 84 Z','#fff')+ground('#81c784')},
    river:function(){return sky('#cdeeff')+sun()+path('M0 150 Q100 120 200 150 T400 146 L400 228 L0 228 Z','#a5d66a')+tree(60,190)+tree(340,184)
      +ground('#4fb3e8',196)+line('M30 232 q14 -8 28 0 t28 0 M170 258 q14 -8 28 0 t28 0 M290 230 q14 -8 28 0 t28 0','#fff',3)+ground('#c5a46d',276)},
    market:function(){
      function stall(x,c){var s=line('M'+x+' 228 L'+x+' 110 M'+(x+100)+' 228 L'+(x+100)+' 110','#8d6e63',6)+rect(x-6,184,112,44,'#bc8f5f',4),i;
        for(i=0;i<5;i++)s+=path('M'+(x-6+i*22.4)+' 96 h22.4 v22 q-11.2 12 -22.4 0 Z',i%2?'#fff':c);
        for(i=0;i<6;i++)s+=circle(x+10+i*16,178,8,i%2?'#ffa726':'#ef5350');return s}
      return sky('#ffe7b8')+stall(20,'#e53935')+stall(276,'#1e88e5')+ground('#bcaaa4')},
    office:function(){return sky('#e8eef7')+rect(30,40,120,80,'#8fd3ff',4)+line('M90 40 L90 120','#fff',5)+circle(320,66,22,'#fff')
      +line('M320 66 L320 52 M320 66 L330 70',INK,3)+ground('#a7b4c2')+rect(240,178,130,12,'#8d6e63',3)+line('M254 190 L254 228 M356 190 L356 228','#8d6e63',8)
      +rect(280,142,52,36,'#455a64',4)+rect(286,148,40,24,'#b3e5fc')},
    bus:function(){return sky('#c9e8ff')+sun()+path('M0 190 Q100 140 200 180 T400 170 L400 228 L0 228 Z','#a5d66a')+ground('#78909c')
      +rect(70,110,260,118,'#ffb300',22)+windows(96,128,0,0,'#fff')+rect(92,128,44,38,'#e3f2fd',5)+rect(146,128,44,38,'#e3f2fd',5)
      +rect(200,128,44,38,'#e3f2fd',5)+rect(264,128,44,80,'#fff8e1',5)+circle(128,232,22,'#37474f')+circle(128,232,9,'#cfd8dc')
      +circle(282,232,22,'#37474f')+circle(282,232,9,'#cfd8dc')},
    train:function(){return sky('#d6efff')+path('M-10 180 L80 110 L170 180 Z M130 180 L250 90 L380 180 Z','#a8b6c8')+ground('#c8b48a',222)
      +rect(14,116,372,106,'#e53935',14)+rect(14,178,372,12,'#fff')+windows(40,130,0,0,'#fff')
      +rect(38,130,58,36,'#e3f2fd',5)+rect(110,130,58,36,'#e3f2fd',5)+rect(182,130,58,36,'#e3f2fd',5)+rect(254,130,58,36,'#e3f2fd',5)+rect(326,130,40,60,'#fff3e0',5)
      +circle(70,230,13,'#37474f')+circle(130,230,13,'#37474f')+circle(270,230,13,'#37474f')+circle(330,230,13,'#37474f')+line('M0 246 L400 246','#5d4037',5)},
    park:function(){return sky('#bfe6ff')+sun()+cloud(90,52)+ground('#8bc34a',210)+tree(60,214)+tree(344,216)
      +line('M150 214 L250 214 M162 214 L162 232 M238 214 L238 232','#8d6e63',8)+circle(276,252,6,'#ff7043')+circle(108,262,6,'#ffd54f')+circle(206,270,6,'#f06292')},
    night:function(){return sky('#1e2a5a')+circle(330,56,26,'#fff3b0')+circle(342,48,23,'#1e2a5a')
      +[[40,40],[90,90],[150,34],[214,70],[264,28],[376,110],[30,130]].map(function(p){return circle(p[0],p[1],2.6,'#fff')}).join('')
      +house(60,160,70,'#3f4d85','#2b356b')+rect(70,174,22,22,'#ffd54f',3)+ground('#2f4f3a')}
  };
  function background(name){return (PLACE[name]||PLACE.park)()}

  /* ---------- one panel ---------- */
  var MOVES={slide:1,hop:1,float:1,zoom:1};
  function placed(x,y,move,body){
    return '<g transform="translate('+(+x||0)+' '+(+y||0)+')"><g'+(MOVES[move]?' class="rcA-'+move+'"':'')+'>'+body+'</g></g>';
  }
  function emoji(e,size){return '<text font-size="'+(+size||48)+'" text-anchor="middle">'+esc(e)+'</text>'}
  function panel(p){
    var s=background(p.bg);
    (p.props||[]).forEach(function(q){s+=placed(q.x,q.y,q.enter,emoji(q.emoji,q.size))});
    (p.actors||[]).forEach(function(a){s+=placed(a.x,a.y,a.enter,puppet(a.puppet,a.pose))});
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+s+'</svg>';
  }
  return {PUPPETS:PUPPETS,POSES:POSES,BACKGROUNDS:BACKGROUNDS,puppet:puppet,background:background,panel:panel,esc:esc};
})();
if(typeof module!=='undefined')module.exports={RCArt:RCArt};

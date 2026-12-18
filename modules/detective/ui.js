/* the Detective tile in Games */
(function(){
  var KEY='rc_det',cases=[],game=null,index=0,view='list',marks=null,told='';

  function reveal(id,on){$(id).classList[on?'remove':'add']('hidden')}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  function saved(){var v=RC.store.get(KEY);return v&&typeof v==='object'?v:{}}
  function save(id,stars){var all=saved();if(!(all[id]>=stars)){all[id]=stars;RC.store.set(KEY,all)}}
  function limited(){
    if(typeof SS==='object'&&SS.overLimit&&SS.overLimit()){SS.showBreak();return true}
    return false;
  }
  function sound(){$('rcDetSnd').innerHTML=RC.icon(RC.settings.muted?'mute':'sound')}
  function speak(text){told=text;$('rcDetSay').textContent=text;say(text)}
  function show_(name){
    view=name;reveal('rcDetList',name==='list');reveal('rcDetPlay',name==='play');
    $('rcDetParty').innerHTML='';
  }

  function list(){
    var box=$('rcDetList'),done=saved();
    game=null;box.textContent='';show_('list');$('rcDetTitle').innerHTML=RC.icon('find')+' Detective VJ';
    cases.forEach(function(c,i){
      var b=el('button','rcCase'),n=done[c.id]||0,s=el('span','rcStarsBit','★★★'.slice(0,n));
      s.appendChild(el('i','','★★★'.slice(n)));
      b.appendChild(el('span','',c.title));b.appendChild(s);
      b.onclick=function(){tone(520,0,.12);start(i)};
      box.appendChild(b);
    });
  }

  function start(i){
    if(limited())return;
    index=i;
    var c=cases[i];
    game=RCDet.create(c);
    show_('play');
    reveal('rcDetNext',false);
    $('rcDetStage').innerHTML=RCArt.panel(c.scene);
    marks=el('div');marks.style.position='absolute';marks.style.left=marks.style.top='0';
    marks.style.right=marks.style.bottom='0';marks.style.pointerEvents='none';
    $('rcDetStage').appendChild(marks);
    $('rcDetClues').textContent='';
    people();layout();
    speak(c.intro);
  }

  /* the suspects to choose from */
  function people(){
    var box=$('rcDetWho');box.textContent='';
    game.puzzle.suspects.forEach(function(s){
      var b=el('button','rcWho');
      b.appendChild(el('b','',s.art));b.appendChild(el('span','',s.name));
      b.setAttribute('aria-label',s.name);
      b.onclick=function(){blame(s,b)};
      box.appendChild(b);
    });
  }

  /* the picture as large as the space allows, always four by three */
  function layout(){
    if(!game)return;
    var box=$('rcDetStageBox'),w=Math.min(box.clientWidth-4,(box.clientHeight-4)*RCDet.W/RCDet.H);
    if(!(w>0))return;
    $('rcDetStage').style.width=Math.floor(w)+'px';
    $('rcDetStage').style.height=Math.floor(w*RCDet.H/RCDet.W)+'px';
    spots();
  }
  function spots(){
    if(!marks)return;
    var w=$('rcDetStage').clientWidth||1,k=w/RCDet.W;
    marks.textContent='';
    game.puzzle.clues.forEach(function(c){
      if(game.found.indexOf(c.id)<0)return;
      var m=el('div','rcFound','✓'),size=Math.max(22,Math.round(c.spot.r*k*1.1));
      m.style.left=Math.round(c.spot.x*k)+'px';m.style.top=Math.round(c.spot.y*k)+'px';
      m.style.width=m.style.height=size+'px';m.style.fontSize=Math.round(size*.6)+'px';
      marks.appendChild(m);
    });
  }

  function hunt(e){
    if(!game||view!=='play')return;
    var r=$('rcDetStage').getBoundingClientRect(),t=e.touches&&e.touches[0]?e.touches[0]:e;
    if(!r.width)return;
    var id=RCDet.look(game,(t.clientX-r.left)/r.width*RCDet.W,(t.clientY-r.top)/r.height*RCDet.H);
    if(!id){tone(300,0,.07,.1);return}
    var clue=game.puzzle.clues.filter(function(c){return c.id===id})[0];
    tone(660,0,.12);tone(880,.1,.16);
    $('rcDetClues').appendChild(el('p','','🔎 '+clue.text));
    $('rcDetClues').scrollTop=$('rcDetClues').scrollHeight;
    spots();
    var over=RCDet.left(game)===0;
    speak(clue.text+(over?' Now, who did it?':''));
  }

  function blame(who,button){
    if(!game)return;
    var r=RCDet.accuse(game.puzzle,game.found,who.id);
    if(r.needClues){
      buzz();
      speak('Look again! '+r.needClues+(r.needClues===1?' clue is':' clues are')+' still hidden.');
      return;
    }
    game.asked++;
    if(!r.correct){
      buzz();button.className='rcWho out';
      speak('Not '+who.name+'. '+r.reason);
      return;
    }
    var stars=game.asked===1?3:game.asked===2?2:1;
    save(game.puzzle.id,stars);
    tone(660,0,.15);tone(880,.12,.2);
    reveal('rcDetNext',index+1<cases.length);
    speak('Yes! '+who.name+'. '+r.reason);
    cheer($('rcDetParty'),'⭐ Case solved! ⭐');
    RC.activityDone();
  }

  function leave(){
    RC.hush();
    if(view==='play')list();
    else show('games');
  }
  function open(){
    if(limited())return;
    cases=window.RC_DETECTIVE||[];
    show('rcDet');sound();list();
  }

  RC.inits.push(function(){
    RC.addScreen('rcDet','games',leave);
    var card=el('button','gcard'),pic=el('div','ssPrev');pic.innerHTML=RC.icon('find');
    card.setAttribute('aria-label','Detective VJ');
    card.appendChild(pic);card.appendChild(el('span','','Detective VJ'));
    card.onclick=function(){tone(520,0,.12);say('Detective VJ');open()};
    $('glist').appendChild(card);
    $('rcDetBack').onclick=function(){tone(440,0,.12);leave()};
    $('rcDetSnd').onclick=function(){RC.audio.setMuted(!RC.settings.muted);sound()};
    $('rcDetSay').onclick=function(){if(told)say(told)};
    $('rcDetNext').onclick=function(){tone(520,0,.12);start(index+1)};
    $('rcDetStage').addEventListener('click',hunt);
    window.addEventListener('resize',function(){if(view==='play')layout()});
  });
})();

/* the Crossword tile in Games */
(function(){
  var ICONS={names:'🧒',animals:'🐯',fruits:'🍎',places:'🗺️',olympiad:'🏅'};
  var LABELS={names:'Names',animals:'Animals',fruits:'Fruits',places:'Places',olympiad:'Olympiad'};
  var KEY='rc_cross',puzzles=[],game=null,index=0,view='list',buttons={},bankButtons=[],said=-1;

  function reveal(id,on){$(id).classList[on?'remove':'add']('hidden')}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  function saved(){var v=RC.store.get(KEY);return v&&typeof v==='object'?v:{}}
  function save(id,stars){var all=saved();if(!(all[id]>=stars)){all[id]=stars;RC.store.set(KEY,all)}}
  function word(w){return w.charAt(0)+w.slice(1).toLowerCase()}
  function limited(){
    if(typeof SS==='object'&&SS.overLimit&&SS.overLimit()){SS.showBreak();return true}
    return false;
  }
  function show_(name){
    view=name;
    reveal('rcCrossList',name==='list');reveal('rcCrossPlay',name==='play');
    $('rcCrossParty').innerHTML='';
  }
  function sound(){$('rcCrossSnd').innerHTML=RC.icon(RC.settings.muted?'mute':'sound')}

  function list(){
    var box=$('rcCrossList'),done=saved(),count={};
    game=null;box.textContent='';show_('list');$('rcCrossTitle').textContent='✏️ Crossword';
    puzzles.forEach(function(p,i){
      var b=el('button','rcPuz'),n=done[p.id]||0,s=el('span','rcStarsBit','★★★'.slice(0,n));
      count[p.category]=(count[p.category]||0)+1;
      s.appendChild(el('i','','★★★'.slice(n)));
      b.appendChild(el('span','',(ICONS[p.category]||'✏️')+' '+(LABELS[p.category]||p.category)+' '+count[p.category]));
      b.appendChild(el('small','',p.level));b.appendChild(s);
      b.onclick=function(){tone(520,0,.12);start(i)};
      box.appendChild(b);
    });
  }

  function start(i){
    if(limited())return;
    index=i;
    var p=puzzles[i];
    game=RCCross.create(p,(i+1)*7+1);
    if(!game)return;
    show_('play');said=-1;
    $('rcCrossTitle').textContent=(ICONS[p.category]||'✏️')+' '+(LABELS[p.category]||p.category);
    reveal('rcHint',true);reveal('rcNextPuzzle',false);
    var grid=$('rcGrid');grid.textContent='';buttons={};
    Object.keys(game.cells).forEach(function(k){
      var b=el('button','rcCell');
      b.onclick=function(){if(RCCross.pick(game,k)){tone(600,0,.08);paint();tell()}};
      grid.appendChild(b);buttons[k]=b;
    });
    var bank=$('rcBank');bank.textContent='';bankButtons=[];
    RCCross.bank(game).forEach(function(ch){
      var b=el('button','rcLetter',ch);
      b.onclick=function(){enter(ch)};
      bank.appendChild(b);bankButtons.push(b);
    });
    var first=game.words[0].cells.filter(function(k){return !game.cells[k].locked})[0];
    if(first)RCCross.pick(game,first);
    layout();paint();tell();
  }

  /* squares as big as the space allows */
  function layout(){
    if(!game)return;
    var box=$('rcGridBox'),l=game.layout,grid=$('rcGrid');
    var size=Math.floor(Math.min((box.clientWidth-4)/l.cols,(box.clientHeight-4)/l.rows,96));
    if(!(size>0))return;
    grid.style.width=size*l.cols+'px';grid.style.height=size*l.rows+'px';
    Object.keys(buttons).forEach(function(k){
      var c=game.cells[k],s=buttons[k].style;
      s.left=c.c*size+'px';s.top=c.r*size+'px';s.width=s.height=(size-2)+'px';s.fontSize=Math.round(size*.6)+'px';
    });
  }

  function paint(){
    var current=game.sel?game.words[game.word].cells:[];
    Object.keys(buttons).forEach(function(k){
      var c=game.cells[k],done=c.words.some(function(n){return game.words[n].done});
      buttons[k].textContent=c.value;
      buttons[k].className='rcCell'+(done?' done':k===game.sel?' sel':current.indexOf(k)>=0?' word':c.locked?' given':'');
      buttons[k].setAttribute('aria-label','Row '+(c.r+1)+' square '+(c.c+1)+(c.value?' '+c.value:' empty'));
    });
  }

  /* shows the clue of the word being filled, and reads it when the word changes */
  function tell(){
    if(!game.sel)return;
    var w=game.words[game.word];
    $('rcClue').textContent=(w.pic?w.pic+' ':'')+w.clue+' ('+w.w.length+' letters)';
    if(said!==game.word){said=game.word;say(w.clue)}
  }

  function after(result){
    paint();
    if(result.complete){finish();return}
    if(result.done.length){
      tone(660,0,.15);tone(880,.12,.2);
      var w=game.words[result.done[0]];
      $('rcClue').textContent='✅ '+w.w;said=game.word;say(word(w.w));
      return;
    }
    if(result.wrong){buzz();$('rcClue').textContent='Look again! '+game.words[game.word].clue;say('Look again!');return}
    tell();
  }
  function enter(ch){
    if(!game||!game.sel)return;
    tone(520,0,.08);
    after(RCCross.put(game,ch));
  }
  function finish(){
    var stars=RCCross.stars(game);
    save(game.puzzle.id,stars);
    reveal('rcHint',false);reveal('rcNextPuzzle',index+1<puzzles.length);
    $('rcClue').textContent='⭐⭐⭐'.slice(0,stars)+' Well done!';
    cheer($('rcCrossParty'),'⭐ Well done! ⭐');
    say('Well done!');
    RC.activityDone();
  }

  function leave(){
    RC.hush();
    if(view==='play')list();
    else show('games');
  }
  function open(){
    if(limited())return;
    puzzles=window.RC_CROSSWORD||[];
    show('rcCross');sound();list();
  }

  RC.inits.push(function(){
    RC.addScreen('rcCross','games',leave);
    var card=el('button','gcard'),pic=el('div','ssPrev','✏️');
    card.setAttribute('aria-label','Crossword');
    card.appendChild(pic);card.appendChild(el('span','','Crossword'));
    card.onclick=function(){tone(520,0,.12);say('Crossword');open()};
    $('glist').appendChild(card);
    $('rcCrossBack').onclick=function(){tone(440,0,.12);leave()};
    $('rcCrossSnd').onclick=function(){RC.audio.setMuted(!RC.settings.muted);sound()};
    $('rcHint').onclick=function(){if(game){tone(700,0,.1);after(RCCross.hint(game))}};
    $('rcNextPuzzle').onclick=function(){tone(520,0,.12);start(index+1)};
    window.addEventListener('resize',function(){if(view==='play')layout()});
  });
})();

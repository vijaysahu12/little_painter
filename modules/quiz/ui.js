/* homework screen: one question at a time, answered and marked in place */
var RCQuizUI=(function(){
  var S=null;
  var LETTERS=['abcdefghi','jklmnopqr','stuvwxyz'],DIGITS=['12345','67890'];

  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  function cap(s){return s.replace(/(^| )([a-z])/g,function(m,a,b){return a+b.toUpperCase()})}
  function question(){return S.session.questions[S.session.index]}
  function show_(id,on){$(id).classList[on?'remove':'add']('hidden')}

  /* opts: back(), again(), onDone(summary, timeMs), practice (no stars), wrong (ids to practise first) */
  function start(topic,storyId,opts){
    var mix=RCQuiz.mix(topic.grade),o=opts||{};
    var from=scr==='rcQuiz'&&S?S.from:scr;
    var questions=o.practice?RCQuiz.practice(topic,o.wrong||[],{count:10}):RCQuiz.build(topic,storyId,{mcq:mix.mcq,recall:mix.recall});
    S={topic:topic,storyId:storyId,opts:o,from:from,letters:mix.letters,began:Date.now(),session:RCQuiz.session(questions)};
    show('rcQuiz');
    if(S.session.done)finish();else ask();
  }
  function leave(){RC.hush();if(S&&S.opts.back)S.opts.back();else show(S?S.from:'start')}

  function dots(){
    var box=$('rcqDots'),i,r;box.textContent='';
    for(i=0;i<S.session.questions.length;i++){
      r=S.session.results[i];
      box.appendChild(el('i',r?(r.correct?'done':'miss'):(i===S.session.index?'now':'')));
    }
  }
  /* the sentence with its blank; "fill" is what stands in the blank */
  function sentence(fill,state,second){
    var parts=question().text.en.split('____'),box=$('rcqText');box.textContent='';
    box.appendChild(el('span','',parts[0]));
    box.appendChild(el('span','rcqBlank '+(state||''),fill||'\u00a0'));
    if(second)box.appendChild(el('span','rcqBlank ok',second));
    if(parts[1])box.appendChild(el('span','',parts[1]));
  }
  function ready(on){$('rcqCheck').disabled=!on}
  function ask(){
    var q=question();
    S.picked=null;S.typed='';S.marked=false;
    show_('rcqAsk',true);show_('rcqDone',false);
    $('rcqCount').textContent='Question '+(S.session.index+1)+' of '+S.session.questions.length;
    dots();sentence('');
    $('rcqFeedback').textContent='';$('rcqFeedback').className='';
    $('rcqCheck').textContent='✓ Check';ready(false);
    var opts=$('rcqOpts'),keys=$('rcqKeys');opts.textContent='';keys.textContent='';
    show_('rcqOpts',q.type==='mcq');show_('rcqKeys',q.type!=='mcq');
    if(q.type==='mcq')q.options.forEach(function(o){
      var b=el('button','rcqOpt',o);b.setAttribute('data-v',o);
      b.onclick=function(){
        if(S.marked)return;
        S.picked=o;var all=opts.children,i;for(i=0;i<all.length;i++)all[i].classList[all[i]===b?'add':'remove']('sel');
        sentence(o);ready(true);tone(560,0,.08);
      };
      opts.appendChild(b);
    });
    else keypad(/^\d+$/.test(String(q.answer)));
    say(q.text.en.replace('____','blank'));
  }
  function keypad(numbers){
    var keys=$('rcqKeys'),rows=numbers?DIGITS:LETTERS;
    rows.forEach(function(row,n){
      var line=el('div','rcqRow');
      row.split('').forEach(function(c){line.appendChild(key(c,numbers?c:c.toUpperCase(),''))});
      if(n===rows.length-1){
        if(!numbers)line.appendChild(key(' ','␣','wide'));
        line.appendChild(key('del','⌫','wide'));
      }
      keys.appendChild(line);
    });
  }
  function key(k,label,cls){
    var b=el('button','rcqKey '+cls,label);b.setAttribute('data-k',k);
    b.setAttribute('aria-label',k==='del'?'Delete':k===' '?'Space':label);
    b.onclick=function(){
      if(S.marked)return;
      if(k==='del')S.typed=S.typed.slice(0,-1);
      else if(S.typed.length<S.letters&&!(k===' '&&(!S.typed||/ $/.test(S.typed))))S.typed+=k;
      sentence(cap(S.typed));ready(/\S/.test(S.typed));tone(520,0,.05,.12);
    };
    return b;
  }
  function mark(){
    var q=question(),r=RCQuiz.answer(S.session,q.type==='mcq'?S.picked:S.typed);
    if(!r)return;
    S.marked=true;S.markedAt=Date.now();dots();
    if(q.type==='mcq'){
      var all=$('rcqOpts').children,i,v;
      for(i=0;i<all.length;i++){
        v=all[i].getAttribute('data-v');all[i].disabled=true;
        if(v===q.answer){all[i].classList.add('ok');all[i].textContent='✓ '+v}
        else if(v===S.picked){all[i].classList.add('no');all[i].textContent='✗ '+v}
      }
      sentence(q.answer,'ok');
    }else if(r.correct)sentence(r.correctAnswer,'ok');
    else sentence(cap(S.typed),'no',r.correctAnswer);
    var fb=$('rcqFeedback'),why=q.explain&&q.explain.en?' '+q.explain.en:'';
    fb.className=r.correct?'ok':'no';
    if(r.correct){
      fb.textContent='✓ Correct!'+(r.almost?' Spelling: '+r.correctAnswer:'');
      fx();kid('Correct! Well done!');vib('ok');
    }else{
      fb.textContent='✗ The answer is '+r.correctAnswer+'.'+why;
      tone(240,0,.2,.2);say('The answer is '+r.correctAnswer+'.'+why);vib('bad');
    }
    $('rcqCheck').textContent=S.session.index+1<S.session.questions.length?'Next ▶':'Finish ▶';
  }
  function fx(){tone(784,0,.12,.2);tone(988,.1,.12,.2);tone(1175,.2,.2,.2)}
  function press(){
    if(!S.marked){mark();return}
    if(Date.now()-S.markedAt<300)return;   /* a double tap on Check must not skip the feedback */
    if(RCQuiz.next(S.session))ask();
    else finish();
  }
  function finish(){
    var sum=RCQuiz.summary(S.session),box=$('rcqStars'),i;
    RC.activityDone();
    show_('rcqAsk',false);show_('rcqDone',true);
    $('rcqCount').textContent='All done!';
    box.textContent='';
    for(i=1;i<=3;i++)box.appendChild(el('span',i<=sum.stars?'':'off','★'));
    show_('rcqStars',!S.opts.practice);
    $('rcqScore').textContent='You got '+sum.right+' of '+sum.total+' right.'+(S.opts.practice?'':' Score '+sum.score+' of '+sum.max+'.');
    kid(sum.stars?'Well done!':'Good try!');
    if(S.opts.onDone)S.opts.onDone(sum,Date.now()-S.began);
  }
  function wire(){
    RC.addScreen('rcQuiz','start',leave);
    $('rcqBack').onclick=function(){tone(440,0,.12);leave()};
    $('rcqCheck').onclick=press;
    $('rcqAgain').onclick=function(){if(S.opts.again)S.opts.again();else start(S.topic,S.storyId,S.opts)};
    $('rcqTopics').onclick=leave;
  }
  RC.inits.push(wire);
  return {start:start};
})();

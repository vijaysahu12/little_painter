/* story player: one picture at a time; nothing moves on until the child taps */
var RCStoryUI=(function(){
  var S=null,tap=null;
  function text(){return S.story.panels[S.at.i].caption.en}
  function draw(){
    var p=S.story.panels[S.at.i],dots=$('rcsDots'),i,d,last=S.at.i===S.at.n-1;
    $('rcsStage').innerHTML=RCArt.panel(p);
    $('rcsCap').textContent=p.caption.en;
    dots.textContent='';
    for(i=0;i<S.at.n;i++){d=document.createElement('i');if(i===S.at.i)d.className='on';dots.appendChild(d)}
    $('rcsPrev').disabled=S.at.i===0;
    $('rcsNext').textContent=last?'Quiz ▶':'▶';
    $('rcsNext').className='rcsArrow'+(last?' go':'');
    $('rcsNext').setAttribute('aria-label',last?'Start homework':'Next picture');
    if(S.opts.onPanel)S.opts.onPanel(S.at.i);
    say(p.caption.en);
  }
  /* opts: startAt, onPanel(i), onDone(), back() */
  function play(story,opts){
    S={story:story,opts:opts,at:RCStory.open(story,opts.startAt)};
    tap=RCTap.create(300);
    show('rcStory');draw();
  }
  function leave(){
    RC.hush();$('rcsStage').innerHTML='';
    if(S&&S.opts.back)S.opts.back();else show('start');
  }
  function step(forward){
    if(!S||!tap.allow(Date.now()))return;   /* a double tap must not skip a picture */
    var to=forward?RCStory.next(S.at):RCStory.prev(S.at);
    tone(forward?620:480,0,.1);
    if(to.done){RC.hush();if(S.opts.onDone)S.opts.onDone();return}
    if(to.i===S.at.i)return;
    S.at=to;draw();
  }
  RC.inits.push(function(){
    RC.addScreen('rcStory','rcLearn',leave);
    $('rcsBack').onclick=function(){tone(440,0,.12);leave()};
    $('rcsPrev').onclick=function(){step(false)};
    $('rcsNext').onclick=function(){step(true)};
    $('rcsSay').onclick=function(){if(S)say(text())};
  });
  return {play:play};
})();

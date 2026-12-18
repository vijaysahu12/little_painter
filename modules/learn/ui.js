/* the Learn tile: subject, topic, story, then homework */
(function(){
  var NAMES={maths:'Maths',science:'Science',english:'English',gk:'General knowledge'};
  var ICONS={maths:'🔢',science:'🔬',english:'🔤',gk:'🌏'};
  var ANGLES={journey:['🧭','Journey'],everyday:['🏠','Everyday life'],mystery:['🔍','Mystery']};
  var all=[],view='home',subject=null,entry=null,topic=null,busy=false,turn=0;

  RC.content=RCContent.create({
    inject:function(src,done){
      var s=document.createElement('script');
      s.onload=function(){done(true)};
      s.onerror=function(){done(false);if(s.parentNode)s.parentNode.removeChild(s)};
      s.src=src;document.head.appendChild(s);
    },
    setTimeout:function(f,ms){return setTimeout(f,ms)},
    clearTimeout:function(t){clearTimeout(t)}
  });
  function progress(){return RCProgress.load(RC.store)}
  function keep(state){RCProgress.save(RC.store,state)}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  function message(text){$('rcLearnMsg').textContent=text}
  function grades(){
    var out=[];all.forEach(function(t){if(out.indexOf(t.grade)<0)out.push(t.grade)});
    return out;
  }
  function grade(){var g=grades();return g.indexOf(RC.settings.grade)>=0?RC.settings.grade:g[0]}
  function stars(best){
    var s=el('span','rcStarsBit'),n=best?best.stars:0;
    s.appendChild(document.createTextNode('★★★'.slice(0,n)));s.appendChild(el('i','','★★★'.slice(n)));
    s.setAttribute('aria-label',n+' of 3 stars');return s;
  }
  function button(cls,icon,title,small,onclick){
    var b=el('button',cls),text=el('span','',title);
    b.appendChild(el('span','bem',icon));b.appendChild(text);
    if(small)(cls==='rcTile'?b:text).appendChild(el('small','',small));
    b.onclick=onclick;return b;
  }
  function frame(title){
    var box=$('rcTopics');box.textContent='';box.className='';box.scrollTop=0;
    $('rcClasses').textContent='';$('rcLearnTitle').textContent=title;message('');
    return box;
  }

  function home(){
    view='home';subject=null;
    var box=frame('📚 Learn'),g=grade(),list=grades();
    box.className='rcTiles';
    if(list.length>1)list.forEach(function(n){
      var b=el('button','rcClass','Class '+n);b.setAttribute('aria-pressed',n===g?'true':'false');
      b.onclick=function(){RC.settings.grade=n;RCSettings.save(RC.store,RC.settings);home()};
      $('rcClasses').appendChild(b);
    });
    var seen=[];
    all.forEach(function(t){if(t.grade===g&&seen.indexOf(t.subject)<0)seen.push(t.subject)});
    seen.forEach(function(s){
      var n=all.filter(function(t){return t.grade===g&&t.subject===s}).length;
      box.appendChild(button('rcTile',ICONS[s]||'📘',NAMES[s]||s,'Class '+g+' · '+n+(n===1?' topic':' topics'),function(){
        tone(520,0,.12);say(NAMES[s]||s);subject=s;topics();
      }));
    });
  }
  function topics(){
    view='topics';
    var box=frame((ICONS[subject]||'📘')+' '+(NAMES[subject]||subject)),state=progress();
    RC.content.topics(grade(),subject).forEach(function(t,i){
      var b=button('rcTopic',String(i+1),t.title.en,null,function(){open(t)});
      b.appendChild(stars(RCProgress.best(state,t.id)));
      box.appendChild(b);
    });
  }
  function enable(on){
    var kids=$('rcTopics').children,i;busy=!on;
    for(i=0;i<kids.length;i++)kids[i].disabled=!on;
  }
  function failed(){enable(true);message('This lesson could not open');say('This lesson could not open')}
  function open(e){
    if(busy)return;
    var mine=++turn;
    tone(520,0,.12);enable(false);message('Opening…');
    RC.content.load(e.pack).then(function(pack){
      if(mine!==turn)return;   /* the child went back while it was loading */
      var found=pack.topics.filter(function(t){return t.id===e.id})[0];
      if(!found){failed();return}
      busy=false;entry=e;topic=found;angles();
    },function(){if(mine===turn)failed()});
  }
  function angles(){
    view='angles';
    var box=frame(topic.title.en),state=progress();
    (topic.stories||[]).forEach(function(s){
      var at=RCProgress.resume(state,topic.id,s.id),done=RCProgress.finished(state,topic.id,s.id),a=ANGLES[s.angle]||['📖','Story'];
      var note=a[1]+(at>0?' · ▶ carry on from picture '+(at+1):done?' · ✓ read':'');
      box.appendChild(button('rcTopic',a[0],s.title.en,note,function(){tone(520,0,.12);read(s)}));
    });
    box.appendChild(button('rcTopic','✏️','Practice','10 questions, no stars',function(){tone(520,0,.12);practise()}));
  }
  function back(){show('rcLearn');angles()}
  function topicList(){show('rcLearn');topics()}
  function read(story){
    var id=topic.id;
    RCStoryUI.play(story,{
      startAt:RCProgress.resume(progress(),id,story.id),
      onPanel:function(i){keep(RCProgress.panel(progress(),id,story.id,i,false))},
      onDone:function(){keep(RCProgress.panel(progress(),id,story.id,0,true));homework(story.id)},
      back:back
    });
  }
  function homework(storyId){
    var t=topic;
    RCQuizUI.start(t,storyId,{back:topicList,onDone:function(sum,ms){
      var state=RCProgress.record(progress(),t.id,sum,ms,Date.now());
      keep(RCProgress.answers(state,t.id,sum.answers));
    }});
  }
  function practise(){
    var t=topic;
    RCQuizUI.start(t,null,{practice:true,wrong:RCProgress.wrong(progress(),t.id),back:back,again:practise,
      onDone:function(sum){keep(RCProgress.answers(progress(),t.id,sum.answers))}});
  }

  function enter(){
    var mine=++turn;
    show('rcLearn');busy=false;view='home';
    frame('📚 Learn');
    if(all.length){home();return}
    message('Opening…');
    RC.content.manifest().then(function(list){
      if(mine!==turn)return;
      all=list;home();
    },function(){
      if(mine===turn)message('This lesson could not open');
    });
  }
  /* one step up each time: stories, topics, subjects, start */
  function leave(){
    turn++;busy=false;RC.hush();
    if(view==='angles')topics();
    else if(view==='topics')home();
    else show('start');
  }
  RC.inits.push(function(){
    RC.addScreen('rcLearn','start',leave);
    $('goLearn').onclick=function(){tone(520,0,.12);say('Learn');enter()};
    $('rcLearnBack').onclick=function(){tone(440,0,.12);leave()};
  });
})();

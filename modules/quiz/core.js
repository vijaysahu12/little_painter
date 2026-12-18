/* homework logic: which questions, is the answer right, what is the score. No page access here. */
var RCQuiz=(function(){
  var WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve',
    'thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  var POINTS={mcq:10,recall:15};

  function normalize(s){
    var t=String(s===undefined||s===null?'':s).toLowerCase().replace(/\s+/g,' ').replace(/^ | $/g,'');
    t=t.replace(/[.!?]+$/,'').replace(/ $/,'').replace(/^(a|an|the) /,'');
    var n=WORDS.indexOf(t);
    return n>=0?String(n):t;
  }
  /* true when b is one insert, delete, change or neighbour swap away from a */
  function oneSlip(a,b){
    var i=0;
    if(a===b||Math.abs(a.length-b.length)>1)return false;
    while(i<a.length&&a.charAt(i)===b.charAt(i))i++;
    if(a.length===b.length){
      if(a.slice(i+1)===b.slice(i+1))return true;
      return a.charAt(i)===b.charAt(i+1)&&a.charAt(i+1)===b.charAt(i)&&a.slice(i+2)===b.slice(i+2);
    }
    return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
  }
  /* exactly one word of six letters or more has one slip */
  function close(answer,typed){
    if(/\d/.test(answer))return false;
    var a=answer.split(' '),b=typed.split(' '),i,slips=0;
    if(a.length!==b.length)return false;
    for(i=0;i<a.length;i++){
      if(a[i]===b[i])continue;
      if(a[i].length<6||!oneSlip(a[i],b[i]))return false;
      slips++;
    }
    return slips===1;
  }
  function check(q,response){
    var out={correct:false,almost:false,correctAnswer:q.answer},i;
    if(q.type==='mcq'){out.correct=response===q.answer;return out}
    var typed=normalize(response),targets=[q.answer].concat(q.accept||[]).map(normalize);
    if(!typed)return out;
    if(targets.indexOf(typed)>=0){out.correct=true;return out}
    if(!q.strict)for(i=0;i<targets.length;i++)if(close(targets[i],typed)){out.correct=true;out.almost=true;break}
    return out;
  }

  function mix(grade){
    if(grade<=2)return {mcq:4,recall:2,letters:8};
    if(grade<=5)return {mcq:5,recall:3,letters:16};
    return {mcq:6,recall:4,letters:24};
  }
  function shuffle(list,rng){
    var a=list.slice(),i,j,t;
    for(i=a.length-1;i>0;i--){j=Math.floor(rng()*(i+1));t=a[i];a[i]=a[j];a[j]=t}
    return a;
  }
  /* a copy ready to ask: the story's own wording, options shuffled */
  function ready(q,storyId,rng){
    var c={},k;for(k in q)c[k]=q[k];
    if(q.textByStory&&q.textByStory[storyId])c.text=q.textByStory[storyId];
    if(q.options)c.options=shuffle(q.options,rng);
    return c;
  }
  function build(topic,storyId,opts){
    var rng=opts.rng||Math.random;
    function pick(type,count){
      return shuffle(topic.questions.filter(function(q){return q.type===type}),rng).slice(0,count)
        .map(function(q){return ready(q,storyId,rng)});
    }
    return pick('mcq',opts.mcq).concat(pick('recall',opts.recall));
  }
  /* practice: the ones answered wrong before come first, then others at random */
  function practice(topic,wrong,opts){
    var rng=opts.rng||Math.random,all=shuffle(topic.questions,rng);
    function missed(q){return wrong.indexOf(q.id)>=0}
    return all.filter(missed).concat(all.filter(function(q){return !missed(q)}))
      .slice(0,opts.count).map(function(q){return ready(q,null,rng)});
  }

  function session(questions){return {questions:questions,index:0,results:[],done:!questions.length}}
  function answer(s,response){
    if(s.done||s.results[s.index])return null;
    var q=s.questions[s.index],r=check(q,response);
    s.results[s.index]=r;
    return r;
  }
  function next(s){
    if(s.index+1>=s.questions.length){s.done=true;return false}
    s.index++;return true;
  }
  function stars(percent){return percent>=90?3:percent>=70?2:percent>=50?1:0}
  function summary(s){
    var score=0,max=0,right=0,i,p,answers=[];
    for(i=0;i<s.questions.length;i++){
      p=POINTS[s.questions[i].type];max+=p;
      if(s.results[i]&&s.results[i].correct){score+=p;right++}
      if(s.results[i])answers.push({id:s.questions[i].id,correct:s.results[i].correct});
    }
    var percent=max?Math.round(score*100/max):0;
    return {score:score,max:max,percent:percent,stars:stars(percent),right:right,total:s.questions.length,answers:answers};
  }
  return {normalize:normalize,check:check,mix:mix,build:build,practice:practice,session:session,answer:answer,next:next,summary:summary,stars:stars};
})();
if(typeof module!=='undefined')module.exports={RCQuiz:RCQuiz};

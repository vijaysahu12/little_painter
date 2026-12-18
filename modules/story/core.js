/* story logic: where we are in a story, and whether it teaches what is asked. No page access here. */
var RCStory=(function(){
  function at(id,i,n,done){return {storyId:id,i:i,n:n,done:done}}
  /* start is the saved panel; anything that no longer fits begins again */
  function open(story,start){
    var n=story.panels.length,ok=typeof start==='number'&&start%1===0&&start>=0&&start<n;
    return at(story.id,ok?start:0,n,false);
  }
  function next(s){return s.i<s.n-1?at(s.storyId,s.i+1,s.n,false):at(s.storyId,s.i,s.n,true)}
  function prev(s){return at(s.storyId,s.i>0?s.i-1:0,s.n,false)}
  function validateTopic(t){
    var tested=[],problems=[];
    (t.questions||[]).forEach(function(q){if(tested.indexOf(q.fact)<0)tested.push(q.fact)});
    (t.stories||[]).forEach(function(s){
      var taught=[];
      s.panels.forEach(function(p){taught=taught.concat(p.facts||[])});
      tested.forEach(function(f){if(taught.indexOf(f)<0)problems.push('story '+s.id+' never teaches fact '+f)});
    });
    return problems;
  }
  return {open:open,next:next,prev:prev,validateTopic:validateTopic};
})();
if(typeof module!=='undefined')module.exports={RCStory:RCStory};

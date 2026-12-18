/* Little Detective: checking a case, finding clues in the picture and naming who did it. */
var RCDet=(function(){
  var W=400,H=300;                     /* the picture everything is placed on, the same size as a story panel */

  function ids(list){return (list||[]).map(function(x){return x.id})}
  function names(c){return ids(c.suspects)}
  /* everything that is wrong with a case; [] means it can be played */
  function validate(c){
    var errs=[],who=names(c),clue=ids(c.clues);
    function once(list,what){
      list.forEach(function(id,i){
        if(!id)errs.push('a '+what+' has no id');
        else if(list.indexOf(id)!==i)errs.push('two '+what+'s are called '+id);
      });
    }
    once(who,'suspect');once(clue,'clue');
    if(!c.clues||!c.clues.length)errs.push('no clues');
    if(who.length<2)errs.push('needs at least two suspects');
    if(who.indexOf(c.culprit)<0)errs.push('the culprit '+c.culprit+' is not one of the suspects');
    (c.clues||[]).forEach(function(k){
      if(!k.text)errs.push('clue '+k.id+' says nothing');
      if(!k.spot||typeof k.spot.x!=='number'||typeof k.spot.y!=='number'||!(k.spot.r>0))errs.push('clue '+k.id+' has no place in the picture');
      (k.rulesOut||[]).forEach(function(id){
        if(who.indexOf(id)<0)errs.push('clue '+k.id+' clears '+id+', who is not a suspect');
        if(id===c.culprit)errs.push('clue '+k.id+' clears '+id+', who did it');
      });
    });
    who.forEach(function(id){
      if(id===c.culprit)return;
      var cleared=(c.clues||[]).some(function(k){return (k.rulesOut||[]).indexOf(id)>=0});
      if(!cleared)errs.push('nothing clears '+id+', so the answer is a guess');
    });
    return errs;
  }

  /* who did it? only once every clue has been found */
  function accuse(c,found,suspectId){
    var missing=(c.clues||[]).filter(function(k){return (found||[]).indexOf(k.id)<0});
    if(missing.length)return {correct:false,needClues:missing.length,reason:''};
    if(suspectId===c.culprit)return {correct:true,needClues:0,reason:c.explain};
    var why=(c.clues||[]).filter(function(k){return (k.rulesOut||[]).indexOf(suspectId)>=0})[0];
    return {correct:false,needClues:0,reason:why?why.text:''};
  }

  function create(c){return {puzzle:c,found:[],asked:0}}
  function left(g){return g.puzzle.clues.length-g.found.length}
  /* a tap in the picture: the nearest clue close enough to it, or nothing */
  function look(g,x,y){
    var best=null,near=0;
    g.puzzle.clues.forEach(function(k){
      if(g.found.indexOf(k.id)>=0)return;
      var dx=x-k.spot.x,dy=y-k.spot.y,d=Math.sqrt(dx*dx+dy*dy);
      if(d<=k.spot.r&&(best===null||d<near)){best=k;near=d}
    });
    if(!best)return null;
    g.found.push(best.id);
    return best.id;
  }
  return {W:W,H:H,validate:validate,accuse:accuse,create:create,look:look,left:left};
})();
if(typeof module!=='undefined')module.exports=RCDet;

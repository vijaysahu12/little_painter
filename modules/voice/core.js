/* Recorded voice: which clips say a line, and playing them one after another. */
var RCVoice=(function(){
  /* the words as they are spoken: sums, money and blanks written out, pictures left out */
  function spoken(t){
    return String(t==null?'':t)
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]/g,'')
      .replace(/_{2,}/g,'blank').replace(/\u2026/g,'.')
      .replace(/(\d),(?=\d{3}\b)/g,'$1')
      .replace(/\u20B9\s*(\d+(?:\.\d+)?)/g,'$1 rupees')
      .replace(/(\d)\s*\/\s*(?=\d)/g,'$1 by ')
      .replace(/\s*\u00D7\s*/g,' times ').replace(/\s*\u00F7\s*/g,' divided by ')
      .replace(/\s*\+\s*/g,' plus ').replace(/\s*\u2212\s*/g,' minus ').replace(/(\d)\s+-\s+(?=\d)/g,'$1 minus ')
      .replace(/\s*=\s*/g,' equals ').replace(/\s*<\s*/g,' is less than ').replace(/\s*>\s*/g,' is greater than ')
      .replace(/\s*%/g,' percent')
      .replace(/\s+/g,' ').trim();
  }
  /* what two lines must share to use the same recording */
  function key(t){
    return spoken(t).toLowerCase().replace(/\u2019/g,"'")
      .replace(/[^a-z0-9'.:\u0900-\u0963\u0966-\u097F]+/g,' ')
      .replace(/[.:](?!\d)/g,' ').replace(/(^|[^0-9])[.:]/g,'$1 ')
      .replace(/\s+/g,' ').trim();
  }
  function parts(t){
    return spoken(t).replace(/([.!?\u0964]+)(\s+|$)/g,'$1\u0001').split('\u0001').filter(function(s){return key(s)!==''});
  }
  /* the clips for a line: all of it, else the longest recorded runs of sentences; null if any part is missing */
  function plan(text,clips){
    function has(k){return Object.prototype.hasOwnProperty.call(clips,k)}
    var k=key(text),p,i=0,j,out=[];
    if(!k)return null;
    if(has(k))return [clips[k]];
    p=parts(text);
    while(i<p.length){
      for(j=p.length;j>i;j--){k=key(p.slice(i,j).join(' '));if(has(k))break}
      if(j===i)return null;
      out.push(clips[k]);i=j;
    }
    return out.length?out:null;
  }
  /* env: clips() -> {key: file}, volume(), quiet() stops the phone voice, Audio(src) */
  function player(env){
    var token=0,cur=null;
    function stop(){token++;if(cur){try{cur.pause()}catch(e){}cur=null}}
    /* true when recordings are playing; fallback() is called if one will not play */
    function play(text,fallback){
      stop();
      var list=plan(text,env.clips()||{}),mine=token,i=0,failed=false;
      if(!list)return false;
      env.quiet();
      function fail(){if(mine!==token||failed)return;failed=true;cur=null;if(fallback)fallback()}
      function next(){
        if(mine!==token||i>=list.length)return;
        try{
          var a=env.Audio('voice/'+list[i++]),p;
          cur=a;a.volume=env.volume();a.onended=next;a.onerror=fail;
          p=a.play();if(p&&p.then)p.then(null,fail);
        }catch(e){fail()}
      }
      next();
      return true;
    }
    return {play:play,stop:stop};
  }
  return {spoken:spoken,key:key,parts:parts,plan:plan,player:player};
})();
if(typeof module!=='undefined')module.exports=RCVoice;

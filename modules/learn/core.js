/* lesson packs: fetched when first needed, kept in memory. The page passes in how to add a script. */
var RCContent=(function(){
  var WAIT=5000;
  function create(env){
    var packs={},list=null;
    /* add the script, then see whether it registered what was expected */
    function fetch(src,got){
      return new Promise(function(resolve,reject){
        var done=false,timer;
        function finish(ok){
          if(done)return;
          done=true;env.clearTimeout(timer);
          var value=ok?got():null;
          if(value)resolve(value);else reject(new Error('could not load '+src));
        }
        timer=env.setTimeout(function(){finish(false)},WAIT);
        env.inject(src,finish);
      });
    }
    return {
      addPack:function(p){if(p&&p.id&&p.topics&&p.topics.length)packs[p.id]=p},
      setManifest:function(m){if(m&&m.length)list=m},
      load:function(id){
        if(!/^[a-z0-9-]+$/.test(id))return Promise.reject(new Error('bad pack name'));
        if(packs[id])return Promise.resolve(packs[id]);
        return fetch('content/'+id+'.js',function(){return packs[id]});
      },
      manifest:function(){
        function sorted(){
          return list&&list.slice().sort(function(a,b){
            return a.grade-b.grade||(a.subject<b.subject?-1:a.subject>b.subject?1:0)||a.order-b.order;
          });
        }
        if(list)return Promise.resolve(sorted());
        return fetch('content/manifest.js',sorted);
      },
      topics:function(grade,subject){
        return (list||[]).filter(function(t){return t.grade===grade&&t.subject===subject})
          .sort(function(a,b){return a.order-b.order});
      }
    };
  }
  return {create:create};
})();

/* what the child has done, kept on the device: best scores, story places, questions to practise */
var RCProgress=(function(){
  var KEY='rc_progress_v1';
  function empty(){return {v:1,topics:{}}}
  function obj(v){return !!v&&typeof v==='object'&&!(v instanceof Array)}
  function load(store){
    var s=store.get(KEY,null);
    return obj(s)&&obj(s.topics)?{v:1,topics:s.topics}:empty();
  }
  function save(store,s){store.set(KEY,s)}
  /* a changed copy of the state with one topic edited */
  function edit(state,id,fn){
    var next=JSON.parse(JSON.stringify(state)),t=next.topics[id];
    if(!obj(t))t={};
    if(!obj(t.stories))t.stories={};
    if(!(t.wrong instanceof Array))t.wrong=[];
    fn(t);next.topics[id]=t;return next;
  }
  function topic(state,id){var t=state.topics[id];return obj(t)?t:null}
  function best(state,id){var t=topic(state,id);return t&&obj(t.best)?t.best:null}
  function record(state,id,sum,timeMs,at){
    return edit(state,id,function(t){
      var b=t.best;
      if(!obj(b)||sum.percent>b.percent)t.best={score:sum.score,max:sum.max,percent:sum.percent,stars:sum.stars,timeMs:timeMs,at:at};
    });
  }
  function panel(state,id,story,i,done){
    return edit(state,id,function(t){
      var was=obj(t.stories[story])&&t.stories[story].done;
      t.stories[story]={i:done?0:i,done:!!(done||was)};
    });
  }
  function story(state,id,sid){var t=topic(state,id);return t&&obj(t.stories)&&obj(t.stories[sid])?t.stories[sid]:null}
  function resume(state,id,sid){var s=story(state,id,sid);return s&&typeof s.i==='number'?s.i:0}
  function finished(state,id,sid){var s=story(state,id,sid);return !!(s&&s.done)}
  function wrong(state,id){var t=topic(state,id);return t&&t.wrong instanceof Array?t.wrong.slice():[]}
  function answers(state,id,list){
    return edit(state,id,function(t){
      list.forEach(function(a){
        var at=t.wrong.indexOf(a.id);
        if(a.correct){if(at>=0)t.wrong.splice(at,1)}else if(at<0)t.wrong.push(a.id);
      });
    });
  }
  return {empty:empty,load:load,save:save,best:best,record:record,panel:panel,resume:resume,finished:finished,wrong:wrong,answers:answers};
})();
if(typeof module!=='undefined')module.exports={RCContent:RCContent,RCProgress:RCProgress};

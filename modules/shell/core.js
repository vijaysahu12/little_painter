/* shell logic: saved data, settings, navigation, rating rules. No page access here. */
var RC=(typeof window!=='undefined'&&window.RC)||{};

/* JSON in localStorage that never throws: storage can be blocked, full or hold junk */
var RCStore={create:function(storage){
  return {
    raw:function(key){try{return storage.getItem(key)}catch(e){return null}},
    setRaw:function(key,value){try{storage.setItem(key,value)}catch(e){}},
    get:function(key,fallback){
      try{var v=storage.getItem(key);if(v===null||v===undefined)return fallback;return JSON.parse(v)}catch(e){return fallback}
    },
    set:function(key,value){try{storage.setItem(key,JSON.stringify(value))}catch(e){}},
    remove:function(key){try{storage.removeItem(key)}catch(e){}}
  };
}};

var RCSettings=(function(){
  var KEY='rc_settings_v1';
  var DEFAULTS={v:1,volume:0.8,muted:false,narration:true,vibration:true,grade:null};
  function clamp(v){return v<0?0:v>1?1:v}
  function load(store){
    var saved=store.get(KEY,null),s={},k;
    for(k in DEFAULTS)s[k]=DEFAULTS[k];
    if(saved&&typeof saved==='object'){
      if(typeof saved.volume==='number'&&isFinite(saved.volume))s.volume=clamp(saved.volume);
      if(typeof saved.muted==='boolean')s.muted=saved.muted;
      if(typeof saved.narration==='boolean')s.narration=saved.narration;
      if(typeof saved.vibration==='boolean')s.vibration=saved.vibration;
      if(typeof saved.grade==='number')s.grade=saved.grade;
    }else if(store.raw('lp_snd')==='0')s.muted=true;   /* the mute button of version 2.8 */
    return s;
  }
  function save(store,s){store.set(KEY,s);store.setRaw('lp_snd',s.muted?'0':'1')}
  function effectiveVolume(s){return s.muted?0:clamp(s.volume)}
  function gain(v){return v*v}
  return {DEFAULTS:DEFAULTS,load:load,save:save,effectiveVolume:effectiveVolume,gain:gain};
})();
/* one volume for every sound: each AudioContext gets a master gain that all sounds play through */
var RCAudio={create:function(settings,changed){
  var outs=[];
  function level(){return RCSettings.gain(RCSettings.effectiveVolume(settings))}
  function apply(){for(var i=0;i<outs.length;i++)outs[i].node.gain.value=level();if(changed)changed(settings)}
  return {
    out:function(ctx){
      for(var i=0;i<outs.length;i++)if(outs[i].ctx===ctx)return outs[i].node;
      var node=ctx.createGain();node.gain.value=level();node.connect(ctx.destination);
      outs.push({ctx:ctx,node:node});return node;
    },
    setVolume:function(v){settings.volume=v<0?0:v>1?1:v;settings.muted=false;apply()},
    setMuted:function(m){settings.muted=!!m;if(!m&&settings.volume<=0)settings.volume=RCSettings.DEFAULTS.volume;apply()},
    isMuted:function(){return RCSettings.effectiveVolume(settings)<=0}
  };
}};
/* which screen is showing, what is above it, and where Back goes */
var RCNav={create:function(){
  var screens={},cur='start',overlays=[];
  var nav={
    register:function(id,opts){screens[id]={parent:opts.parent||null,onBack:opts.onBack||null}},
    go:function(id){cur=id},
    current:function(){return cur},
    parentOf:function(id){return screens[id]?screens[id].parent:null},
    pushOverlay:function(close){overlays.push(close)},
    popOverlay:function(){var close=overlays.pop();if(close)close();return !!close},
    removeOverlay:function(close){var i=overlays.indexOf(close);if(i>=0)overlays.splice(i,1)},
    hasOverlay:function(){return overlays.length>0},
    back:function(){
      if(nav.popOverlay())return true;
      var s=screens[cur];if(!s)return false;
      if(s.onBack){s.onBack();return true}
      if(s.parent){cur=s.parent;return true}
      return false;
    }
  };
  return nav;
}};

/* swallows a second tap that follows too quickly */
var RCTap={create:function(ms){var last=-1e15;return {allow:function(now){if(now-last<ms)return false;last=now;return true}}}};
/* iOS also defines window.Android (our bridge), so look for WebKit's handlers first */
var RCPlatform={detect:function(win){
  if(win.webkit&&win.webkit.messageHandlers)return 'ios';
  return win.Android?'android':'web';
}};
/* is the version in the store newer than this one? "2.10" is newer than "2.9"; anything odd is not */
var RCUpdate={newer:function(store,current){
  var ok=/^\d+(\.\d+)*$/;
  if(!ok.test(store)||!ok.test(current))return false;
  var a=store.split('.'),b=current.split('.'),i,d;
  for(i=0;i<Math.max(a.length,b.length);i++){
    d=(+a[i]||0)-(+b[i]||0);
    if(d)return d>0;
  }
  return false;
}};
/* when to show the store's rating sheet: only after real use, and rarely */
var RCReview=(function(){
  var KEY='rc_review_v1',DAY=864e5;
  function load(store,now){
    var s=store.get(KEY,null);
    if(s&&typeof s.installedAt==='number'&&typeof s.sessions==='number'&&typeof s.completed==='number')return s;
    return {installedAt:now,sessions:0,completed:0,lastAskedAt:null};
  }
  function change(store,now,fn){var s=load(store,now);fn(s);store.set(KEY,s)}
  return {
    DAY:DAY,load:load,
    session:function(store,now){change(store,now,function(s){s.sessions++})},
    completed:function(store,now){change(store,now,function(s){s.completed++})},
    asked:function(store,now){change(store,now,function(s){s.lastAskedAt=now})},
    shouldAsk:function(s,now){
      return s.sessions>=3&&s.completed>=5&&now-s.installedAt>=3*DAY&&(!s.lastAskedAt||now-s.lastAskedAt>=120*DAY);
    }
  };
})();

/* what a parent writes, kept on the device */
var RCFeedback={add:function(store,entry,now){
  var text=String(entry.text||'').replace(/^\s+|\s+$/g,'').slice(0,500),stars=Math.max(0,Math.min(5,entry.stars|0));
  if(!text&&!stars)return null;
  var saved={at:now,stars:stars,text:text},all=store.get('rc_feedback_v1',[]);
  if(!(all instanceof Array))all=[];
  all.push(saved);store.set('rc_feedback_v1',all.slice(-20));
  return saved;
}};
if(typeof module!=='undefined')module.exports={RCUpdate:RCUpdate,RCReview:RCReview,RCFeedback:RCFeedback,RCPlatform:RCPlatform,RC:RC,RCStore:RCStore,RCSettings:RCSettings,RCAudio:RCAudio,RCNav:RCNav,RCTap:RCTap};

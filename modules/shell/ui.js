/* shell screens */
(function(){
var memory={getItem:function(){return null},setItem:function(){},removeItem:function(){}};
var storage=memory;try{storage=window.localStorage||memory}catch(e){}
RC.store=RCStore.create(storage);
RC.settings=RCSettings.load(RC.store);

/* keeps the rest of the app (mute button, spoken words) in step with the settings */
function soundChanged(){
  RCSettings.save(RC.store,RC.settings);
  soundOn=!RC.audio.isMuted();
  sndIcon();
  var v=RCSettings.effectiveVolume(RC.settings);
  try{if(window.Android&&Android.setVoiceVolume)Android.setVoiceVolume(v)}catch(e){}
  if(!soundOn)RC.hush();
  showSound();
}
RC.hush=function(){
  if(typeof RCVoiceUI==='object')RCVoiceUI.stop();
  try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}
  try{if(window.Android&&Android.stopSpeech)Android.stopSpeech()}catch(e){}
};
/* every mute button and the settings rows show the same state */
function showSound(){
  var icon=soundOn?'🔊':'🔇',i,all=document.querySelectorAll('.rcMute');
  for(i=0;i<all.length;i++)all[i].textContent=icon;
  if($('ssMute'))$('ssMute').textContent=icon;
  onOff('rcSound',soundOn);onOff('rcNarr',RC.settings.narration);onOff('rcVib',RC.settings.vibration);
  var n=soundOn?Math.round(RC.settings.volume*100):0;
  $('rcVol').value=n;$('rcVolN').textContent=n;
}
function onOff(id,on){var b=$(id);b.textContent=on?'On':'Off';b.setAttribute('aria-pressed',on?'true':'false')}
RC.audio=RCAudio.create(RC.settings,soundChanged);
RC.voiceVolume=function(){return RCSettings.effectiveVolume(RC.settings)};

/* ---------- Back: one button, one rule ---------- */
RC.nav=RCNav.create();
RC.inits=[];   /* other modules add their wiring here */
var extraScreens=[];
/* a screen the page's own show() does not know about */
RC.addScreen=function(id,parent,onBack){screen(id,parent,onBack);extraScreens.push(id)};
function showExtras(id){
  for(var i=0;i<extraScreens.length;i++)$(extraScreens[i]).classList[extraScreens[i]===id?'remove':'add']('hidden');
  if(extraScreens.indexOf(id)>=0)$('snd').className='hidden';
}
function screen(id,parent,onBack){RC.nav.register(id,{parent:parent,onBack:onBack})}
function wireNav(){
  screen('start',null);
  screen('home','start',function(){show('start')});
  screen('games','start',function(){show('start')});
  screen('levels','games',function(){show('games')});
  screen('sort','levels',function(){openLevels()});
  screen('paint','home',function(){goHome()});
  screen('trace','home',function(){numHome()});
  /* Shooting Star screens answer Back themselves (SS.back) */
  screen('ssHome','games');screen('ssTrack','ssHome');screen('ssMap','ssHome');screen('ssShips','ssHome');
  screen('ssAch','ssHome');screen('ssParent','ssHome');screen('ssPlay','ssMap');
  var plainShow=show;
  show=function(id){plainShow(id);showExtras(id);RC.nav.go(id)};
  var pageBack=window.onBack;
  window.onBack=function(){if(RC.nav.hasOverlay()){RC.nav.popOverlay();return true}return pageBack()};
  var tap=RCTap.create(300);
  document.addEventListener('click',function(e){
    if(e.target.closest&&e.target.closest('.rcBack')&&!tap.allow(Date.now())){e.stopPropagation();e.preventDefault()}
  },true);
}

/* ---------- questions and settings ---------- */
RC.platform=function(){return RCPlatform.detect(window)};
RC.ui={};
function visible(id,on){$(id).classList[on?'remove':'add']('hidden')}

/* asks a yes/no question; Cancel, a tap outside and Back all mean no */
RC.ui.confirm=function(o){
  return new Promise(function(resolve){
    var box=$('rcDialog');
    if(box.className.indexOf('hidden')<0){resolve(false);return}
    function done(answer){visible('rcDialog',false);RC.nav.removeOverlay(no);resolve(answer)}
    function no(){done(false)}
    $('rcDlgT').textContent=o.title;$('rcNo').textContent=o.no;$('rcYes').textContent=o.yes;
    $('rcNo').onclick=no;$('rcYes').onclick=function(){done(true)};
    box.onclick=function(e){if(e.target===box)no()};
    RC.nav.pushOverlay(no);visible('rcDialog',true);
  });
};
function askExit(){
  RC.hush();
  RC.ui.confirm({title:'Are you sure you want to exit?',yes:'Yes, Exit',no:'Cancel'}).then(function(yes){
    if(!yes)return;
    save();if(window.SS)SS.save();
    if(window.Android&&Android.exitApp)Android.exitApp();
  });
}

function closeSettings(){visible('rcSettings',false);RC.nav.removeOverlay(closeSettings)}
RC.ui.openSettings=function(){
  if($('rcSettings').className.indexOf('hidden')<0)return;
  showSound();RC.nav.pushOverlay(closeSettings);visible('rcSettings',true);
};

/* ---------- grown-up things: behind the parent gate ---------- */
RC.config={supportEmail:'',iosAppId:'6846786761',version:'3.0'};
RC.ui.parentGate=function(){
  return new Promise(function(resolve){SS.gate(function(){resolve(true)},function(){resolve(false)})});
};
function bridge(name){return window.Android&&typeof Android[name]==='function'}
RC.activityDone=function(){RCReview.completed(RC.store,Date.now())};
/* a grown-up has just left the Parents' area: a good moment for the store's rating sheet */
RC.parentLeft=function(){
  var now=Date.now();
  if(!bridge('requestReview')||!RCReview.shouldAsk(RCReview.load(RC.store,now),now))return;
  RCReview.asked(RC.store,now);
  try{Android.requestReview()}catch(e){}
};

/* ---------- a newer version in the store (iPhone and iPad; on Android Google Play shows its own page) ---------- */
var here='start',newVersion=null,updateTold=false;
function closeUpdate(){visible('rcUpdate',false);RC.nav.removeOverlay(closeUpdate)}
function openUpdate(){RC.nav.pushOverlay(closeUpdate);visible('rcUpdate',true)}
/* never over a game: it waits for a menu */
function offerUpdate(){
  if(!newVersion||!MENUS[here])return;
  newVersion=null;openUpdate();
}
RC.updateAvailable=function(version){
  if(updateTold||!RCUpdate.newer(version,RC.config.version))return;
  updateTold=true;newVersion=version;offerUpdate();
};
function wireUpdate(){
  $('rcUpLater').onclick=closeUpdate;
  $('rcUpGo').onclick=function(){
    closeUpdate();
    RC.ui.parentGate().then(function(passed){
      if(!passed){openUpdate();return}
      try{Android.openUpdatePage()}catch(e){}
    });
  };
  if(bridge('checkForUpdate'))try{Android.checkForUpdate()}catch(e){}
}

function sheet(id){
  function close(){visible(id,false);RC.nav.removeOverlay(close)}
  return {open:function(){RC.nav.pushOverlay(close);visible(id,true)},close:close};
}
var feedbackSheet=sheet('rcFeedback'),privacySheet=sheet('rcPrivacy'),stars=0,lastSaved=null;
function drawStars(){var all=document.querySelectorAll('.rcStar'),i;for(i=0;i<all.length;i++){var on=i<stars;all[i].classList[on?'add':'remove']('on');all[i].setAttribute('aria-pressed',on?'true':'false')}}
function openFeedback(){stars=0;lastSaved=null;$('rcFbText').value='';$('rcFbNote').textContent='';visible('rcFbSend',false);drawStars();feedbackSheet.open()}
function saveFeedback(){
  lastSaved=RCFeedback.add(RC.store,{stars:stars,text:$('rcFbText').value},Date.now());
  $('rcFbNote').textContent=lastSaved?'Saved on this phone. Thank you!':'Pick some stars or write a few words first.';
  visible('rcFbSend',!!(lastSaved&&RC.config.supportEmail&&bridge('composeEmail')));
}
function sendFeedback(){
  if(!lastSaved)return;
  var body=lastSaved.text+'\n\nStars: '+lastSaved.stars+' of 5\nVersion: '+RC.config.version+' ('+RC.platform()+')';
  var ok=false;try{ok=Android.composeEmail(RC.config.supportEmail,'Rainbow Champs feedback',body)}catch(e){}
  if(ok===false)$('rcFbNote').textContent='No email app was found. Your note is still saved here.';
}
function behindGate(action){
  return function(){
    closeSettings();
    RC.ui.parentGate().then(function(passed){RC.ui.openSettings();if(passed)action()});
  };
}
function wireGrownUps(){
  $('rcParents').onclick=function(){closeSettings();SS.openParents()};
  $('rcRate').onclick=behindGate(function(){try{Android.openStorePage()}catch(e){}});
  $('rcFeed').onclick=behindGate(openFeedback);
  $('rcPriv').onclick=behindGate(privacySheet.open);
  var p=RC.platform();
  visible('rcRate',bridge('openStorePage')&&(p==='android'||(p==='ios'&&!!RC.config.iosAppId)));
  $('rcFbBack').onclick=feedbackSheet.close;$('rcPvBack').onclick=privacySheet.close;
  $('rcFbSave').onclick=saveFeedback;$('rcFbSend').onclick=sendFeedback;
  var all=document.querySelectorAll('.rcStar'),i;
  for(i=0;i<all.length;i++)all[i].onclick=function(){stars=parseInt(this.getAttribute('data-n'),10);drawStars()};
}

var MENUS={start:1,home:1,games:1,levels:1,ssHome:1,rcLearn:1};
function topButtons(id){
  here=id;
  visible('rcGear',!!MENUS[id]);
  visible('rcExit',id==='start'&&RC.platform()==='android');
  offerUpdate();
}
function toggle(key){RC.settings[key]=!RC.settings[key];RCSettings.save(RC.store,RC.settings);showSound()}
function quickMute(){RC.audio.setMuted(!RC.audio.isMuted());tone(600,0,.12)}
function wireSettings(){
  $('rcGear').onclick=function(){tone(520,0,.12);RC.ui.openSettings()};
  $('rcSetBack').onclick=function(){tone(440,0,.12);closeSettings()};
  $('rcSound').onclick=function(){RC.audio.setMuted(!RC.audio.isMuted());tone(600,0,.12)};
  $('rcVol').oninput=function(){RC.audio.setVolume(parseInt(this.value,10)/100)};
  $('rcVol').onchange=function(){tone(660,0,.25)};
  $('rcNarr').onclick=function(){toggle('narration');if(!RC.settings.narration)RC.hush()};
  $('rcVib').onclick=function(){toggle('vibration');vib('ok')};
  var android=RC.platform()==='android';
  visible('rcExitRow',android);
  $('rcExit').onclick=$('rcExit2').onclick=askExit;
  if(android)screen('start',null,askExit);
  var mutes=document.querySelectorAll('.rcMute'),i;
  for(i=0;i<mutes.length;i++)mutes[i].onclick=quickMute;   /* every module's markup is already on the page */
  var plainShow=show;
  show=function(id){plainShow(id);topButtons(id)};
  topButtons('start');
}

RC.init=function(){wireNav();wireSettings();wireGrownUps();wireUpdate();for(var i=0;i<RC.inits.length;i++)RC.inits[i]();soundChanged();RCReview.session(RC.store,Date.now())};
})();

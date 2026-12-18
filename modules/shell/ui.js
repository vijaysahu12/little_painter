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
/* ---------- drawn icons ----------
   One line each, drawn in the current text colour, so every control in the app
   is the same family instead of a mix of the phone's emoji fonts. */
var ICONS={
  close:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  gear:'<circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="7.3"/><path d="M12 1.9v2.8M12 19.3v2.8M1.9 12h2.8M19.3 12h2.8M4.9 4.9l2 2M17.1 17.1l2 2M19.1 4.9l-2 2M6.9 17.1l-2 2"/>',
  sound:'<path d="M4 9.3h3.3L12 5.2v13.6L7.3 14.7H4z" stroke-linejoin="round"/><path d="M15.6 9.4a3.8 3.8 0 010 5.2M18.3 6.8a7.5 7.5 0 010 10.4"/>',
  mute:'<path d="M4 9.3h3.3L12 5.2v13.6L7.3 14.7H4z" stroke-linejoin="round"/><path d="M16 9.8l5 4.4M21 9.8l-5 4.4"/>',
  speak:'<path d="M4 5.5h16v10H10l-5 4v-4H4z" stroke-linejoin="round"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" stroke-width="2.6"/>',
  buzz:'<rect x="8.4" y="3" width="7.2" height="18" rx="1.8"/><path d="M5 9v6M2.4 10.5v3M19 9v6M21.6 10.5v3"/>',
  family:'<circle cx="8.6" cy="7.4" r="2.9"/><circle cx="16" cy="8.6" r="2.3"/><path d="M3.4 19.4c0-3.3 2.3-5.5 5.2-5.5s5.2 2.2 5.2 5.5M14.6 19.4c0-2.7 1.6-4.5 3.6-4.5s3.4 1.8 3.4 4.5"/>',
  star:'<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z" stroke-linejoin="round"/>',
  mail:'<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.8 7l8.2 5.6L20.2 7"/>',
  lock:'<rect x="4.6" y="10.4" width="14.8" height="9.6" rx="2.4"/><path d="M7.8 10.4V8a4.2 4.2 0 018.4 0v2.4"/>',
  down:'<path d="M12 4v10.4M7.8 11l4.2 4.2L16.2 11M5 19.4h14"/>',
  home:'<path d="M3.6 11.2L12 4.2l8.4 7" stroke-linejoin="round"/><path d="M6.4 10.2v9.4h11.2v-9.4"/>',
  find:'<circle cx="10.6" cy="10.6" r="5.9"/><path d="M14.9 14.9l5 5"/>',
  again:'<path d="M20 12a8 8 0 11-2.6-5.9"/><path d="M20.4 3.4v4.2h-4.2" stroke-linejoin="round"/>',
  plus:'<path d="M12 5.2v13.6M5.2 12h13.6"/>',
  clean:'<rect x="3.2" y="12.6" width="13.4" height="7.4" rx="1.8" transform="rotate(-38 9.9 16.3)"/><path d="M9.6 10.2l5.6 5"/>',
  pause:'<path d="M9.2 5.5v13M14.8 5.5v13" stroke-width="2.6"/>',
  play:'<path d="M7.6 5.2l11 6.8-11 6.8z" stroke-linejoin="round"/>',
  flag:'<path d="M6 21V4.2M6 5.2h11.6l-2.2 3.6 2.2 3.6H6" stroke-linejoin="round"/>',
  map:'<path d="M3.4 6.4l5.8-2.2 5.6 2.2 5.8-2.2v13.4l-5.8 2.2-5.6-2.2-5.8 2.2z" stroke-linejoin="round"/><path d="M9.2 4.2v15.4M14.8 6.4v15.4"/>'
};
RC.icon=function(n){return '<svg class="rcI" viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[n]||'')+'</svg>'};
/* turn every <i data-ic="name"> inside root into its drawn icon */
RC.paintIcons=function(root){
  var all=(root||document).querySelectorAll('i[data-ic]'),i;
  for(i=0;i<all.length;i++)all[i].innerHTML=RC.icon(all[i].getAttribute('data-ic'));
};

/* every mute button and the settings rows show the same state */
function showSound(){
  var icon=RC.icon(soundOn?'sound':'mute'),i,all=document.querySelectorAll('.rcMute');
  for(i=0;i<all.length;i++)all[i].innerHTML=icon;
  if($('ssMute'))$('ssMute').innerHTML=icon;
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
var here='start',newVersion=null,updateTold=false,updateForced=false;
function closeUpdate(){
  if(updateForced)return;                 /* the old version is not allowed to carry on */
  visible('rcUpdate',false);RC.nav.removeOverlay(closeUpdate);
}
function openUpdate(){
  if(!updateForced)RC.nav.pushOverlay(closeUpdate);   /* forced: the back button must not dismiss it */
  visible('rcUpdate',true);
}
/* never over a game, unless the update has to happen before anything else */
function offerUpdate(){
  if(!newVersion||(!updateForced&&!MENUS[here]))return;
  newVersion=null;openUpdate();
}
RC.updateAvailable=function(version){
  if(updateTold||!RCUpdate.newer(version,RC.config.version))return;
  updateTold=true;newVersion=version;
  /* On Android, Google Play shows its own full-screen update and the app cannot
     be used until it is done. iPhones have nothing like that, so the app does the
     same thing itself: the window stays until the new version is installed. */
  updateForced=RC.platform()==='ios';
  if(updateForced){
    visible('rcUpLater',false);
    $('rcUpNote').textContent='Ask a grown-up to update Rainbow Champs before playing.';
    RC.hush();
  }
  offerUpdate();
};
function wireUpdate(){
  $('rcUpLater').onclick=closeUpdate;
  $('rcUpGo').onclick=function(){
    var forced=updateForced;
    updateForced=false;closeUpdate();updateForced=forced;  /* let the grown-up's PIN pad have the screen */
    RC.ui.parentGate().then(function(passed){
      if(passed)try{Android.openUpdatePage()}catch(e){}
      if(!passed||forced)openUpdate();   /* forced: it comes back until the new version is in */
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

RC.init=function(){RC.paintIcons();wireNav();wireSettings();wireGrownUps();wireUpdate();for(var i=0;i<RC.inits.length;i++)RC.inits[i]();soundChanged();RCReview.session(RC.store,Date.now())};
})();

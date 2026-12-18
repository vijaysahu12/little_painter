/* the app's recorded voice; say(), kid() and Shooting Star use it before the phone's own voice */
var RCVoiceUI=RCVoice.player({
  clips:function(){return window.RC_VOICE},
  volume:function(){return RC.voiceVolume()},
  quiet:function(){
    try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}
    try{if(window.Android&&Android.stopSpeech)Android.stopSpeech()}catch(e){}
  },
  Audio:function(src){return new Audio(src)}
});
document.addEventListener('visibilitychange',function(){if(document.hidden)RCVoiceUI.stop()});

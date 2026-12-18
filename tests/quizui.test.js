'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs');
var h=require('./helpers');

test('the built page has the homework screen with its own Back and mute',function(){
  var html=fs.readFileSync(h.buildCopy(),'utf8'),part=html.split('<!-- RC-QUIZ-HTML-BEGIN -->')[1];
  assert.ok(part,'quiz markup missing');part=part.split('<!-- RC-QUIZ-HTML-END -->')[0];
  assert.strictEqual((part.match(/class="rcBack"/g)||[]).length,1);
  ['rcQuiz','rcqCount','rcqDots','rcqText','rcqFeedback','rcqOpts','rcqKeys','rcqCheck','rcqDone','rcqAgain','rcqTopics'].forEach(function(id){
    assert.ok(part.indexOf('id="'+id+'"')>0,id+' missing');
  });
  assert.strictEqual(part.indexOf('<input'),-1,'the phone keyboard is never used');
});

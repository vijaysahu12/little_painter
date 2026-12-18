'use strict';
var fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
var ROOT=path.join(__dirname,'..');
var INDEX=path.join(ROOT,'android/app/src/main/assets/index.html');
/* a localStorage look-alike for tests */
function fakeStorage(init,broken){
  var m=Object.assign({},init||{});
  return {m:m,
    getItem:function(k){if(broken)throw new Error('blocked');return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},
    setItem:function(k,v){if(broken)throw new Error('full');m[k]=String(v)},
    removeItem:function(k){if(broken)throw new Error('blocked');delete m[k]}};
}
/* builds a throw-away copy of the app and returns its path */
function buildCopy(){
  var f=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'rc-')),'index.html');
  fs.copyFileSync(INDEX,f);
  cp.execFileSync('python3',[path.join(ROOT,'tools/build.py'),f],{stdio:'pipe'});
  return f;
}
/* the text between every RC block marker of one kind */
function rcBlocks(html){
  var re=/(?:\/\*|<!--) (RC-[A-Z]+-(?:CSS|HTML|CORE|UI))-BEGIN (?:\*\/|-->)([\s\S]*?)(?:\/\*|<!--) \1-END/g,out=[],m;
  while((m=re.exec(html)))out.push({name:m[1],body:m[2]});
  return out;
}
module.exports={ROOT:ROOT,INDEX:INDEX,fakeStorage:fakeStorage,buildCopy:buildCopy,rcBlocks:rcBlocks};

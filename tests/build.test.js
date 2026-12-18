'use strict';
var test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),cp=require('child_process');
var h=require('./helpers');

test('build puts the shell module in once and can be run again unchanged',function(){
  var f=h.buildCopy(),first=fs.readFileSync(f,'utf8');
  assert.strictEqual(first.split('RC-SHELL-CORE-BEGIN').length-1,1);
  assert.strictEqual(first.indexOf('module.exports'),-1);
  cp.execFileSync('python3',[path.join(h.ROOT,'tools/build.py'),f],{stdio:'pipe'});
  assert.strictEqual(fs.readFileSync(f,'utf8'),first);
});

test('the whole page script still parses',function(){
  var html=fs.readFileSync(h.buildCopy(),'utf8'),re=/<script>([\s\S]*?)<\/script>/g,m,n=0;
  while((m=re.exec(html))){new Function(m[1]);n++}
  assert.ok(n>=2);
});

test('new code stays ES5 for old Android WebViews',function(){
  h.rcBlocks(fs.readFileSync(h.buildCopy(),'utf8')).filter(function(b){return /CORE|UI/.test(b.name)}).forEach(function(b){
    var code=b.body.replace(/\/\*[\s\S]*?\*\//g,'').replace(/'(?:\\.|[^'\\])*'/g,"''");
    assert.ok(!/=>|`|(^|[^.\w])(let|const|class) /m.test(code),b.name+' uses newer syntax');
  });
});

test('Shooting Star tests still pass on the built page',function(){
  var out=cp.execFileSync('node',[path.join(h.ROOT,'games/shooting_star/tests/ss_core.test.js'),h.buildCopy()]).toString();
  assert.ok(/35 passed, 0 failed/.test(out),out.slice(-400));
});

test('the checked-in page matches the module sources',function(){
  assert.strictEqual(fs.readFileSync(h.buildCopy(),'utf8'),fs.readFileSync(h.INDEX,'utf8'));
});

test('the version the page compares against is the version that ships',function(){
  /* the update prompt asks the store for its version and compares it with
     RC.config.version. If that drifts from the version actually shipped, the
     prompt either never comes or never stops coming. */
  var read=function(p){return fs.readFileSync(path.join(h.ROOT,p),'utf8')};
  var shipped=(read('android/app/build.gradle').match(/versionName '([\d.]+)'/)||[])[1];
  var ios=(read('ios/LittlePainter.xcodeproj/project.pbxproj').match(/MARKETING_VERSION = ([\d.]+);/)||[])[1];
  var page=(read('modules/shell/ui.js').match(/RC\.config=\{[^}]*version:'([\d.]+)'/)||[])[1];
  assert.ok(shipped&&ios&&page,'a version is missing: '+[shipped,ios,page].join(' / '));
  assert.strictEqual(page,shipped,'the page says '+page+' but Android ships '+shipped);
  assert.strictEqual(ios,shipped,'iOS ships '+ios+' but Android ships '+shipped);
});

test('release 3.0: both stores and the pages say the same',function(){
  var read=function(p){return fs.readFileSync(path.join(h.ROOT,p),'utf8')};
  var gradle=read('android/app/build.gradle'),ios=read('ios/LittlePainter.xcodeproj/project.pbxproj');
  assert.ok(/versionCode 12\b/.test(gradle)&&/versionName '3\.0'/.test(gradle));
  assert.strictEqual((ios.match(/CURRENT_PROJECT_VERSION = 12;/g)||[]).length,2);
  assert.strictEqual((ios.match(/MARKETING_VERSION = 3\.0;/g)||[]).length,2);
  ['docs/index.html','store/privacy_policy.html'].forEach(function(p){
    var t=read(p);
    assert.ok(t.indexOf('Rainbow Champs')>0&&/vibrat/i.test(t)&&/feedback/i.test(t)&&/rating/i.test(t)&&/backup/i.test(t),p);
    assert.strictEqual(t.indexOf('does not request any device permissions'),-1,p);
  });
  assert.strictEqual(read('docs/index.html'),read('store/privacy_policy.html'));
  var listing=read('store/listing.md');
  assert.ok(listing.indexOf('Rainbow Champs')>=0&&listing.indexOf('Little Painter')<0);
  assert.ok(listing.match(/\*\*Short description \(max 80\):\*\*\n(.+)/)[1].length<=80);
  assert.ok(listing.match(/\*\*App name \(max 30\):\*\* (.+)/)[1].length<=30);
});

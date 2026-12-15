#!/usr/bin/env python3
"""Puts Shooting Star (ss/*.css,html,js) into the shared index.html. Run again after editing ss/ files:
   python3 ss/build.py <path to android/app/src/main/assets/index.html>
It replaces the previous Shooting Star block if present, so it is safe to re-run."""
import re,sys,os
here=os.path.dirname(os.path.abspath(__file__))
path=sys.argv[1]
s=open(path,encoding='utf-8').read()
css=open(os.path.join(here,'ui.css'),encoding='utf-8').read().strip()
html=open(os.path.join(here,'ui.html'),encoding='utf-8').read().strip()
core=open(os.path.join(here,'core.js'),encoding='utf-8').read().strip()
core=core.replace("if(typeof module!=='undefined')module.exports=SSCore;","").strip()
ui=open(os.path.join(here,'ui.js'),encoding='utf-8').read().strip()
def put(s,begin,end,content,anchor,before=True):
    if begin in s:
        a=s.index(begin);b=s.index(end)+len(end)
        return s[:a]+begin+'\n'+content+'\n'+end+s[b:]
    i=s.index(anchor)
    blk=begin+'\n'+content+'\n'+end+'\n'
    return s[:i]+blk+s[i:] if before else s[:i+len(anchor)]+blk+s[i+len(anchor):]
s=put(s,'/* SS-CSS-BEGIN */','/* SS-CSS-END */',css,'</style>')
s=put(s,'<!-- SS-HTML-BEGIN -->','<!-- SS-HTML-END -->',html,'\n<script>\n/* ===========')
s=put(s,'/* SS-CORE-BEGIN */','/* SS-CORE-END */',core,'/* Android back button')
s=put(s,'/* SS-UI-BEGIN */','/* SS-UI-END */',ui,'/* Android back button')
# one-time hooks into the existing app code (each guarded so re-running does not duplicate)
def once(s,old,new):
    if new in s: return s
    assert old in s, 'anchor missing: '+old[:60]
    return s.replace(old,new,1)
s=once(s,"['start','home','paint','games','levels','sort','trace'].forEach(",
          "['start','home','paint','games','levels','sort','trace','ssHome','ssTrack','ssMap','ssPlay','ssShips','ssAch','ssParent'].forEach(")
s=once(s,"scr=id;$('snd').className=(id==='paint'||id==='sort'||id==='trace')?'hidden':'';",
          "scr=id;$('snd').className=(id==='paint'||id==='sort'||id==='trace'||id==='ssPlay'||id==='ssParent')?'hidden':'';")
s=once(s,"window.onBack=function(){\n","window.onBack=function(){\n  if(scr.indexOf('ss')===0||(window.SS&&$('ssBreak').className.indexOf('hidden')<0))return SS.back();\n")
s=once(s,"buildCats();buildPalette();showCat(curCat);buildGames();initTrace();",
          "buildCats();buildPalette();showCat(curCat);buildGames();initTrace();SS.init();\n/* the daily play limit also covers Colour Sort */\nvar ssStartSort=startLevel;startLevel=function(n){if(SS.overLimit()){SS.showBreak();return}ssStartSort(n)};")
s=once(s,"\n  scr=id;$('snd').className=","\n  if(window.SS&&SS.orient)SS.orient(id);scr=id;$('snd').className=")
# the 'fit squarer screens' zoom is for landscape only; in portrait (Shooting Star) leave the page at full size
s=once(s,"var r=window.innerWidth/window.innerHeight,z=Math.min(1,r/1.95),b=document.body;",
          "var r=window.innerWidth/window.innerHeight,z=r<1?1:Math.min(1,r/1.95),b=document.body;")
open(path,'w',encoding='utf-8').write(s)
print('ok',len(s))

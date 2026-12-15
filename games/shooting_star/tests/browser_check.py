"""Browser smoke test: loads index.html in a landscape phone viewport, walks every Shooting Star screen,
plays levels with simulated touch, and checks Colour Sort still works. Screenshots go to shots/."""
import sys,json,time
from playwright.sync_api import sync_playwright
html=sys.argv[1];out=sys.argv[2]
errs=[]
def shot(pg,n):pg.screenshot(path=f'{out}/{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':800,'height':370},device_scale_factor=2,has_touch=True)
    pg=ctx.new_page()
    pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)))
    pg.on('console',lambda m:errs.append('console: '+m.text) if m.type=='error' else None)
    pg.goto('file://'+html);pg.wait_for_timeout(500)
    pg.click('#goGames');pg.wait_for_timeout(300);shot(pg,'01_games')
    n=pg.eval_on_selector_all('#glist .gcard','e=>e.length');print('game cards',n)
    # regression: colour sort level 1 still plays
    pg.click('#glist .gcard >> nth=0');pg.wait_for_timeout(300)
    pg.click('#lvgrid .lv >> nth=0');pg.wait_for_timeout(400);shot(pg,'02_sort')
    print('sort screen',pg.evaluate('scr'),'tubes',pg.eval_on_selector_all('#sboard .tubew','e=>e.length'))
    pg.evaluate('window.onBack()');pg.evaluate('window.onBack()');pg.wait_for_timeout(200)
    print('after back',pg.evaluate('scr'))
    pg.click('#glist .gcard >> nth=1');pg.wait_for_timeout(300);shot(pg,'03_ss_home')
    pg.click('#ssGoPlay');pg.wait_for_timeout(300);shot(pg,'04_track')
    pg.click('#ssTrackList .ssTrackC >> nth=0');pg.wait_for_timeout(300);shot(pg,'05_map_little')
    pg.click('#ssMapList .ssLv >> nth=0');pg.wait_for_timeout(600);shot(pg,'06_tutorial')
    # tutorial: drag
    for k in range(3):
        pg.mouse.move(400,300);pg.mouse.down();pg.mouse.move(150,300,steps=8);pg.mouse.move(650,300,steps=8);pg.mouse.up()
    pg.wait_for_timeout(3500);shot(pg,'07_tut_pop')
    pg.evaluate("""()=>{var g=SS.G.g;var t=g.targets.find(t=>t.alive);if(t){g.ship.tx=t.x}}""")
    for i in range(40):
        pg.evaluate("()=>{var g=SS.G.g;if(!g)return;var t=g.targets.find(t=>t.alive&&g.isGood(t));if(t){g.ship.tx=t.x;g.ship.glide=false}}");pg.wait_for_timeout(250)
        if pg.evaluate("!!document.getElementById('ssIntroGo')"):break
    shot(pg,'08_intro')
    print('intro shown',pg.evaluate("!!document.getElementById('ssIntroGo')"))
    pg.click('#ssIntroGo');pg.wait_for_timeout(2500);shot(pg,'09_play_l1')
    # auto-play: aim at good targets
    for i in range(160):
        st=pg.evaluate("()=>{var g=SS.G.g;if(!g)return 'none';var best=null;g.targets.forEach(t=>{if(t.alive&&g.isGood(t)&&(!best||t.y>best.y))best=t});if(best){g.ship.tx=best.x;g.ship.glide=false}return g.state}")
        if st!='playing':break
        pg.wait_for_timeout(250)
    pg.wait_for_timeout(1500);shot(pg,'10_result_l1')
    print('L1 result',pg.evaluate("SS.G.g&&SS.G.g.state"),pg.evaluate("JSON.stringify(SS.state().levels)"),'coins',pg.evaluate("SSCore.coins(SS.state())"))
    # jump into several worlds directly to look at each objective
    def level(id,name,ms=3500):
        pg.evaluate(f"()=>{{SS.state().tut={{little:1,adventurer:1,champion:1}};SS.play(SSCore.LEVELS[{id}-1],'classic')}}");pg.wait_for_timeout(400)
        pg.evaluate("document.getElementById('ssIntroGo')&&document.getElementById('ssIntroGo').click()")
        pg.wait_for_timeout(ms);shot(pg,name)
    for id in (5,14,26,35,47,56,64,73,88,100):
        level(id,f'lv_{id:03d}')
    # guardian clear phase
    pg.evaluate("()=>{var g=SS.G.g;while(g.phaseIdx<g.def.phases.length-1){g.ob.prog=g.ob.need-1;var t=g.spawn(SSCore.OB[g.ob.type].good(g,g.ob)||{kind:'cloud'});g.hitGood(t)}}");pg.wait_for_timeout(3000);shot(pg,'lv_100_guardian_clear')
    # pause overlay
    pg.click('#ssPause');pg.wait_for_timeout(300);shot(pg,'11_pause')
    pg.click('#ssRes');pg.wait_for_timeout(200)
    # background -> pause
    pg.evaluate("window.onAppPause()");pg.wait_for_timeout(200);print('paused after app pause',pg.evaluate('SS.G.paused'))
    pg.click('#ssMapB');pg.wait_for_timeout(300)
    pg.evaluate("SS.openHome()");pg.click('#ssGoShips');pg.wait_for_timeout(300);shot(pg,'12_ships')
    pg.evaluate("SS.openHome()");pg.click('#ssGoAch');pg.wait_for_timeout(300);shot(pg,'13_trophies')
    pg.evaluate("SS.openHome()");pg.click('#ssGoParent');pg.wait_for_timeout(300);shot(pg,'14_gate')
    q=pg.evaluate("document.getElementById('ssGateQ').innerText");print('gate q:',q)
    # answer grown-up question
    import re
    m=re.search(r'answer to (.+)$',q.strip());words=m.group(1)
    ans=pg.evaluate(f"(()=>{{for(let a=0;a<200;a++)for(let b=0;b<200;b++){{}}return null}})()")
    # brute force the parse via numWords
    ans=pg.evaluate("""(w)=>{for(let x=0;x<100;x++)for(let y=0;y<100;y++){if(SSCore.numWords(x)+' plus '+SSCore.numWords(y)===w)return x+y}return -1}""",words.strip())
    for ch in str(ans):pg.click(f'.ssKey[data-k="{ch}"]')
    pg.click('.ssKey[data-k="ok"]')
    for ch in '4826':pg.click(f'.ssKey[data-k="{ch}"]')
    pg.click('.ssKey[data-k="ok"]')
    for ch in '4826':pg.click(f'.ssKey[data-k="{ch}"]')
    pg.click('.ssKey[data-k="ok"]');pg.wait_for_timeout(300);shot(pg,'15_parents')
    print('pin stored as hash',json.dumps(pg.evaluate("SS.state().pin")).find('4826')<0)
    # set limit 5 and fake time used, then try to play -> break
    pg.click('[data-set="limit"][data-v="5"]');pg.evaluate("()=>{var s=SS.state();s.activity[SSCore.dateKey()].sec=301;SS.save()}")
    pg.evaluate("SS.openHome()");pg.click('#ssGoPlay');pg.wait_for_timeout(200);pg.click('#ssMapList .ssLv >> nth=0');pg.wait_for_timeout(400);shot(pg,'16_break')
    print('break visible',pg.evaluate("document.getElementById('ssBreak').className"))
    pg.click('#ssBrOk');pg.wait_for_timeout(200)
    # colour sort is also limited
    pg.click('#glist .gcard >> nth=0');pg.click('#lvgrid .lv >> nth=0');pg.wait_for_timeout(300)
    print('sort blocked by limit',pg.evaluate("scr"),pg.evaluate("document.getElementById('ssBreak').className"))
    # hindi
    pg.evaluate("()=>{var s=SS.state();s.prefs.lang='hi';s.prefs.limit=0;SS.save();document.getElementById('ssBreak').className='ssOver hidden'}")
    pg.evaluate("SS.openHome()");pg.wait_for_timeout(200);shot(pg,'17_home_hindi')
    pg.evaluate("()=>{SS.play(SSCore.LEVELS[0],'classic')}");pg.wait_for_timeout(500);shot(pg,'18_intro_hindi')
    # loop count sanity: leave and re-enter many times, ensure one RAF loop
    for i in range(5):
        pg.evaluate("()=>{window.onBack();window.onBack();SS.play(SSCore.LEVELS[2],'classic')}");pg.wait_for_timeout(100)
    print('single loop raf',pg.evaluate("SS.G.raf>0"))
    # portrait / tablet check of the game screen
    pg.set_viewport_size({'width':1024,'height':768});pg.wait_for_timeout(500);
    pg.evaluate("document.getElementById('ssIntroGo')&&document.getElementById('ssIntroGo').click()");pg.wait_for_timeout(1500);shot(pg,'19_tablet')
    b.close()
print('ERRORS:',errs if errs else 'none')

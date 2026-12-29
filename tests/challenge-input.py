"""Real keyboard, touch and multi-finger input on the standalone build.

The QA switch pauses drawing between inputs and allows state assertions.
No game scores, positions or poses are assigned in this test.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=ROOT/'index.html')
parser.add_argument('--channel',default='chrome')
parser.add_argument('--webkit',action='store_true')
parser.add_argument('--touch-only',action='store_true')
opt=parser.parse_args()

def exercise(b,touch):
    dims=(390,844) if touch else (1280,720)
    p=b.new_page(viewport=dict(zip(['width','height'],dims)),is_mobile=touch,has_touch=touch,offline=True)
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
    p.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    p.goto(opt.html.resolve().as_uri()+'?qa&campus=0&challenge=flag',timeout=150000)
    p.wait_for_selector('#loader.done',state='attached',timeout=120000)
    p.wait_for_selector('#actionDesk')
    js=p.evaluate
    js("""()=>{
      dev.freeze=true
      window.g=dev.game
      window.frames=n=>{
         for(let i=0;i<n&&g.active;i++)g.update(1/60)
         g.syncPlayer(0);g.updateCamera(.017);g.draw(.017)
         if(g.active)dev.ui.tick()
      }
      window.blocked=selector=>[...document.querySelectorAll(selector)].filter(b=>{
          const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
          return !b.contains(document.elementFromPoint(x,y))||r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5
      }).map(b=>b.dataset.do||b.dataset.pad||b.id)
    }""")
    def press(sel):
        b=p.locator(sel).first
        if touch:b.tap()
        else:b.click()
    def act(code):press('[data-do="'+code+'"]')
    def go(key):
        if touch:press('#touchActions [data-pad="'+key+'"]')
        else:p.keyboard.press({'KeyQ':'q','KeyE':'e','Digit1':'1','Digit2':'2','Digit3':'3'}.get(key,key))
    def end_event():
        if touch:press('.actionTools [data-do="key:Escape"]')
        else:p.keyboard.press('Escape')
        js('frames(2)')
        assert js("!g.sport&&!g.panel&&!g.keys.size&&document.getElementById('sportHUD').hidden")
    def desk():
        if touch:press('#challengeOpen')
        else:p.keyboard.press('0')
        p.wait_for_selector('#actionDesk')
    try:
        if touch:
            for w,h in [(568,320),(740,360),(844,390),(390,844)]:
                p.set_viewport_size({'width':w,'height':h})
                p.wait_for_function('()=>document.documentElement.classList.contains("turned")===(innerHeight>innerWidth)')
                p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                bad=js("blocked('#actionDesk button')")
                assert not bad,(w,h,bad)
                print('layout',w,h,'OK',flush=True)
        assert js("!document.querySelector('#actionCover').hidden")
        act('pickTrail:6')
        assert js("!g.settings.trail")
        act('close')
        js('frames(4)')
        for i,name in enumerate(['flag','spar','lights','air']):
            desk()
            if touch:act('pickAction:'+name)
            else:p.keyboard.press(str([1,2,4,3][i]))
            p.wait_for_function('name=>document.getElementById("actionCover").naturalWidth>0&&dev.ui.kindPicked===name',arg=name)
            if touch:act('beginAction')
            else:p.keyboard.press('Enter')
            js('frames(155)')
            assert js("g.sport?.kind")==name
            if touch:
                bad=js("blocked('#touchActions button,.actionTools button')")
                assert not bad,(name,bad)
                press('.actionTools [data-do="challenges"]')
            else:p.keyboard.press('0')
            before=js('g.sport.clock')
            js('frames(12)')
            assert js('g.panel')=='challenges' and js('g.sport.clock')==before
            act('beginAction')
            assert js('g.sport.clock')==before and js('g.active')
            if name=='spar':
                go('Digit3');js('frames(3)')
                assert js("g.sport.match.players[0].action.m.key===3")
                js('frames(52)')
                go('KeyQ')
            elif name=='lights':
                go('Space');js('frames(3)')
                assert js('g.sport.pulse>0')
                go('KeyE')
            elif name=='flag':
                go('Space');js('frames(2)')
                assert js('g.sport.roll.phase>0')
            else:
                if touch and not opt.webkit:
                    session=p.context.new_cdp_session(p)
                    def point(sel,num,stick=False):
                        r=p.locator(sel).bounding_box()
                        return {'x':r['x']+r['width']*(.85 if stick else .5),'y':r['y']+r['height']*.5,'id':num}
                    pad=point('#stick',1,True)
                    ascend=point('#touchActions [data-pad="Space"]',2)
                    boost=point('#touchActions [data-pad="ShiftLeft"]',3)
                    for points in ([pad],[pad,ascend],[pad,ascend,boost]):
                        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':points})
                    js('frames(20)')
                    assert js("g.sport.air.metres>0&&g.sport.air.height>0&&g.keys.has('ShiftLeft')")
                    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                    js('frames(2)')
                    assert js("!g.keys.size&&!g.ui.touch.stick&&!g.ui.touch.holds.size")
                elif touch:
                    go('KeyE')
                    assert js("!g.keys.size")
                else:
                    p.keyboard.down('w');p.keyboard.down('Space');js('frames(23)')
                    p.keyboard.up('Space');p.keyboard.up('w')
                    assert js('g.sport.air.metres>0&&g.sport.air.height>0')
            if touch:press('.actionTools [data-do="key:KeyR"]')
            else:p.keyboard.press('r')
            assert js('g.sport.clock<0&&!g.keys.size')
            end_event()
            print('controls',name,'OK',flush=True)
        desk();act('challengeBike')
        act('sportdifficulty:expert');act('startSport')
        if touch and not opt.webkit:
            session=p.context.new_cdp_session(p)
            forward=point('#touchActions [data-pad="KeyW"]',1)
            kick=point('#touchActions [data-pad="KeyQ"]',2)
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[forward]})
            js('frames(252)')
            assert js('g.sport.sim.battle.alert.side===-1')
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[forward,kick]})
            js('frames(18)')
            assert js('g.sport.sim.battle.riders[0].counters>0')
            session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        elif not touch:
            p.keyboard.down('w');js('frames(252)')
            assert js('g.sport.sim.battle.alert.side===-1')
            p.keyboard.press('q');js('frames(18)')
            assert js('g.sport.sim.battle.riders[0].counters>0')
            p.keyboard.up('w')
        else:
            js('frames(189)');go('KeyE')
            assert js('g.sport.sim.battle.riders[0].kick.side===1')
        go('Escape')
        js('frames(2)')
        assert js("!g.keys.size&&!g.sport&&g.player.ride.type==='bicycle'")
        assert not errors,errors
        print('PASS',('webkit' if opt.webkit else 'chrome'),('touch' if touch else 'keyboard'),flush=True)
    except Exception:
        print('FAILED',errors,js("[g.panel,g.sport?.kind,[...g.keys]]"),p.locator('body').inner_text()[:360],flush=True)
        raise
    finally:
        p.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch(headless=True) if opt.webkit else pw.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    if not (opt.webkit or opt.touch_only):exercise(browser,False)
    exercise(browser,True)
    browser.close()

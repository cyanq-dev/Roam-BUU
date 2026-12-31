"""Exercise the single-file build via actual touch pointers on a Chrome mobile viewport.
Usage: python tests/mobile.py [--html index.html] [--channel msedge] [--quick]
Physical device browser policies are not simulated by the display tests.
"""
from pathlib import Path
import argparse, json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'.qa'
out.mkdir(exist_ok=True)
ap=argparse.ArgumentParser()
ap.add_argument('--channel',default='chrome')
ap.add_argument('--html',type=Path,default=ROOT/'index.html')
ap.add_argument('--quick',action='store_true')
opt=ap.parse_args()
report=[]

def check(browser,w,h,ratio,index=0,full=False,detailed=True):
    viewport={'width':w,'height':h}
    page=browser.new_page(is_mobile=True,has_touch=True,device_scale_factor=ratio,viewport=viewport)
    page.set_default_timeout(9000)
    errors=[]
    blocked=[]
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.on('console',lambda m:errors.append(m.text[:450]) if m.type=='error' else None)
    page.on('request',lambda r:blocked.append(r.url[:130]) if r.url.startswith(('http:','https:')) else None)
    cdp=page.context.new_cdp_session(page)
    url=opt.html.resolve().as_uri()
    page.add_init_script("""()=>{
        window.testLocks=[]
        window.testCalls=0
        const orig=Element.prototype.requestFullscreen
        if(orig)Element.prototype.requestFullscreen=function(opts){testCalls++;return orig.call(this,opts)}
        Object.defineProperty(screen.orientation,'lock',{value:d=>{testLocks.push(d);return Promise.reject(new Error('orientation denied by test'))}})
    }""".replace('()=>{','{',1))
    if not full:page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    def touch(kind,*points):
        pts=[dict(x=round(x),y=round(y),id=k+1,radiusX=3,radiusY=3,force=.8) for k,(x,y) in enumerate(points)]
        cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':pts})
    def js(body):
        return page.evaluate('()=>{ const {game:g,ui:u,stage:s}=dev,p=g.player,t=u.touch,e=g.sport;'+body+'}')
    def wait(cond,timeout=12000):
        page.wait_for_function('()=>{ const {game:g,ui:u,stage:s}=dev,p=g.player,t=u.touch,e=g.sport;return ('+cond+')}',
                               timeout=timeout)
    def shot(key):
        page.wait_for_timeout(240)
        page.screenshot(path=str(out/f'touch-{w}-{key}.jpg'),quality=87,scale='css')
    def tap(selector):
        page.locator(selector).first.tap()
    def action(code):
        tap('#panels [data-do="'+code+'"]')
    def pad(code):
        return '#touchActions [data-pad="'+code+'"]'
    def xy(selector,dx=0,dy=0):
        box=page.locator(selector).first.bounding_box()
        assert box,selector
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        if page.viewport_size['width']<page.viewport_size['height']:
            return (x-dy,y+dx)
        return (x+dx,y+dy)
    def layout():
        wait('Math.abs(s.camera.aspect - Math.max(innerWidth,innerHeight)/Math.min(innerWidth,innerHeight))<.001')
        return js("""const root=document.querySelector('#playRoot'),o=root.getBoundingClientRect(),canvas=document.querySelector('#scene')
          const body=document.documentElement
          return {width:innerWidth,height:innerHeight,touch:!!t,aspect:s.camera.aspect,turned:body.classList.contains('turned'),
            area:[Math.round(o.width),Math.round(o.height)],raster:[canvas.width,canvas.height],cursor:!!document.pointerLockElement}""")
    def check_layout():
        view=layout()
        assert view['area']==[view['width'],view['height']] and view['touch'] and not view['cursor'],view
        assert (view['width']<view['height'])==view['turned'],view
        assert view['raster'][0]*view['raster'][1]<=755000,view
        return view
    def close():
        action('close')
        wait('!g.panel')
    def openhub():
        tap('#sportsOpen')
        wait("g.panel==='sports'")
    def fits(selectors):
        for sel in selectors:
            box=page.locator(sel).first.bounding_box()
            assert box,sel
            assert box['x']>-.6 and box['y']>-.6 and box['x']+box['width']<=page.viewport_size['width']+1 and box['y']+box['height']<=page.viewport_size['height']+1,(sel,box)
    def do_test():
        page.goto(url+'?qa&campus='+str(index),wait_until='domcontentloaded')
        page.wait_for_function('window.framesDrawn>4',timeout=64000)
        first=check_layout()
        shot('world')
        print('Starting',first,flush=True)
        fits(['#stick','#sportsOpen','#menu','#swap',pad('Space')])
        openhub()
        assert js('return testLocks.length>=2&&testLocks.every(l=>l==="landscape")'),js('return [testCalls,testLocks]')
        if full:assert js('return testCalls===1')
        shot('hub')
        for kind in ['badminton','shootout','track']:
            action('sportTab:'+kind)
            fits(['.sportsClose','[data-do="startSport"]','[data-do="sportTab:badminton"]'])
            assert js("""const box=document.querySelector('.sportsDesk').getBoundingClientRect()
              const b=document.querySelector('[data-do="startSport"]').getBoundingClientRect()
              return b.bottom<=box.bottom+1&&b.right<=box.right+1&&b.top>=box.top-1&&b.left>=box.left-1"""),(w,h,kind)
        if not detailed:
            close()
            return first
        action('sportmode:bicycle')
        action('startSport')
        wait("e?.kind==='track'&&p.ride?.type==='bicycle'")
        assert js('return !!e.sim.battle')
        fits([pad('KeyW'),pad('ShiftLeft'),pad('KeyQ'),pad('KeyE'),pad('Escape'),'#touchMore'])
        assert js('return e.sim.elapsed<0')
        js('e.sim.elapsed=-.15')
        start=xy('#stick')
        turbo=xy(pad('ShiftLeft'))
        touch('Start',start,turbo)
        touch('Move',xy('#stick',40,-16),turbo)
        wait('t.x>.8&&g.keys.has("ShiftLeft")&&e.sim.speed>1&&e.sim.boosting')
        shot('boost')
        touch('End')
        wait('!g.keys.size&&t.stick===null&&!t.holds.size')
        # In a bike duel both kick pads stay visible. Retry lives in More.
        tap('#touchMore')
        wait("g.panel==='more'")
        fits(['#panels [data-do="hand:KeyR"]'])
        action('hand:KeyR')
        wait('e?.sim.elapsed<0&&p.ride.type==="bicycle"')
        assert js("return !g.panel&&!!e.sim.battle")
        tap(pad('Escape'))
        wait('!e&&p.ride?.type==="bicycle"')
        tap(pad('KeyF'))
        wait('!p.ride')
        print('Ride OK',w,flush=True)
        openhub();action('sportTab:shootout')
        if index in [2,3,5]:
            action('sportcampus:1')
        action('startSport')
        wait('e?.kind==="shootout"',40000)
        if index in [2,3,5]:assert js('return g.plan.index===1')
        drag0=xy('#scene',-5,-20)
        touch('Start',drag0)
        touch('Move',xy('#scene',-79,-31))
        wait('e.series.x<-.4&&t.view.size===1')
        touch('End')
        hold=xy(pad('Space'))
        touch('Start',hold)
        wait('e.series.phase==="hold"&&e.series.power>.4')
        touch('End')
        wait('e.series.history.length===1')
        shot('goal')
        wait('e.series.phase==="aim"')
        touch('Start',hold)
        wait('e.series.phase==="hold"')
        touch('Cancel')
        wait('e.series.phase==="aim"&&!t.holds.size')
        tap(pad('Escape'))
        wait('!e')
        openhub();action('sportTab:badminton')
        if js('return g.world.sports.courts.length>1'):action('sportvenue:5')
        action('startSport')
        wait('e?.match?.phase==="serve"')
        shot('singles')
        # Locate the control before serving. Re-querying its layout and
        # waiting for two stable frames at contact can miss the return.
        smash=xy(pad('KeyQ'))
        tap(pad('Space'))
        wait('e.match.incoming&&e.match.canHit')
        touch('Start',smash)
        touch('End')
        wait('e.match.rally>=3')
        tap(pad('Escape'))
        wait('!e')
        print('Both ball games OK',w,flush=True)
        js('g.teleport(g.plan.spawn);u.tick();window.savedYaw=g.cam.yaw')
        # Three independent contacts: movement, camera and jump.
        stick,look,jump=xy('#stick'),xy('#scene'),xy(pad('Space'))
        touch('Start',stick,look,jump)
        touch('Move',xy('#stick',0,-42),xy('#scene',54,-15),jump)
        wait('t.forward>.85&&t.view.size===1&&t.holds.size===1&&p.speed>.1&&Math.abs(g.cam.yaw-window.savedYaw)>.01')
        touch('Cancel')
        wait('!g.keys.size&&!t.holds.size&&!t.view.size&&t.stick==null&&t.forward===0')
        touch('Start',xy('#stick',0,-36))
        wait('t.forward>.4')
        js("window.dispatchEvent(new Event('blur'))")
        wait('t.stick===null&&t.forward===0')
        touch('End')
        js("window.dispatchEvent(new Event('focus'))")
        tap('#mapbtn')
        wait('g.panel==="map"')
        shot('map')
        action('mapList:1')
        tap('#structures .mapItem')
        wait('document.querySelector("#card h2")')
        action('mapList:2')
        action('venue:0')
        fits(['#card [data-do="playHere"]'])
        shot('map-sports')
        action('playHere')
        wait('g.panel==="sports"&&u.eventPick.kind==="track"')
        close()
        tap('#touchMore');action('hand:findCar')
        wait('g.panel==="map"&&u.map.sel.parked!=null')
        close()
        tap('#swap')
        wait('g.panel==="campus"')
        close()
        tap('#menu')
        wait('g.panel==="settings"')
        shot('settings')
        close()
        tap('#touchMore');action('hand:KeyN')
        wait('g.world.called?.v?.type==="bicycle"')
        tap('#touchPrompt button')
        wait('p.ride?.type==="bicycle"')
        tap(pad('KeyQ'))
        wait('!!g.skills.rideKick')
        tap(pad('KeyF'))
        wait('!p.ride')
        tap(pad('KeyP'))
        wait('g.inPhoto')
        tap('[data-do="backPhoto"]')
        wait('!g.inPhoto')
        touch('Start',xy('#stick',0,-42))
        wait('t.forward>.5')
        page.set_viewport_size({'width':h,'height':w})
        wait('t.stick===null&&t.forward===0')
        touch('End')
        after=check_layout()
        assert after['turned']!=first['turned']
        tap('#sportsOpen')
        close()
        print('Multi-touch / menu / rotation OK',w,flush=True)
        return first
    try:
        report.append(do_test())
        assert not errors and not blocked,(errors,blocked)
    except Exception:
        print('Details',errors,blocked,flush=True)
        print(js('return {mode:g.panel,act:e?.kind,phase:e?.series?.phase??e?.match?.phase,ride:p.ride?.type,keys:[...g.keys],stick:t?.stick,look:t?.view.size,holds:t?.holds.size,forward:t?.forward,contact:g.context()?.type,full:!!document.fullscreenElement,locks:testLocks}'),flush=True)
        shot('failed')
        raise
    finally:page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling'])
    check(browser,390,844,3)
    if not opt.quick:
        check(browser,812,375,2,index=3,full=True)
        check(browser,640,320,2,index=4,detailed=False)
        check(browser,568,252,2,index=4,detailed=False)
        check(browser,1024,768,2,index=0,detailed=False)
    browser.close()
(out/f'mobile-{opt.channel}.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print('PASS',opt.channel,len(report),'mobile configurations')

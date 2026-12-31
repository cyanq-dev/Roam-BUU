"""Exercise touch move buttons, editor, rotation and football with genuine pointer events.
python tests/mobile-skills.py [--webkit] [--html index.html] [--compact]
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.qa'
OUT.mkdir(exist_ok=True)
parser=argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=ROOT/'index.html')
parser.add_argument('--webkit',action='store_true')
parser.add_argument('--compact',action='store_true')
parser.add_argument('--channel',default='chrome')
opt=parser.parse_args()
mode='webkit' if opt.webkit else 'compact' if opt.compact else opt.channel
size=(568,252) if opt.compact else (390,844) if opt.webkit else (844,390)

def run(page):
    errors=[]
    page.set_default_timeout(12000)
    page.on('pageerror',lambda e:errors.append(e.stack[:500]))
    page.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
    def js(expression):
        return page.evaluate("()=>{const {game:g,ui:u}=dev,s=g.skills,t=u.touch;return ("+expression+")}")
    def wait(expression):
        page.wait_for_function("()=>{const {game:g,ui:u}=dev,s=g.skills,t=u.touch;return ("+expression+")}")
    def ready():
        page.wait_for_function("window.framesDrawn>3",timeout=110000)
        wait('g.active&&t&&!t.quick.dirty')
    def tap(selector):
        page.locator(selector).first.tap()
    def data(name):
        tap('[data-do="'+name+'"]')
    def pad(key):
        tap('#touchActions [data-pad="'+key+'"]')
    def quick(key):
        tap('#quickSkills [data-skill="'+str(key)+'"]')
    def edit():
        pad('KeyK')
        wait("g.panel==='skills'&&!s.current")
        data('quick:edit')
        wait("g.panel==='quickEditor'")
    def shot(name):
        page.screenshot(path=str(OUT/f'quick-{mode}-{name}.jpg'),quality=91,scale='css')
    def center(el):
        p=page.locator(el).first.bounding_box()
        return [round(p['x']+.5*p['width']),round(p['y']+.5*p['height'])]
    def clean():
        assert js("skillHUD.hidden&&skillHUD.getBoundingClientRect().height===0&&!g.panel")
        assert js("""[...document.querySelectorAll('#quickSkills button')].every(b=>{
          const a=b.getBoundingClientRect()
          return a.x>=0&&a.y>=0&&a.right<=innerWidth+1&&a.bottom<=innerHeight+1&&
            a.width<=62&&a.height<=62&&b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))
        })""")
    if not opt.webkit:
        session=page.context.new_cdp_session(page)
        def touch(kind,*points):
            session.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[
                 dict(x=x,y=y,id=i+1,radiusX=3,radiusY=3,force=.65) for i,(x,y) in enumerate(points)]})
    def drag(x,y):
        anchor=center('.keyDraft [data-skill="1"]')
        dest=page.locator('.keyDraft').evaluate('''(el,[x,y])=>{
           const r=el.getBoundingClientRect()
           return document.documentElement.classList.contains('turned')?
              [Math.round(r.right-y*r.width),Math.round(r.top+x*r.height)]:
              [Math.round(r.left+x*r.width),Math.round(r.top+y*r.height)]
        }''',[x,y])
        if opt.webkit:
            page.mouse.move(*anchor)
            page.mouse.down()
            page.mouse.move(*dest,steps=5)
            page.mouse.up()
        else:
            touch('Start',anchor)
            for i in range(1,6):
                touch('Move',[round(a+(b-a)*i/5) for a,b in zip(anchor,dest)])
            touch('End')
        page.wait_for_timeout(130)
        assert js("t.quick.picker==null&&Math.abs(t.quick.draft[0].x-"+str(x)+")<.015&&Math.abs(t.quick.draft[0].y-"+str(y)+")<.015"),js("t.quick.draft")
    try:
        page.goto(opt.html.resolve().as_uri()+'?qa&campus=0',wait_until='domcontentloaded')
        ready()
        assert js("g.settings.touchSkills.map(k=>k.key).join('')==='123'")
        clean()
        shot('home')
        spin='#quickSkills [data-skill="3"]'
        before=center(spin)
        if opt.webkit:
            quick(3)
        else:
            touch('Start',before)
        wait("s.current?.m.key===3&&s.current.phase>.27")
        clean()
        assert max(abs(a-b) for a,b in zip(before,center(spin)))<=1,'tap shifted key towards neighbour'
        shot('spin')
        if not opt.webkit:touch('End')
        wait("!s.current")
        pad('KeyQ')
        wait("g.panel==='wheel'")
        tap('.moveOpt')
        wait("!!g.life.current")
        clean()
        print('PASS',mode,'independent keys, spin and action wheel',flush=True)
        edit()
        shot('layout')
        drag(.36,.55)
        data('quick:slot1')
        shot('picker')
        data('quick:set9')
        for skill in ['4','7','113']:
            data('quick:add')
            data('quick:set'+skill)
        assert page.locator('.keyDraft button').count()==6
        assert page.locator('[data-do="quick:add"]').count()==0
        shot('six')
        data('quick:save')
        wait("g.active&&g.settings.touchSkills.length===6")
        clean()
        shot('play')
        quick(113)
        wait("s.current?.m.key===1&&s.queue.join('')==='13'")
        wait("s.current?.m.key===3")
        clean()
        wait("!s.current")
        if not opt.webkit:
            ax,ay=center('#stick')
            roll=center('#quickSkills [data-skill="9"]')
            touch('Start',(ax,ay))
            touch('Move',(ax+29,ay))
            wait("t.x>.35")
            touch('Start',(ax+29,ay),roll)
            wait("s.current?.m.key===9")
            assert js("Math.sin(s.current.yaw-g.cam.yaw)>.9&&t.x>.35")
            touch('End')
            wait("!s.current&&!t.stick&&!t.holds.size")
        print('PASS',mode,'drag, change, add, 6 buttons, combo and direction',flush=True)
        # Change orientation without resetting the notebook or touching the HUD.
        w,h=size
        page.set_viewport_size({'width':h,'height':w})
        wait("document.documentElement.classList.contains('turned')==="+('true' if w>h else 'false'))
        page.wait_for_timeout(240)
        clean()
        quick(4)
        wait("s.current?.m.key===4")
        clean()
        wait("!s.current")
        page.reload(wait_until='domcontentloaded')
        ready()
        assert js("g.settings.touchSkills.map(k=>k.key).join(',')==='1,9,3,4,7,113'")
        assert js("Math.abs(g.settings.touchSkills[0].x-.36)<.015")
        clean()
        tap('#menu')
        data('quick:edit')
        data('quick:default')
        data('quick:back')
        wait("g.panel==='settings'")
        assert js("g.settings.touchSkills.length===6")
        data('quick:edit')
        data('quick:slot0')
        data('quick:remove')
        data('quick:save')
        wait("g.active&&g.settings.touchSkills.length===5")
        clean()
        edit()
        data('quick:default')
        data('quick:save')
        wait("g.active&&quickSkills.children.length===3")
        print('PASS',mode,'rotate, reload, cancel, remove, defaults',flush=True)
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(250)
        tap('#touchMore')
        data('hand:KeyN')
        wait('g.world.called?.v?.type==="bicycle"')
        tap('#touchPrompt button')
        wait("!!g.player.ride&&quickSkills.hidden")
        for code,side in [('KeyQ',-1),('KeyE',1)]:
            pad(code)
            wait('s.rideKick?.side==='+str(side))
            assert js("skillHUD.hidden&&!g.panel")
            wait("!s.rideKick")
        pad('KeyF')
        wait("!g.player.ride&&!quickSkills.hidden")
        clean()
        for strong in [False,True]:
            page.evaluate("dev.game.practice()")
            wait("g.context()?.type==='kick'&&!!touchPrompt.querySelector('[data-pad=strongShot]')")
            # Actual touches trigger the game's pointerdown handler. Sample
            # its result on the same event, before the 340 ms release ends.
            page.evaluate("""()=>{
              const {game:g,ui:u}=dev,ball=g.context().ball
              dev.hitCheck=null
              u.touch.layer.addEventListener('pointerdown',e=>{
                dev.hitCheck=[e.target.closest('[data-pad]')?.dataset.pad,ball.release,
                   Math.hypot(ball.v.x,ball.v.z)/Math.min(1,.55+ball.fd*.012),
                   g.player.grounded,!!ball.shot,g.kickAt===g.t]
              },{once:true})
            }""")
            key='strongShot' if strong else 'KeyE'
            tap('#touchPrompt [data-pad="'+key+'"]')
            hit=js("dev.hitCheck")
            assert hit and hit[0]==key and hit[1]>0 and all(hit[3:]),hit
            assert abs(hit[2]-(25.5 if strong else 16.7))<1e-5,hit
            assert js("g.player.grounded")
            print('Free shot',hit,flush=True)
        page.evaluate('dev.game.startHoops()')
        wait('!!g.hoops&&quickSkills.hidden')
        assert not errors,errors
        print('PASS',mode,'bike kicks, normal/strong touch shots, sport controls, no page errors',flush=True)
    except Exception:
        print('FAILED',mode,errors,page.locator('body').inner_text()[:400],flush=True)
        shot('failure')
        raise

with sync_playwright() as pw:
    if opt.webkit:
        browser=pw.webkit.launch(headless=True)
        p=browser.new_page(**pw.devices['iPhone 13'])
    else:
        browser=pw.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
        p=browser.new_page(viewport={'width':size[0],'height':size[1]},is_mobile=True,has_touch=True,device_scale_factor=1)
    run(p)
    browser.close()

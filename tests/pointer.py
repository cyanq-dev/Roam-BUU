"""Real input and denied-permission coverage for the local mouse controller."""
from pathlib import Path
import argparse, math
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
out=root/'.qa'
out.mkdir(exist_ok=True)
args=argparse.ArgumentParser()
args.add_argument('--channel',default='chrome')
args.add_argument('--html',type=Path,default=root/'index.html')
opt=args.parse_args()
url=opt.html.resolve().as_uri()+'?qa&campus=0'
errors=[]
with sync_playwright() as pl:
    b=pl.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    p=b.new_page(viewport={'width':1280,'height':720},offline=True)
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.on('request',lambda q:errors.append(q.url[:90]) if q.url.startswith(('https:','http:','ws:','wss:')) else None)
    wait=p.wait_for_function
    key=p.keyboard.press
    move=p.mouse.move
    js=p.evaluate
    p.set_default_timeout(9000)
    def load():
        p.goto(url)
        wait("window.framesDrawn>7",timeout=85000)
    def visible(panel='settings'):
        wait('name=>dev.game.panel===name&&!document.pointerLockElement&&!menuPointer.hidden',arg=panel)
        assert js("""()=>['#scene','#panels','html','body'].every(s=>getComputedStyle(document.querySelector(s)).cursor!=='none')
        &&getComputedStyle(menuPointer).pointerEvents==='none'&&!dev.ui.drag&&dev.ui.captureId==null""")
        at=yaw()
        move(365,243)
        wait("""()=>{const r=menuPointer.getBoundingClientRect();return Math.abs(r.x+r.width/2-365)<1&&Math.abs(r.y+r.height/2-243)<1}""")
        assert abs(turn(at))<.0001
    def hidden():
        wait("dev.game.active&&menuPointer.hidden&&getComputedStyle(scene).cursor==='none'")
    def captured():
        hidden()
        wait("document.pointerLockElement===scene&&dev.ui.look.locked")
    def yaw():
        return js('dev.game.cam.yaw')
    def turn(start):
        d=yaw()-start
        return math.atan2(math.sin(d),math.cos(d))
    def plain_motion():
        move(195,295)
        at=yaw()
        move(335,305,steps=4)
        assert turn(at)>.2 and js("!dev.game.skills.current&&!dev.ui.drag"),'no-button look'
    load()
    hidden()
    plain_motion()
    p.keyboard.down('w')
    try:
        captured()
        wait("document.fullscreenElement&&dev.game.keys.has('KeyW')&&dev.game.player.speed>1")
    finally:
        p.keyboard.up('w')
    # Real mouse events, sent beyond both sides of the 1280px viewport.
    # Each step stays under half a revolution, so wrapping is unambiguous.
    sums=[]
    for sign,start in [(1,335),(-1,335+36*175)]:
        total=0
        for i in range(1,37):
            at=yaw()
            move(start+sign*i*175,305)
            delta=turn(at)*sign
            assert .10<delta<1.6,(sign,i,delta)
            total+=delta
        assert total>3*math.tau,total
        sums.append(round(total/math.tau,2))
    assert js('!dev.game.skills.current&&!dev.ui.drag&&dev.ui.look.captured')
    print('PASS',opt.channel,'W, fullscreen, no buttons, continuous turns R/L',sums,flush=True)
    at=yaw()
    p.keyboard.down('Alt')
    wait('!document.pointerLockElement&&!menuPointer.hidden&&dev.ui.look.alt')
    move(945,454)
    assert abs(turn(at))<.0001
    p.keyboard.up('Alt')
    captured()
    assert abs(turn(at))<.0001
    p.keyboard.down('Alt')
    wait('!document.pointerLockElement&&!menuPointer.hidden&&dev.ui.look.alt')
    p.locator('#menu').click()
    p.keyboard.up('Alt')
    visible()
    p.wait_for_timeout(320)
    p.screenshot(path=str(out/('pause_'+opt.channel+'.jpg')),quality=90)
    before=js('dev.game.frame')
    p.wait_for_timeout(460)
    assert js('dev.game.frame')-before<=1
    for k,name in [('m','map'),('j','missions'),('Tab','campus'),('h','settings')]:
        key(k);visible(name)
    p.locator('#panels [data-do="close"]').last.click()
    captured()
    assert abs(turn(at))<.0001
    key('h');visible()
    key('h');captured()
    key('Escape');visible()
    key('h');hidden()
    print('PASS Alt hold, HUD, H, Esc, menu cursor, pause, resume without jumps',flush=True)
    load()
    p.mouse.click(625,370)
    captured()
    assert js('!dev.game.skills.current&&document.fullscreenElement')
    key('q');visible('wheel')
    key('1');captured()
    wait("dev.game.life.current?.kind==='wave'")
    move(702,334)
    at=yaw()
    key('Escape')
    wait("!dev.game.life.current&&dev.game.active")
    assert abs(turn(at))<.0001,'a manual adjustment must survive an action'
    key('v')
    assert js("dev.game.fp")
    at=yaw();move(765,368)
    assert turn(at)>.08
    key('p')
    wait('dev.game.inPhoto')
    at=yaw();move(883,350)
    assert turn(at)>.08
    key('Escape')
    wait('!dev.game.inPhoto&&dev.game.active')
    key('g');key('f')
    wait("dev.game.player.ride?.type==='scooter'")
    at=yaw();move(755,346)
    assert turn(at)<-.12,'look behind while riding'
    key('f');key('c')
    wait('!!dev.game.flying')
    at=yaw();move(850,325)
    assert turn(at)>.11,'drone pan'
    key('c')
    key('j');key('2');key('Enter');key('e')
    wait("dev.game.room?.door.kind==='cafe'&&dev.game.fp")
    at=yaw();move(925,490)
    assert turn(at)>.12 and js('dev.game.cam.pitch>.25'),'indoor look down'
    print('PASS single click, action framing, first person, photo, riding, aerial, indoor',flush=True)
    p.add_init_script("""Object.defineProperty(Element.prototype,'requestPointerLock',
       {configurable:true,value:()=>Promise.reject(new Error('test denial'))})""")
    load()
    key('w')
    wait("dev.ui.look.cooldown>0&&!document.pointerLockElement")
    plain_motion()
    for sign,edge in [(1,1279),(-1,0)]:
        move(edge,340,steps=3)
        wait("s=>dev.ui.look.edgeX===s",arg=sign)
        at=yaw()
        p.wait_for_timeout(340)
        assert turn(at)*sign>.18,(sign,turn(at))
        move(630,340)
        at=yaw()
        p.wait_for_timeout(200)
        assert abs(turn(at))<.001
    move(1279,340)
    key('h');visible()
    key('h');hidden()
    at=yaw();p.wait_for_timeout(250)
    assert abs(turn(at))<.001 and js('!dev.game.skills.current')
    move(605,309);move(1279,314)
    wait('dev.ui.look.edgeX===1')
    js("window.dispatchEvent(new Event('blur'))")
    at=yaw()
    move(375,319)
    p.wait_for_timeout(230)
    assert abs(turn(at))<.001 and js('!dev.ui.look.edgeX&&!dev.ui.look.enabled')
    js("window.dispatchEvent(new Event('focus'))")
    plain_motion()
    assert not errors,errors
    print('PASS denied pointer lock, both edges, inward, menu and blur stop, offline')
    b.close()

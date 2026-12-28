"""Trusted inputs, real models and collision space in isolated offline browsers."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'.qa'
out.mkdir(exist_ok=True)
parser=argparse.ArgumentParser()
parser.add_argument('--html',type=Path,default=root/'index.html')
parser.add_argument('--channel',default='chrome')
parser.add_argument('--all',action='store_true')
parser.add_argument('--size',default='1280x720')
args=parser.parse_args()
width,height=map(int,args.size.split('x'))
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=args.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    p=b.new_page(viewport={'width':width,'height':height},offline=True)
    p.on('pageerror',lambda e:errors.append(e.stack[:512]))
    p.on('request',lambda req:errors.append(req.url[:100]) if req.url.startswith(('http:','https:','ws:','wss:')) else None)
    p.set_default_timeout(11000)
    p.goto(args.html.resolve().as_uri()+'?qa&campus=0')
    wait=p.wait_for_function
    wait('window.framesDrawn>6',timeout=85000)
    key=p.keyboard.press
    def js(s):
        return p.evaluate('()=>{const {game:g,ui,stage:s}=dev,{player:q,hero:a,skills:u,cam:c}=g,v=q.ride;'+s+'}')
    def check(expr):
        if not js('return !!('+expr+')'):
            raise AssertionError((expr,js('return [g.plan.name,q.x,q.z,v?.type,v?.speed,u.rideKick?.side,u.nextKick,u.streak,skillHUD.textContent,g.panel,notes.textContent,g.world.called?.v?.type,g.nearVehicle()?.type,!!document.pointerLockElement]'),errors[:2]))
    def step(t):
        js('advance('+str(t)+')')
    def shot(name):
        p.wait_for_timeout(120)
        p.screenshot(path=str(out/('ride-test-'+args.channel+'-'+name+'.jpg')),quality=92)
    js("""dev.freeze=true
        window.advance=t=>{
           for(let e=0;e<t-.000001;e+=1/60)g.update(Math.min(1/60,t-e))
           g.draw(.016);ui.tick()
        }
        window.stagePair=(side,travel=0)=>{
           const v=q.ride
           const people=g.world.people.list
           const dx=Math.cos(v.yaw)*side*1.147,dz=Math.sin(v.yaw)*side*1.147
           const pos=(k)=>({x:v.x+k*dx+Math.sin(v.yaw)*travel,z:v.z+k*dz-Math.cos(v.yaw)*travel})
           const host=g.world.people.hosts[0]||people[0]
           const friend=people.find(l=>l!==host&&!l.runner)
           const set=(l,o)=>{Object.assign(l,o,{yaw:Math.atan2(v.x-o.x,o.z-v.z),route:null,
                impact:null,grace:0,parking:g.space.vehicles,reaction:null,energy:0})}
           window.leftOrRight=host;window.opposite=friend
           set(host,pos(1));set(friend,pos(-1))
        }
        window.resetNPC=()=>{
           for(const l of [leftOrRight,opposite])Object.assign(l,{impact:null,grace:0,parking:g.space.vehicles,route:null})
        }
    """)
    key('n');key('f')
    wait('document.fullscreenElement&&document.pointerLockElement===scene&&dev.ui.look.locked')
    step(.05)
    check("v.type==='bicycle'&&v.pedals.length===2&&u.canKick&&!u.current")
    check("[...document.querySelectorAll('#keys [data-do]')].filter(h=>['key:KeyQ','key:KeyE'].includes(h.dataset.do)&&h.getBoundingClientRect().width>0).length===2")
    js("stagePair(-1);notes.replaceChildren();c.dist=3.73;c.pull=4.81")
    p.mouse.click(width//2,height//2,button='left')
    step(.317)
    check("u.rideKick.side===-1&&leftOrRight.impact?.skill==='rideLeft'&&!opposite.impact&&skillHUD.textContent.includes('命中')")
    shot('left')
    key('h')
    wait("!menuPointer.hidden&&!document.pointerLockElement")
    js("window.pausedAt=u.rideKick.t")
    p.mouse.click(width//2,height//2)
    check("g.panel==='settings'&&u.rideKick.t===pausedAt&&!u.nextKick")
    key('h')
    wait("document.pointerLockElement===scene")
    p.mouse.click(width//2,height//2,button='right')
    check("u.nextKick===1")
    step(.675)
    check("u.rideKick.side===1&&opposite.impact?.skill==='rideRight'&&u.streak===2")
    shot('right')
    step(2.6)
    check("!u.rideKick&&!u.nextKick&&!leftOrRight.impact&&!opposite.impact&&skillHUD.hidden")
    print('PASS bicycle mouse L/R, Q/E hints, pause, buffering, individual recovery',flush=True)
    key('v');key('q');step(.31)
    check("g.fp&&!a.head.visible&&u.rideKick.side===-1")
    key('v');key('e');key('f')
    check("!v&&!u.rideKick&&!u.nextKick&&!u.streak")
    key('q');check("g.panel==='wheel'");key('q')
    key('g');key('f')
    check("v.type==='scooter'")
    key('e');key('q');key('p')
    check("g.inPhoto&&!u.rideKick&&!u.nextKick")
    key('Escape');wait('!dev.game.inPhoto&&dev.game.active')
    key('e');key('c')
    check("g.flying&&!u.rideKick")
    key('c')
    check("v.type==='scooter'")
    key('q');key('r')
    check("!v&&!u.rideKick&&!u.nextKick&&!u.streak")
    print('PASS first person, dismount, Q wheel, change vehicles, photo, flight and reset',flush=True)
    # Stage a delivery target beside a mounted player. E still kicks, Enter
    # completes the job without requiring a second player action.
    key('n');key('f')
    js("g.startJob(0);Object.assign(g.guide,{x:v.x,z:v.z});advance(.08)")
    check("!!g.job&&g.context()?.key==='Enter'&&document.querySelector('#keys').textContent.includes('交付')")
    key('e');step(.194)
    check("!!g.job&&u.rideKick?.side===1&&v.type==='bicycle'")
    key('Enter')
    check("!g.job&&g.jobDone(0)&&g.panel==='dialog'")
    key('Escape');key('f')
    check('!v&&!u.rideKick')
    print('PASS E right kick and Enter delivery coexist',flush=True)
    for i in range(8 if args.all else 1):
        if i:p.evaluate('i=>dev.game.visit(i)',i)
        name=js('return g.plan.name')
        for mode,k in [('bicycle','n'),('scooter','g')]:
            key('r')
            key(k)
            check("g.world.called?.v.type==='"+mode+"'")
            key('f');step(.078)
            check("v.type==='"+mode+"'&&u.canKick&&g.world.cars.filter(v=>v.type==='bicycle').length===1")
            key('q');key('e')
            step(.29);check('u.rideKick.side===-1&&u.nextKick===1&&!u.current')
            step(.69);check('u.rideKick.side===1&&!u.nextKick&&!u.current')
            step(.44)
            p.keyboard.down('w')
            p.keyboard.down('d')
            key('q');step(.26)
            check("v.steer>.35&&u.rideKick.side===-1&&g.keys.has('KeyW')&&q.ride===u.rideKick.vehicle")
            p.keyboard.up('d');p.keyboard.up('w')
            p.keyboard.down('Space');step(.41);p.keyboard.up('Space')
            check("v.speed===0")
            key('f');check('!v&&!u.rideKick&&!u.streak')
        print('PASS',i,name,'both vehicles, steering, braking, Q/E',flush=True)
    assert not errors,errors[:3]
    b.close()

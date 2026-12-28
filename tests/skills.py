"""End-to-end movement, mesh contact, input and recovery, offline on a local page."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, json, math
root=Path(__file__).resolve().parents[1]
out=root/'.qa'
out.mkdir(exist_ok=True)
arg=argparse.ArgumentParser()
arg.add_argument('--channel',default='chrome')
arg.add_argument('--html',type=Path,default=root/'index.html')
arg.add_argument('--size',default='1366x768')
arg.add_argument('--all',action='store_true')
opt=arg.parse_args()
width,height=map(int,opt.size.split('x'))
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    page=b.new_page(offline=True,viewport={'width':width,'height':height})
    page.on('pageerror',lambda e:errors.append(e.stack[:560]))
    page.on('console',lambda m:errors.append(m.text[:580]) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url[:90]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    page.goto(opt.html.resolve().as_uri()+'?qa&campus=0')
    wait=page.wait_for_function
    wait('window.framesDrawn>6',timeout=75000)
    key=page.keyboard.press
    page.set_default_timeout(15000)
    def js(s):
        return page.evaluate('()=>{const {game:g,stage:s,ui}=dev,{skills:u,cam:c,player:p,hero:a,life:l}=g;'+s+'}')
    def shot(name):
        page.screenshot(path=str(out/('skills_'+opt.channel+'_'+name+'.jpg')),quality=94)
    def check(expr):
        if not js('return !!('+expr+')'):
            raise AssertionError([expr,js('return [g.panel,u.current?.m.id,u.queue,u.feedback?.streak,p.x,p.z,g.room?.title,g.inPhoto,g.selfie,g.life.current?.kind,!!document.fullscreenElement,!!document.pointerLockElement,window.logKeys?.slice(-12)]'),errors[:4]])
    def step(t):
        js('advance('+str(t)+')')
    js("""dev.freeze=true
        window.advance=(t,dt=1/60)=>{
           for(let e=0;e<t-.000001;e+=dt)g.update(Math.min(dt,t-e))
           g.draw(.016);ui.tick()
        }
        window.setup=(d=1.065)=>{
           const host=window.target=g.world.people.hosts[0]
           Object.assign(host,{...host.home,grace:0,impact:null,route:null,reaction:null,parking:null})
           g.teleport({x:host.x,z:host.z+d,yaw:0})
           advance(.02)
        }
        setup()
    """)
    key('k')
    check("g.panel==='skills'&&!menuPointer.hidden&&document.querySelectorAll('.skillChoice').length===9")
    check("[...document.querySelectorAll('.skillChoice,.skillBook footer button')].every(b=>{const r=b.getBoundingClientRect();return r.x>0&&r.y>0&&r.bottom<=innerHeight&&r.right<=innerWidth})")
    key('ArrowRight');key('ArrowRight')
    check("ui.skill===3")
    page.mouse.move(27,40);page.wait_for_timeout(220)
    shot('menu')
    key('Enter')
    check("g.active&&u.current?.m.key===3&&menuPointer.hidden")
    step(.49)
    check("u.current.hit.has(target)&&target.impact.skill==='spin'&&!skillHUD.hidden")
    shot('spin')
    key('h')
    prev=js('return [u.current.t,g.t]')
    key('2');step(.25)
    assert js('return [u.current.t,g.t]')==prev
    check("!menuPointer.hidden&&!u.queue.length&&g.panel==='settings'")
    key('h')
    step(3.25)
    check('!u.current&&!target.impact&&!u.fx.mesh.visible')
    key('q');key('k')
    check("g.panel==='skills'")
    page.locator('[data-do="chain:113"]').click()
    check("u.current?.m.key===1&&u.queue.join('')==='13'")
    js("setup(1.12)")
    for k in '113':key(k)
    step(.186)
    check("u.current.side===1&&target.impact.skill==='punch'&&u.streak===1")
    shot('jab')
    step(.367)
    check("u.current.side===-1&&target.impact.skill==='punch'&&u.streak===2")
    step(.716)
    check("u.current.m.key===3&&u.streak===3")
    shot('combo')
    step(4.92)
    check("!target.impact&&g.context()?.type==='talk'")
    # Leave the NPC's usual spot clear so ordinary personal space no longer interferes.
    js("g.teleport({x:target.home.x,z:target.home.z+3.43,yaw:0})")
    step(2.24)
    check("!target.impact&&g.context()?.type==='talk'&&Math.hypot(target.x-target.home.x,target.z-target.home.z)<.25")
    print('PASS K, Q, settings freeze, 1-1-3, recovery, host conversation',flush=True)
    for i,(d,t) in enumerate([(1.095,.171),(1.31,.255),(1.28,.49),(1.928,.392),(.93,.258),(.867,.177),(1.24,.507),(1.27,.361),(4.95,.384)],1):
        js('setup('+str(d)+')')
        key(str(i));step(t)
        check('u.current?.m.key==='+str(i))
        if i in [4,8]:check('a.root.position.y>p.y+.23')
        shot(str(i))
        step(.234)
        if i==9:
            check('!u.streak&&!target.impact&&target.z+3.23>p.z')
        else:
            check('u.streak===1&&u.feedback.m.key==='+str(i))
        step(2.39)
        check('!u.current&&!u.queue.length&&!target.impact&&a.limbs.every(l=>l.wrist.relaxed.visible&&!l.wrist.fist.visible)')
    js('setup(2)')
    key('1');step(.675)
    check('!target.impact&&!u.streak')
    js('setup(1.1);c.yaw=Math.PI')
    key('2');step(.8)
    check('!u.streak&&!target.impact')
    js('setup(4);window.before={x:p.x,z:p.z}')
    page.keyboard.down('a');key('9');page.keyboard.up('a')
    step(.86)
    check("p.x<before.x-2.55&&Math.abs(p.z-before.z)<.025&&!u.streak")
    key('v');js('setup(1.125)')
    key('Numpad1');step(.162)
    check("g.fp&&!a.head.visible&&a.limbs[1].wrist.fist.visible&&target.impact.skill==='punch'")
    shot('first')
    step(1.12)
    key('v')
    print('PASS nine actions, misses, strafe roll, alternate keypad and first person',flush=True)
    js("""setup(1.244)
       window.logKeys=[]
       for(const k of ['keydown','pointerlockchange','fullscreenchange']){
          document.addEventListener(k,e=>logKeys.push([e.code||k,g.panel,g.inPhoto,!!document.pointerLockElement]),true)
       }""")
    if not js('return !!document.pointerLockElement'):
        page.wait_for_timeout(1600)
        page.mouse.click(width//2,height//2)
    wait('document.pointerLockElement===scene')
    check('!u.current')
    page.mouse.click(width//2,height//2,button='left')
    check('u.current.m.key===1')
    page.mouse.click(width//2,height//2,button='right')
    check('u.queue[0]===2')
    key('k')
    wait("!document.pointerLockElement&&!menuPointer.hidden&&dev.game.panel==='skills'")
    key('Escape')
    js('g.reset()')
    key('p');key('1');check('g.inPhoto&&!u.current')
    key('Escape');wait('!dev.game.inPhoto&&dev.game.active');key('q');check("g.panel==='wheel'");key('1')
    check("l.current?.kind==='wave'&&!u.current")
    key('Escape');key('c');key('1');check('g.flying&&!u.current')
    key('c');key('g');key('f');key('1');check('p.ride&&!u.current')
    key('f');key('4');step(.34);key('r')
    check('!u.current&&!u.queue.length&&!u.fx.mesh.visible&&p.grounded')
    key('j');key('2');key('Enter');key('e')
    check("g.room?.door.kind==='cafe'&&!u.current")
    key('3');step(.49)
    check('g.fp&&!a.head.visible&&u.current.m.key===3')
    shot('indoor')
    step(.66)
    js('l.tray={name:"测试",carry:true}')
    key('1');check('!u.current&&l.tray')
    js('l.tray=null')
    rooms=js("""for(const v of g.room.g.guests.filter(v=>v.seated)){
       for(let i=0;i<20;i++){
          const yaw=i*Math.PI/10,x=v.x-.92*Math.sin(yaw),z=v.z+.92*Math.cos(yaw)
          if(!g.space.free({x,z},.34)||g.space.probe({x,z,y:1.32},{x:v.x,z:v.z,y:1.32},.09,true)<1)continue
          Object.assign(p,{x,z,y:g.space.floor(x,z),yaw});c.yaw=yaw
          g.key('Digit1');advance(.198)
          if(v.impact){window.guest=v;return [v.x,v.z,v.impact.stage]}
          advance(.53)
       }
    }""")
    assert rooms and rooms[-1]=='stagger',rooms
    step(.65)
    check('!guest.impact&&guest.x===guest.a.root.position.x&&guest.z===guest.a.root.position.z')
    key('Backspace')
    print('PASS locked mouse, K releases pointer, gestures, camera, vehicle, reset, indoor practice and seated NPC',flush=True)
    if opt.all:
        for index in range(8):
            page.evaluate('async i=>{await dev.game.visit(i)}',index)
            r=js("""const n=g.plan.index,people=g.world.people.list
              const v=g.world.people.hosts[0]||people[0]
              let spot=null
              for(let i=0;i<24;i++){
                const yaw=i*Math.PI/12,x=v.x-1.17*Math.sin(yaw),z=v.z+1.17*Math.cos(yaw)
                if(!g.space.free({x,z},.36)||g.space.probe({x,z},v,.18,true)<1)continue
                spot={x,z,yaw};break
              }
              if(!spot)return [n,null]
              g.teleport(spot);g.key('Digit3');advance(.637)
              const ok=u.streak
              advance(2.6)
              return [n,ok,!!v.impact,g.plan.name]""")
            assert r[:3]==[index,1,False],r
            print('PASS',r,flush=True)
    assert not errors,errors[:6]
    b.close()

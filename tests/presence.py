"""Real scene, effects, in-room skeleton and pose projection. Runs only against file:// in a new offline profile."""
import argparse, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'.qa'
out.mkdir(exist_ok=True)
arg=argparse.ArgumentParser()
arg.add_argument('--html',type=Path,default=root/'index.html')
arg.add_argument('--channel',default='chrome')
arg.add_argument('--size',default='1366x768')
opt=arg.parse_args()
w,h=map(int,opt.size.split('x'))
errors=[]
results=[]
with sync_playwright() as pl:
    b=pl.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    page=b.new_page(offline=True,viewport={'width':w,'height':h})
    page.on('pageerror',lambda e:errors.append(e.stack[:600]))
    page.on('console',lambda m:errors.append(m.text[:640]) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url[:110]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
    key=page.keyboard.press
    wait=page.wait_for_function
    page.goto(opt.html.resolve().as_uri()+'?qa&campus=0')
    wait("window.framesDrawn>5",timeout=75000)
    page.set_default_timeout(12000)
    def run(s):
        return page.evaluate('()=>{const {game:g,ui,stage:s}=dev,{cam:c,hero:a,life:l,player:p}=g;'+s+'}')
    def check(label,expr):
        if not run("return !!("+expr+")"):
            raise AssertionError([label,run("return [g.panel,g.fp,a.root.visible,a.head.visible,c.pitch,g.room?.title,p.x,p.y,p.z]")])
        results.append(label)
    def shot(name):
        page.wait_for_timeout(210)
        page.screenshot(path=str(out/('pose_'+opt.channel+'_'+name+'.jpg')),quality=94)
    run("""window.visibleJoint=obj=>{
       const q=obj.getWorldPosition(s.camera.position.clone()).project(s.camera)
       return Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<=1
    }
    window.seeSelf=()=>g.fp&&g.hero.root.visible&&!g.hero.head.visible&&!g.hero.chest.neck.visible&&g.hero.shadowHead.visible
    window.stepFor=n=>{for(let i=0;i<n;i++)g.update(1/60);g.draw(1/60);ui.tick()}
    """)
    key('j');key('2');key('Enter');key('e')
    wait('dev.game.room?.door.kind==="cafe"&&seeSelf()')
    page.keyboard.down("ArrowDown")
    wait('dev.game.cam.pitch>1.45')
    page.keyboard.up("ArrowDown")
    check('standing feet and hands','a.limbs.every(q=>visibleJoint(q.foot)&&visibleJoint(q.wrist))')
    shot('feet')
    key('v')
    wait("dev.a.head.visible&&!dev.game.fp")
    check('third person restores head','a.head.visible&&a.chest.neck.visible&&!a.shadowHead.visible')
    key('v');wait('seeSelf()')
    key('z');wait('dev.game.life.low&&seeSelf()')
    run('c.pitch=1.42')
    page.wait_for_timeout(400)
    check('low camera follows knees','g.fp&&a.limbs.every(q=>visibleJoint(q.shin))&&s.camera.position.y-p.y<1.34')
    key('z')
    key('x')
    wait("dev.game.selfie&&dev.a.head.visible")
    check('portrait restores face','a.root.visible&&!a.shadowHead.visible')
    key('x')
    wait("!dev.game.selfie&&!dev.a.root.visible")
    check('scenery does not show body','g.inPhoto&&!a.root.visible')
    run('g.stopPhoto()')
    wait("seeSelf()")
    key('q');key('8')
    wait("dev.game.life.localTime>.3&&!!dev.a.items.book.visible")
    key('v');wait('seeSelf()')
    run('c.pitch=.73')
    page.wait_for_timeout(180)
    check('read in first person','visibleJoint(a.items.book)&&a.limbs.every(l=>visibleJoint(l.wrist))')
    shot('read')
    run("l.stop();l.tray={toGo:true,name:'茶'};c.pitch=.31")
    wait('seeSelf()&&dev.a.items.cup.visible')
    check('cup with body','visibleJoint(a.items.cup)')
    run("l.tray={carry:true,name:'餐'}")
    wait('dev.a.items.meal.visible')
    check('bowl with body','visibleJoint(a.items.meal)')
    run('l.tray=null;dev.freeze=true')
    matrix=run("""const bad=[]
        for(let look=0;look<6;look++){
           g.setLook(look)
           for(const vel of [[0,0],[0,-2.51],[0,2.45],[2.4,0],[-2.4,0]]){
             p.vx=vel[0];p.vz=vel[1];p.speed=Math.hypot(...vel)
             c.pitch=1.52;c.yaw=0
             for(let j=0;j<16;j++){
                p.phase=Math.PI*j/8
                g.syncPlayer(.016);g.updateCamera(.016)
                const a=g.hero
                if(!seeSelf()||!a.limbs.some(l=>visibleJoint(l.foot))||!a.limbs.every(l=>l.fore.quaternion.toArray().every(Number.isFinite)))bad.push([look,vel,j])
             }
           }
        }
        g.setLook(0);return bad""")
    assert not matrix,matrix[:5]
    print('PASS indoor hands, feet, six outfits, portrait, meal, drink and reading',flush=True)
    run("g.leaveRoom(false);g.reset();c.first=false")
    for who,mode,reverse in [('student','car',False),('runner','scooter',False),('host','car',True)]:
        result=run("""const who='%s',mode='%s',reverse=%s
           g.reset()
           // Reset the other vehicle between fixtures, just as a campus reload does.
           for(const car of g.world.cars)Object.assign(car,car.home)
           const people=g.world.people.list
           const target=people.find(l=>who==='host'?l.host===0:who==='runner'?l.runner:l.host==null&&!l.runner)
           const v=g.world.cars.find(o=>o.type===mode)
           const z=311,start=reverse?64.5:mode==='car'?51:53.8
           Object.assign(v,{x:start,z,yaw:Math.PI/2})
           g.space.setVehicles(g.world.cars)
           g.teleport(g.parkingSpot(v));g.vehicle()
           if(v!==p.ride||!g.space.free(v,mode==='car'?2.14:.99))throw Error('Unusable start')
           const initial=reverse?58:mode==='car'?59:60.4
           Object.assign(target,{x:initial,z:z-.25,grace:0,impact:null,yaw:-Math.PI*.5})
           if(target.home)target.home={x:initial,z:z-.25}
           target.reaction={yaw:target.yaw,kind:'wave',start:g.t-1.17}
           v.speed=reverse?-6:mode==='car'?10:8
           g.keys.add(reverse?'KeyS':'KeyW')
           if(mode==='scooter')c.first=true
           const phases=new Set()
           let startHit,top=0,angle=0,landing,stop,delta=0,blocks=0
           for(let i=0;i<350;i++){
              const old={x:target.x,z:target.z}
              g.update(1/60)
              const h=target.impact
              if(h){
                 if(!startHit){startHit=g.t;g.keys.clear();g.keys.add('Space')}
                 phases.add(h.stage)
                 if(h.y-h.floor>top)top=h.y-h.floor
                 angle=Math.max(angle,Math.abs(target.a.hips.rotation.x))
                 if(!g.space.free(target,.245))blocks++
                 if(h.stage==='air'&&i%%9===3){
                    const before=h.time;ui.open('settings');g.update(.07)
                    if(h.time!==before)throw Error('motion during pause')
                    ui.close()
                 }
                 if(h.stage==='ground')landing=target.x-initial
              }else if(startHit&&!stop){stop=g.t;g.keys.clear()}
              delta=Math.max(delta,Math.hypot(target.x-old.x,target.z-old.z))
           }
           let talk=null,back=null
           c.first=false
           g.offVehicle(true)
           if(who==='host'){
              for(let i=0;i<9*60;i++)g.update(1/60)
              g.guideHost(target.host,true)
              talk=[g.context()?.type,Math.hypot(target.x-initial,target.z-(z-.25)),g.space.free(target.home,.32),g.space.free(target,.276),target.energy]
              Object.assign(v,v.home);g.space.setVehicles(g.world.cars)
              g.teleport(g.plan.spawn)
              for(let i=0;i<3*60;i++)g.update(1/60)
              back=Math.hypot(target.x-initial,target.z-(z-.25))
           }
           return {who,mode,reverse,top,angle,phases:[...phases],delta,blocks,landing,talk,back,restored:!!stop&&!target.impact&&Math.abs(target.a.hips.rotation.x)<.001}
        """%(who,mode,'true' if reverse else 'false'))
        print(result,flush=True)
        assert result['restored'] and result['top']>.56 and result['angle']>1.19
        assert result['phases']==['air','bounce','ground'] and result['delta']<.45 and result['blocks']==0
        assert result['landing']*(-1 if reverse else 1)>1
        if who=='host':
            assert result['talk'][0]=='talk' and result['talk'][1]<1.5
            assert result['talk'][2:]==[False,True,0] and result['back']<.28
        results.append(result)
    run("c.first=false;g.teleport(g.plan.spawn);g.syncPlayer(0);g.updateCamera(.2)")
    check('head restored on foot','!g.fp&&a.head.visible&&!a.shadowHead.visible')
    assert not errors,errors
    b.close()
    (out/('presence_'+opt.channel+'.json')).write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    print('PASS full poses and contacts',opt.channel,flush=True)

"""Controls, nearby interactions and numbered teaching building access (file://)."""
import json, argparse, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
out = root / '.qa'
out.mkdir(exist_ok=True)
args = argparse.ArgumentParser()
args.add_argument('--html', type=Path, default=root / 'index.html')
args.add_argument('--channel', default='chrome')
args.add_argument('--quick', action='store_true')
args.add_argument('--size', default='1280x720')
opt = args.parse_args()
width, height = map(int, opt.size.split('x'))
summary={'channel':opt.channel,'network':[],'errors':[],'failures':[]}
def check(cond,label):
    if not cond:
        print('FAIL',label,flush=True)
        summary['failures'].append(label)

def run(pg):
    pg.on('pageerror',lambda e:summary['errors'].append(e.stack[:1000]))
    pg.on('console',lambda m:summary['errors'].append(m.text[:890]) if m.type=='error' else None)
    pg.on('request',lambda q:summary['network'].append(q.url[:160]) if q.url.startswith(('https:','http:','ws:','wss:')) else None)
    press=pg.keyboard.press
    wait=pg.wait_for_function
    pg.goto(opt.html.resolve().as_uri()+'?qa&campus=0')
    wait('window.framesDrawn>5',timeout=75000)
    pg.set_default_timeout(11000)
    def cmd(js):
        return pg.evaluate('()=>{const {game:g,ui,stage}=dev,{player:p,life,cam,hero}=g;'+js+'}')
    def val(js):return cmd('return '+js)
    def shot(name):
        if not opt.quick:
            pg.wait_for_timeout(240)
            pg.screenshot(path=str(out/('act_'+name+'.jpg')),quality=92)
    cmd("""window.helpers={
      goDoor(kind,side){
        if(g.room)g.leaveRoom(false)
        const d=dev.g.doors.find(q=>q.kind===kind&&(!side||q.side===side))
        if(!d)throw Error(kind+' door missing')
        g.teleport(d)
      },
      inRoom(v,dx=0,dz=0){
        const point=g.space.place({x:v.x+dx,z:v.z+dz},.34)
        Object.assign(p,{x:point.x,z:point.z,y:.061,vx:0,vz:0,speed:0})
        g.syncPlayer(0);g.updateCamera(.1)
      }
    }""")
    press('q')
    check(val("g.panel==='wheel'&&document.querySelectorAll('.moveOpt').length===8"),'eight moves')
    shot('dial')
    press('ArrowRight');press('Enter')
    check(val("life.current?.kind==='point'"),'arrow selection')
    for i,kind in enumerate('wave point clap cheer stretch jacks squat read'.split()):
        press('q');press(str(i+1))
        check(val("life.current?.kind==='"+kind+"'&&g.active"),'motion '+kind)
        wait('dev.game.life.localTime>.283')
        check(val("hero.root.visible&&hero.limbs.every(q=>q.arm.quaternion.toArray().every(Number.isFinite))"),'valid skeleton '+kind)
        if kind=='read':
            check(val('hero.items.book.visible&&hero.items.book.scale.x>.2'),'book attaches')
            shot('book')
    press('z')
    check(val('life.low'),'crouch')
    pg.keyboard.down('w');wait('dev.game.player.speed>.6')
    check(val('life.low&&p.speed<1.45'),'crouch walk')
    pg.keyboard.up('w')
    press('z')
    check(val('!life.low'),'normal walk')
    cmd('g.teleport(g.plan.stops[0])')
    press('x')
    check(val('g.selfie&&g.inPhoto&&hero.root.visible'),'portrait')
    press('d')
    check(val('life.composition===0'),'portrait composition')
    press('q')
    press('4')
    check(val("g.selfie&&life.poseForPhoto==='cheer'"),'pose in portrait')
    shot('cheer')
    press('x')
    check(val('g.inPhoto&&!g.selfie'),'portrait toggle')
    press('x')
    press('Space')
    wait("dev.game.panel==='picture'")
    check(val("!g.inPhoto&&!g.selfie&&g.album.rows.length>0&&!!g.catalog.stamps[g.plan.stops[0].id]"),'local portrait stamp')
    press('Escape')
    # Verify a mutually facing interaction before the pedestrians move away.
    reply=cmd("""for(const l of g.world.people.list.filter(q=>q.route&&!q.runner)){
      for(const a of [0,1.57,3.14,-1.57]){
        const q={x:l.x+1.21*Math.sin(a),z:l.z-1.21*Math.cos(a)}
        if(!g.space.free(q,.44))continue
        g.teleport(q)
        const act=g.context()
        if(act?.type!=='greet'||act.partner!==l)continue
        g.key('KeyE')
        return [life.current.kind,l.reaction?.kind]
      }
    }return []""")
    check(reply==['bump','bump'],'nearby high-five')
    pg.wait_for_timeout(810)
    shot('highfive')
    walk=cmd("""life.cancel()
     const results=[]
     for(const k of new Set(dev.g.seats.map(s=>s.kind))){
       let ok=false
       for(const s of dev.g.seats.filter(a=>a.kind===k)){
         g.teleport({x:s.x+1.1*Math.sin(s.angle),z:s.z+1.1*Math.cos(s.angle)})
         if(g.context()?.type!=='sit')continue
         const prev={x:p.x,z:p.z}
         g.key('KeyE');g.syncPlayer(.05);g.updateCamera(.2)
         if(!life.seat||!hero.root.visible)continue
         g.key('KeyE')
         ok=!life.seat&&g.space.free(p,.31)&&Math.hypot(p.x-prev.x,p.z-prev.z)<.1
         if(ok)break
       }
       results.push([k,ok])
     }
     return results""")
    check(len(walk)>=2 and all(q[1] for q in walk),'stand up from all seat types')
    summary['seats']=walk
    print('motion and portrait',walk,flush=True)
    # The gallery above the temporary lockers is a second walkable surface.
    status=cmd("""const t=g.plan.terraces.find(v=>v.kind==='gym'),c=Math.cos(t.angle),s=Math.sin(t.angle)
       window.gymWalk=(u,v,az,seconds,elevation=.061)=>{
         const q={x:t.x+u*c+v*s,z:t.z+v*c-u*s,yaw:az-t.angle,y:elevation}
         g.teleport(q)
         g.keys.add('KeyW')
         let lo=p.y,hi=lo,drop=0
         for(let i=0;i<Math.floor(seconds*60);i++){
            const h=p.y
            g.movement(1/60)
            g.syncPlayer(1/60)
            g.updateCamera(1/60)
            hi=Math.max(hi,p.y)
            lo=Math.min(lo,p.y)
            drop=Math.max(drop,Math.abs(p.y-h))
         }
         g.keys.clear()
         const u1=(p.x-t.x)*c-(p.z-t.z)*s,v1=(p.z-t.z)*c+(p.x-t.x)*s
         return {u:u1,v:v1,lo,hi,y:p.y,drop}
       }
       const a=gymWalk(1,t.outer+.93,0,5.47)
       g.remember()
       const save=g.catalog.positions[g.plan.id]
       g.teleport(g.plan.spawn)
       g.teleport(save)
       const high=p.y
       const b=gymWalk(1,2.36,Math.PI,6,5.5)
       const under=gymWalk(-14.56,8.596,Math.PI/2,9.26)
       const middle=gymWalk(-3.3,12.003,0,0)
       g.key('Space')
       let max=p.y
       for(let i=0;i<68;i++){g.movement(1/60);max=Math.max(max,p.y)}
       return {a,high,b,under,middle,max,final:p.y}""")
    summary['stadium']=status
    check(status['a']['y']>5.085 and status['high']>5.085,'reach and resume at upper platform')
    check(status['b']['y']<.08 and status['b']['drop']<.08,'descend stadium steps')
    check(status['under']['hi']<.08 and status['under']['u']>13.12,'walk under stairs')
    check(.115<status['max']<.594 and status['final']<.075,'ceiling limits jump')
    print('gym',status,flush=True)
    cmd('g.teleport(g.plan.locker)')
    check(val("g.context()?.type==='locker'"),'storage prompt')
    press('e')
    wait('dev.game.life.localTime>.75')
    shot('store')
    check(val("life.current?.kind==='locker'&&g.world.g.cloakroom.stored"),'storage animation')
    wait('dev.game.life.current===null')
    check(val("!hero.backpack.visible"),'pack hidden')
    cmd('g.teleport(g.plan.spawn)')
    check(val('!hero.backpack.visible'),'storage persists while walking')
    cmd('g.teleport(g.plan.locker)')
    press('e')
    wait('dev.game.life.current===null')
    check(val('hero.backpack.visible&&!g.world.g.cloakroom.stored'),'pack recovered')
    # Two independent entrances on the south canteen. Exercise the narrow
    # passage with normal movement, at the SW door and on the upper landing.
    summary['mealPath']=cmd("""const t=g.plan.terraces.find(r=>r.kind==='meal'),s=Math.sin(t.angle),c=Math.cos(t.angle)
       window.mealWalk=(u,v,az,n)=>{
          g.teleport({x:t.x+(u-11.41)*c+v*s,z:t.z+v*c-(u-11.41)*s,yaw:az-t.angle})
          g.keys.add('KeyW')
          let duck=false,maxStep=0
          for(let i=0;i<n;i++){
            const h=p.y
            g.movement(1/60)
            g.syncPlayer(1/60)
            g.updateCamera(1/60)
            duck||=p.duck
            maxStep=Math.max(maxStep,Math.abs(p.y-h))
          }
          g.keys.clear()
          return {x:(p.x-t.x)*c-(p.z-t.z)*s+11.41,z:(p.z-t.z)*c+(p.x-t.x)*s,y:p.y,duck,maxStep}
       }
       const a=mealWalk(5.398,3.11,0,31)
       const b=mealWalk(4.04,2.064,Math.PI/2,192)
       const line=g.world.routes.route(p,g.plan.spawn)
       return {a,b,path:line.length,target:g.context()?.door?.route}""")
    print('South canteen',summary['mealPath'],flush=True)
    check(summary['mealPath']['a']['duck'],'overhead guard')
    check(summary['mealPath']['b']['y']>3 and summary['mealPath']['b']['maxStep']<.053,'climb SW stairs')
    check(summary['mealPath']['path']>1 and summary['mealPath'].get('target')=='upper','stairs to outdoor route')
    shot('upper')
    press('e')
    check(val("g.room?.door.route==='upper'"),'upper canteen door')
    press('Backspace')
    check(val('!g.room&&p.y>3.05'),'return to canteen landing')
    descent=cmd("""const result=mealWalk(14.19,1.811,-Math.PI/2,191)
       g.cam.yaw=Math.PI-g.plan.terraces.find(r=>r.kind==='meal').angle
       g.keys.add('KeyW')
       for(let i=0;i<85;i++)g.movement(1/60)
       g.keys.clear()
       return {...result,clear:!p.duck&&p.z>282.6&&g.space.free(p,.34)}""")
    print('SW descent',descent,flush=True)
    check(descent['duck'] and descent['clear'] and descent['x']<6.22 and descent['y']<.08 and descent['maxStep']<.061,'descend SW steps')
    cmd("g.teleport(g.world.g.doors.find(q=>q.caption==='南院食堂 · 西南门'))")
    press('e')
    check(val("g.room?.door.caption==='南院食堂 · 西南门'"),'lower canteen door')
    press('Backspace')
    # Reach the raised east entrance on foot. Test keyboard, mouse, optional
    # local-album images, the fallback postcard and graceful cancellation.
    approach=cmd("""const t=g.plan.terraces.find(r=>r.kind==='science')
       g.teleport({x:t.x+Math.sin(t.angle)*(t.d+1),z:t.z+Math.cos(t.angle)*(t.d+1),yaw:-t.angle})
       g.keys.add('KeyW')
       for(let i=0;i<102;i++)g.movement(1/60)
       g.keys.clear()
       g.syncPlayer(.05);g.updateCamera(.05)
       return {y:p.y,kind:g.context()?.door?.kind}""")
    print('Science',approach,flush=True)
    check(approach['y']>1.71 and approach.get('kind')=='reading','climb science stairs')
    press('e')
    check(val("g.room?.title==='知行书屋'"),'reading room door')
    if val("g.room?.title==='知行书屋'"):
        shot('reading')
        cmd("helpers.inRoom(g.room.g.stations.find(j=>j.kind==='chain'),0,-.21)")
        press('e')
        check(val("g.panel==='study'&&ui.play?.type==='chain'&&document.querySelectorAll('.idiomDeck button').length===8"),'word table')
        shot('word')
        if val("ui.play?.type==='chain'"):
            bad=val("ui.play.words.findIndex(w=>w[0]!==ui.play.line.at(-1).at(-1))")
            press(str(bad+1))
            check(val("ui.play.misses===1&&ui.play.line.length===1"),'bad word')
            for turn in range(6):
                good=val("ui.play.words.findIndex((w,i)=>!ui.play.used.includes(i)&&w[0]===ui.play.line.at(-1).at(-1))")
                press(str(good+1))
            check(val("ui.play.over&&g.catalog.records['bsh:chain']===6"),'chain finished')
            press('r')
            check(val("!ui.play.over&&ui.play.line[0]==='开卷有益'"),'chain reset')
        press('Escape')
        cmd("helpers.inRoom(g.room.g.stations.find(j=>j.kind==='tiles'),0,-.21)")
        press('e')
        check(val("g.panel==='study'&&ui.play?.type==='tiles'"),'puzzle table')
        if val("ui.play?.type==='tiles'"):
            wait("document.querySelector('.tileOriginal img')?.naturalHeight>0")
            if val("g.album.rows.length>0"):
                check(val("ui.play.source===8&&document.querySelector('.tileOriginal img').src.startsWith('blob:')"),'local album')
                press('a')
            else:press('a')
            press('d')
            cmd("ui.study('tiles')")
            if val("ui.play.source>0"):
                cmd("ui.handle('study:next')")
            for _ in range(20):
                if val('ui.play.source===0'):break
                press('d')
            check(val('ui.play.source===0'),'choose main campus')
            wait("document.querySelector('.tileOriginal img')?.naturalHeight>0")
            shot('tiles')
            press('h')
            check(val("ui.play.preview&&ui.play.steps===0"),'original view')
            press('h')
            press('Space');press('ArrowRight');press('Space')
            check(val("ui.play.steps===1"),'keyboard swap')
            press('r')
            for _ in range(12):
                pair=val("(()=>{const t=ui.play.tiles,i=t.findIndex((k,j)=>k!==j);return i<0?[]:[i,t.indexOf(i)]})()")
                if not pair:break
                for n in pair:pg.locator('[data-do="study:p'+str(n)+'"]').click()
            check(val("ui.play.over&&ui.play.steps===ui.play.least&&g.catalog.records['bsh:tiles']===1"),'solve puzzle exactly')
            shot('solved')
        press('Escape');press('Backspace')
        check(val('!g.room&&p.y>1.71'),'return to science landing')
    # Exercise all approaches with the gameplay integrator and line-of-sight,
    # including the independent floor below the front steps.
    plaza=cmd("""const t=g.plan.terraces.find(t=>t.kind==='portico'),cs=Math.cos(t.angle),sn=Math.sin(t.angle)
      const world=(x,z,yaw)=>({x:t.x+x*cs+z*sn,z:t.z+z*cs-x*sn,yaw:yaw-t.angle})
      window.steps=(u,v,a,seconds)=>{
        const point=world(u,v,a)
        g.teleport(point)
        const series=[p.y]
        g.keys.add('KeyW')
        for(let i=0;i<Math.floor(seconds*60);i++){
          g.movement(1/60);g.syncPlayer(1/60);g.updateCamera(1/60)
          series.push(p.y)
        }
        g.keys.clear()
        const motion=series.slice(1).map((v,i)=>Math.abs(v-series[i]))
        const x=(p.x-t.x)*cs-(p.z-t.z)*sn,z=(p.z-t.z)*cs+(p.x-t.x)*sn
        return {x,z,y:p.y,jump:Math.max(...motion),action:g.context()?.door?.name,cam:stage.camera.position.y,clearance:stage.camera.position.y-g.space.floor(stage.camera.position.x,stage.camera.position.z)}
      }
      const q=[steps(24.9,18.5,0,4.88),steps(-24.9,18.5,0,4.88),
        steps(0,18.77,0,5.38),steps(-22.68,9.14,Math.PI/2,2.67),
        steps(22.68,9.14,-Math.PI/2,2.67),steps(-22.68,9.14,Math.PI/2,2.67)]
      return q""")
    summary['terrace']=plaza
    check(all(u['jump']<.052 for u in plaza),'continuous ramp and steps')
    check(all(u['y']>1.5 for u in plaza[:3]) and plaza[2].get('action')=='人文馆','library entry level')
    check(all(u['y']<-2.33 and u['cam']<.5 and u['clearance']>.2 for u in plaza[3:]) and plaza[3].get('action')=='下沉广场餐厅','lower court and door')
    print('terrace',[(round(t['y'],2),t.get('action')) for t in plaza],flush=True)
    cmd("""cam.pitch=-.31
    for(let k=0;k<36;k++)g.updateCamera(1/60)""")
    check(val('stage.camera.position.y-g.space.floor(stage.camera.position.x,stage.camera.position.z)>.125'),'wall clearance below datum')
    cmd("cam.pitch=.116")
    shot('well')
    press('e')
    check(val("g.room?.door.name==='下沉广场餐厅'"),'lower dining room accessible')
    press('Backspace')
    check(val('!g.room&&p.y<-2.33'),'exit back to landing')
    cmd('steps(0,18.77,0,5.38)')
    press('e')
    check(val("g.room?.door.kind==='library'"),'upper library accessible')
    press('Backspace')
    check(val('!g.room&&p.y>1.5'),'exit back to platform')
    for side in ['south','north','east']:
        cmd("helpers.goDoor('class','"+side+"')")
        press('e')
        print('gate',side,val("[g.room?.door.side,g.room?.floor,g.space.free(p,.33),p.x,p.z,g.context()?.type,g.life.seat?.target?.kind]"),flush=True)
        check(val("g.room?.door.side==='"+side+"'&&g.room?.floor===1&&g.space.free(p,.33)"),'7A '+side)
        press('Backspace')
    cmd("helpers.goDoor('class','south')")
    press('e')
    shot('firstfloor')
    data=[]
    for floor in range(1,6):
        if floor>1:
            cmd("""let s=g.room.g.stations.find(v=>v.key==='m')
            helpers.inRoom(s,0,1.047)""")
            press('e')
            check(val("g.panel==='lesson'&&!!document.querySelector('.levelList')"),'stairs '+str(floor))
            if floor==2:shot('stair')
            press(str(floor))
        check(val('g.room.floor==='+str(floor)),'floor change '+str(floor))
        room=cmd("""const w=g.room,vis=true,seen=new Set(),err=[]
          const all=w.g.stations.filter(u=>u.kind==='classroom')
          for(const s of all){
            const x=Math.sin(s.angle),z=Math.cos(s.angle)
            let q={x:s.x+x*1.17,z:s.z+z*1.17}
            if(!w.space.free(q,.335))err.push('blocked '+s.number)
            helpers.inRoom(q)
            if(g.context()?.station!==s)err.push('action '+s.number)
            if(seen.has(s.number))err.push('duplicate '+s.number)
            seen.add(s.number)
          }
          return {numbers:[...seen],err}""")
        check(not room['err'],'confirm doors '+repr(room['err']))
        data.append(room['numbers'])
        print('7A floor',floor,room,flush=True)
        cmd("""let s=g.room.g.stations.find(v=>v.kind==='classroom')
          helpers.inRoom(s,Math.sin(s.angle),Math.cos(s.angle))""")
        press('e')
        check(val('g.room.parent?.level==='+str(floor)),'enter classroom')
        if floor==2:
            cmd('helpers.inRoom(g.room.g.stations[0],0,.483)')
            press('e')
            for i in range(3):
                press(str(val('ui.test.deck[ui.test.at][2]')+1))
                press('e')
            check(val('ui.test?.score===3&&ui.test.at===3'),'quiz 3 questions')
            shot('quiz')
            press('Enter')
        press('Backspace')
        check(val('g.room.floor==='+str(floor)),'return to corridor')
    check(list(map(len,data))==[6,14,13,15,15],'all 63 numbered rooms')
    summary['classes']=data
    press('Backspace')
    cmd("helpers.goDoor('library')");press('e')
    cmd("helpers.inRoom(g.room.g.stations[0],0,.74)")
    press('e')
    check(val("g.panel==='lesson'&&!!document.querySelector('.reader')"),'bookshelf')
    press('ArrowRight');press('e')
    check(val("life.current?.kind==='read'&&g.room.door.kind==='library'"),'borrow book')
    cmd("life.cancel();helpers.inRoom(g.room.g.seats[3],0,.68)");press('e')
    wait('dev.game.life.localTime>.4')
    check(val("life.current?.kind==='read'&&life.seat&&hero.root.visible"),'read at desk')
    shot('desk')
    press('e')
    press('Backspace')
    for kind,motion in [('canteen','meal'),('cafe','drink')]:
        if kind=='cafe':pg.evaluate('()=>dev.game.visit(7)')
        cmd("helpers.goDoor('"+kind+"')")
        press('e')
        cmd("helpers.inRoom(g.room.g.stations[1],0,.54)")
        press('e')
        check(val("life.tray?.kind==='"+motion+"'"),'place order '+kind)
        cmd("helpers.inRoom(g.room.g.seats[3],0,.69)")
        press('e')
        wait('dev.game.life.localTime>1.4')
        check(val("life.current?.kind==='"+motion+"'&&hero.root.visible&&life.seat"),'sit and eat '+kind)
        shot(kind)
        press('w')
        if val('!!life.seat'):press('Space')
        check(val('!life.seat&&g.space.free(p,.324)'),'return after eating')
        press('Backspace')
        check(val('!g.room&&!life.third&&!life.tray'),'leave '+kind)
    check(val("!g.busy&&g.active&&!g.inPhoto"),'back to main game')
    check(not summary['network'],'no remote calls')

with sync_playwright() as pl:
    browser=pl.chromium.launch(channel=opt.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11'])
    pg=browser.new_page(viewport={'width':width,'height':height},offline=True)
    try:run(pg)
    finally:
        browser.close()
        (out/('activities_'+opt.channel+'.json')).write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
        print('errors',summary['errors'][:2],'failures',summary['failures'],flush=True)
assert not summary['failures'] and not summary['errors']


"""Headless rendering, active switching and instance-count diagnostics on a local GPU.
No metrics are sent anywhere. The report goes only to .qa/ under the workspace."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, time, argparse
ROOT=Path(__file__).resolve().parents[1]
(ROOT/'.qa').mkdir(exist_ok=True)
arg=argparse.ArgumentParser()
arg.add_argument('--channel',default='chrome')
arg.add_argument('--html',type=Path,default=ROOT/'index.html')
arg.add_argument('--rounds',type=int,default=2)
arg.add_argument('--size',default='1440x900')
arg.add_argument('--output',default='benchmark')
arg.add_argument('--scale',type=float,default=1)
arg.add_argument('--modes',default='3210')
arg.add_argument('--motion',action='store_true')
arg.add_argument('--skills',action='store_true')
arg.add_argument('--seconds',type=float,default=2.3)
args=arg.parse_args()
w,h=map(int,args.size.split('x'))
res={'viewport':[w,h],'scale':args.scale,'channel':args.channel,'frames':[],'trips':[],'errors':[]}
output=ROOT/'.qa'/(args.output+'.json')
with sync_playwright() as pl:
    b=pl.chromium.launch(channel=args.channel,headless=True,args=['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling'])
    p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=args.scale,offline=True)
    p.on('pageerror',lambda error:res['errors'].append(str(error.stack)))
    p.on('console',lambda msg:res['errors'].append(msg.text[:800]) if msg.type=='error' else None)
    start=time.perf_counter()
    p.goto(args.html.resolve().as_uri()+'?qa',wait_until='domcontentloaded')
    p.wait_for_function('window.framesDrawn>10',timeout=60000)
    res['start']=round(time.perf_counter()-start,2)
    res['gpu']=p.evaluate("""()=>{const gl=dev.stage.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''}""")
    print('boot',res['start'],res['gpu'],flush=True)
    cdp=p.context.new_cdp_session(p)
    def heap():
        cdp.send('HeapProfiler.collectGarbage')
        h=cdp.send('Runtime.getHeapUsage')
        return {k:round(v/1048576,2) for k,v in h.items()}
    try:
        for level in map(int,args.modes):
            p.evaluate('q=>{const g=dev.game;g.settings.quality=q===3?2:q;g.settings.autoQuality=q===3;g.stage.setQuality(q);g.reset()}',level)
            for walk in [False,True,'lawn']+(['pan','driving','cabin','indoor'] if args.motion else [])+(['skills'] if args.skills else []):
                if walk=='lawn':
                    p.evaluate('()=>{dev.game.teleport({x:89.9,z:353.19,yaw:1.578});dev.game.keys.add("KeyW");dev.game.keys.add("ShiftLeft")}')
                elif walk=='pan':
                    p.evaluate('()=>{dev.game.reset();dev.game.keys.add("ArrowRight")}')
                elif walk in ['driving','cabin']:
                    p.evaluate("""cabin=>{
                       const g=dev.game
                       if(g.player.ride)g.offVehicle(true)
                       const v=g.world.cars[2]
                       Object.assign(v,v.home);g.space.setVehicles(g.world.cars)
                       g.teleport(g.parkingSpot(v));g.vehicle()
                       if(g.player.ride!==v)throw Error('wrong car')
                       g.cam.first=cabin
                       g.keys.add('KeyW')
                    }""",walk=='cabin')
                elif walk=='indoor':
                    p.evaluate("""()=>{
                        const g=dev.game;g.reset();g.cam.first=false
                        g.goRoom(dev.g.doors.find(d=>d.kind==='cafe'));g.keys.add('ArrowRight')
                    }""")
                elif walk=='skills':
                    p.evaluate("""()=>{
                      const g=dev.game;g.reset();g.cam.first=false
                      const l=g.world.people.hosts[0]
                      g.teleport({x:l.x,z:l.z+1.11,yaw:0})
                      g.key('Digit1');g.key('Digit1');g.key('Digit3')
                    }""")
                elif walk:
                    p.evaluate('()=>{dev.game.teleport({...dev.p.stops[6],yaw:Math.PI});dev.game.keys.add("KeyW");dev.game.keys.add("ShiftLeft")}')
                p.wait_for_timeout(800)
                result=p.evaluate("""async({level,walk,ms})=>{
                    const g=dev.game,r=dev.stage.renderer
                    const next=()=>new Promise(requestAnimationFrame)
                    const times=[],start={x:g.player.x,z:g.player.z}
                    const t0=await next()
                    let t=t0,draws=0,calls=0,tris=0,keys=0
                    while(t-t0<ms){
                       if(walk==='skills'&&g.skills.queue.length<2)g.key('Digit'+'21754683'[keys++%8])
                       const now=await next()
                       times.push(now-t)
                       t=now;draws++
                       calls+=r.info.render.calls;tris+=r.info.render.triangles
                    }
                    times.sort((a,b)=>a-b)
                    g.resetKeys()
                    return {level,actual:dev.stage.level,walk,metres:+Math.hypot(start.x-g.player.x,start.z-g.player.z).toFixed(1),fps:+(draws*1000/(t-t0)).toFixed(1),p95:+times[Math.floor(times.length*.95)].toFixed(1),over40:times.filter(v=>v>40).length,calls:Math.round(calls/draws),triangles:Math.round(tris/draws),size:[r.domElement.width,r.domElement.height]}
                }""",{'level':level,'walk':walk,'ms':1000*args.seconds})
                res['frames'].append(result)
                print(result,flush=True)
        p.evaluate('()=>{dev.game.stage.setQuality(2);dev.game.reset()}')
        p.wait_for_timeout(370)
        res['heap_before']=heap()
        for i in range(args.rounds):
            for j in [1,2,3,4,5,6,7,0]:
                t=time.perf_counter()
                p.evaluate('j=>dev.game.visit(j)',j)
                p.wait_for_function('()=>dev.p.index==='+str(j)+'&&!dev.game.busy',timeout=45000)
                secs=round(time.perf_counter()-t,2)
                p.wait_for_timeout(325)
                assert p.evaluate('dev.game.active')
                info=p.evaluate('()=>({...dev.stage.renderer.info.memory,programs:dev.stage.renderer.info.programs.length,scene:dev.stage.scene.children.length})')
                trip={'index':j,'time':secs,**info}
                if not j:trip['heap']=heap()
                print('visit',i,trip,flush=True)
                res['trips'].append(trip)
                output.write_text(json.dumps(res,indent=2),encoding='utf-8')
    finally:
        output.write_text(json.dumps(res,indent=2),encoding='utf-8')
        b.close()
assert not res['errors'],res['errors'][:2]


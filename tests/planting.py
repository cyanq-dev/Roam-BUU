"""Drive a real car into a new mapped tree. Test desktop and phone inputs.
Use the isolated game world in ?qa, not a player's saved game.
"""
import argparse, json, subprocess
from pathlib import Path
from duo import ROOT, ARGS, sync_playwright
from drive import PROBES

POSITION="""()=>{
 const g=dev.game,w=g.world,plots=w.crashes.plots
 const b=w.space.blocks.find(v=>v.broken&&v.tag==='tree'),at=w.p.planted[b.treeIndex]
 const side=Math.atan2(at.x-g.player.x,g.player.z-at.z)
 for(const radius of [2.05,2.52,1.6])for(let i=0;i<24;i++){
    const yaw=side+Math.PI*(i%2?1:-1)*Math.floor((i+1)/2)/12
    const pos={x:at.x-Math.sin(yaw)*radius,z:at.z+Math.cos(yaw)*radius,yaw}
    if(!g.space.free(pos,.43)||g.space.probe({...pos,y:1.1},{...at,y:1},.07)<.97)continue
    g.teleport(pos);g.player.grounded=true
    if(!plots.clear(g,b,at)||g.context()?.type!=='plant')continue
    g.cam.first=false;g.cam.dist=3.35;g.cam.pull=3.35;g.cam.yaw=yaw;g.cam.pitch=.311
    g.syncPlayer(0);g.updateCamera(.12);g.ui.tick();g.duo?.sendPose(true)
    dev.stump=b
    return [b.treeIndex,b.x,b.z]
 }
 return null
}"""

def run(root,mobile=False,folder=None):
    code=PROBES.replace("else if(b.tag==='tree')","else if(b.tag==='tree'&&p.planted[b.treeIndex]?.canopy)")
    code=code.replace("v.contact.tag!==b.tag","v.contact.block!==b||v.contact.tag!==b.tag")
    probe=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT))['tree']
    with sync_playwright() as pw:
        br=pw.chromium.launch(channel='chrome',args=ARGS)
        try:
            w,h=(390,844) if mobile else (1366,768)
            page=br.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile,offline=True,device_scale_factor=1)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)[:174]))
            page.on('request',lambda r:errors.append(r.url[:65]) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
            page.add_init_script("Object.defineProperty(document,'fullscreenEnabled',{value:false})")
            page.goto((root/'index.html').resolve().as_uri()+'?qa&campus=0',timeout=145000)
            page.wait_for_function("window.dev?.game?.active&&dev.game.frame>3",timeout=150000)
            def js(code,data=None):
                return page.evaluate('data=>{const {game:g,ui}=dev,w=g.world,p=g.player,c=w.crashes,z=c.plots,h=g.honors,b=dev.stump;'+code+'}',data)
            def tick(t=0):
                js("""for(let d=data;d>1e-9;d-=1/60)g.update(Math.min(d,1/60))
                    g.syncPlayer(0);g.updateCamera(.1);ui.tick();g.draw(.016)""",t)
            def shot(name):
                if folder:
                    page.screenshot(path=str(folder/(name+'.jpg')),type='jpeg',quality=95)
            def press():
                if mobile:page.locator('#touchPrompt [data-pad=KeyE]').tap(timeout=6500)
                else:page.keyboard.press('e')
                tick(.02)
            report=js("""dev.freeze=true
               const v=w.cars.find(o=>o.type==='car')
               dev.home={x:v.x,z:v.z,yaw:v.yaw}
               g.mount(v)
               Object.assign(v,data.start,{speed:29,steer:0,contact:null})
               g.keys.add('KeyW');g.t+=1
               for(let i=0;i<80;i++){g.t+=1/60;g.movement(1/60);if(v.contact?.impact>4)break}
               g.keys.clear()
               const q=v.contact,k=q.block
               g.syncPlayer(0);g.updateCamera(.15);ui.tick()
               return [k.tag,!!w.p.planted[k.treeIndex]?.canopy,!!k.broken,h.value('logger'),q.impact]""",probe)
            print('swept impact',report,flush=True)
            assert report[:4]==['tree',True,True,1] and report[4]>18
            tick(.84);shot('impact')
            tick(1.65)
            assert js("""const v=p.ride,hit=v.contact
                if(hit){v.lastImpact=null;c.hit(g,v,hit)}
                Object.assign(v,dev.home);g.offVehicle(true)
                return h.value('logger')===1&&z.stumps.size===1&&!!z.nearest(p)""")
            pt=page.evaluate(POSITION)
            assert pt,js("return [g.context()?.type,p.x,p.z]")
            print('stump position',pt,flush=True)
            tick(.05)
            shot('stump')
            press()
            assert js('return z.task?.step===0&&g.life.low')
            press()
            assert js("return z.task?.step===0&&!h.value('plant')")
            page.keyboard.press('Escape');tick()
            assert js("return !z.task&&!g.panel&&!h.value('plant')&&b.broken")
            press()
            for j in range(3):
                tick([.435,.65,.44][j])
                assert js('return document.getElementById("soil").classList.contains("on")')
                if j==2:
                    assert js("""const water=z.task.water,soil=document.getElementById('soil')
                       return !!water?.kit.visible&&water.kit.parent===w.moving&&
                           water.kit.children[0].position.distanceTo(g.hero.root.position)<1.6&&
                           soil.getBoundingClientRect().width>0""")
                    shot('plant')
                press()
                if j<2:assert js('return z.task?.step')==j+1
            tick(.38);shot('growth')
            tick(1.42)
            report=js("""return [b.broken,b.harm,h.value('logger'),h.value('plant'),!!z.task,z.stumps.size,z.growing.size,
                !!w.moving.getObjectByName('tree-stump'),g.space.free(w.p.planted[b.treeIndex],.2,false)]""")
            assert report==[False,0,1,1,False,0,0,False,False],report
            assert js("return !w.moving.getObjectByName('watering-kit')&&!w.moving.getObjectByName('fresh-shoot')")
            shot('restored')
            assert js("const a=JSON.parse(g.book.backup());return a.honors.counts.logger===1&&a.honors.counts.plant===1")
            # Replant while already crouching. Cancel on the last beat, then
            # change campus during a second attempt. No phantom UI or credit.
            assert js("""c.scenery(b,{normalX:0,normalZ:1,impact:26})
                for(let i=0;i<155;i++)c.update(g,1/60)
                g.life.start('squat')
                return g.life.low&&z.stumps.size===1""")
            def ready():
                assert js("""z.press(g,b);z.update(g,.47);z.press(g,b);z.update(g,.67);z.press(g,b)
                    z.update(g,.33);g.syncPlayer(0);ui.tick()
                    return z.task?.step===2&&!!w.moving.getObjectByName('watering-kit')""")
            ready()
            page.keyboard.press('Escape')
            tick(.03)
            assert js("""return g.life.low&&!z.task&&b.broken&&!w.moving.getObjectByName('watering-kit')
                &&!w.moving.getObjectByName('fresh-shoot')&&h.value('plant')===1""")
            ready()
            assert js("""g.teleport(g.plan.spawn);ui.tick()
                return !z.task&&!w.moving.getObjectByName('watering-kit')&&h.value('plant')===1""")
            page.evaluate("async()=>{dev.freeze=false;await dev.game.visit(1)}")
            assert js("""return g.plan.index===1&&!z.task&&!z.stumps.size&&!document.querySelector('#soil:not([hidden])')
                &&h.value('plant')===1&&h.value('logger')===1""")
            assert not errors,errors
            print('PASS real tree hit, single credit, miss, cancel, 3 beats, regrowth, collider and achievements',flush=True)
        except Exception:
            print('errors',errors[:6],flush=True)
            if folder:page.screenshot(path=str(folder/'failure.jpg'))
            raise
        finally:br.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--mobile',action='store_true')
    ap.add_argument('--screens',type=Path)
    opt=ap.parse_args()
    if opt.screens:opt.screens.mkdir(exist_ok=True,parents=True)
    run(opt.root,opt.mobile,opt.screens)

"""End-to-end offline drive, Ctrl, door animation and damage/repair checks.
Uses the real generated campus, collision solver, Three.js objects and UI.
Positions and time steps are controlled through the game's local QA mode.
"""
import argparse
from pathlib import Path
import subprocess
import json
from duo import ROOT, ARGS, sync_playwright
from drive import PROBES

def run(html,mobile):
    samples=json.loads(subprocess.check_output(['node','--input-type=module','-e',PROBES],cwd=ROOT))
    with sync_playwright() as pw:
        br=pw.chromium.launch(channel='chrome',args=ARGS)
        try:
            size=(812,375) if mobile else (1280,720)
            page=br.new_page(viewport=dict(zip(('width','height'),size)),has_touch=mobile,is_mobile=mobile,offline=True)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)[:180]))
            page.on('console',lambda e:errors.append(e.text[:170]) if e.type=='error' else None)
            def js(code,data=None):
                return page.evaluate('x=>{const g=dev.game,w=g.world,p=g.player,q=g.takeover,v=p.ride,space=g.space;'+code+'}',data)
            def act():
                if mobile:page.locator('#touchPrompt [data-pad=KeyF]').tap(timeout=6200)
                else:page.keyboard.press('f')
            def fix():
                before=js("return g.honors.value('repair')")
                js('g.ui.tick()')
                if mobile:
                    assert js("""const rect=id=>document.getElementById(id).getBoundingClientRect()
                        const h=rect('carHealth'),s=rect('speed')
                        return h.width>50&&h.right<s.left&&rect('stick').right<h.left&&s.right<rect('touchActions').left""")
                    if js("return !dev.checkedMenu"):
                        page.locator('#touchMore').tap(timeout=7200)
                        assert '车辆维修' in page.locator('[data-do="hand:KeyI"]').inner_text(timeout=6400)
                        page.locator('[data-do="hand:KeyI"]').tap(timeout=6800)
                        js('dev.checkedMenu=true')
                    else:
                        page.locator('#carHealth').tap(timeout=5200)
                else:page.keyboard.press('i')
                assert js("""g.ui.tick()
                    const job=w.crashes.service,h=document.getElementById('carHealth')
                    if(job?.vehicle!==v||!v.wear||!v.scuffs||!h.disabled||!h.textContent.includes('维修中 5.0 秒'))return false
                    const damage=v.wear.join()
                    w.crashes.advanceRepair(g,2)
                    g.key('KeyI')
                    w.crashes.advanceRepair(g,2.99);g.ui.tick()
                    return job===w.crashes.service&&job.elapsed>4.98&&h.textContent.includes('0.1 秒')&&
                        v.wear.join()===damage&&!!v.scuffs&&!h.hidden""")
                assert js("return g.honors.value('repair')")==before
                assert js("""w.crashes.advanceRepair(g,.01);g.ui.tick()
                    return !w.crashes.service&&!v.wear&&!v.scuffs&&document.getElementById('carHealth').hidden""")
                assert js("return g.honors.value('repair')")==before+1
            page.goto(html.resolve().as_uri()+'?qa&campus=0',wait_until='domcontentloaded')
            page.wait_for_function('window.dev?.game.active&&dev.game.frame>3',timeout=90000)
            assert js("dev.freeze=true;dev.samples=x;return q.waiting().length===3",samples)
            if not mobile:
                page.keyboard.down('w')
                page.keyboard.press('ControlLeft')
                assert js("return g.life.low&&g.keys.has('KeyW')")
                page.keyboard.up('w')
                page.keyboard.press('ControlRight')
                assert js('return !g.life.low')
                page.keyboard.press('z')
                assert js('return g.life.low')
                page.keyboard.press('ControlRight')
                assert js('return !g.life.low')
                page.keyboard.press('m')
            else:
                page.locator('#mapbtn').tap(timeout=6000)
            for selector in ['[data-do=findDriver]','#card [data-do=go]']:
                button=page.locator(selector).first
                if mobile:button.tap(timeout=6000)
                else:button.click(timeout=6000)
            assert js("g.update(.025);return q.target()?.v.type==='car'")
            for kind in ['car','scooter','bicycle']:
                assert js("""const k=q.waiting().find(v=>v.type===x)
                    g.teleport(q.destination(k));g.update(.025);g.ui.tick();dev.test=k
                    return k===q.target()?.v&&g.context()?.type==='takeover'""",kind)
                act()
                assert js("""for(let n=0;n<41;n++)g.update(.025)
                    const s=q.scene
                    if(!s||s.v!==dev.test||!s.driver.root.visible||!s.taker.root.visible)return false
                    return s.v.type==='car'?s.cab.hinge.rotation.y<-.95:!s.cab""")
                assert js("""for(let n=0;n<106;n++)g.update(.025)
                    const k=dev.test
                    if(p.ride!==k||!w.cars.includes(k)||w.roadCars.cars.includes(k)||q.locked||k.cab||k.held)return false
                    const base={x:k.x,z:k.z}
                    g.keys.add('KeyW');for(let n=0;n<8;n++)g.update(.025);g.keys.delete('KeyW')
                    return k.speed>0&&Math.hypot(k.x-base.x,k.z-base.z)>.025""")
                js("g.offVehicle(true);g.update(.025);g.ui.tick()")
            assert js("return g.honors.value('take')")==3
            assert js('return !q.waiting().length&&w.people.list.filter(v=>v.displaced).length>=3')
            print('Crouch / map and moving after three NPC handovers passed' if not mobile else 'Touch handovers passed',flush=True)
            js("""dev.lead=w.cars.find(c=>c.type==='car'&&c.unit>0)
                g.mount(dev.lead);g.ui.notes.replaceChildren()""")
            for kind in ['building','tree']:
                report=js("""Object.assign(v,dev.samples[x].start,{speed:29,steer:0,contact:null})
                    g.keys.add('KeyW');g.t+=1
                    for(let n=0;n<62;n++){g.t+=1/60;g.movement(1/60);if(v.contact?.impact>4)break}
                    g.keys.delete('KeyW')
                    const h=v.contact,b=h.block
                    for(let i=0;i<154;i++){w.crashes.update(g,1/60);g.t+=1/60}
                    g.syncPlayer(0);g.updateCamera(.15);g.ui.tick()
                    return [h.tag,h.impact,v.speed,v.wear,!!v.scuffs,
                            w.crashes.marks[0]?.name,b.broken,!!w.moving.getObjectByName('tree-stump')]""",kind)
                assert report[0]==kind and report[1]>22 and report[2]==0 and report[3][0]>20 and report[4],report
                if kind=='tree':assert report[6] and report[7],report
                else:assert report[5] in ['glass-damage','wall-damage'],report
                fix()
            print('Environment damage, vehicle wear, stopped repair and HUD passed',flush=True)
            for kind in ['car','scooter','bicycle']:
                report=js("""const c=dev.lead,o=dev.samples.open
                    if(p.ride!==c){g.offVehicle(true);g.mount(c)}
                    if(c.wear){w.crashes.repair(g);w.crashes.advanceRepair(g,5)}
                    const k=dev.test=w.cars.find(t=>t!==c&&t.type===x&&t.unit<0)
                    Object.assign(c,o,{speed:21,steer:0,contact:null})
                    Object.assign(k,{x:o.x+12*Math.sin(o.yaw),z:o.z-12*Math.cos(o.yaw),yaw:o.yaw+Math.PI*.5,speed:0,steer:0})
                    const start={x:k.x,z:k.z}
                    space.setVehicles(w.cars,c);g.t+=2;g.keys.add('KeyW')
                    for(let i=0;i<100;i++){
                        g.t+=1/60;g.movement(1/60)
                        if(c.contact?.impact>1.24)break
                    }
                    g.keys.delete('KeyW')
                    if(!k.drift||c.contact.block.v!==k)return ['no contact',c.contact?.tag]
                    let peak=0
                    for(let i=0;i<250;i++){
                        w.crashes.update(g,1/60);g.t+=1/60
                        if(k.drift)peak=Math.max(peak,k.drift.height)
                    }
                    const b=space.vehicles.find(e=>e.v===k)
                    g.offVehicle(true);g.teleport(g.parkingSpot(k));g.update(.025);g.ui.tick()
                    return [Math.hypot(k.x-start.x,k.z-start.z),peak,k.wear,!!k.drift,
                            Math.hypot(k.x-b.x,k.z-b.z),!!k.scuffs,g.nearVehicle()===k]""",kind)
                assert isinstance(report[0],float) and report[0]>2 and report[2] and not report[3] and report[4]<.001 and report[6],report
                if kind=='car':assert report[1]==0
                else:assert report[1]>.72
                print('Impact and reboarding',kind,report,flush=True)
                # The track interaction takes precedence over the nearby
                # vehicle prompt on some fields. F is always a vehicle action.
                page.keyboard.press('f')
                assert js('return p.ride===dev.test&&!!p.ride.wear')
                fix()
                js("""g.offVehicle(true);Object.assign(dev.test,dev.test.home,{speed:0,steer:0})
                    dev.test.root.position.set(dev.test.x,.056,dev.test.z)
                    space.setVehicles(w.cars)""")
            assert js("""const c=dev.lead;Object.assign(c,dev.samples.open);g.mount(c)
                for(let i=0;i<6;i++){
                    Object.assign(c,dev.samples.building.start,{speed:31,steer:0,contact:null})
                    g.t+=2
                    for(let n=0;n<62;n++){g.t+=1/60;g.movement(1/60);if(c.contact?.impact>4)break}
                }
                return c.wear[0]===100&&w.crashes.marks.length===1""")
            assert js("""Object.assign(v,dev.samples.open,{speed:0});g.keys.add('KeyW')
                for(let n=0;n<40;n++)g.movement(.025)
                g.keys.delete('KeyW');g.ui.tick()
                return v.speed===0&&document.getElementById('carHealth').classList.contains('critical')""")
            fix()
            assert js("""g.keys.add('KeyW');g.movement(.025);g.keys.delete('KeyW');return v.speed>.1""")
            assert not errors,errors
            print('Zero health, 4.99 s still damaged, 5 s repaired and recovery passed',flush=True)
        finally:
            br.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--mobile',action='store_true')
    args=parser.parse_args()
    run(args.root/'index.html',args.mobile)

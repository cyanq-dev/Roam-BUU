"""Two-player collision and seat ownership regression in real Chromium.
Use tests.duo's loopback launcher or two local WebRTC contexts without STUN.
No room credentials or test network addresses are stored here.
"""
import argparse
import subprocess
import json
from pathlib import Path
from duo import ROOT, play, js, wait
from drive import PROBES
from planting import POSITION

def game(page,code):
    return js(page,'const q=g.takeover,l=q.link,p=g.player,v=p.ride,w=g.world,a=d.actor;'+code)

def approach(page,friend=False):
    if friend:
        wait(page,'d.peer.ride?.seat>0')
        game(page,'if(!a.root.visible||Math.hypot(p.x-d.peer.x,p.z-d.peer.z)>18)d.moveToFriend()')
        wait(page,'d.actor.root.visible&&d.actor.v&&d.actor.v.unit===d.peer.ride?.unit&&Math.hypot(d.actor.v.x-d.peer.ride.x,d.actor.v.z-d.peer.ride.z)<.08')
        game(page,'g.teleport(q.destination(a.v));g.update(.02);g.ui.tick();d.sendPose(true)')
        wait(page,'g.takeover.target()?.friend')
    else:
        game(page,"g.teleport(q.destination(q.waiting().find(o=>o.type==='car')));g.update(.02);g.ui.tick()")
        wait(page,'g.context()?.type==="takeover"')

def trigger(page):
    if game(page,"return !!g.ui.touch"):
        page.locator('#touchPrompt [data-pad=KeyF]').tap(timeout=6500)
    else:
        page.keyboard.press('f')

def share(page):
    game(page,'g.syncPlayer(0);g.updateCamera(.07);g.ui.tick();d.sendPose(true)')

def wait_free(a,b):
    for p in (a,b):
        wait(p,'!g.takeover.locked',16500)

def exchange(a,b):
    approach(a)
    trigger(a)
    wait(a,"g.player.ride?.type==='car'",20000)
    assert game(a,"return v.unit===-1&&w.space.traffic.every(k=>k.v!==v)")
    # Stale request against a car which has begun moving. Also test very
    # slow backwards motion and match-start protection on the driver.
    approach(b,True)
    assert game(a,"""const saved=p.ride
        const r={id:910,k:l.seat,side:-1}
        for(const speed of [-.01,.01,.7]){
           saved.speed=speed;l.grant(r);if(q.locked)return false
        }
        saved.speed=0
        d.pending={at:performance.now()};l.grant(r);d.pending=null
        return !q.locked&&p.ride===saved""")
    # Real cancellation during a door swing keeps the original driver.
    trigger(b)
    for page in (a,b):wait(page,'g.takeover.scene?.net',7000)
    a.keyboard.press('h')
    wait_free(a,b)
    assert game(a,'return v?.unit===-1&&!v.cab&&!v.held&&g.panel==="settings"')
    assert game(b,'return !v')
    game(a,'g.ui.close()')
    for old,new in [(a,b),(b,a)]:
        approach(new,True)
        trigger(new)
        for page in (old,new):wait(page,'g.takeover.scene?.net',7800)
        wait_free(old,new)
        wait(old,'!g.player.ride&&d.peer?.type==="car"&&d.peer.ride.unit===-1',6500)
        wait(new,'g.player.ride?.unit===-1&&d.peer?.type===""',6500)
        assert game(old,'return w.cars.filter(c=>c.unit===-1&&c.away).length===1&&w.space.vehicles.every(b=>b.v?.unit!==-1)')
        assert game(new,'return !v.away&&!v.held&&v.root.parent===w.moving&&!v.cab&&w.cars.filter(c=>c.unit===-1).length===1')
    a.keyboard.press('f')
    wait(b,'!d.peer?.type&&!g.takeover.link.slot',5000)
    for page in (a,b):
        assert game(page,'return !v&&w.cars.filter(c=>c.unit===-1&&!c.away).length===1&&w.space.vehicles.filter(b=>b.v?.unit===-1).length===1')
    print('Stopped car, moving rejection, cancellation, two-way transfer and unique parking collider passed',flush=True)

def stage(page,which,offset):
    game(page,"""if(v)g.offVehicle(true)
       const kind="""+json.dumps(which)+""",o=dev.samples.open
       const c=w.cars.find(t=>!t.away&&t.type===kind&&t.unit!==-1)
       if(!c)throw Error('No '+kind)
       const d0="""+str(offset)+"""
       Object.assign(c,{x:o.x+Math.sin(o.yaw)*d0,z:o.z-Math.cos(o.yaw)*d0,
           yaw:o.yaw+(d0?Math.PI*.5:0),speed:0,steer:0})
       g.mount(c)
       if(c.wear){w.crashes.repair(g);w.crashes.advanceRepair(g,5)}
       g.syncPlayer(.01);g.updateCamera(.02);d.sendPose(true)
    """)
def impact(page):
    return game(page,"""
       const before=v.contact
       v.speed=22;g.keys.add('KeyW');v.contact=null;v.lastImpact=null
       for(let j=0;j<120;j++){
          g.t+=1/60;g.movement(1/60);g.syncPlayer(1/60)
          if(v.contact?.impact>1.24)break
       }
       g.keys.delete('KeyW')
       d.sendPose(true)
       return [v.contact?.tag,!!v.contact?.block?.v&&v.contact.block.v===a.v,Math.round(v.contact?.impact||0),v.wear]
    """)
def contacts(a,b):
    probes=json.loads(subprocess.check_output(['node','--input-type=module','-e',PROBES],cwd=ROOT))
    for p in (a,b):
        game(p,'dev.samples='+json.dumps(probes)+""";dev.received=[];const send=l.impacts.receive.bind(l.impacts);l.impacts.receive=item=>{const r=d.peer?.ride,k=w.space.blocks[item.i]
             dev.received.push([item.op,item.kind,k?.tag,Math.round(item.force),r&&Math.hypot(r.x-item.x,r.z-item.z),k&&Math.hypot(k.x-item.x,k.z-item.z)])
             send(item)}""")
    stage(a,'car',0)
    wait(b,'d.peer?.type==="car"&&d.peer.ride?.unit>0&&g.takeover.link.slot')
    for kind in ['car','scooter']:
        stage(a,'car',0)
        stage(b,kind,15)
        wait(a,'g.space.guest?.v?.type==="'+kind+'"&&Math.abs(Math.hypot(g.player.x-d.actor.v.x,g.player.z-d.actor.v.z)-15)<.15')
        wait(b,'d.peer?.type==="car"&&d.actor.v&&d.actor.root.visible')
        assert game(b,"""dev.initial={x:v.x,z:v.z};dev.peak=0
             if(!dev.tracking){
                const orig=w.crashes.update.bind(w.crashes)
                w.crashes.update=(g,t)=>{orig(g,t);dev.peak=Math.max(dev.peak,g.player.ride?.drift?.height||0)}
                dev.tracking=true
             }
             return v.speed===0""")
        hit=impact(a)
        print('Impact',kind,hit,flush=True)
        assert hit[0]=='vehicle' and hit[1] and hit[2]>=15 and hit[3]
        wait(b,'g.player.ride?.wear?.some(x=>x>0)&&!g.player.ride?.drift',9500)
        stat=game(b,'return [Math.hypot(v.x-dev.initial.x,v.z-dev.initial.z),dev.peak,v.wear]')
        print('Displacement, airborne height, wear',stat,flush=True)
        assert stat[0]>2 and ((stat[1]>.43) if kind=='scooter' else stat[1]==0)
        wait(a,'d.peer?.ride?.levels.some(x=>x>0)&&!d.peer.ride.drift',6000)
        assert game(a,'return d.peer.ride.levels')==stat[2]
        # Capture both views during the repair. Playwright may return from a
        # real tap only after a slow GPU has already presented the last frame.
        game(a,"""const samples=dev.peerRepairs=[]
            function sample(){
              if(dev.peerRepairs!==samples)return
              const levels=d.peer?.ride?.levels
              samples.push([performance.timeOrigin+performance.now(),levels?.slice()])
              requestAnimationFrame(sample)
            }
            sample()""")
        game(b,"""const meter=document.getElementById('carHealth')
            dev.completed=null;dev.duringRepair=[]
            // Timestamp the actual change in the frame that clears the wear.
            if(!dev.trackingRepairs){
              const advance=w.crashes.advanceRepair.bind(w.crashes)
              w.crashes.advanceRepair=(g,dt)=>{
                const job=w.crashes.service,previous=job?.elapsed
                advance(g,dt)
                if(job&&w.crashes.service===job&&job.elapsed>=.4)
                  dev.duringRepair.push(job.vehicle.wear?.slice())
                if(job&&!w.crashes.service&&!job.vehicle.wear)
                  dev.completed=[(performance.now()-dev.repairAt)/1000,previous,job.elapsed,
                                 performance.timeOrigin+dev.repairAt]
              }
              dev.trackingRepairs=true
            }
            meter.addEventListener('click',()=>{dev.repairAt=performance.now()},{once:true,capture:true})""")
        b.locator('#carHealth').tap(timeout=30000)
        wait(b,'dev.completed&&!g.player.ride.wear&&!g.world.crashes.service',14000)
        (delay,previous,elapsed,started),local=game(b,'return [dev.completed,dev.duringRepair]')
        assert previous<5 and elapsed>=5-1e-8,(previous,elapsed)
        assert 4.8<=delay<14,(delay,previous,elapsed)
        wait(a,'d.peer.ride?.levels.every(n=>n===0)',6500)
        samples=game(a,'const recorded=dev.peerRepairs;dev.peerRepairs=null;return recorded')
        peer=[wear for at,wear in samples if 400<=at-started<delay*1000-20]
        assert local and peer,(len(local),len(peer))
        assert all(wear==stat[2] for wear in local+peer),(kind,stat[2],local,peer)
        print('Five-second repair synced',kind,round(delay,2),'samples',len(local),len(peer),flush=True)
    game(b,'g.offVehicle(true);g.teleport(g.plan.spawn)')
    wait(a,'!d.peer?.type&&!g.space.guest')
    for tag in ['building','tree']:
        game(a,"""Object.assign(v,dev.samples."""+tag+""".start,{speed:0,steer:0,contact:null})
            g.movement(0);g.syncPlayer(0);d.sendPose(true)""")
        hit=impact(a)
        print('Impact',tag,hit,flush=True)
        assert hit[0]==tag
        if tag=='tree':
            wait(b,'g.space.blocks.some(o=>o.tag==="tree"&&o.broken)',5500)
        else:
            wait(b,'g.world.crashes.marks.length===1',5500)
    print('Player impacts, damage sync, repairs, wall and tree updates passed',flush=True)
    # The driver gets the fall, the guest gets the planting. Both clients
    # must recover the same collider without earning each other's badges.
    stage(a,'car',0)
    game(a,'g.offVehicle(true);g.teleport(g.plan.spawn);g.syncPlayer(0);d.sendPose(true)')
    wait(b,'!d.peer?.type&&!g.space.guest')
    for page,credit in [(a,1),(b,0)]:
        game(page,'for(let i=0;i<160;i++)w.crashes.update(g,1/60)')
        assert game(page,"return [g.honors.value('logger'),w.crashes.plots.stumps.size]")==[credit,1]
    pos=b.evaluate(POSITION)
    assert pos
    wait(a,f'Math.hypot(d.peer.x-({pos[1]}),d.peer.z-({pos[2]}))<3.3',6000)
    assert game(b,"""const z=w.crashes.plots
        g.key('KeyE')
        for(const duration of [.46,.67,.46]){
            if(!z.task)return false
            for(let t=duration;t>1e-9;t-=1/60)z.update(g,Math.min(1/60,t))
            g.key('KeyE')
        }
        return !dev.stump.broken&&!z.task""")
    for page,credit in [(a,1),(b,0)]:
        wait(page,'!g.world.crashes.plots.stumps.size&&!g.world.crashes.plots.growing.size',12000)
        assert game(page,"return [g.honors.value('logger'),g.honors.value('plant'),w.space.blocks.some(o=>o.tag==='tree'&&o.broken)]")==[credit,1-credit,False]
    print('Shared replanting, restored tree and independent awards passed',flush=True)

def interrupted(a,b):
    stage(a,'car',0)
    wait(b,'d.peer.ride?.seat>0&&Math.hypot(d.peer.x-dev.samples.open.x,d.peer.z-dev.samples.open.z)<.1')
    approach(b,True)
    trigger(b)
    wait(a,'g.takeover.scene?.net',6000)
    wait(b,'g.takeover.scene?.net',6000)
    game(b,'d.stop(true)')
    for p in (a,b):wait(p,'!d.connected&&!g.takeover.locked&&g.active',15000)
    assert game(a,'return !!v&&!v.held&&!v.cab&&v.root.visible')
    assert game(b,'return !v&&!l.slot&&!w.cars.some(c=>c.away)')
    print('Disconnect cancelled a live transfer and restored solo control',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--rtc',action='store_true')
    parser.add_argument('--contacts-only',action='store_true')
    args=parser.parse_args()
    with play(args.root.resolve(),args.rtc) as (a,b):
        try:
            if not args.contacts_only:exchange(a,b)
            contacts(a,b)
            if not args.contacts_only:interrupted(a,b)
        except Exception:
            for p in (a,b):
                print('State',game(p,'return [p.ride?.type,p.ride?.unit,p.ride?.wear,!!p.ride?.drift,!!l.slot,q.scene?.time,!!l.ticket,!!d.peer?.ride,d.peer?.ride?.unit,dev.received?.slice(-5)]'))
            raise

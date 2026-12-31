"""Local WebRTC or loopback room. Exercise both roles and both input paths."""
import argparse
from pathlib import Path
from duo import ROOT, js, play, wait, shot

def state(p):
    return js(p,"""const c=d.passenger,h=d.peer?.ride,v=g.player.ride
        return [g.panel,g.context()?.type,g.context()?.rideAlong?.type,g.busy,c.session?.role,c.session?.ok,!!c.waiting,
        g.player.x,g.player.z,v?.type,v?.unit,v?.speed,d.peer?.type,h?.unit,h?.seat,d.peer?.speed,
        !!c.target(),d.actor?.root.visible,d.actor?.v?.x,d.actor?.v?.z,!!g.space.guest]""")
def board(a,b,kind):
    if kind=='bicycle':
        js(a,"g.teleport(g.plan.spawn);g.summon('bicycle')")
    js(a,"""if(g.player.ride)g.offVehicle(true)
        const v=g.world.cars.find(v=>!v.away&&v.type==='"""+kind+"""')
        if(!v)throw Error('vehicle unavailable')
        g.mount(v);g.syncPlayer(.02);g.updateCamera(.2);g.ui.tick();d.sendPose(true)""")
    wait(b,"d.peer?.type==='"+kind+"'&&d.peer.ride.seat>0",20000)
    js(b,"d.moveToFriend()")
    wait(b,"d.passenger.target()&&!!(g.context()?.rideAlong||g.context()?.type==='rideAlong')",20000)
    if js(b,"return !!g.ui.touch"):
        b.locator('#touchPrompt [data-pad=KeyE]').first.tap(timeout=12000)
    else:b.keyboard.press('e')
    wait(b,'d.passenger.aboard&&d.passenger.vehicle&&g.player.ride===null',14000)
    wait(a,'d.passenger.carrying&&d.passenger.session.ok',14000)
    wait(b,'d.passenger.aboard&&d.passenger.session.ok',14000)
    assert js(a,"return g.honors.value('pillion')") == js(b,"return g.honors.value('pillion')")
    assert js(b,'return !g.takeover.available()&&!g.space.guest&&!g.life.allowed')
    assert js(a,"return !d.passenger.aboard&&!g.takeover.locked")
    b.wait_for_timeout(400)
    if kind=='car':
        b.keyboard.press('v')
        wait(b,'g.fp&&g.cabin?.root.visible&&d.actor.avatar.root.visible')
        assert js(b,"return d.actor.v.root.visible===false&&g.hero.root.visible")
        shot(b,'seat-cabin')
        b.keyboard.press('v')
        wait(b,'!g.fp&&!g.cabin?.root.visible')
        a.keyboard.press('v')
        wait(a,'g.fp&&g.cabin?.root.visible&&d.actor.avatar.root.visible')
        shot(a,'seat-driver')
        a.keyboard.press('v')
    else:
        wait(b,'d.actor.v.pillion?.visible&&g.hero.root.visible')
        wait(a,'g.player.ride.pillion?.visible&&d.actor.avatar.root.visible')
        js(a,'g.cam.yaw+=1.14;g.cam.pitch=.035;g.cam.dist=3.9')
        shot(a,'seat-'+kind)
    print('on board',kind,flush=True)

def drive(a,b):
    a.keyboard.down('w')
    try:
        wait(a,"g.player.ride.speed>1.1")
        wait(b,"d.passenger.vehicle.speed>0")
        assert js(b,"return Math.hypot(g.player.x-d.actor.v.x,g.player.z-d.actor.v.z)<.84")
        b.keyboard.press('f')
        assert js(b,'return d.passenger.aboard')
    finally:
        a.keyboard.up('w')
        a.keyboard.down('Space')
        wait(a,'!g.player.ride.speed')
        a.keyboard.up('Space')
    wait(b,'d.passenger.vehicle?.speed===0')
    b.wait_for_timeout(230)
    assert js(b,'return d.passenger.aboard')
    if js(b,'return !!g.ui.touch'):
        b.locator('#touchActions [data-pad=KeyF]').tap(timeout=12000)
    else:b.keyboard.press('f')
    wait(a,'!d.passenger.session')
    wait(b,'!d.passenger.session&&g.space.free(g.player,.3)&&g.space.guest')
    print('passenger has dismounted, driver still owns his vehicle',flush=True)
    js(a,'g.offVehicle(true);g.syncPlayer(0);d.sendPose(true)')
    wait(b,'!d.peer?.type&&!g.space.guest&&!g.takeover.link.slot')
def run(a,b):
    try:
        js(a,"g.climate.change('climate',3);g.setLight(3)")
        wait(b,"g.climate.state.mode===3&&g.climate.time==='20:10'")
        assert js(b,"return g.settings.climate===0&&g.settings.light!==3")
        js(a,"g.climate.change('climate',1);g.setLight(0)")
        wait(b,'g.climate.state.mode===1')
        board(a,b,'car')
        drive(a,b)
        board(b,a,'scooter')
        drive(b,a)
        board(a,b,'bicycle')
        js(a,'g.offVehicle(true);d.sendPose(true)')
        wait(b,'!d.passenger.session&&!d.peer.type&&g.space.free(g.player,.29)')
        board(b,a,'car')
        for p in (a,b):assert js(p,"return g.honors.value('pillion')") == 4
        js(b,'d.stop(true)')
        for p in (a,b):wait(p,'!d.connected&&!d.passenger.session&&!g.climate.remote',20000)
        assert js(a,"return !g.player.ride&&g.space.free(g.player,.29)&&!g.space.guest")
        assert js(b,"return g.player.ride?.type==='car'&&g.climate.mode===g.settings.climate")
        print('PASS three vehicles, driver exit, disconnect and private climate preferences',flush=True)
    except Exception:
        print('State',state(a),state(b),flush=True)
        raise
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    ap.add_argument('--rtc',action='store_true')
    args=ap.parse_args()
    with play(args.root.resolve(),args.rtc) as pair:
        run(*pair)

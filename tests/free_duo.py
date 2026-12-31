"""Real paired rooms. Exercise role changes, hidden props and the derby referee."""
from pathlib import Path
import argparse
from duo import ROOT,act,shot,wait,js,play,disconnect

def invite(a,b,kind):
    js(a,'g.duo.open()')
    act(a,'play')
    act(a,'game:'+kind)
    act(b,'yes')
    for p in (a,b):
        wait(p,"d.playing&&g.active&&s?.kind==='"+kind+"'",37000)
        assert js(p,'return d.match.ownsActors')
        js(p,"dev.series=s.kind;dev.prevWins=g.honors.value(s.kind);dev.prevGames=g.honors.value('duo');dev.slot=d.host?0:1")

def scores(a,b,winner):
    for p in (a,b):
        wait(p,"d.dialog==='result'&&!!d.result&&!s&&!d.match",15500)
        assert js(p,'return d.result.winner')==winner,js(p,'return d.result.values')
        assert js(p,"return g.honors.value('duo')===dev.prevGames+1&&g.honors.value(dev.series)===dev.prevWins+Number(d.result.winner===dev.slot)")
    assert js(a,'return d.result.values')==js(b,'return d.result.values')
    for p in (a,b):
        act(p,'back')
        wait(p,"!g.panel&&g.active&&!s&&!d.match&&!g.player.ride")
    assert js(a,'return d.wins')==js(b,'return d.wins')

def chase(a,b):
    invite(a,b,'chase')
    wait(a,"s.received&&s.clock>0")
    wait(b,"s.received&&s.clock>0")
    assert js(a,'return !s.seeker&&!!g.player.ride')
    assert js(b,'return s.seeker&&!!g.player.ride')
    a.keyboard.press('e')
    wait(b,'!s.other.bike')
    a.keyboard.press('e')
    wait(b,'s.other.bike')
    b.keyboard.down('w')
    wait(a,'s.other.speed>1.5')
    b.keyboard.up('w')
    shot(b,'v2-chase')
    b.keyboard.press('Escape')
    wait(a,'d.match.remotePause')
    clock=js(a,'return s.clock')
    a.wait_for_timeout(330)
    assert js(a,'return s.clock')==clock
    act(b,'back')
    wait(a,'g.active')
    js(a,"const p=g.player,q=s.other;for(const r of [p,p.ride])Object.assign(r,{x:q.x,z:q.z,yaw:q.yaw,speed:0});s.clock=6")
    js(b,"g.player.ride.speed=0")
    for p in (a,b):
        wait(p,'s.round===1&&s.received')
        assert 5<js(p,'return s.scores[0]')<11
    assert js(a,'return s.seeker') and js(b,'return !s.seeker')
    js(a,'s.clock=39.82')
    scores(a,b,1)
    print('PASS chase, guest movement, scooter/foot, bilateral pause, tag, role reversal, shared finish')

def hide(a,b):
    invite(b,a,'hide')
    wait(a,'s.received&&s.clock>0')
    wait(b,'s.received&&s.clock>0')
    b.keyboard.down('w')
    pre=js(b,'return [g.player.x,g.player.z]')
    for n in range(1,4):
        a.keyboard.press('e')
        wait(b,'s.other.form==='+str(n))
        assert js(b,'return !s.body.model.root.visible&&!d.actor.root.visible&&s.preparing')
    assert js(b,'return [g.player.x,g.player.z]')==pre
    b.keyboard.up('w')
    a.keyboard.press('Space')
    wait(b,'s.decoy?.form===3')
    js(a,'s.clock=13.27')
    wait(b,'!s.preparing')
    b.keyboard.press('Space')
    wait(a,'s.clock-s.scanAt<3')
    shot(b,'v2-props')
    js(b,"const p=g.player,q=s.other;Object.assign(p,{x:q.x+.6,z:q.z})")
    wait(a,'s.canTag')
    b.keyboard.press('e')
    for p in (a,b):wait(p,'s.round===1&&s.received')
    js(a,'s.clock=12.5')
    wait(b,'s.clock>12')
    b.keyboard.press('e')
    wait(a,'s.other.form===1')
    b.keyboard.down('a')
    wait(a,'s.other.form===0&&s.other.speed>.75')
    b.keyboard.up('a')
    js(a,'s.clock=56.92')
    scores(a,b,1)
    print('PASS hide, 12s blind start, three props, bait, guest scan and tag, switch, revealing movement')

def derby(a,b):
    mode=js(a,"return g.climate.mode")
    js(a,"g.climate.change('climate',4)")
    for p in (a,b):wait(p,"g.climate.snow>.97",22000)
    invite(a,b,'derby')
    for p in (a,b):wait(p,'s.clock>.02&&s.vehicles.length===4')
    assert js(a,'return s.arena.center')==js(b,'return s.arena.center')
    b.keyboard.press('e')
    wait(a,'s.vehicles[1].shield>0')
    b.keyboard.down('w')
    wait(a,'s.vehicles[1].speed>1')
    wait(b,'s.mine.speed>.5')
    a.keyboard.down('w')
    wait(a,'s.mine.speed>1')
    for p in (a,b):
        wait(p,"s.skids.mesh?.count>0")
        assert js(p,"return !s.skids.chain.ride&&!g.world.skids.chain.ride&&document.querySelector('#snowDrift').hidden")
    a.keyboard.up('w')
    b.keyboard.up('w')
    shot(b,'v2-survival')
    js(a,'s.vehicles[1].hp=0;s.vehicles[1].outAt=2.4')
    wait(b,'s.mine.hp===0&&s.focus!==s.mine')
    js(a,'s.clock=74.96;s.vehicles[0].hp=100')
    scores(a,b,0)
    js(a,f"g.climate.change('climate',{mode})")
    wait(b,f"g.climate.remote?.mode==={mode}",17000)
    print('PASS snow derby, unscored tracks, positions, guest controls, shield, elimination, spectator and rank')

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--rtc',action='store_true')
    parser.add_argument('--games',default='chase,hide,derby')
    parser.add_argument('--touch',action='store_true')
    args=parser.parse_args()
    with play(args.root.resolve(),args.rtc,both_touch=args.touch) as (a,b):
        for game in args.games.split(','):
            {'chase':chase,'hide':hide,'derby':derby}[game](a,b)
        disconnect(a,b)

if __name__=='__main__':main()

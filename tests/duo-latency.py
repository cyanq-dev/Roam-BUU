"""Direct data channels under artificial delay and motion loss on one host.
Reorder and drop only expendable input/sample updates. Control messages queue
in order, like the reliable data channel. The game itself is unchanged.
"""
from argparse import ArgumentParser
from pathlib import Path
from duo import ROOT,play,act,js,shot,wait,disconnect

def inject(p):
    js(p,"""const socket=d.net.send.bind(d.net)
    let packet=0,ordered=0
    window.dropped=0
    d.net.send=(object,fast=false)=>{
       const data=structuredClone(object)
       const n=++packet,now=performance.now()
       if(fast&&n%9===0){window.dropped++;return true}
       const delay=fast?40+(n*47)%101:Math.max(ordered+2-now,65+(n*17)%46)
       if(!fast)ordered=now+delay
       setTimeout(()=>socket(data,fast),delay)
       return true
    }""")

def simulate(a,b):
    for p in (a,b):inject(p)
    js(a,"g.dress({...g.style,cut:4,shirt:0,top:3,sleeve:7,bicycle:{kit:1,paint:7,trim:10,stripe:3}},'')")
    js(b,"g.dress({...g.style,shirt:11,frame:1,cut:3,glasses:1,top:1,sleeve:9,bag:2,shoe:5,bicycle:{kit:2,paint:6,trim:9,stripe:2}},'')")
    wait(a,"d.peerStyle.shirt===11&&d.peerStyle.bicycle.kit===2&&d.actor.root.visible")
    wait(b,"d.peerStyle.shirt===0&&d.peerStyle.bicycle.kit===1&&d.actor.root.visible")
    a.wait_for_timeout(5200)
    shot(a,'friends-scenery')
    shot(b,'friends-mobile')
    b.keyboard.down('w')
    b.wait_for_timeout(700)
    b.keyboard.up('w')
    wait(a,'d.peer.speed<.12&&d.ping>0')
    print('direct channel with injected 40–140 ms motion delay, friend visible',flush=True)
    a.keyboard.press('F2')
    act(a,'play');act(a,'game:track:bicycle');act(b,'yes')
    for p in (a,b):wait(p,"d.playing&&s.sim.elapsed>.1",26000)
    wait(a,"d.actor?.v?.type==='bicycle'&&d.actor.v.paint===JSON.stringify(d.peerStyle.bicycle)")
    wait(b,"d.actor?.v?.type==='bicycle'&&d.actor.v.paint===JSON.stringify(d.peerStyle.bicycle)")
    b.keyboard.press('q')
    wait(a,"s.sim.battle.riders[0].taken===1")
    wait(b,"s.sim.battle.riders[0].hits===1")
    b.keyboard.down('w')
    a.keyboard.down('w')
    wait(a,"s.duel.players[1].metres>3&&s.sim.metres>3")
    a.wait_for_timeout(1720)
    shot(a,'friends-ride')
    shot(b,'friends-rivals')
    b.keyboard.up('w')
    a.keyboard.up('w')
    wait(a,"!s.duel.remote.forward")
    b.keyboard.press('F2')
    wait(a,"d.match.remotePause&&!g.active")
    m=js(a,"return s.sim.metres")
    a.wait_for_timeout(470)
    assert m==js(a,"return s.sim.metres")
    a.keyboard.press('F2')
    act(b,'resume')
    wait(b,"d.match.remotePause&&!d.match.localPause")
    act(a,'resume')
    for p in (a,b):wait(p,"g.active&&!d.match.paused")
    wait(a,"s.duel.players[1].speed<.1")
    js(a,"s.duel.players.forEach((r,i)=>{r.metres=r.course.length-(i?1.9:.2);r.speed=8})")
    for p in (a,b):
        wait(p,"d.dialog==='result'&&d.result?.winner===0",22000)
        act(p,'back')
        wait(p,"g.active&&!d.match&&!s")
        assert js(p,"return window.dropped>6&&d.wins[0]===1")
    assert js(a,'return d.result.values')==js(b,'return d.result.values')
    print('lost and reordered motion / mirrored bike kits / one hit / released input / two-sided pause / identical results passed',flush=True)
    js(b,"d.propose({kind:'spar'})")
    act(a,'yes')
    for p in (a,b):wait(p,'s?.match.elapsed>.1')
    b.keyboard.down('d')
    wait(a,'s.match.gap<1')
    b.keyboard.up('d')
    b.keyboard.press('1')
    wait(a,'s.match.players[1].points===1')
    wait(b,'s.match.players[0].points===1')
    shot(a,'friends-arena')
    js(a,'s.match.elapsed=59.97;s.match.left=.03')
    for p in (a,b):
        wait(p,"d.dialog==='result'&&d.result?.winner===1",19000)
        act(p,'back')
        assert js(p,'return d.wins')==[1,1]
        assert not js(p,'return !!s')
    print('spar under delay / reliable button and score / 1–1 game count passed',flush=True)
    disconnect(a,b)

if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('--root',type=Path,default=ROOT)
    a=ap.parse_args()
    with play(a.root.resolve(),rtc=True) as players:simulate(*players)

"""Exercise both sets of controls, the shared referee, results and cleanup."""
from duo import ROOT,act,shot,wait,js,play,disconnect
import argparse

def go(a,b,name):
    js(a,'g.duo.open()')
    act(a,'play')
    act(a,'game:'+name)
    act(b,'yes')
    for p in (a,b):
        wait(p,"d.playing&&g.active&&(s||g.hoops||g.race||g.room?.match)",47000)

def outcome(a,b,winner):
    for p in (a,b):
        wait(p,"d.dialog==='result'&&d.result?.winner==="+str(winner),15000)
        assert js(p,"return g.honors.value('duo')=== (dev.settled=(dev.settled||0)+1)")
        act(p,'back')
        wait(p,"!g.panel&&g.active&&!s&&!d.match")
    assert js(a,'return d.wins')==js(b,'return d.wins')

def finish_game(a,b):
    a.keyboard.press('Escape')
    act(a,'leaveGame')
    for p in (a,b):
        wait(p,"!g.panel&&g.active&&!s&&!d.match")
        assert js(p,"return g.honors.value('duo')===(dev.settled||0)")

def race(a,b):
    go(a,b,'track:bicycle')
    assert js(a,'return !s.opponents.length&&s.sim.rivals.length===1')
    wait(b,"s.sim.elapsed>0")
    b.keyboard.press('q')
    wait(a,'s.sim.battle.riders[0].taken===1')
    wait(b,'s.sim.battle.riders[0].hits===1')
    print('bicycle guest kick reached host',flush=True)
    js(a,"s.duel.players.forEach((r,i)=>{r.metres=1;r.speed=0;r.side=i?.53:-.53;Object.assign(r.battle.riders[0],{cool:0,grace:0,stun:0,shove:0,kick:null})})")
    a.keyboard.press('e')
    wait(b,'s.sim.battle.riders[0].taken===1')
    a.keyboard.down('w')
    b.keyboard.down('w')
    wait(a,'s.sim.metres>3&&s.duel.players[1].metres>3')
    wait(b,'s.sim.metres>3&&s.duel.players[0].metres>3')
    shot(a,'bike-a')
    shot(b,'bike-b')
    js(a,"s.duel.players.forEach((r,i)=>{r.metres=r.course.length-(i?.2:3.1);r.speed=6})")
    outcome(a,b,1)
    a.keyboard.up('w')
    b.keyboard.up('w')
    assert [js(p,"return g.honors.value('bikeWin')") for p in (a,b)]==[0,1]
    print('two-way bicycle kicks / shared finish and time ranking passed',flush=True)
    for mode in ('scooter','foot','car'):
        go(b,a,'track:'+mode)
        assert js(a,"return s.sim.mode.id")==mode
        js(a,'s.duel.players.forEach(r=>{r.elapsed=.1})')
        b.keyboard.down('w')
        wait(a,'s.duel.players[1].metres>1')
        wait(b,'s.sim.metres>1')
        b.keyboard.up('w')
        finish_game(a,b)
        print(mode,'peer movement / exit passed',flush=True)

def ice(a,b):
    # Local host and guest should derive the same chassis offset from
    # synced host weather and track data, without a new network packet.
    original=js(a,"return g.climate.mode")
    js(a,"g.climate.change('climate',4)")
    for p in (a,b):
        wait(p,"g.climate.snow>.97&&g.climate.state.mode===4",22000)
        assert js(p,"dev.ui.handle('snow');return !g.snowRange&&d.connected")
    go(a,b,'track:car')
    js(a,"""const c=s.course
        let first=0
        for(let m=6;m<c.length-36;m++){
          if(Array.from({length:31},(_,i)=>m+i).every(x=>{
             const t=c.at(x+2).yaw-c.at(x-2).yaw
             return Math.abs(Math.sin(t))>.065
          })){first=m;break}
        }
        if(!first)throw Error('curve')
        s.duel.players.forEach((r,i)=>Object.assign(r,{elapsed:2,metres:first,
            side:i?1.24:-1.24,speed:14,lateral:0}))""")
    for p in (a,b):p.keyboard.down('w')
    for p in (a,b):
        wait(p,"s.duel.players.every(r=>Math.abs(r.bend)>.055)&&Math.abs(g.player.ride.slip)>.055",28000)
        assert js(p,"return !g.world.skids.chain.ride&&document.querySelector('#snowDrift').hidden")
    for p in (a,b):p.keyboard.up('w')
    finish_game(a,b)
    js(a,f"g.climate.change('climate',{original})")
    wait(b,f"g.climate.remote?.mode==={original}",17000)
    print('shared snow, angled cars on both screens, no free-roam score and return passed',flush=True)

def spar(a,b):
    go(a,b,'spar')
    for p in (a,b):wait(p,'s.match.elapsed>.1')
    assert js(a,"return !s.match.telegraph&&s.match.players.every(r=>!r.action)")
    b.keyboard.down('d')
    wait(a,'s.match.gap<1')
    b.keyboard.up('d')
    b.keyboard.press('1')
    wait(a,'s.match.players[1].points===1')
    wait(b,'s.match.players[0].points===1')
    shot(b,'spar')
    js(a,"s.match.players.forEach((r,i)=>Object.assign(r,{x:i?.415:-.415,guard:0,action:null,cool:0,stun:0,grace:0,recoil:0}));s.match.players[0].points=11")
    a.keyboard.press('1')
    outcome(a,b,0)
    print('PVP spar movement / hit / mirrored scoring passed',flush=True)

def badminton(a,b):
    go(a,b,'badminton')
    wait(b,"s.match.server===-1")
    a.keyboard.press('Space')
    wait(b,"s.match.incoming")
    js(b,"window.hitID=setInterval(()=>{if(!s.match.incoming){clearInterval(window.hitID);return}if(s.match.ball.vy<0)g.key('KeyE')},55)")
    wait(a,"s.match.rally>=2&&s.match.incoming")
    wait(b,"s.match.rally>=2&&!s.match.incoming")
    shot(b,'shuttle')
    wait(a,"s.match.phase==='point'&&s.match.them===1")
    wait(b,"s.match.you===1")
    wait(b,"s.match.phase==='serve'&&s.match.server===1")
    js(a,'s.match.them=4')
    b.keyboard.press('Space')
    wait(a,"s.match.incoming&&s.match.rally===1")
    outcome(a,b,1)
    print('two players served / real guest return / shared fifth point passed',flush=True)

def flag(a,b):
    go(b,a,'flag')
    wait(b,'s.clock>0')
    assert js(a,'return s.owner===-1&&!s.runners')
    js(b,"Object.assign(g.player,{x:s.home.x,z:s.home.z,y:s.home.y})")
    wait(a,'Math.hypot(d.peer.x-s.home.x,d.peer.z-s.home.z)<.6')
    b.keyboard.press('e')
    for p in (a,b):wait(p,'s.owner===1&&s.scores[1]>.29')
    js(a,'Object.assign(g.player,{x:s.home.x+.65,z:s.home.z,y:s.home.y})')
    a.keyboard.press('e')
    assert js(a,'return s.owner===1')
    wait(a,'!s.grace')
    a.keyboard.press('e')
    wait(b,'s.owner===0&&s.scores[0]>.2')
    shot(b,'flag')
    js(a,'s.scores[0]=14.88')
    outcome(a,b,0)
    print('neutral flag / steal protection / shared clock passed',flush=True)

def lights(a,b):
    go(a,b,'lights')
    wait(a,'s.clock>=0')
    va=js(a,'return s.items.map(t=>[t.q.x,t.q.z])')
    vb=js(b,'return s.items.map(t=>[t.q.x,t.q.z])')
    assert len(va)==len(vb)==12 and all(abs(u-v)<.01 for x,y in zip(va,vb) for u,v in zip(x,y)),[va[0],vb[0]]
    js(a,"Object.assign(g.player,s.items[0].q)")
    wait(b,'d.match.peerScore>0')
    for p in (a,b):js(p,'s.clock=35.9')
    outcome(a,b,0)
    print('shared light positions, score, timer passed',flush=True)

def shootout(a,b):
    go(a,b,'shootout')
    for p in (a,b):wait(p,"s.series.phase==='aim'")
    a.keyboard.down('Space')
    wait(a,"s.series.phase==='hold'")
    a.wait_for_timeout(370)
    a.keyboard.up('Space')
    wait(a,"s.series.history.length")
    for p in (a,b):js(p,"s.series.history=['goal','goal','miss','save','goal'];s.done=true")
    outcome(a,b,-1)
    print('real penalty / equal finish / tie passed',flush=True)

def robot(a,b):
    for size in [3,5]:
        a.keyboard.press('F2')
        act(a,'play')
        act(a,'game:robot')
        act(a,'bot:size:'+str(size))
        act(a,'bot:mine:T2' if size==5 else 'bot:mine:K1')
        act(a,'bot:theirs:K1' if size==5 else 'bot:theirs:T2')
        act(a,'versus')
        act(b,'yes')
        for p in (a,b):
            wait(p,"d.playing&&g.active&&g.plan.index===5&&g.room.match?.duel",60000)
        wait(b,"g.room.match.sim.setPlay?.team===1")
        for p in (a,b):assert js(p,'return g.room.match.sim.size')==size
        b.keyboard.down('d')
        b.keyboard.press('e')
        b.wait_for_timeout(620)
        b.keyboard.up('d')
        assert js(a,"const t=g.room.match.sim;return t.phase==='kickoff'&&t.ball.x===0&&t.ball.z===0&&!t.setPlay.kicked")
        b.keyboard.press('q')
        wait(a,'g.room.match.sim.rival.control!=='+str(size+1))
        wait(b,'g.room.match.sim.control!==1')
        a.keyboard.press('e')
        for p in (a,b):wait(p,"g.room.match.sim.phase==='live'")
        if size==3:
            shot(b,'robot')
            js(a,"const t=g.room.match.sim;t.owner=null; t.last=0; Object.assign(t.ball,{x:0,z:4.54,y:.11,vx:0,vz:8,vy:0})")
            wait(b,"g.room.match.sim.setPlay?.team===0&&g.room.match.sim.setPlay.kind==='kickIn'")
            b.keyboard.press('e')
            wait(a,"g.room.match.sim.phase==='live'&&g.room.match.sim.stats[1].passes>0")
            print('peer-controlled kick-in passed',flush=True)
        else:
            b.locator('[data-do="robot:pause"]').click()
            wait(a,'d.match.paused')
            act(b,'resume')
            wait(a,'!d.match.paused')
        js(a,"const t=g.room.match.sim;t.score=[0,2];t.remaining=0;t.phase='done'")
        outcome(a,b,1)
        assert [js(p,"return g.honors.value('robot')") for p in (a,b)]==[0,2 if size==3 else 4]
        print('robot soccer',size,'start protection / switch / guest view / results passed',flush=True)

def extras(a,b):
    if js(a,'return g.plan.index!==0||!!g.room'):
        js(a,"d.propose({kind:'travel',campus:0})")
        act(b,'yes')
        for p in (a,b):wait(p,"!d.opening&&g.plan.index===0&&d.peer?.r==='0'&&g.active",48000)
    # Free-roam field uses one shared ball. Use an existing pitch and legal shot.
    js(a,"g.practice()")
    js(b,"g.practice()")
    wait(a,"d.peer&&Math.hypot(d.peer.x-g.player.x,d.peer.z-g.player.z)<1")
    js(b,"g.shoot(g.world.pitches[0].ball,true)")
    for p in (a,b):wait(p,"g.world.pitches[0].ball.p.z < -1")
    before=[js(p,"return g.honors.value('goals')") for p in (a,b)]
    js(a,"const b=g.world.pitches[0].ball;Object.assign(b.p,{x:0,y:.21,z:-b.fd*.5+.01});b.v={x:0,y:0,z:-12}")
    wait(b,"g.honors.value('goals')==="+str(before[1]+1))
    assert js(a,"return g.honors.value('goals')")==before[0]
    print('shared free-roam football, only guest credited',flush=True)
    go(b,a,'football')
    wait(b,'s.clock>0')
    js(b,"Object.assign(g.player,s.ball.pos);g.key('KeyQ')")
    wait(a,"Math.hypot(d.peer.x-s.ball.pos.x,d.peer.z-s.ball.pos.z)<.55")
    b.keyboard.press('Space')
    wait(a,'s.ball.p.z>1')
    js(a,"Object.assign(s.ball.p,{x:0,y:.21,z:s.ball.fd*.5-.01});s.ball.v={x:0,y:0,z:12}")
    wait(b,"s.score[1]===1")
    shot(b,'pitch')
    js(a,'s.clock=89.95')
    outcome(a,b,1)
    assert [js(p,"return g.honors.value('goals')") for p in (a,b)]==[before[0],before[1]+2]
    go(a,b,'hoops')
    for p in (a,b):
        p.keyboard.down('Space')
        wait(p,"g.hoops.phase==='hold'&&g.hoops.power>.1")
        p.keyboard.up('Space')
        wait(p,"g.hoops.phase==='air'")
    js(a,'g.hoops.results=[true,true,false,true,true];d.match.done()')
    js(b,'g.hoops.results=[true,true,false,false,true];d.match.done()')
    outcome(a,b,0)
    assert [js(p,"return g.honors.value('baskets')") for p in (a,b)]==[4,3]
    go(a,b,'route:bicycle')
    for p in (a,b):wait(p,"g.race&&g.player.ride?.type==='bicycle'")
    js(a,'g.race.elapsed=11;g.race.point=g.race.points.length-1;Object.assign(g.player,g.activeStop);g.raceUpdate(.01)')
    js(b,'g.race.elapsed=9;g.race.point=g.race.points.length-1;Object.assign(g.player,g.activeStop);g.raceUpdate(.01)')
    outcome(a,b,1)
    print('1v1 shot and goal / basketball / route time / cleanup passed',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=__import__('pathlib').Path,default=ROOT)
    parser.add_argument('--rtc',action='store_true')
    parser.add_argument('--games',default='race,spar,badminton,flag,lights,shootout,extras,robot')
    args=parser.parse_args()
    with play(args.root.resolve(),args.rtc) as (a,b):
        for game in args.games.split(','):
            {'race':race,'ice':ice,'extras':extras,'robot':robot,'shootout':shootout,'lights':lights,'flag':flag,'badminton':badminton,'spar':spar}[game](a,b)
        disconnect(a,b)

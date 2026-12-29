import test from 'node:test'
import assert from 'node:assert/strict'
import {createSoccer,advanceSoccer,soccerInput,choosePlayer,TICK} from '../src/robot-soccer.js'
import {plays,legalDefender,crossing,indirectAt,ruling,ballFree} from '../src/robot-rules.js'
import {FIELD as f,ROBOT_SPEED} from '../src/robot-field.js'
import {dist} from '../src/math.js'

const zero={x:0,z:0,fast:false}
const forward={x:1,z:0,fast:false}
const run=(s,d,input=zero)=>advanceSoccer(s,d,input)
const close=(x,y,eps=1e-7)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y)
const spot=p=>[p.x,p.z]
const point=b=>[b.x,b.y,b.z,b.vx,b.vy,b.vz]
const ballAtOrigin=[0,f.ball,0,0,0,0]
const options=[3,5].flatMap(size=>['K1','T2'].flatMap(home=>['K1','T2'].map(away=>({size,home,away}))))
function open(opts={}){
 const s=createSoccer(opts)
 soccerInput(s,'KeyE')
 run(s,.99)
 assert.equal(s.phase,'live')
 assert.equal(s.restriction,null)
 return s
}
// Set up an ordinary loose ball near a line. All rulings and placements below
// happen through the normal fixed-step game; no calls to restart internals.
function launch(s,x,z,vx,vz,last,keep=false,y=.62){
 s.last=last;s.owner=null;s.guard=0
 if(!keep)s.restriction=null
 Object.assign(s.ball,{x,z,vx,vz,y,vy:0,target:null,shot:false,kicker:null,lock:0,curveTime:0})
 for(const p of s.players){p.skill=null;p.stun=p.cool=0}
 run(s,TICK)
 return s
}
const sideOut=(last=1,x=2,sign=1,size=3)=>launch(open({size}),x,4.6*sign,0,3*sign,last)
const endOut=(last,x,z,size=3)=>launch(open({size}),7.1*x,z,3*x,0,last)
function standOff(s){
 const k=s.setPlay
 assert.equal(s.last,null)
 assert.equal(s.owner,null)
 assert.deepEqual(point(s.ball),[k.x,f.ball,k.z,0,0,0])
 for(const p of s.teams[1-k.team]){
    assert.ok(legalDefender(k,p),JSON.stringify([k,p]))
    assert.ok(dist(p,s.ball)-p.rad>=1.5)
    if(k.kind==='kickoff')assert.ok(p.dir*p.x<=-p.rad)
    if(k.kind==='goalKick')assert.ok(p.x*Math.sign(k.x)+p.rad<4||Math.abs(p.z)-p.rad>3)
 }
 for(const a of s.players)for(const b of s.players)if(a.id<b.id)assert.ok(dist(a,b)>=a.rad+b.rad)
}
test('All 8 fixtures: an untouched ball stays protected for ten seconds, even after selecting a teammate',()=>{
 for(const opts of options){
    const s=createSoccer(opts),before=s.players.map(spot)
    run(s,2.77)
    standOff(s)
    soccerInput(s,'KeyQ')
    assert.notEqual(s.control,1)
    run(s,7.22)
    assert.equal(s.phase,'kickoff')
    assert.deepEqual(s.players.map(spot),before)
    assert.deepEqual(point(s.ball),ballAtOrigin)
    assert.equal(s.stats[1].tackles,0)
    run(s,.01)
    assert.equal(s.phase,'live')
    assert.equal(s.setPlay,null)
    assert.equal(s.owner,null)
    assert.ok(s.events.some(e=>e.event==='ballFree'))
    close(s.remaining,80)
 }
})
test('Holding to aim, queuing a pass and the wind-up do not release a restart',()=>{
 for(const opts of options){
    const s=createSoccer(opts),red=s.teams[1].map(spot)
    soccerInput(s,'Space')
    run(s,3.6,{x:0,z:-1,fast:true})
    soccerInput(s,'Space',false)
    run(s,.16)
    assert.equal(s.phase,'kickoff')
    assert.deepEqual(s.teams[1].map(spot),red)
    assert.deepEqual(point(s.ball),ballAtOrigin)
    run(s,.05)
    assert.equal(s.phase,'live');assert.equal(s.stats[0].shots,1)
    assert.ok(s.ball.x>.05)
    const p=createSoccer(opts)
    soccerInput(p,'KeyE')
    run(p,.1)
    assert.deepEqual(point(p.ball),ballAtOrigin)
    assert.equal(p.phase,'kickoff')
    run(p,.08)
    assert.equal(p.phase,'live');assert.ok(p.control!==1)
 }
})
test('First touch unlocks play but a second robot is needed to score from kick-off',()=>{
 const s=createSoccer()
 run(s,.12,forward)
 assert.equal(s.owner,1);assert.equal(s.restriction.id,1)
 launch(s,7.1,.63,2.6,0,0,true)
 assert.deepEqual(s.score,[0,0]);assert.equal(s.setPlay.kind,'goalKick')
 assert.equal(s.setPlay.team,1)
 const good=open()
 launch(good,7.1,.63,2.6,0,0,true)
 assert.deepEqual(good.score,[1,0])
})
test('Carried-over movement cannot silently take a new kick-off',()=>{
 const s=launch(open(),-7.1,.1,-3,0,1)
 run(s,4.1,forward)
 assert.equal(s.phase,'kickoff');assert.deepEqual(point(s.ball),ballAtOrigin)
 run(s,.1)
 run(s,.16,forward)
 assert.equal(s.phase,'live');assert.equal(s.last,0)
})
test('A light opening touch really moves the ball before either team can press',()=>{
 for(const opts of options)for(const input of [forward,{x:0,z:-1},{x:-1,z:1}]){
    const s=createSoccer(opts),before=s.teams[1].map(spot)
    for(let i=0;i<14&&s.setPlay;i++){
       run(s,TICK,input)
       assert.deepEqual(s.teams[1].map(spot),before)
       if(s.setPlay)assert.ok(Math.hypot(s.ball.x,s.ball.z)<f.line)
    }
    assert.equal(s.phase,'live');assert.equal(s.owner,1)
    assert.ok(Math.hypot(s.ball.x,s.ball.z)>=f.line-1e-9)
    assert.ok(s.ball.x*input.x+s.ball.z*input.z>0)
 }
})
test('After a blue goal, defensive controls cannot rush the red kick-off',()=>{
 for(const opts of options){
    const s=launch(open(opts),7.1,.63,2.6,0,0)
    run(s,2.4)
    assert.equal(s.setPlay.team,1)
    standOff(s)
    const before=s.players.map(spot)
    for(const code of ['KeyQ','Space','KeyE','KeyF']){
       soccerInput(s,code)
       run(s,.28,forward)
       soccerInput(s,code,false)
    }
    assert.deepEqual(s.players.map(spot),before)
    standOff(s)
    run(s,.36,forward)
    assert.equal(s.phase,'live');assert.equal(s.last,1)
    assert.equal(s.stats[1].passes,1)
 }
})
test('The ball must clear the whole stripe, in the air or on the ground, even at a corner',()=>{
 for(const sign of [-1,1]){
    assert.equal(crossing({x:0,z:sign*(4.5+f.ball),y:.7},0,4*sign,.7),null)
    assert.equal(crossing({x:sign*(7+f.ball),z:0,y:f.ball},6*sign,0,f.ball),null)
    const edge=crossing({x:6.97,z:4.62*sign,y:.5},6.85,4.58*sign,.5)
    assert.equal(edge.edge,'touch');close(edge.x,6.922);close(edge.z,4.5*sign)
    assert.equal(crossing({x:7.14,z:4.66*sign,y:.2},7.05,4.58*sign,.2).edge,'touch')
    assert.equal(crossing({x:7.14,z:4.66*sign,y:.2},7.1,4.50*sign,.2).edge,'end')
 }
})
test('Kick-ins go to the opponents of the last touch at the actual exit, even close to a corner',()=>{
 for(const size of [3,5])for(const z of [-1,1])for(const x of [-6.91,.482,6.937])for(const last of [0,1]){
    const s=sideOut(last,x,z,size)
    const k=s.setPlay
    assert.equal(k.kind,'kickIn');assert.equal(k.team,1-last)
    close(k.x,x);close(k.z,4.5*z)
    standOff(s)
    const before=s.players.map(spot)
    run(s,.94,forward)
    assert.deepEqual(s.players.map(spot),before)
    standOff(s)
 }
})
test('A kick-in must enter the pitch. With no kick, release the ball after 45 s',()=>{
 const s=sideOut(),k=s.setPlay
 run(s,44.99,{x:-1,z:-1,fast:true})
 assert.equal(s.phase,'restart');standOff(s)
 assert.equal(ballFree({...k,kicked:true},{x:k.x+1,z:k.z}),false)
 assert.equal(ballFree({...k,kicked:true},{x:k.x,z:k.z-.12}),true)
 run(s,.01)
 assert.equal(s.phase,'live');assert.equal(s.owner,null)
 // Opponents of the original kicker can score first after expiry.
 assert.equal(ruling({edge:'end',x:-7,z:.2,goal:true},1,s.restriction).kind,'goal')
})
test('A first touch over the line is judged immediately against the receiver',()=>{
 for(const home of ['K1','T2'])for(const sign of [-1,1]){
    const s=open({home})
    const p=s.players[1]
    p.x=3.51;p.z=sign*(4.5-p.rad);p.vx=p.vz=0;p.yaw=sign*Math.PI/2
    // A previous red pass rolls to a blue robot facing out of play.
    s.input={x:0,z:sign}
    s.owner=null;s.last=1
    Object.assign(s.ball,{x:p.x,z:p.z,y:f.ball,vx:0,vz:0,vy:0,lock:0,kicker:null,target:null})
    run(s,TICK,s.input)
    assert.equal(s.setPlay?.kind,'kickIn');assert.equal(s.setPlay.team,1)
    close(s.ball.x,3.51);close(s.ball.z,sign*4.5)
    standOff(s)
 }
})
test('Stationary kick-in, manual receiver selection, clean pass and a legal goal',()=>{
 for(const size of [3,5]){
    const s=sideOut(1,2.5,-1,size)
    const k=s.setPlay
    const mate=s.teams[0].find(q=>!q.keeper&&q.id!==k.taker)
    assert.ok(choosePlayer(s,mate.id))
    soccerInput(s,'KeyE')
    run(s,.10)
    standOff(s)
    run(s,.07)
    assert.equal(s.phase,'live');assert.equal(s.ball.target,mate.id)
    assert.ok(s.ball.z>k.z)
    assert.equal(s.restriction.id,k.taker)
    for(let i=0;i<180&&s.owner===null;i++)run(s,TICK)
    assert.notEqual(s.owner,null)
    assert.equal(s.restriction,null)
    launch(s,7.1,.6,3,0,0,true)
    assert.equal(s.score[0],1)
 }
})
test('Red also waits on the mark for kick-ins. A defending touch makes a later goal valid',()=>{
 for(const size of [3,5]){
    const s=sideOut(0,-2,1,size),before=s.players.map(spot)
    assert.equal(s.setPlay.team,1)
    soccerInput(s,'KeyE')
    run(s,1.25,forward)
    standOff(s);assert.deepEqual(s.players.map(spot),before)
    run(s,.15)
    assert.equal(s.restriction.team,1)
    const defender=s.players[1]
    launch(s,defender.x,defender.z,0,0,1,true,f.ball)
    assert.equal(s.owner,1);assert.equal(s.restriction,null)
    launch(s,-7.1,-.53,-2.6,0,0,true)
    assert.deepEqual(s.score,[0,1])
 }
})
test('Indirect kicks do not score directly, direct kicks can. A direct own goal yields a corner',()=>{
 for(const team of [0,1])for(const kind of Object.keys(plays)){
    const x=team?-7:7,r={kind,team,id:1}
    const normal=ruling({edge:'end',goal:true,x,z:1},team,r)
    assert.equal(normal.kind,['corner','goalKick'].includes(kind)?'goal':'goalKick')
    const own=ruling({edge:'end',goal:true,x:-x,z:-.51},team,r)
    assert.equal(own.kind,'corner');assert.equal(own.team,1-team)
 }
 const s=sideOut()
 soccerInput(s,'Space');soccerInput(s,'Space',false)
 run(s,.23)
 assert.equal(s.restriction.kind,'kickIn')
 launch(s,7.1,-.21,3,0,0,true)
 assert.equal(s.setPlay.kind,'goalKick');assert.deepEqual(s.score,[0,0])
})
test('Same-side goal-area corners, corner spots and full penalty-area clearance for both teams',()=>{
 for(const size of [3,5])for(const x of [-1,1])for(const z of [-1,1]){
    const attack=x>0?0:1
    for(const last of [attack,1-attack]){
       const s=endOut(last,x,z*3.47,size),k=s.setPlay
       const goal=last===attack
       assert.equal(k.kind,goal?'goalKick':'corner')
       assert.equal(k.team,1-last)
       assert.deepEqual(spot(s.ball),[x*(goal?6:7),z*(goal?2:4.5)])
       assert.equal(s.players[k.taker].keeper,goal)
       standOff(s)
       if(!k.team)soccerInput(s,'KeyE')
       run(s,k.team?1.44:.215)
       assert.equal(s.phase,'live')
       assert.equal(s.last,k.team)
       assert.ok(!s.players[s.control].keeper)
    }
 }
})
test('A second touch by the taker gives an indirect free kick at the infringement, with the area exception',()=>{
 for(const s of [sideOut(),endOut(1,1,-2.2),endOut(1,-1,3.42)]){
    const k=s.setPlay
    soccerInput(s,'KeyE')
    run(s,.155)
    assert.equal(s.phase,'live')
    // A post rebound is still the taker's ball until another robot touches it.
    const p=s.players[k.taker]
    p.x=1.05;p.z=-1.91
    Object.assign(s.ball,{x:1.05,z:-1.91,y:f.ball,vx:0,vz:0,vy:0,lock:0,target:null,shot:false})
    run(s,TICK)
    assert.equal(s.setPlay.kind,'indirect')
    assert.equal(s.setPlay.team,1)
    assert.deepEqual(spot(s.ball),[1.05,-1.91])
    standOff(s)
 }
 assert.deepEqual(spot(indirectAt(1,{x:-6,z:.66})),[-4,.66])
 assert.deepEqual(spot(indirectAt(0,{x:5.6,z:-1.82})),[4,-1.82])
})
test('Robot pace is reduced equally for both models. The clock and shot dynamics are not slowed',()=>{
 assert.equal(ROBOT_SPEED,.85)
 for(const home of ['T2','K1']){
    const s=createSoccer({home})
    run(s,.37,{x:1,z:0,fast:true})
    close(s.players[1].vx,((home==='K1'?2.35:2.21)+1.15)*.91*.85)
    close(s.remaining,90-Math.floor(.37/TICK)*TICK)
    const m=createSoccer({home})
    soccerInput(m,'Space')
    run(m,1)
    soccerInput(m,'Space',false)
    run(m,.19)
    assert.ok(m.ball.vx>12)
 }
})
test('A moving shot at the buzzer still counts. A ten-goal margin ends the game',()=>{
 const s=open()
 s.remaining=.018
 launch(s,6.87,.1,6,0,0)
 run(s,.15)
 assert.deepEqual(s.score,[1,0]);assert.equal(s.phase,'goal')
 run(s,3);assert.equal(s.phase,'done')
 const m=open()
 m.score[1]=9
 launch(m,-7.1,-.08,-5,0,1)
 run(m,2.7)
 assert.deepEqual(m.score,[0,10]);assert.equal(m.phase,'done')
})
test('48 full matches: every restart is legal and a received ball cannot escape between ticks',t=>{
 // Repeatable controls only. Send the ball down the wing in game 5,
 // then deliberately allow some restarts to expire in game 6.
 let seed=60517,ticks=0,goals=0,passes=0,shots=0
 const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 const counts={kickoff:0,kickIn:0,goalKick:0,corner:0,indirect:0}
 for(const home of ['T2','K1'])for(const away of ['K1','T2'])for(const size of [3,5]){
    for(let game=0;game<6;game++){
       const s=createSoccer({home,away,size,duration:180})
       let dir=zero,previous=null,shoot=0,positions=[],delay=0
       while(s.phase!=='done'&&s.time<190){
          const k=s.setPlay
          if(k!==previous){
             if(k){
                counts[k.kind]++
                standOff(s)
                positions=s.players.map(spot)
                delay=game===5&&!k.team&&random()<.3?46:random()*2.1+.16
             }
             previous=k
          }
          if(k){
             dir=zero
             if(!k.kicked){
                for(const p of s.players)assert.ok(p.x===positions[p.id][0]&&p.z===positions[p.id][1])
                assert.ok(s.ball.x===k.x&&s.ball.z===k.z)
             }
             if(delay>0)delay-=TICK
             else if(!k.team){
                if(random()<.25)soccerInput(s,'KeyQ')
                if(random()<.84)soccerInput(s,random()<.84?'KeyE':'KeyF')
                else{soccerInput(s,'Space');shoot=Math.floor(90*random())+2}
                delay=100
             }
          }else if(s.phase==='live'){
             if(random()<.019){
                dir={x:random()>.24?1:-1,z:Math.floor(random()*3)-1,fast:random()<.7}
                if(random()<.12)soccerInput(s,'KeyQ')
                if(random()<.59)soccerInput(s,random()<.7?'KeyE':'KeyF')
                if(random()<.36){soccerInput(s,'Space');shoot=Math.floor(70*random())+1}
             }
             if(game===4&&s.owner===s.control)dir={x:0,z:1,fast:true}
          }
          if(shoot&&!--shoot)soccerInput(s,'Space',false,dir)
          run(s,TICK,dir)
          for(const p of s.players)assert.ok(Number.isFinite(p.x+p.z+p.yaw+p.vx+p.vz))
          const b=s.ball
          assert.ok(Number.isFinite(b.x+b.y+b.z+b.vx+b.vy+b.vz))
          if(s.phase==='live')assert.ok(Math.abs(b.x)<=f.length/2+f.ball+1e-8&&Math.abs(b.z)<=f.width/2+f.ball+1e-8)
          if(s.owner!==null)assert.equal(s.last,s.players[s.owner].team)
          ticks++
       }
       assert.equal(s.phase,'done')
       goals+=s.score[0]+s.score[1]
       for(const stats of s.stats){shots+=stats.shots;passes+=stats.passes}
    }
 }
 assert.ok(counts.kickoff>=48&&counts.kickIn&&counts.corner&&counts.goalKick)
 t.diagnostic(JSON.stringify({ticks,goals,shots,passes,counts}))
})

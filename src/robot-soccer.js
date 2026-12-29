// A deterministic, metre-based small-sided game. There is no dependency
// on the scene, input devices or a particular display frame rate.
import {clamp,dist,lerp,wrap,PI} from './math.js'
import {FIELD,ROBOT_SPEED} from './robot-field.js'
import {plays,teamName,positionPlayers,ballFree,crossing,ruling,indirectAt} from './robot-rules.js'

const X=FIELD.length/2,Z=FIELD.width/2,G=FIELD.goal/2,R=FIELD.ball,H=FIELD.height,P=FIELD.post
export const TICK=1/120
const unit=(x,z)=>{const d=Math.hypot(x,z)||1;return {x:x/d,z:z/d}}
const dot=(a,b)=>a.x*b.x+a.z*b.z
const towards=(a,b)=>unit(b.x-a.x,b.z-a.z)
const nearest=(list,objective)=>{
 let best=null,score=Infinity
 for(const p of list){const f=objective(p);if(f<score){score=f;best=p}}
 return best
}
export const uniform=[1,9,7,10,4]
const teamStats=()=>({shots:0,saves:0,passes:0,completed:0,tackles:0,poss:0})
function unitFor(id,size,type){
 const team=Number(id>=size),slot=id%size,small=type==='K1'
 return {id,team,slot,type,number:uniform[slot],keeper:slot===0,dir:team?-1:1,x:0,z:0,vx:0,vz:0,
    yaw:team?PI:0,rad:small?.188:.218,foot:small?.309:.352,stamina:1,skill:null,cool:0,held:0,stun:0}
}
const kickoff3=[[-6.37,0],[-.36,0],[-2.64,1.64]]
const kickoff5=[[-6.37,0],[-.36,0],[-2.24,-2.45],[-2.27,2.47],[-4.23,-.15]]
function message(s,text,duration=1.2){
 s.text=text;s.messageTime=duration
}
function emit(s,event,who){
 s.events.push({event,who})
 if(s.events.length>24)s.events.shift()
}
// A second seat owns a separate selector, movement vector and strike queue.
// The ball, restarts, referee and all ten bodies still use one simulation.
const seat=(s,team)=>team?s.rival:s
function phase(s,name,wait,label){
 if(s.rival){s.rival.charge=null;s.rival.command=null}
 s.phase=name;s.wait=wait;s.charge=null;s.command=null
 message(s,label,wait+.08)
}
function resetBall(s,x,z){
 Object.assign(s.ball,{x,z,y:R,vx:0,vz:0,vy:0,lock:0,shot:false,target:null,kicker:null,kind:'',curl:0,curveTime:0})
}
function select(s,p,auto=false){
 if(!p||p.keeper&&p.id!==s.setPlay?.taker)return
 const c=seat(s,p.team)
 if(c&&p.id!==c.control){
    c.charge=null;c.command=null;c.control=p.id;c.selectedAt=s.time
    if(!auto)c.manualUntil=s.time+1.25
 }
}
function give(s,p,protect=.18){
 const b=s.ball,rule=s.restriction
 if(rule){
    // After timeout the first defending touch cancels the indirect rule.
    if(rule.id===null&&p.team===rule.team)rule.id=p.id
    else if(rule.id!==p.id)s.restriction=null
 }
 if(b.target===p.id&&b.kicker!==null&&s.players[b.kicker].team===p.team)s.stats[p.team].completed++
 s.owner=p.id;s.last=p.team;p.held=0;s.guard=protect
 b.target=null;b.kicker=null;b.shot=false;b.kind='';b.curl=b.curveTime=0;b.y=R;b.vy=b.vx=b.vz=0
 select(s,p,true)
 if(p.id!==s.control){s.charge=null;s.command=null}
 if(s.rival&&p.id!==s.rival.control){s.rival.charge=null;s.rival.command=null}
}
function holdAtFoot(s,p){
 const b=s.ball,k=p.foot+.035*Math.min(1,Math.hypot(p.vx,p.vz))*Math.sin(p.held*14)
 b.x=p.x+Math.cos(p.yaw)*k
 b.z=p.z+Math.sin(p.yaw)*k
 b.y=R
 b.vx=p.vx;b.vz=p.vz
}
function center(s,team){
 for(const p of s.players){
    const [x,z]=(s.size===3?kickoff3:kickoff5)[p.slot]
    const spacing=team!==p.team&&p.slot===1?1.66:0
    Object.assign(p,{x:p.dir*(x-spacing),z:p.dir*z,vx:0,vz:0,yaw:p.team?PI:0,
       stamina:Math.min(1,p.stamina+.25),stun:0,cool:0,skill:null,held:0})
 }
 setPiece(s,{kind:'kickoff',team,x:0,z:0})
}
export function createSoccer(options={}){
 const size=Number(options.size)===5?5:3,home=options.home==='T2'?'T2':'K1',away=options.away==='K1'?'K1':'T2'
 const duration=Number(options.duration)||90
 const players=Array.from({length:size*2},(_,i)=>unitFor(i,size,i>=size?away:home))
 const s={home,away,size,duration,remaining:duration,players,teams:[players.slice(0,size),players.slice(size)],
    control:1,selectedAt:0,manualUntil:0,charge:null,command:null,owner:null,last:null,guard:0,ball:{},
    setPlay:null,restriction:null,added:0,
    phase:'',wait:0,score:[0,0],stats:[teamStats(),teamStats()],time:0,accumulator:0,
    text:'',messageTime:0,events:[],lastGoal:null,input:{x:0,z:0,fast:false}}
 if(options.paired)s.rival={control:size+1,selectedAt:0,manualUntil:0,charge:null,command:null,input:{x:0,z:0,fast:false}}
 center(s,0)
 return s
}
function gap(s,p,q){
 // Distance to the nearest obstruction along the passing lane.
 const u=q.x-p.x,v=q.z-p.z,d=u*u+v*v
 let lane=4
 for(const o of s.teams[1-p.team]){
    const t=((o.x-p.x)*u+(o.z-p.z)*v)/(d||1)
    if(t<=.06||t>.99)continue
    lane=Math.min(lane,Math.hypot(o.x-p.x-u*t,o.z-p.z-v*t))
 }
 return lane
}
export function passTarget(s,p=s.players[s.control],input=s.input,through=false){
 const dir=unit(input.x,input.z),direct=input.x**2+input.z**2>.06
 return nearest(s.teams[p.team],q=>{
    if(q===p||q.keeper)return Infinity
    const forward=(q.x-p.x)*p.dir
    const align=direct?dot(towards(p,q),dir):0
    return dist(p,q)*.17-(through?.5:.23)*forward-3.9*align+Math.max(0,1.24-gap(s,p,q))*(direct?.8:2.2)+q.stun*3
 })
}
export function aimGoal(s,p,dir=s.input){
 // Left/right on the controller moves along the pitch. Up/down requests
 // the far/near post. Neutral bias goes to the side the keeper has left open.
 const keeper=s.teams[1-p.team][0]
 const open=Math.abs(keeper.z)<.042?(p.z>0?-1:1):-Math.sign(keeper.z)
 const bias=clamp(.865+.095*Math.cos(s.time*2.2)-Math.abs(p.vz)*.033,.697,.96)
 return {x:X*p.dir,z:Math.abs(dir.z)>.18?Math.sign(dir.z)*(G-.214):open*bias}
}
export function choosePlayer(s,id,team=0){
 const q=s.players[id],c=seat(s,team)
 if(!c||!q||q.keeper||q.team!==team||c.control===id||s.phase==='goal'||s.phase==='done')return false
 select(s,q)
 emit(s,'switch',id)
 return true
}
function switchPlayer(s,input,team){
 const c=seat(s,team)
 const from=s.players[c.control],dir=unit(input.x,input.z)
 const manual=input.x**2+input.z**2>.06
 const list=s.teams[team].filter(q=>!q.keeper&&q!==from)
 const p=nearest(list,q=>{
    if(manual)return -dot(towards(from,q),dir)*4+dist(from,q)*.2
    if(s.time-c.selectedAt<.46&&c.manualUntil>s.time)return (q.slot-from.slot+s.size-1)%(s.size-1)
    return dist(q,s.ball)+q.stun*2
 })
 choosePlayer(s,p?.id,team)
}
// Digital press/release events are intentionally separate from fixed steps.
// A quick tap between two frames queues the strike rather than losing it.
export function soccerInput(s,code,down=true,input=s.input,team=0){
 const c=seat(s,team)
 if(!c)return
 if(code==='KeyQ'&&down){switchPlayer(s,input,team);return}
 if(s.setPlay){
    const k=s.setPlay
    if(k.team!==team||k.kicked||k.dribble||s.players[k.taker].skill)return
    if(code==='Space'){
       if(down)c.charge??=0
       else if(c.charge!==null){
          c.command={kind:'shot',dir:{...input},power:clamp(.13+c.charge/.87,0,1)}
          c.charge=null
       }
    }else if(down&&(code==='KeyE'||code==='KeyF')){
       c.charge=null
       c.command={kind:code==='KeyE'?'pass':'through',dir:{...input}}
    }
    return
 }
 if(s.phase!=='live')return
 const p=s.players[c.control]
 if(!down&&code==='Space'&&c.charge!==null){
    c.command={id:p.id,kind:'shot',power:clamp(.13+c.charge/.87,0,1),dir:{...input},expire:s.time+.23}
    c.charge=null;return
 }
 if(!down||p.stun>0)return
 if(code==='Space'){
    if(s.owner===p.id||s.owner===null&&dist(s.ball,p)<1.36)c.charge??=0
    else if(s.owner!==null&&s.players[s.owner].team!==team)tackle(s,p,input)
 }else if(code==='KeyE'||code==='KeyF'){
    c.charge=null
    if(s.owner===p.id||s.owner===null&&dist(p,s.ball)<1.24){
       c.command={id:p.id,kind:code==='KeyF'?'through':'pass',dir:{...input},expire:s.time+.33}
    }else if(s.owner!==null&&s.players[s.owner].team===team){
       const o=s.players[s.owner]
       if(o.held>.13)wind(s,o,'pass',p)
    }else tackle(s,p,input)
 }
}
function tackle(s,p,input){
 if(p.cool>0||p.skill||p.stun>0)return
 const toward=dist(p,s.ball)<1.36||!input||Math.hypot(input.x,input.z)<.1?towards(p,s.ball):unit(input.x,input.z)
 p.skill={kind:'tackle',age:0,duration:.42,dx:toward.x,dz:toward.z}
 p.yaw=Math.atan2(toward.z,toward.x);p.cool=.94
}
function wind(s,p,kind,target,power=.5){
 if(p.skill||p.stun||(s.owner!==p.id&&s.setPlay?.taker!==p.id))return false
 const shot=kind==='shot'
 if(!target)return false
 const release=shot?.172:.112
 p.skill={kind,age:0,duration:release+(shot?.32:.205),release,target:shot?{...target}:target.id,power}
 p.yaw=Math.atan2(target.z-p.z,target.x-p.x)
 return true
}
function kick(s,p,a){
 const k=s.setPlay
 if(s.owner!==p.id&&k?.taker!==p.id)return
 const shot=a.kind==='shot',lead=a.kind==='through',b=s.ball,d=p.dir
 const q=shot?a.target:s.players[a.target]
 const length=dist(p,q)
 const speed=shot?6.9+a.power*6.15+(p.type==='T2'?.44:0):clamp(3.45+length*.69+(lead?1.18:0),4.2,9.1)
 const predict=shot?0:Math.min(.43,length/speed*.61)
 const unbounded=q.x+predict*(q.vx||0)+(lead?1.12*d:0)
 const x=shot?q.x:clamp(unbounded,-6.56,6.56)
 const z=shot?q.z:clamp(q.z+predict*q.vz,-4.12,4.12)
 // Starts from the mark, even when the taker is standing outside a line.
 const origin=k||p
 const aim=unit(x-origin.x,z-origin.z)
 p.yaw=Math.atan2(aim.z,aim.x)
 if(k)k.kicked=true
 else{b.x=p.x+aim.x*p.foot;b.z=p.z+aim.z*p.foot}
 const fly=Math.max(.12,Math.hypot(x-b.x,z-b.z)/speed)
 const height=.08+a.power*a.power*1.22
 b.vx=aim.x*speed;b.vz=aim.z*speed
 b.curl=b.curveTime=0
 if(k?.kind==='corner'&&shot){
    // Bend inwards first, then curl back across the face of goal.
    b.vx=-d*(2.65+1.12*a.power)
    b.curl=-2*b.vx/fly;b.curveTime=fly+.16
 }
 // A tap must stay low even from midfield, where a trajectory computed
 // solely to reach the goal line would turn a gentle kick into a lob.
 b.vy=shot?Math.min(4.8,.9+a.power*5.45,height/fly+4.91*fly):p.keeper?clamp(fly*4.2,2.8,4.52):lead?1.53:.55
 b.y=R;b.lock=.215;b.kicker=p.id;b.target=shot?null:q.id;b.shot=shot;b.kind=a.kind
 s.owner=null;s.last=p.team;s.guard=0
 if(shot){
    s.stats[p.team].shots++
    if(p.keeper)select(s,passTarget(s,p,seat(s,p.team)?.input||s.input),true)
 }
 else{
    s.stats[p.team].passes++
    select(s,q,true)
 }
 emit(s,shot?'shot':'pass',p.id)
}
function advanceSkill(s,p,dt){
 const a=p.skill
 if(!a)return
 a.age+=dt
 if(a.kind==='tackle'){
    if(a.age<.225&&s.owner!==null&&!s.guard){
       const q=s.players[s.owner],toward=towards(p,s.ball)
       if(!q.keeper&&q.team!==p.team&&dist(p,s.ball)<(p.type==='K1'?.683:.705)&&dot(toward,{x:a.dx,z:a.dz})>-.12&&s.ball.y<.32){
          q.stun=.384;q.skill=null;p.skill=null;p.stamina=Math.max(0,p.stamina-.083)
          p.yaw=Math.atan2(a.dz,a.dx)
          give(s,p,.44);s.stats[p.team].tackles++
          message(s,p.team?'红方断球':'抢断成功',.67)
          emit(s,'tackle',p.id)
       }
    }
 }else if(a.release&&a.age>=a.release&&!a.hit){
    a.hit=true;kick(s,p,a)
 }
 if(a.age>=a.duration)p.skill=null
}
function run(p,x,z,pace,dt){
 let k=pace
 const a=p.skill
 if(p.stun>0)k=0
 if(a?.kind==='tackle'){x=a.dx;z=a.dz;k=a.age<.191?3.33:.26}
 else if(a)k*=a.kind==='save'?.48:a.hit?.47:.08
 const len=Math.hypot(x,z)||1,acc=p.keeper?16:p.type==='K1'?13.6:11.4
 k*=ROBOT_SPEED
 const u=k*x/len,v=k*z/len
 const dv=Math.hypot(u-p.vx,v-p.vz)
 const alpha=Math.min(1,acc*ROBOT_SPEED*dt/(dv||1))
 p.vx=lerp(p.vx,u,alpha);p.vz=lerp(p.vz,v,alpha)
 p.x+=p.vx*dt;p.z+=p.vz*dt
 if(!p.keeper&&k>.03&&!a){
    const dest=Math.atan2(z,x)
    p.yaw=wrap(p.yaw+clamp(wrap(dest-p.yaw),-10*dt,10*dt))
 }
}
function navigate(p,x,z,speed,dt,brake=3.75){
 const d=Math.hypot(x-p.x,z-p.z)
 run(p,x-p.x,z-p.z,Math.min(speed,d*brake),dt)
}
function closestThreat(s,p){
 return nearest(s.teams[1-p.team],q=>q.keeper?Infinity:dist(p,q))
}
function goalie(s,p,dt){
 const b=s.ball,dir=p.dir,x=-dir*6.4
 if(s.owner===p.id){
    run(p,0,0,0,dt)
    if(p.held>.64&&!p.skill)wind(s,p,'pass',passTarget(s,p,{x:dir,z:0}))
    return
 }
 const coming=b.vx*dir<-.5&&s.owner===null
 const lead=coming?clamp((x-b.x)/b.vx,0,.051):0
 const target=clamp((b.z+b.vz*lead)*(coming?.72:.58),-.975,.975)
 navigate(p,x+clamp((6+b.x*dir)*.06,0,.29)*dir,target,coming?1.44:1.83,dt,6)
 p.yaw=p.team?PI:0
}
function aiWithBall(s,p,dt){
 const q=closestThreat(s,p),d=dist(q,p),dir=p.dir,close=X-p.x*dir
 const wide=s.size===5
 const pressure=q.x*dir>p.x*dir-.21&&d<(wide?1.85:1.3)
 if(!p.skill&&p.stun===0&&p.held>(wide?.18:.27)){
    const aim=aimGoal(s,p,{z:0})
    if((close<3.45||close<4.46&&pressure)&&Math.abs(p.z)<3.35&&p.held>.34){
       aim.z*=.92+.22*Math.sin(s.time*2.68+p.id)
       wind(s,p,'shot',aim,.3+.46*(.5+.5*Math.sin(s.time*3.1)))
    }else if(pressure||p.held>2.64){
       // With both wings available, look for an open lane even if the
       // recipient is square or slightly behind the player in possession.
       const to=passTarget(s,p,{x:wide&&pressure?0:dir,z:0})
       if(to&&gap(s,p,to)>.43&&((to.x-p.x)*dir>-.8||pressure)&&dist(p,to)>1.3)
          wind(s,p,pressure?'pass':'through',to)
    }
 }
 const avoid=pressure?(p.z>=q.z?1:-1)*Math.min(1.62,1.44/d):0
 const line=Math.sin(p.id*1.8+s.time*.64)*.83
 navigate(p,dir*6.49,clamp(line+avoid*2,-3.5,3.5),p.type==='K1'?1.91:1.84,dt)
}
function aiOffBall(s,p,dt,role){
 const b=s.ball,d=p.dir,distBall=dist(b,p),opp=s.owner!==null&&s.players[s.owner].team!==p.team
 if(role===p.id||s.owner===null&&b.target===p.id){
    const time=Math.min(.49,distBall*.124)
    const x=clamp(b.x+b.vx*time,-6.83,6.83),z=clamp(b.z+b.vz*time,-4.33,4.33)
    if(opp&&distBall<.98&&p.cool===0&&s.guard===0&&!s.players[s.owner].keeper){
       tackle(s,p)
    }
    navigate(p,x,z,opp?2.38:2.54,dt,6.6)
    return
 }
 const attack=s.owner!==null?!opp:s.last===p.team
 const zone=b.x*d
 let x,z
 if(attack){
    if(p.slot===4){x=clamp(zone-3.08,-5.48,.48);z=-b.z*.23}
    else if(p.slot===1){x=clamp(zone+2.74,-.86,5.97);z=clamp(-b.z*.51,-1.62,1.62)}
    else if(s.size===3){x=clamp(zone+1.19,-2.85,5.69);z=b.z>.4?-2.37:2.37}
    else{x=clamp(zone+.92,-3.2,5.55);z=d*(p.slot===2?-2.65:2.65)}
 }else{
    x=clamp(zone*.71-(p.slot===4?2.92:1.74),-5.69,1.49)
    // Mirror the wings with the kick-off formation instead of crossing
    // both red wide players through their striker on every restart.
    z=clamp(b.z*.43+d*(s.size===3?0:p.slot===2?-1.83:p.slot===3?1.83:0),-3.41,3.41)
    if(p.slot===4)z*=.48
 }
 navigate(p,x*d,z,attack?1.94:2.25,dt)
 if(Math.hypot(p.vx,p.vz)<.24&&!p.skill)p.yaw=Math.atan2(b.z-p.z,b.x-p.x)
}
function user(s,p,dt){
 const c=seat(s,p.team),{x,z,fast}=c.input,has=s.owner===p.id
 const force=Math.min(1,Math.hypot(x,z)),burst=fast&&force>.3&&p.stamina>.065
 p.stamina=clamp(p.stamina+(burst?-.262:.154)*dt,0,1)
 let pace=force*((p.type==='K1'?2.35:2.21)+(burst?1.15:0))*(has?.91:1)
 if(c.charge!==null)pace*=.66
 if(!force&&!has&&s.owner===null&&s.ball.target===p.id){
    const t=clamp(dist(p,s.ball)*.092,0,.39)
    navigate(p,s.ball.x+s.ball.vx*t,s.ball.z+s.ball.vz*t,2.57,dt,5.4)
 }else run(p,x,z,pace,dt)
 if(!force&&!has&&!p.skill)p.yaw=Math.atan2(s.ball.z-p.z,s.ball.x-p.x)
}
function separate(s){
 for(let i=1;i<s.players.length;i++){
    const a=s.players[i]
    for(let j=0;j<i;j++){
       const b=s.players[j],d=dist(a,b)
       // Give the keeper room to put the ball back into play after a save.
       const restart=(a.keeper&&s.owner===a.id)||(b.keeper&&s.owner===b.id)
       const pen=(restart?1.23:a.rad+b.rad+.048)-d
       if(pen<=0)continue
       const u=d?(a.x-b.x)/d:1,v=d?(a.z-b.z)/d:0
       const k=a.keeper?.1:b.keeper?.9:.5
       a.x+=u*pen*k;a.z+=v*pen*k
       b.x-=u*pen*(1-k);b.z-=v*pen*(1-k)
    }
 }
 for(const p of s.players){
    // A player taking a corner can start slightly outside the lines.
    // Walk that short distance back instead of snapping over the ball.
    const x=clamp(p.x,-X+p.rad,X-p.rad),z=clamp(p.z,-Z+p.rad,Z-p.rad)
    if(p.returning){
       const d=Math.hypot(p.x-x,p.z-z)
       const t=Math.min(1,1.7*ROBOT_SPEED*TICK/(d||1))
       p.x=lerp(p.x,x,t);p.z=lerp(p.z,z,t)
       if(d<.015)p.returning=false
    }else{p.x=x;p.z=z}
 }
}
function goal(s,team){
 s.score[team]++
 s.lastGoal={team,id:s.ball.kicker??s.owner,time:s.time}
 s.owner=null;s.restriction=null;s.setPlay=null
 phase(s,'goal',2.31,(team?'红方':'蓝方')+'进球！')
 emit(s,'goal',team)
}
function setPiece(s,at){
 const {team,kind,x,z}=at,def=plays[kind]
 const players=s.teams[team]
 const p=kind==='kickoff'?players[1]:kind==='goalKick'?players[0]:
    nearest(players,q=>q.keeper?Infinity:dist(q,at))
 const k=s.setPlay={...at,taker:p.id,limit:def.seconds,kicked:false,dribble:false,
    neutral:Math.hypot((seat(s,team)||s).input.x,(seat(s,team)||s).input.z)<=.18}
 phase(s,kind==='kickoff'?'kickoff':'restart',k.limit,teamName(team)+def.name)
 s.restriction=null;s.owner=null;s.last=null;s.guard=0;s.messageTime=0
 resetBall(s,x,z)
 positionPlayers(s,k)
 const blue=kind==='kickoff'?s.teams[0][1]:nearest(s.teams[0],q=>q.keeper?Infinity:dist(q,k))
 select(s,team?blue:p,true)
 if(s.rival){
    select(s,team?p:kind==='kickoff'?s.teams[1][1]:nearest(s.teams[1],q=>q.keeper?Infinity:dist(q,k)),true)
    s.rival.manualUntil=0
 }
 s.manualUntil=0
 emit(s,'restart',p.id)
}
function boundary(s,px,pz,py){
 const exit=crossing(s.ball,px,pz,py)
 if(!exit)return false
 const next=ruling(exit,s.last,s.restriction)
 if(next.kind==='goal')goal(s,next.team)
 else setPiece(s,next)
 return true
}
function freeBall(s,expired){
 const k=s.setPlay,p=s.players[k.taker]
 s.phase='live';s.wait=0;s.setPlay=null;s.command=null;s.charge=null
 if(s.rival){s.rival.command=null;s.rival.charge=null}
 // Touch history outlives the short contact debounce on the ball.
 s.restriction={kind:k.kind,team:k.team,id:expired?null:p.id,expired}
 if(expired){
    p.skill=null
    s.owner=null;s.last=null
    if(p.keeper)select(s,passTarget(s,p,seat(s,p.team)?.input||s.input),true)
    message(s,'发球时间到 · 双方可争球',1.45)
 }else if(k.dribble){
    give(s,p,.15)
    holdAtFoot(s,p)
 }else s.messageTime=0
 emit(s,'ballFree',p.id)
}
// During the dead ball the indicated taker is not yet in possession.
// Neither elapsed UI time, cycling players, nor charging a shot is a touch.
function advanceSetPiece(s,dt){
 const k=s.setPlay,p=s.players[k.taker],b=s.ball
 s.wait=Math.max(0,s.wait-dt)
 const elapsed=k.limit-s.wait,ctrl=seat(s,k.team),local=ctrl||s
 if(Math.hypot(local.input.x,local.input.z)<=.18)k.neutral=true
 if(local.charge!==null)local.charge=Math.min(.87,local.charge+dt)
 if(!p.skill&&!k.dribble&&!k.kicked){
    if(ctrl&&local.command){
       const c=local.command,shot=c.kind==='shot'
       const target=shot?aimGoal(s,p,c.dir):local.control!==p.id?s.players[local.control]:
          passTarget(s,p,c.dir,c.kind==='through')
       wind(s,p,c.kind,target,c.power)
       local.command=null
    }else if(!ctrl&&elapsed>=(k.kind==='kickoff'?1.35:1.22)){
       let mate=passTarget(s,p,{x:0,z:0})
       if(k.kind==='kickoff'&&s.size===5){
          const slot=[4,3,2,4,2,3][Math.max(0,s.score[0]-1)%6]
          const option=s.teams[1][slot]
          if(gap(s,p,option)>.49)mate=option
       }
       wind(s,p,'pass',mate)
    }else if(ctrl&&k.kind==='kickoff'&&k.neutral&&local.control===p.id&&local.charge===null&&
       Math.hypot(local.input.x,local.input.z)>.18){
       // Deliberate movement at the centre mark is a short first touch.
       // On other restarts the stick aims the pass, keeping the ball still.
       k.dribble=true;k.kicked=true
       const n=unit(local.input.x,local.input.z)
       b.vx=n.x*.9;b.vz=n.z*.9
       b.kicker=p.id;s.last=p.team
    }
 }
 if(p.skill)advanceSkill(s,p,dt)
 if(k.kicked){
    const px=b.x,pz=b.z,py=b.y
    moveBall(b,dt)
    // Follow the opening tap so attaching the ball to the foot cannot
    // pull it back to the centre mark on the first frame of live play.
    if(k.dribble){p.x+=b.x-px;p.z+=b.z-pz}
    if(ballFree(k,b)){
       freeBall(s,false)
       boundary(s,px,pz,py)
       return
    }
    if(k.kind==='kickIn'&&(crossing(b,px,pz,py)||Math.hypot(b.vx,b.vz)<.01)){
       setPiece(s,{kind:k.kind,team:1-k.team,x:k.x,z:k.z,reason:'未发入场内'})
       return
    }
 }
 if(s.wait<=1e-8)freeBall(s,!k.kicked)
}
function moveBall(b,dt){
 if(b.curveTime>0){
    b.vx+=b.curl*Math.min(dt,b.curveTime)
    b.curveTime-=dt
 }
 b.x+=b.vx*dt;b.z+=b.vz*dt
 b.y+=b.vy*dt-4.905*dt*dt;b.vy-=9.81*dt
 if(b.y<=R){b.y=R;b.vy=b.vy<-.76?-b.vy*.387:0}
 const speed=Math.hypot(b.vx,b.vz)
 if(speed){
    const factor=Math.max(0,1-(b.y<=R?1.94:.36)*dt/speed)
    b.vx*=factor;b.vz*=factor
 }
}
function frame(b){
 const dx=Math.abs(b.x)-X,dz=Math.abs(b.z)-G-P,dy=b.y-H-P
 if(Math.abs(dx)>R+P||b.x*b.vx<=0)return
 if((b.y<H+P&&dx*dx+dz*dz<(R+P)**2)||(dz<0&&dx*dx+dy*dy<(R+P)**2)){
    b.x=Math.sign(b.x)*(X-R-P-.006);b.vx*=-.64;b.vz*=.7;b.shot=false;b.curveTime=0
 }
}
function intercept(s){
 const b=s.ball
 if(b.kicker!==null&&s.players[b.kicker].keeper&&b.lock>.055)return
 const p=nearest(s.players,q=>{
    if(q.stun>0||q.id===b.kicker&&b.lock>0)return Infinity
    const d=dist(q,b)
    if(q.keeper){
       if(q.dir*b.vx>=0&&b.shot)return Infinity
       const reach=(q.type==='K1'?.451:.477)-(q.skill?.kind==='save'?.11:0)
       if(Math.abs(q.x-b.x)>.276||Math.abs(b.z-q.z)>reach||b.y>(q.type==='K1'?.913:1.241))return Infinity
    }else{
       const rad=b.shot?.225:q.id===b.target?.52:.383
       if(d>rad||b.y>(b.shot?.351:.466))return Infinity
    }
    return d
 })
 if(!p)return
 const rule=s.restriction
 if(rule&&rule.kind!=='kickoff'&&!rule.expired&&rule.id===p.id&&s.size>=3){
    setPiece(s,indirectAt(1-p.team,b))
    return
 }
 const saved=p.keeper&&b.shot&&p.team!==s.last
 if(saved){
    p.skill={kind:'save',age:0,duration:.43,side:Math.sign((b.z-p.z)*p.dir)||1}
    s.stats[p.team].saves++
    message(s,'门将扑救',.67);emit(s,'save',p.id)
 }
 const from=s.last,px=b.x,pz=b.z,py=b.y
 give(s,p,p.keeper?.78:.247)
 if(from!==p.team&&!p.keeper)emit(s,'intercept',p.id)
 holdAtFoot(s,p)
 // The receiving foot can redirect a ball across the line on this very
 // tick. Judge that separate segment with the receiver as last touch.
 boundary(s,px,pz,py)
}
function finish(s){
 s.setPlay=null;s.restriction=null
 phase(s,'done',0,'终场')
 emit(s,'done',null)
}
function step(s,dt){
 s.time+=dt
 if(s.messageTime>0)s.messageTime-=dt
 s.remaining=Math.max(0,s.remaining-dt)
 if(s.remaining<1e-8)s.remaining=0
 if(s.phase==='goal'){
    s.wait-=dt
    moveBall(s.ball,dt)
    if(Math.abs(s.ball.x)>X+FIELD.depth-.17){
       s.ball.x=Math.sign(s.ball.x)*(X+FIELD.depth-.17);s.ball.vx=0
    }
    s.ball.z=clamp(s.ball.z,-G+R,G-R);s.ball.y=Math.min(s.ball.y,H-R)
    if(s.wait<=0){
       if(!s.remaining||Math.abs(s.score[0]-s.score[1])>=10)finish(s)
       else center(s,1-s.lastGoal.team)
    }
    return
 }
 if(s.setPlay){
    advanceSetPiece(s,dt)
    if(!s.remaining&&s.setPlay)finish(s)
    return
 }
 const px=s.ball.x,pz=s.ball.z,py=s.ball.y
 s.guard=Math.max(0,s.guard-dt);s.ball.lock=Math.max(0,s.ball.lock-dt)
 for(const ctrl of s.rival?[s,s.rival]:[s]){
    if(ctrl.charge!==null)ctrl.charge=Math.min(.87,ctrl.charge+dt)
    if(ctrl.command){
       const c=ctrl.command,p=s.players[c.id]
       if(s.time>c.expire||p.id!==ctrl.control)ctrl.command=null
       else if(s.owner===p.id){
          const target=c.kind==='shot'?aimGoal(s,p,c.dir):passTarget(s,p,c.dir,c.kind==='through')
          if(wind(s,p,c.kind,target,c.power))ctrl.command=null
       }
    }
 }
 for(const p of s.players){
    p.cool=Math.max(0,p.cool-dt);p.stun=Math.max(0,p.stun-dt)
    if(p.id===s.owner)p.held+=dt
    advanceSkill(s,p,dt)
 }
 const owner=s.players[s.owner]
 if(owner)s.stats[owner.team].poss+=dt
 for(const team of [0,1]){
    // Don't send all ten to the ball. One presses, the others hold lanes.
    const id=seat(s,team)?.control
    const skip=id!=null&&(dist(s.players[id],s.ball)<1.35||s.ball.target===id)
    const role=skip||owner?.keeper||owner?.team===team||s.guard>.64?null:nearest(s.teams[team],q=>q.keeper||q.id===id?Infinity:dist(q,s.ball)+q.stun*3)
    for(const p of s.teams[team]){
       if(p.keeper)goalie(s,p,dt)
       else if(p.id===id)user(s,p,dt)
       else if(p===owner)aiWithBall(s,p,dt)
       else aiOffBall(s,p,dt,role?.id)
    }
 }
 separate(s)
 if(owner){
    holdAtFoot(s,owner)
    const keeper=s.teams[1-owner.team][0]
    if(!owner.keeper&&dist(keeper,s.ball)<.52&&owner.held>.09){
       owner.stun=.24;owner.skill=null
       give(s,keeper,.78);holdAtFoot(s,keeper)
       message(s,'门将出击',.64)
    }
 }
 else{moveBall(s.ball,dt);frame(s.ball)}
 if(!boundary(s,px,pz,py)&&!owner)intercept(s)
 if(!s.remaining&&s.phase!=='goal'){
    // Let an in-flight last shot finish, but do not start a fresh attack.
    s.added+=dt
    const b=s.ball
    if(s.phase!=='live'||s.owner!==null||s.added>=4||
       (Math.hypot(b.vx,b.vz)<.02&&b.y<=R&&b.vy===0))finish(s)
 }
}
export function advanceSoccer(s,dt,input=s.input){
 s.input=input
 if(s.phase==='done')return
 s.accumulator+=dt
 while(s.accumulator>=TICK-1e-10&&s.phase!=='done'){
    s.accumulator-=TICK
    step(s,TICK)
 }
}

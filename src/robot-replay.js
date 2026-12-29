// Keep the latest goal in memory at ~30 Hz. Review interpolates copies of
// simulation state. It cannot move the clock, update statistics or award goals.
import {clamp,lerp,wrap} from './math.js'
const snapshot=m=>({
 time:m.time,phase:m.phase,wait:m.wait,control:m.control,owner:m.owner,charge:null,
 ball:{...m.ball},lastGoal:m.lastGoal,
 players:m.players.map(p=>({...p,skill:p.skill?{...p.skill}:null}))
})
export function recordAction(s){
 const m=s.sim
 if(m.phase==='kickoff'||m.phase==='restart'){s.buffer=null;return}
 if(m.phase!=='live'&&m.phase!=='goal')return
 const frames=s.buffer??=[]
 if(m.phase==='goal'&&s.goalClip?.at(-1).lastGoal===m.lastGoal&&m.time-m.lastGoal.time>.73)return
 if(frames.length&&m.phase===frames.at(-1).phase&&m.time-frames.at(-1).time<1/30-.0001)return
 frames.push(snapshot(m))
 if(m.phase==='goal'){
    if(frames.length>1)s.goalClip=frames
 }else while(frames[0].time<m.time-2.36)frames.shift()
}
function blend(a,b,t){
 const f={...a}
 for(const k of ['x','y','z','vx','vz'])if(k in a)f[k]=lerp(a[k],b[k],t)
 if('yaw' in a)f.yaw=a.yaw+wrap(b.yaw-a.yaw)*t
 if(a.skill&&a.skill.kind===b.skill?.kind)f.skill={...a.skill,age:lerp(a.skill.age,b.skill.age,t)}
 return f
}
export function reviewFrame(frames,t){
 const first=frames[0],last=frames.at(-1)
 const time=first.time+t*.55
 if(time>=last.time)return last
 let i=1
 while(frames[i].time<time)i++
 const a=frames[i-1],b=frames[i],k=clamp((time-a.time)/(b.time-a.time),0,1)
 return {...a,time,wait:lerp(a.wait,b.wait,k),ball:blend(a.ball,b.ball,k),players:a.players.map((p,j)=>blend(p,b.players[j],k))}
}
export function beginReview(s){
 if(!s.goalClip?.length)return false
 const frames=s.goalClip
 s.replay={view:frames[0],seconds:0,duration:(frames.at(-1).time-frames[0].time)/.55+.44,
    side:frames.at(-1).lastGoal.team===0?1:-1}
 s.hud=false
 return true
}
export function advanceReview(s,dt){
 const r=s.replay
 r.seconds+=dt
 r.view=reviewFrame(s.goalClip,r.seconds)
 return r.seconds>=r.duration
}

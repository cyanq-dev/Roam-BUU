import {PairControls,nums,fixed} from './pair-controls.js'
import {shuttleAt} from './shuttle.js'
import {clamp} from './math.js'

const strokes=['','serve','clear','drop','smash']
const phases=['serve','play','point','done']
const reasons=['落地','出界','触网','发球超时']
function runner(a){
 const last=a.last||{x:0,y:1,z:0}
 return [a.x,a.z,a.pace,a.stride,a.swing,+a.high,a.hand,strokes.indexOf(a.shot),last.x,last.y,last.z].map(fixed)
}
function mirror(a,v){
 Object.assign(a,{x:-v[0],z:-v[1],pace:v[2],stride:v[3],swing:v[4],high:!!v[5],hand:Math.sign(v[6]),
    shot:strokes[v[7]]||'',last:{x:-v[8],y:v[9],z:-v[10]}})
}
function mirrorBall(v){return {x:-v[0],y:v[1],z:-v[2],vx:-v[3],vy:v[4],vz:-v[5]}}
function ball(p){return [p.x,p.y,p.z,p.vx,p.vy,p.vz].map(fixed)}

export class PairShuttle extends PairControls{
 constructor(m){
    super(m)
    this.sim=this.scene.match
    this.sim.paired=true
    if(!this.host)this.sim.next(-1)
    this.interval=33
 }
 press(i,key){
    if(['clear','smash','drop'].includes(key))this.sim.command(key,i?-1:1)
 }
 advance(dt,input){
    const [a,b]=this.read(input),s=this.sim
    if(this.host)return s.update(dt,{...a,rival:b})
    // Advance the same analytic drag curve smoothly between received snapshots.
    if(s.phase==='play'&&s.flight&&performance.now()-this.inputAt<110){
       const f=s.flight
       f.t=Math.min(f.time,f.t+dt)
       s.ball=shuttleAt(f,f.t)
    }
    const e=this.event;this.event='';return e
 }
 status(){
    const s=this.sim
    return s.phase==='serve'?('发球 '+Math.ceil(Math.max(0,15-s.age))+' s'):(s.them+' 分')
 }
 pack(){
    const s=this.sim,f=s.flight
    return [[s.you,s.them,fixed(s.t),phases.indexOf(s.phase),s.server,s.rally,s.best,fixed(s.age),reasons.indexOf(s.message.split(' · ')[0])],
      runner(s.player),runner(s.cpu),ball(s.ball),
      f?[f.side,f.time,f.t,f.vx,f.vy,f.vz,f.start.x,f.start.y,f.start.z,f.end.x,f.end.z,strokes.indexOf(f.type)].map(fixed):[]]
 }
 unpack(v){
    if(!Array.isArray(v)||!nums(v[0],9,20000)||!nums(v[1],11,20000)||!nums(v[2],11,20000)||!nums(v[3],6,200))return false
    const [info,a,b,c,f]=v,s=this.sim
    const [you,them,t,phase,server,rally,best,age,reason]=info
    if(!phases[phase]||(phase===1&&!nums(f,12,200))||Math.abs(server)!==1||(!nums(f,0)&&!nums(f,12,200)))return false
    if(you>s.them||them>s.you)this.event=you>s.them?'loss':'win'
    else if(s.rally<rally)this.event=strokes[f[11]]||'clear'
    Object.assign(s,{you:them,them:you,t,phase:phases[phase],server:-server,rally,best,age,
       message:phase===2?(reasons[reason]||'回合结束')+' · '+(server===1?'对方得分':'你得分'):''})
    mirror(s.player,b);mirror(s.cpu,a)
    s.ball=mirrorBall(c)
    s.flight=f.length?{side:-f[0],time:clamp(f[1],.01,5),t:clamp(f[2],0,5),vx:-f[3],vy:f[4],vz:-f[5],
       start:{x:-f[6],y:f[7],z:-f[8]},end:{x:-f[9],z:-f[10]},type:strokes[f[11]]}:null
    return true
 }
 complete(){if(this.host)this.m.finish([this.sim.you,this.sim.them])}
}

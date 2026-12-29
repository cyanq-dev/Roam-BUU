import {PairControls,nums,fixed} from './pair-controls.js'
import {soccerInput,choosePlayer,advanceSoccer} from './robot-soccer.js'
import {plays} from './robot-rules.js'
import {clamp,wrap} from './math.js'

const phases=['kickoff','restart','live','goal','done']
const kinds=Object.keys(plays)
const skills=['','shot','pass','through','tackle','save']
const reasons=['','二次触球','未发入场内','间接进球','直接进球无效']
const sounds=['pass','shot','tackle','save','goal','switch']
const point=n=>n==null?-1:n
const buttonCodes=['KeyE','KeyQ','KeyF','Space','up']
const teamInput=(a,dir)=>({x:dir*(a.x||0),z:-dir*(a.forward||0),fast:!!a.fast})
function unit(p){
 const a=p.skill
 return [p.x,p.z,p.vx,p.vz,p.yaw,p.stamina,p.stun,skills.indexOf(a?.kind||''),a?.age||0,a?.duration||0,a?.release||0,a?.side||0].map(fixed)
}
function reflect(p,v){
 // The guest attacks to the right too. Rotate the whole pitch through 180°.
 // Model numbers, restart type, goals and player ownership remain the same.
 p.x=-clamp(v[0],-8,8);p.z=-clamp(v[1],-5,5);p.vx=-v[2];p.vz=-v[3]
 p.yaw=wrap(v[4]+Math.PI);p.stamina=clamp(v[5],0,1);p.stun=v[6]
 p.skill=skills[v[7]]?{kind:skills[v[7]],age:v[8],duration:Math.max(.01,v[9]),release:v[10],side:Math.sign(v[11])}:null
}
// Only the host advances the referee or the ball. Guests transmit controls,
// including press/release boundaries for charged shots, never goals or poses.
export class PairRobot extends PairControls{
 constructor(m){
    super(m)
    this.sim=this.scene.sim
    this.interval=38;this.audioId=this.seenAudio=0;this.tone=-1
 }
 reset(){
    super.reset()
    for(const c of [this.sim,this.sim.rival])if(c){c.command=null;c.charge=null}
 }
 status(){return this.sim.score[1]+' 球'}
 select(id){
    if(this.host)choosePlayer(this.sim,id)
    else this.button('pick'+id)
 }
 action(code,down,input){
    if(!this.m.active||this.m.paused||!buttonCodes.includes(code))return
    if(!down&&code!=='Space')return
    if(this.host){soccerInput(this.sim,code,down,input);return}
    this.m.send('button',{key:down?code:'up',aim:[fixed(input.x),fixed(input.z)]})
 }
 message(p){
    if(this.host&&p.k==='button'&&nums(p.aim,2,1)&&buttonCodes.includes(p.key)&&!this.m.paused){
       soccerInput(this.sim,p.key==='up'?'Space':p.key,p.key!=='up',{x:-p.aim[0],z:-p.aim[1]},1)
       return true
    }
    return super.message(p)
 }
 press(i,key){
    if(i===1&&/^pick[1-4]$/.test(key)){
       const slot=Number(key.slice(4))
       if(slot<this.sim.size)choosePlayer(this.sim,this.sim.size+slot,1)
    }
 }
 advance(dt,input){
    const a=this.read({x:input.x,forward:-input.z,fast:input.fast}),s=this.sim
    if(this.host){
       s.rival.input=teamInput(a[1],-1)
       advanceSoccer(s,dt,input)
       for(const e of s.events)if(sounds.includes(e.event)){
          this.tone=sounds.indexOf(e.event);this.audioId++
       }
    }else s.input=input
 }
 pack(){
    const s=this.sim,k=s.setPlay,r=s.restriction,c=s.rival,b=s.ball
    return [[s.time,s.remaining,phases.indexOf(s.phase),s.wait,...s.score,c.control,point(c.charge),point(s.owner),point(s.lastGoal?.id),this.audioId,this.tone].map(fixed),
       [b.x,b.y,b.z,b.vx,b.vy,b.vz,point(b.target)].map(fixed),
       k?[kinds.indexOf(k.kind),k.team,k.x,k.z,k.taker,k.limit,+k.kicked,reasons.indexOf(k.reason||'')].map(fixed):[],
       r?[kinds.indexOf(r.kind),r.team,point(r.id),+!!r.expired]:[],s.players.map(unit)]
 }
 unpack(v){
    const s=this.sim,n=s.size,total=n*2,swap=i=>i<0?null:(i+n)%total
    if(!Array.isArray(v)||!nums(v[0],12,65536)||!nums(v[1],7,200)||!Array.isArray(v[4])||
       v[4].length!==total||!v[4].every(a=>nums(a,12,100))||
       !nums(v[2],0)&&!nums(v[2],8,100)||!nums(v[3],0)&&!nums(v[3],4,100))return false
    const [h,b,k,r,players]=v
    const valid=i=>Number.isInteger(i)&&i>=-1&&i<total
    if(!phases[h[2]]||!valid(h[6])||h[6]<n||![h[8],h[9],b[6]].every(valid)||
        k.length&&(!kinds[k[0]]||!valid(k[4])||k[4]<0||![0,1].includes(k[1]))||
        r.length&&(!kinds[r[0]]||!valid(r[2])||![0,1].includes(r[1])))return false
    Object.assign(s,{time:h[0],remaining:clamp(h[1],0,300),phase:phases[h[2]],wait:h[3],
       score:[h[5],h[4]],control:swap(h[6]),charge:h[7]<0?null:clamp(h[7],0,.87),owner:swap(h[8]),
       lastGoal:h[9]<0?null:{id:swap(h[9])}})
    Object.assign(s.ball,{x:-b[0],y:b[1],z:-b[2],vx:-b[3],vy:b[4],vz:-b[5],target:swap(b[6])})
    s.setPlay=k.length?{kind:kinds[k[0]],team:1-k[1],x:-k[2],z:-k[3],taker:swap(k[4]),limit:k[5],kicked:!!k[6],reason:reasons[k[7]]||''}:null
    s.restriction=r.length?{kind:kinds[r[0]],team:1-r[1],id:swap(r[2]),expired:!!r[3]}:null
    players.forEach((p,i)=>reflect(s.players[swap(i)],p))
    if(this.seenAudio<h[10]&&sounds[h[11]]){
       this.seenAudio=h[10]
       s.events.push({event:sounds[h[11]]})
    }
    s.messageTime=s.phase==='goal'?1:0
    if(s.messageTime)s.text=s.lastGoal?.id<n?'蓝方进球！':'红方进球！'
    return true
 }
 complete(){if(this.host)this.m.finish(this.sim.score)}
}

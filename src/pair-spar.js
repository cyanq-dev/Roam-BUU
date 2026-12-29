import {PairControls,fixed,nums} from './pair-controls.js'
import {moves} from './skills.js'
import {clamp} from './math.js'

const keys=['x','speed','recoil','stun','energy','points','guard','perfect','cool','grace','steps']
const events=['','hit','lost','block','evade','warn']
function fighter(a){
 const k=a.action
 return [...keys.map(n=>fixed(a[n])),k?.m.key||0,fixed(k?.t||0),k?.side||1,fixed(k?.lift||0),+!!k?.hit]
}
// Each player occupies the left of their own view. Flip world X and the
// animation's direction, leaving both sets of joystick controls identical.
function unpack(a,v){
 keys.forEach((k,i)=>a[k]=v[i])
 a.x=-clamp(a.x,-3.82,3.82)
 a.speed*=-1;a.recoil*=-1
 a.points=clamp(a.points,0,12);a.energy=clamp(a.energy,0,100)
 const m=moves[v[11]-1]
 a.action=m?{m,t:v[12],phase:clamp(v[12]/m.time,0,1),side:v[13]<0?-1:1,
    yaw:(m.key===9?-a.dir:a.dir)*Math.PI/2,lift:clamp(v[14],0,.55),hit:!!v[15],start:a.x}:null
}
export class PairSpar extends PairControls{
 constructor(m){
    super(m)
    this.sim=this.scene.match
    this.sim.paired=true;this.interval=34
 }
 press(i,key){
    const n=Number(key)
    if(Number.isInteger(n)&&n>0&&n<=10)this.sim.input(n,i)
 }
 advance(dt,input){
    const [a,b]=this.read(input)
    if(this.host)this.sim.advance(dt,{...a,rival:b})
 }
 status(){return this.sim.players[1].points+' 分'}
 pack(){
    const s=this.sim
    return [[fixed(s.elapsed),fixed(s.left),s.id,events.indexOf(s.event||''),s.target||0,fixed(s.prompt)],...s.players.map(fighter)]
 }
 unpack(v){
    if(!Array.isArray(v)||!nums(v[0],6)||!nums(v[1],16)||!nums(v[2],16))return false
    const [h,host,guest]=v,s=this.sim
    unpack(s.players[0],guest);unpack(s.players[1],host)
    s.elapsed=h[0];s.left=clamp(h[1],0,60);s.id=h[2];s.prompt=h[5];s.target=h[4]?0:1
    s.event=['','lost','hit','block','evade','warn'][h[3]]||''
    s.message=s.event==='lost'?'好友得分':s.event==='hit'?'命中得分！':s.event==='block'?(s.target?'格挡成功':'好友格挡'):''
    return true
 }
 complete(){
    if(this.host)this.m.finish(this.sim.players.map(p=>p.points))
 }
}

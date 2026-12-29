// RoboCup Humanoid Soccer League, rules-2026-v1.1.1, laws 7–10, 13, 15–17.
// M-field dimensions are measured to the outer edge of each painted line.
import {FIELD as f} from './robot-field.js'
import {clamp,dist} from './math.js'

const X=f.length/2,Z=f.width/2,R=f.ball
const areaX=X-f.area,areaZ=f.areaWidth/2
export const plays=Object.freeze({
 kickoff:{name:'开球',seconds:10,indirect:true},
 kickIn:{name:'边线球',seconds:45,indirect:true},
 corner:{name:'角球',seconds:45,indirect:false},
 goalKick:{name:'球门球',seconds:45,indirect:false},
 indirect:{name:'间接任意球',seconds:45,indirect:true}
})
export const teamName=t=>t?'红方':'蓝方'
export const isIndirect=kind=>plays[kind].indirect

// The side that last touched the ball matters even when a shot was deflected.
// Decide which plane was crossed first, interpolating instead of snapping the
// corner of a long diagonal run to the goal line or a generic safe position.
export function crossing(b,px,pz,py){
 const dx=Math.abs(b.x)-X-R,dz=Math.abs(b.z)-Z-R
 if(dx<=1e-9&&dz<=1e-9)return null
 const sx=Math.sign(b.x)||1,sz=Math.sign(b.z)||1
 const at=(offset,d)=>offset<=1e-9?Infinity:d>0?clamp(1-offset/d,0,1):0
 const tx=at(dx,sx*(b.x-px)),tz=at(dz,sz*(b.z-pz))
 if(tz<tx)return {edge:'touch',x:clamp(px+(b.x-px)*tz,-X,X),z:sz*Z}
 const z=pz+(b.z-pz)*tx,y=py+(b.y-py)*tx
 return {edge:'end',x:sx*X,z:clamp(z,-Z,Z),goal:Math.abs(z)+R<f.goal/2&&y+R<f.height}
}
export function goalKick(team,z){
 return {kind:'goalKick',team,x:(team?1:-1)*(X-f.box),z:(z<0?-1:1)*f.boxWidth/2}
}
export function corner(team,z){
 return {kind:'corner',team,x:(team?-1:1)*X,z:(z<0?-1:1)*Z}
}
export function indirectAt(team,b){
 const sign=team?-1:1
 const x=sign*b.x>=areaX&&Math.abs(b.z)<=areaZ?sign*areaX:clamp(b.x,-X,X)
 return {kind:'indirect',team,x,z:clamp(b.z,-Z,Z),reason:'二次触球'}
}
export function ruling(exit,last,restriction){
 if(exit.edge==='touch')return {kind:'kickIn',team:1-last,x:exit.x,z:exit.z}
 const attack=exit.x>0?0:1
 if(exit.goal){
    if(restriction&&restriction.id!==null){
       if(attack!==restriction.team)return {...corner(attack,exit.z),reason:'发球直接进己门'}
       if(isIndirect(restriction.kind))return {...goalKick(1-attack,exit.z),
          reason:restriction.kind==='kickoff'?'开球仅一人触球':'间接球直接入门'}
    }
    return {kind:'goal',team:attack}
 }
 return attack===last?goalKick(1-attack,exit.z):corner(attack,exit.z)
}

// The referee's "clearly moves" judgement is one line width in this game.
// A kick-in also has to travel onto the pitch, not just along the touchline.
export function ballFree(k,b){
 if(!k.kicked||dist(k,b)<f.line)return false
 if(k.kind==='kickIn'&&Math.abs(b.z)>=Z-f.line/2)return false
 return true
}
export function legalDefender(k,p){
 const margin=p.rad+.008
 if(k.kind==='kickoff'&&p.dir*p.x>-margin)return false
 if(dist(p,k)<f.circle+margin)return false
 if(k.kind==='goalKick'||k.kind==='indirect'&&Math.abs(k.x)>=areaX&&Math.abs(k.z)<=areaZ){
    // Goal kicks clear the kicking team's box. A free kick on the
    // opposite penalty line clears that box as well.
    if(Math.sign(k.x)*p.x>=areaX-margin&&Math.abs(p.z)<=areaZ+margin)return false
 }
 return true
}
function legalSpot(k,p,placed){
 if(Math.abs(p.x)>X-p.rad||Math.abs(p.z)>Z-p.rad)return false
 if(p.team!==k.team&&!legalDefender(k,p))return false
 if(dist(p,k)<.91)return false
 return !placed.some(q=>dist(q,p)<q.rad+p.rad+.085)
}

// During the referee stop put displaced players in the closest clear space.
// The ball stays exactly on its mark. The kicker can stand on the carpet
// behind a touchline, then walks back in after delivering the ball.
export function positionPlayers(s,k){
 const taker=s.players[k.taker]
 for(const p of s.players){
    p.vx=p.vz=p.stun=p.cool=p.held=0;p.skill=null;p.returning=false
 }
 const yaw=k.kind==='kickoff'?(k.team?Math.PI:0):
    k.kind==='goalKick'?Math.atan2(-k.z*.43,taker.dir*3):
    k.kind==='kickIn'?Math.atan2(-k.z,-k.x*.16):Math.atan2(-k.z,-k.x)
 taker.yaw=yaw
 taker.x=k.x-Math.cos(yaw)*taker.foot
 taker.z=k.z-Math.sin(yaw)*taker.foot
 taker.returning=Math.abs(taker.x)>X-taker.rad||Math.abs(taker.z)>Z-taker.rad
 const placed=[taker]
 for(const p of s.players){
    if(p===taker)continue
    if(!legalSpot(k,p,placed)){
       const x=p.x,z=p.z,origin=Math.atan2(-z,-x)
       // A deterministic radial search handles posts, field corners and
       // multiple defenders standing between the restart and their goal.
       search:for(let n=1;n<=175;n++){
          const radius=n*.1,steps=Math.max(16,Math.ceil(radius*27))
          for(let i=0;i<steps;i++){
             const a=origin+i*2*Math.PI/steps
             p.x=x+Math.cos(a)*radius;p.z=z+Math.sin(a)*radius
             if(legalSpot(k,p,placed))break search
          }
       }
    }
    p.yaw=Math.atan2(k.z-p.z,k.x-p.x)
    placed.push(p)
 }
}

import {Vector3,Quaternion,Euler} from 'three'
import {axle,bar} from './bicycle.js'
import {clamp,lerp,smooth} from './math.js'
import {riderHands} from './poses.js'

export const twoWheels=v=>v?.type==='bicycle'||v?.type==='scooter'
export const kickTime=.677
export const kickOut=t=>smooth(.124,.269,t)*(1-smooth(.391,.547,t))
const V=Vector3,Q=Quaternion
const rootGoal=new V(),goal=new V(),dir=new V(),pole=new V(),lower=new V(),pivot=new V(),ankle=new V()
const footRotation=new Q(),neutral=new Q(),orient=new Euler()
const upperAxis=new V(),lowerAxis=new V()
const from={},to={}

// Two-link leg IK in pelvis coordinates. Bone lengths come from the mesh,
// including the small forward offsets at the knee and ankle.
function leg(l,end,poleX,shoe){
 const upper=l.shin.position.length(),bottom=l.foot.position.length()
 dir.subVectors(end,l.thigh.position)
 const d=clamp(dir.length(),.066,upper+bottom-.00005)
 dir.normalize()
 const along=(d*d+upper*upper-bottom*bottom)/(2*d)
 pole.set(poleX,.06,-1)
 pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 pivot.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)))
 ankle.copy(dir).multiplyScalar(d)
 lower.subVectors(ankle,pivot).normalize()
 l.thigh.quaternion.setFromUnitVectors(upperAxis.copy(l.shin.position).normalize(),pivot.normalize())
 l.shin.quaternion.setFromUnitVectors(lowerAxis.copy(l.foot.position).normalize(),lower)
 l.foot.quaternion.copy(l.shin.quaternion).invert().multiply(shoe)
 l.shin.quaternion.premultiply(neutral.copy(l.thigh.quaternion).invert())
}

// Shorten the outward stroke at a wall or parked vehicle. A separate test
// against the actual shoe path determines contact with a pedestrian.
function clearance(g,v,s,y){
 const x=Math.cos(v.yaw)*s,z=Math.sin(v.yaw)*s
 from.x=v.x;from.z=v.z;from.y=to.y=y
 to.x=v.x+1.16*x;to.z=v.z+1.16*z
 const free=g.space.probe(from,to,.09,true)
 return clamp((1.16*free-.294)/.793,0,1)
}
export function riderPose(g,v,a){
 const h=g.hero,bike=v.type==='bicycle',offset=bike?.149:.109
 h.root.position.copy(v.root.position)
 h.root.rotation.copy(v.root.rotation)
 h.root.translateZ(offset)
 h.hips.position.y=bike?.996:.882
 const t=a?.t||0,s=a?.side||0
 const chamber=smooth(0,.138,t)*(1-smooth(.495,kickTime,t))
 const out=kickOut(t)
 const lift=a?Math.min(clearance(g,v,s,.72),clearance(g,v,s,h.hips.position.y+.077)):1
 const balance=s*(.097*chamber+.071*out)*lift
 h.chest.rotation.set((bike?-.342:-.157)-.044*chamber,0,balance)
 h.head.rotation.x=-h.chest.rotation.x*.72
 h.head.rotation.y-=s*.397*chamber
 h.head.rotation.z=-balance*.66
 const turn=bike?v.bars.rotation.y:0
 riderHands(h,bike?bar.x:.297,bike?bar.y+.032:1.18,bike?bar.z-offset:-.547,
            bike?bar.sweep+.069:0,turn)
 for(const l of h.limbs){
    const k=l.s
    if(bike){
       const ang=v.crankAngle
       rootGoal.set(axle.x*k,axle.y+axle.r*k*Math.cos(ang)+.126,axle.z+axle.r*k*Math.sin(ang)+.102-offset)
    }else rootGoal.set(.241*k,.461,-.214-offset)
    rootGoal.y-=h.hips.position.y
    goal.copy(rootGoal)
    const active=s===k?chamber:0
    const ext=s===k?out*lift:0
    if(active){
       goal.x=lerp(rootGoal.x,k*lerp(rootGoal.x*k,.412,lift),active)
       goal.y=lerp(rootGoal.y,-.299,active)
       goal.z=lerp(rootGoal.z,-.201,active)
       goal.x=lerp(goal.x,k*.941,ext)
       goal.y=lerp(goal.y,.073,ext)
       goal.z=lerp(goal.z,-.081,ext)
    }
    const roll=active*.258*lift+ext*1.169
    footRotation.setFromEuler(orient.set(.08*active,-k*(.103*active+.107*ext),k*roll,'YXZ'))
    leg(l,goal,k*((bike?.091:.242)+.41*active),footRotation)
 }
}


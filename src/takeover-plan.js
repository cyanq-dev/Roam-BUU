import {dist,aim,rotate,PI,HALF} from './math.js'
import {firstContact} from './car-body.js'
import {vehicleBlock} from './physics.js'

// Local +z points to the rear. side = -1 is the driver's side of a car.
export function beside(v,x,z){
 const d=rotate(x,z,-v.yaw)
 return {x:v.x+d.x,z:v.z+d.z}
}
export function driverSpot(v,side=-1){
 const p=beside(v,side*(v.type==='car'?1.62:1.04),v.type==='car'?.18:.12)
 return {...p,yaw:aim(p,v)}
}
export function driverSide(p,v){
 if(!p||!v||v.drift||v.speed!==0||!['car','scooter','bicycle'].includes(v.type)||
    Math.abs(p.y-.061)>.4||dist(p,v)>2.62)return 0
 const {x,z}=rotate(p.x-v.x,p.z-v.z,v.yaw)
 if(v.type==='car')return x<-.77&&x>=-2.34&&z>=-1.23&&z<=.84?-1:0
 return Math.abs(x)>.288&&Math.abs(x)<=1.61&&z>=-1.04&&z<=1?Math.sign(x):0
}
function parkedNear(p,r,b){
 const dx=p.x-b.x,dz=p.z-b.z
 const x=Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.hw)
 const z=Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.hd)
 return x*x+z*z<r*r
}
// Check the actual door sweep and landing strip, ignoring only the target.
// A character on a different level, behind a wall or across the hood cannot board.
export function canPull(space,v,side,p=null){
 if(!side||v.drift||v.speed!==0||v.type==='car'&&side!==-1)return false
 const car=v.type==='car'
 const spot=driverSpot(v,side)
 if(p&&space.probe(p,spot,.23,false)<.995)return false
 if(space.probe(spot,v,.09,false)<.99)return false
 const clear=(x,z,r)=>{
    const pt=beside(v,side*x,z)
    if(!space.free(pt,r,false)||Math.abs(space.floor(pt.x,pt.z)-.061)>.16)return false
    const hits=b=>b&&b.v!==v&&parkedNear(pt,r,b)
    return !space.vehicles.some(hits)&&!space.traffic.some(hits)&&!hits(space.guest)&&!hits(space.trolley)
 }
 if(car){
    for(let i=0;i<6;i++){
       const angle=i*.24
       if(!clear(.86+Math.sin(angle),-.955+Math.cos(angle),.11))return false
    }
    if(!clear(1.84,-.17,.35)||!clear(1.34,-.18,.32))return false
 }
 const out=car?1.54:.94
 if(!clear(out,0,.36)||!clear(out+.14,.43,.39))return false
 for(let i=0;i<=4;i++)if(!clear(out+.23+.138*i,.59+.413*i,.37))return false
 return true
}

export const durationOf=v=>v.type==='car'?3.26:2.61
export function landing(v,side){
 return {...beside(v,side*(v.type==='car'?2.02:1.42),1.36),yaw:v.yaw-side*.32}
}
export function safeToTake(g){
 return !!g.active&&!g.room&&!g.sport&&!g.hoops&&!g.race&&!g.push&&!g.flying&&!g.inPhoto&&
    !g.duo?.passenger?.session&&!g.duo?.match&&!g.duo?.opening&&!g.duo?.pending&&!g.life?.seat&&!g.player.duck&&g.player.grounded
}

// Extra game actors wait beside existing parking, never in a doorway, on a
// sports surface or at a spawn. They do not replace the original empty cars.
export function waitingSpots(p,space,doors=[]){
 const out=[]
 const byStart=(a,b)=>dist(a,p.spawn)-dist(b,p.spawn)
 const parking=p.vehicles.slice().sort(byStart)
 if(!parking.length)return out
 const occupied=space.traffic.slice()
 const trial=Object.create(space)
 // Use the original broad phase. Its stamp is shared by the block grid.
 trial.near=space.near.bind(space)
 trial.traffic=occupied
 const clear=v=>{
    if(dist(v,p.spawn)<6.6||out.some(o=>dist(o,v)<5.1))return false
    if(p.stops.some(pt=>dist(pt,v)<5.1)||doors.some(pt=>dist(pt,v)<4.6))return false
    for(const f of p.sports){
       const q=rotate(v.x-f.x,v.z-f.z,-(f.angle||0))
       if(Math.abs(q.x)<f.w*.5+3.2&&Math.abs(q.z)<f.d*.5+3.2)return false
    }
    if(p.lanes?.some(lane=>{
       const nodes=lane.route
       for(let i=1;i<nodes.length;i++){
          const a=nodes[i-1],b=nodes[i]
          if(v.x<a.x-3||v.x>b.x+3)continue
          if(Math.abs(v.z-a.z-(b.z-a.z)*(v.x-a.x)/(b.x-a.x||1))<Math.abs(lane.offset)+3.75)return true
       }
       return false
    }))return false
    if(v.type==='car'){
       // Keep the opening side usable even with the door at full swing.
       const vista=beside(v,-3.9,.75)
       if(space.probe(driverSpot(v),vista,.54,true)<.97)return false
    }
    const box=vehicleBlock(v)
    box.hd+=.44;box.hw+=.29;box.ex+=.66;box.ez+=.66
    if(firstContact(trial,box)||!canPull(trial,v,-1))return false
    for(const x of [-box.hw,box.hw])for(const z of [-box.hd,box.hd]){
       const pt=beside(v,x,z)
       if(Math.abs(space.floor(pt.x,pt.z)-.061)>.11)return false
    }
    return true
 }
 for(const [i,type] of ['car','scooter','bicycle'].entries()){
    const base=parking.slice().sort((a,b)=>Number(b.type===type)-Number(a.type===type))
    search:for(const r of [3.75,5.54,7.85,10.48,13.35,17.15,22]){
       for(const origin of base){
          for(let j=0;j<16;j++){
             const a=(j%2?PI:0)+Math.floor(j/2)*PI/8
             const pt=beside(origin,r*Math.cos(a),r*Math.sin(a))
             for(const turn of [0,PI,HALF,-HALF]){
                const v={...pt,yaw:(origin.yaw||0)+turn,type,speed:0,color:[0xbf5831,0x449587,0x3267ac][i]}
                if(!clear(v))continue
                v.waiting=i+1
                out.push(v);occupied.push(vehicleBlock(v))
                break search
             }
          }
       }
    }
 }
 return out
}

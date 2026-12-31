import {clamp,wrap,smooth} from './math.js'
import {carBody,firstContact,footprintOverlap} from './car-body.js'

// Races use the same envelope for all trims. It encloses the longest nose,
// widest wing and tallest roof in the set without moving surveyed obstacles.
export const singleLane=c=>c.width<4.06
const steering=s=>clamp(Math.atan2(s.lateral,s.speed||1),-.39,.39)
export const raceYaw=s=>steering(s)+(s.bend||0)
// The chassis points into the bend as the wheels track the oval. Always
// shrink the angle to the available lane width and test the whole body.
function bendSlip(s,angle,room){
 if(!s.snow||!s.course.oval||s.speed<=5)return 0
 const delta=wrap(s.course.at(s.metres+2).yaw-s.course.at(s.metres-2).yaw)
 const turn=clamp(delta*s.speed*.084,-.36,.36)*smooth(5,14,s.speed)*s.snow
 return clamp(turn,-Math.min(.52,room/2.25)-angle,Math.min(.52,room/2.25)-angle)
}
export function raceBody(p){
 const a=carBody(p,3)
 a.hw=.957;a.hd=2.247;a.h=1.866
 a.ex=Math.abs(a.c)*a.hw+Math.abs(a.s)*a.hd
 a.ez=Math.abs(a.s)*a.hw+Math.abs(a.c)*a.hd
 return a
}
const body=s=>{
 const p=s.course.at(s.metres,s.side)
 p.yaw+=raceYaw(s)
 return raceBody(p)
}
export function fitTrackCar(s,space,before=s.metres){
 if(!space)return true
 // Mild steering near the paint keeps the full bumper between the posts.
 const room=Math.max(0,s.course.width*.5-.96-Math.abs(s.side))
 const angle=clamp(steering(s),-room/2.25,room/2.25)
 s.bend=bendSlip(s,angle,room)
 s.lateral=Math.tan(angle)*(s.speed||1)
 const clear=()=>!firstContact(space,body(s),false)
 if(clear())return true
 if(s.bend){
   s.bend=0
   if(clear())return true
 }
 if(s.lateral){
   s.lateral=0
   if(clear())return true
 }
 // The centre line itself can be obstructed. Look on BOTH sides, including
 // the endpoints, then refine to the closest legal position on that side.
 const base=s.side
 for(let j=1;j<=Math.ceil(2*s.edge/.06);j++){
   for(const sign of [1,-1]){
      const prev=base+sign*(j-1)*.06
      if(Math.abs(prev)>s.edge)continue
      s.side=clamp(base+sign*j*.06,-s.edge,s.edge)
      if(!clear())continue
      let free=s.side,blocked=prev
      for(let i=0;i<5;i++){
         s.side=(free+blocked)*.5
         if(clear())free=s.side
         else blocked=s.side
      }
      s.side=free
      return true
   }
 }
 s.metres=before;s.side=base;s.speed=0
 return false
}
export function ghostPose(s,m,offset,space){
 const r={course:s.course,edge:s.edge,metres:m,lateral:0,speed:0,side:clamp(offset,-s.edge,s.edge)}
 return fitTrackCar(r,space)?r.course.at(m,r.side):null
}
// Resolve two moving cars on the host at the same 120 Hz as the race.
// An overtake needs clear space. A rear impact cannot propel the leader,
// and side contact cannot push either player across the painted boundary.
export function meetTrackCars(a,b){
 if(a.finished||b.finished||singleLane(a.course)||Math.abs(a.metres-b.metres)>6)return
 const hit=footprintOverlap(body(a),body(b))
 if(!hit)return
 const lead=a.metres>b.metres?a:b,tail=lead===a?b:a
 const p=tail.course.at(tail.metres)
 const normal=Math.abs(hit.x*Math.sin(p.yaw)-hit.z*Math.cos(p.yaw))
 a.lateral=b.lateral=a.bend=b.bend=0
 if(normal>.64&&lead.metres-tail.metres>3.55){
    tail.speed=Math.min(tail.speed,lead.speed)
    for(let i=0;i<4;i++){
       const t=footprintOverlap(body(lead),body(tail))
       if(!t)return
       tail.metres=Math.max(0,tail.metres-t.depth-.015)
    }
    if(!footprintOverlap(body(a),body(b)))return
 }
 const left=a.side<=b.side?a:b,right=left===a?b:a
 for(let i=0;i<4;i++){
    const contact=footprintOverlap(body(left),body(right))
    if(!contact)break
    const gap=contact.depth+.008
    const add=Math.min(gap*.5,right.edge-right.side)
    const sub=Math.min(gap-add,left.side+left.edge)
    left.side-=sub
    right.side=Math.min(right.edge,right.side+gap-sub)
 }
 a.clipCar?.(a);b.clipCar?.(b)
}

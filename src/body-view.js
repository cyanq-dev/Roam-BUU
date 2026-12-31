import {clamp,lerp,smooth,walk} from './math.js'
import {reach} from './poses.js'

// The same joints, jacket, shoes, props, light and depth test as the follow
// camera. The eye moves forward with the neck as the player looks down.
export function bodyView(g){
 const r=g.room
 return g.fp&&!g.inPhoto&&!g.hoops&&!g.flying&&!r?.show&&!r?.match&&!r?.cupping&&!r?.visualQuiz&&g.player.ride?.type!=='car'&&!g.duo?.passenger?.aboard
}
export function eyes(g){
 const {cam:c,player:p,life}=g
 const down=smooth(.16,1.49,c.pitch),run=smooth(2.6,6.8,p.speed)
 const scooter=!!p.ride
 const y=p.y+(scooter?1.625:1.672)+life.height
 const h=scooter?.102:life.low?.226:life.seat?.153:.111+.025*run
 const f=lerp(h,life.low?.393:.245+run*.02,down)
 const point=walk(p,p.ride||life.third&&!life.low||g.push?p.yaw:c.yaw,f)
 const bob=(.011*Math.sin(p.phase*2-1.2)*Math.min(1,p.speed)+.0025*Math.sin(g.t*2.02))
 point.y=y+(scooter||!p.grounded?0:bob)
 if(!scooter){
    const center={x:p.x,z:p.z,y:point.y},hit=g.space.probe(center,point,.076,true,true)
    if(hit<1){point.x=lerp(p.x,point.x,hit);point.z=lerp(p.z,point.z,hit)}
 }
 return point
}

// Ground the skeleton in camera space even when backing up or sidestepping.
// Feet still stride in the travel direction. The IK targets are in chest space.
export function bodyPose(g){
 const {hero:a,cam:c,player:p,life}=g
 if(p.ride)return
 if(g.push||life.seat||life.current&&!life.low)return
 a.root.rotation.y=-c.yaw
 if(life.low)return
 const speed=p.speed,step=clamp(speed/1.77,0,1),run=smooth(2.15,5.76,speed)
 const down=smooth(.19,1.25,c.pitch),kick=g.t-g.kickAt
 const s=Math.sin(c.yaw),co=Math.cos(c.yaw)
 const len=Math.hypot(p.vx,p.vz)||1,side=(p.vx*co+p.vz*s)/len,front=(p.vx*s-p.vz*co)/len
 a.chest.rotation.x=lerp(-.025,-.077,run)+Math.sin(g.t*2.13)*.005
 a.chest.rotation.z*=.57
 a.chest.rotation.y=-(a.hips.rotation.y+.044*step*Math.sin(p.phase))+.012*Math.sin(g.t*1.41)
 const carry=a.items.meal.visible,drink=a.items.cup.visible
 const sway=.009*Math.sin(p.phase*2)*step
 if(carry)a.items.meal.position.set(0,.397+sway,-.514)
 if(drink)a.items.cup.position.set(.223,.419+sway,-.492)
 const reachY=p.y+1.379,head={x:p.x,y:reachY,z:p.z}
 for(const l of a.limbs){
    const f=Math.sin(p.phase)*l.s
    if(p.grounded&&!(kick>=0&&kick<.477)){
       const t=l.thigh.rotation.x
       l.thigh.rotation.x=t+f*(.492+.37*run)*step*(front-1)
       l.thigh.rotation.z+=side*f*.413*step
       l.foot.rotation.x-=.57*(l.thigh.rotation.x-t)
    }
    if(carry){reach(l,.132*l.s,.381+sway,-.512,1,.52);continue}
    if(drink&&l.s>0){reach(l,.275,.416+sway,-.496,1,.58);continue}
    const swing=-f*step,drift=Math.sin(g.t*1.88+l.s*.82)
    const up=swing*(.066+.029*run)+.012*drift
    const x=l.s*lerp(.327-.058*swing,.251+.02*drift,down)
    const y=lerp(.431+up+.019*run,-.046+up*.56,down)
    let ahead=lerp(.528+swing*.055,.197+swing*.175,down)
    const limit={x:p.x+co*x+s*ahead,y:reachY,z:p.z+s*x-co*ahead}
    const hit=g.space.probe(head,limit,.114,true)
    ahead*=Math.max(.36,hit)
    reach(l,x,y-.186*(1-hit),-ahead,1,.73)
    l.wrist.rotation.set(-.19+.041*swing,.67*l.s,-.17*l.s)
 }
}

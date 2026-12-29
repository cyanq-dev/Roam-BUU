import {group,Sculpt} from './sculpt.js'
import {HALF,PI,TAU,clamp,smooth} from './math.js'

// The 2026 visit shows yellow wheels and seats set in blue frames between
// the white building and the truss. Dimensions of moving parts are game
// parameters. Both handles and both wrists share the same local-frame path.
const paint=0x24577e,ochre=0xe4b854,grip=0x322f31,silver=0xc8c9c1
const y=1.432,gap=.309,radius=.211
export const turnTime=6.18
export function turnAngle(t){
 const a=clamp((t-.341)/(turnTime-.84),0,1)
 // Ease into and out of three circles. No angular jump when reversing.
 const p=a<.5?a*2:2-2*a
 return TAU*1.5*smooth(0,1,p)
}
export function moveWheels(a,t){
 if(!a)return
 const phase=turnAngle(t)
 for(const {s,mesh} of a.discs)mesh.rotation.z=s*phase
}
export function wheelHand(s,t){
 const u=turnAngle(t)
 return [s*(gap+radius*Math.cos(u)),y+radius*Math.sin(u)-.061,-.422]
}

function rotor(g,x,z,angle){
 g.at(x,z,angle,()=>{
   const set={...g.point(0,.779),yaw:-g.origin.angle,discs:[]}
   ;(g.wheels??=[]).push(set)
   g.box(0,.11,-.16,1.36,.086,.651,paint,'trim')
   g.box(0,1.423,-.071,.826,.112,.118,paint,'trim')
   g.pole(0,.89,-.124,.057,1.628,paint)
   g.oval(0,1.715,-.124,.071,.064,.071,silver)
   for(let s of [-1,1]){
     const p=g.point(s*gap,.258)
     const pivot=group(g.group,p.x,y,p.z)
     pivot.rotation.y=g.origin.angle
     g.beam(s*gap,y,-.119,s*gap,y,.253,.043,paint,'trim')
     g.beam(s*.589,.136,-.321,s*gap,y,-.107,.028,paint)
     const rotor=new Sculpt(2)
     rotor.hoop(0,0,0,.282,.021,ochre,[0,0,0],40)
     for(let j=0;j<6;j++){
       const a=j*PI/3
       rotor.rod(0,0,0,s*.28*Math.cos(a),.28*Math.sin(a),0,.01,ochre)
     }
     rotor.rod(0,0,-.046,0,0,.032,.049,silver)
          .rod(s*radius,0,0,s*radius,0,.16,.018,grip)
          .orb(s*radius,0,.154,.026,.026,.024,ochre)
     const mesh=rotor.finish(pivot)
     g.own(mesh.geometry)
     set.discs.push({s,mesh})
   }
   g.block(0,-.054,1.364,.69,1.773,'trainer')
   g.mark(0,-.082,2.63,1.645)
 })
}
function press(g,x,z,angle){
 g.at(x,z,angle,()=>{
    const back=0x855037
    for(let s of [-1,1]){
       const u=s*.29
       g.box(u,.119,.177,.064,.082,1.57,paint,'trim')
       g.pole(u,.96,-.101,.049,1.794,paint,'trim')
       g.oval(u,1.858,-.101,.053,.038,.056,silver)
       g.beam(u,.112,.839,u,1.278,-.09,.032,paint)
       g.beam(u,.782,.051,u,.163,1.012,.031,ochre)
       g.beam(u*.511,.582,.122,u,.789,.752,.024,ochre)
       g.beam(u,.789,.752,u,.851,.892,.025,grip)
       g.beam(u,.456,.657,u*.331,.456,.418,.03,ochre)
       g.slopeBox(s*.176,.241,1.015,.219,.056,.286,-.081,back)
    }
    g.slopeBox(0,.937,.196,.367,.621,.057,.104,back)
    g.box(0,.563,.389,.392,.089,.413,ochre,'trim')
    g.box(0,.628,.389,.386,.052,.409,grip)
    for(let h of [1.71,.308])g.box(0,h,-.101,.613,.061,.063,paint)
    g.block(0,.301,.748,1.698,1.751,'trainer')
    g.mark(0,.313,1.481,2.956)
 })
}
function bench(g,x,z,angle){
 g.at(x,z,angle,()=>{
    for(const u of [-.615,.615]){
       g.box(u,.089,0,.087,.091,.669,paint)
       g.pole(u,.316,0,.039,.498,paint)
       for(const d of [-1,1])g.beam(u,.461,0,u,.122,d*.296,.021,paint)
    }
    g.box(0,.402,0,1.512,.071,.12,paint)
    for(let i=0;i<4;i++)g.box(0,.497,(i-1.5)*.111,1.59,.093,.105,0x634843)
    g.block(0,0,1.599,.518,.538,'bench')
    g.seats.push({...g.point(0,0),y:.56,angle:g.origin.angle,kind:'健身长凳'})
    g.mark(0,0,2.579,1.256)
 })
}
export function fitness(g){
 // Ground contacts back-projected in beiyuan-lane / beiyuan-stair.
 const a=-HALF+.046
 rotor(g,-52.37,59.839,a)
 rotor(g,-51.406,81.706,.044)
 press(g,-52.013,58.187,a)
 press(g,-52.093,56.77,a)
 bench(g,-52.62,54.958,a)
 press(g,-51.526,77.51,a)
 press(g,-51.444,78.902,a)
 bench(g,-50.091,81.717,0)
}

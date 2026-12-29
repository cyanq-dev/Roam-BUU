import {Sculpt,group} from './sculpt.js'
import {TAU,HALF} from './math.js'

const rubber=0x19232b,ink=0x233747,chrome=0xc5d1d3,white=0xe9f7ee,gold=0xffb638
const radius=.342,front=-.566,rear=.552
// Coordinates are relative to the road under the bike. The crank and the
// rider use the same points, including the half-turn between the pedals.
export const axle={y:.282,z:.036,r:.17,x:.159}
export const bar={x:.282,y:1.119,z:-.438,sweep:.069}

function rim(v,z){
 const fork=group(v.root,0,radius,z),spin=group(fork,0,0,0,'wheel')
 const a=new Sculpt(1)
 a.hoop(0,0,0,radius-.025,.025,rubber,undefined,42)
 a.hoop(0,0,0,.311,.011,chrome,undefined,42)
 a.rod(-.059,0,0,.059,0,0,.025,ink)
 for(const s of [-1,1]){
   a.hoop(.021*s,0,0,.322,.0028,white,undefined,42)
   a.rod(.042*s,0,0,.064*s,0,0,.017,chrome)
 }
 for(let j=0;j<24;j++){
    const t=j*TAU/24,c=Math.cos(t),s=Math.sin(t)
    a.rod(j%2?.034:-.034,.016*c,.016*s,0,.31*c,.31*s,.0023,chrome)
    if(j%12===0)a.box(0,.245*c,.245*s,.017,.026,.072,gold,.006,[t,0,0])
 }
 a.finish(spin,v.mat)
 return {fork,spin,r:radius,front:z<0}
}

export function bicycle(v){
 const {root,mat,color:c}=v
 v.wheels.push(rim(v,rear),rim(v,front))
 const a=new Sculpt(1),{y,z,r,x}=axle
 // Welded frame, seat post, saddle, chain stays and cable housings.
 a.rod(0,y,z,0,.789,.146,.032,c,.027)
 a.rod(0,y,z,0,.784,-.479,.041,c,.033)
 a.rod(0,.737,.135,0,.822,-.462,.028,c,.025)
 a.rod(0,.678,-.503,0,.904,-.447,.039,c)
 a.rod(0,.753,.142,0,.879,.164,.019,chrome)
 a.rod(0,.783,.147,0,.803,.153,.032,ink)
 a.orb(0,.877,.181,.114,.036,.123,ink)
 a.orb(0,.87,.078,.058,.03,.122,rubber)
 a.rod(0,.889,-.452,0,1.07,bar.z,.021,chrome)
 a.rod(0,1.047,bar.z,0,1.074,bar.z,.033,ink)
 for(const s of [-1,1]){
   a.rod(.05*s,radius,rear,.039*s,y,z,.014,c)
   a.rod(.05*s,radius,rear,.028*s,.744,.134,.013,c)
   a.rod(.052*s,radius,front,.043*s,.713,-.498,.021,c,.017)
   a.rod(.045*s,.69,-.498,0,.775,-.472,.017,c)
   a.rod(.012*s,.746,-.294,.018*s,.792,-.116,.004,white)
   a.rod(.049*s,.343,rear,.057*s,.733,.663,.006,chrome)
   a.rod(.057*s,.733,.695,.057*s,.733,.357,.009,ink)
   a.rod(.057*s,.733,.367,0,.728,.148,.007,ink)
 }
 a.box(0,.734,.529,.159,.018,.372,ink,.007)
 a.box(0,.716,.72,.092,.049,.022,0xe74434,.009)
 a.rod(0,.949,-.499,0,.949,-.573,.044,ink)
 a.rod(0,.949,-.57,0,.949,-.582,.037,white)
 // Drive side and moving pedal assembly.
 a.rod(-.116,y,z,.116,y,z,.039,ink)
 a.rod(.067,radius,rear,.084,radius,rear,.042,ink)
 for(const s of [-1,1])a.rod(.084,radius+s*.042,rear,.084,y+s*.093,z,.006,rubber)
 a.finish(root,mat)
 v.bars=group(root,0,bar.y,bar.z,'handlebars')
 const b=new Sculpt(1)
 b.rod(0,-.071,0,0,0,-.037,.022,ink)
 b.rod(-.119,0,-.037,.119,0,-.037,.016,chrome)
 for(const s of [-1,1]){
    b.rod(.119*s,0,-.037,.231*s,0,bar.sweep,.015,chrome)
    b.rod(.214*s,0,bar.sweep,.352*s,0,bar.sweep,.023,rubber)
    b.rod(.206*s,0,.05,.281*s,-.018,.015,.007,chrome)
 }
 b.orb(-.167,.027,.01,.023,.019,.023,gold)
 b.finish(v.bars,mat)
 v.crank=group(root,0,y,z,'crank')
 const disc=new Sculpt(1)
 disc.hoop(.084,0,0,.09,.009,ink)
 disc.hoop(.097,0,0,.093,.006,chrome)
 for(let i=0;i<5;i++)disc.rod(.09,0,0,.09,.09*Math.cos(i*TAU/5),.09*Math.sin(i*TAU/5),.008,ink)
 v.pedals=[]
 for(const s of [-1,1]){
    disc.rod(s*.107,0,0,s*.111,r*s,0,.014,ink)
    disc.rod(s*.111,r*s,0,s*x,r*s,0,.009,chrome)
    const pedal=group(v.crank,s*x,r*s,0,'pedal')
    const flat=new Sculpt(1)
    flat.box(0,0,0,.106,.028,.085,rubber,.006)
    for(const sign of [-1,1])flat.box(0,0,.043*sign,.074,.012,.006,gold)
    flat.finish(pedal,mat)
    v.pedals.push(pedal)
 }
 disc.finish(v.crank,mat)
 v.crankAngle=.41
}

export function pedalBike(v,dt){
 // One crank revolution per ~4.9 m. Coasting leaves the feet on the pedals.
 if(v.pedalling&&dt>0)v.crankAngle=(v.crankAngle-v.speed*dt*TAU/4.9)%TAU
 v.crank.rotation.x=v.crankAngle
 for(const pedal of v.pedals)pedal.rotation.x=-v.crankAngle
 v.bars.rotation.y=-v.steer*.32
}


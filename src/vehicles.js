import * as T from 'three'
import {addKit} from './garage.js'
import {rideStyle,paints} from './style-book.js'
import {discard} from './sculpt.js'
import {Sculpt,bodyMaterial,group} from './sculpt.js'
import {shadowShape} from './people.js'
import {labelTexture,v3,radialTexture,decalMat} from './geometry.js'
import {PI,HALF,TAU,random,pick,clamp} from './math.js'
import {vehicleBlock} from './physics.js'
import {firstContact,footprintOverlap} from './car-body.js'
import {laneStep} from './mobility.js'
import {waitingSpots} from './takeover-plan.js'
import {dent} from './crash-art.js'
import {bicycle,pedalBike} from './bicycle.js'

const tyre=0x1e2023,black=0x151c22,alloy=0xbbbdbf,lens=0xe6f5fd,ink=0x25313b,red=0xb22020
function wheel(parent,x,z,big,front,mat){
 const r=big?.337:.23,off=big?.104:.052
 const fork=group(parent,x,r,z),spin=group(fork)
 const a=new Sculpt(1)
 a.hoop(0,0,0,r-off*.75,off,tyre)
 a.rod(-off*.85,0,0,off*.85,0,0,r*.71,0x51585c)
 for(const side of (big?[Math.sign(x)]:[-1,1])){
    const edge=off*.96*side
    a.hoop(edge,0,0,r*.637,.012,alloy)
    a.rod(edge,0,0,edge*1.12,0,0,r*.178,alloy)
    for(let i=0;i<8;i++){
      const t=i/8*TAU
      a.rod(edge*1.01,0,0,edge*.94,Math.sin(t)*r*.61,Math.cos(t)*r*.61,big?.032:.018,alloy,.011)
    }
 }
 a.finish(spin,mat)
 return {spin,fork,front,r}
}
function plate(body,y,z,heading=0){
 const tex=labelTexture('京·BUU 78',{color:'#183d44',bg:'#a8efcf',font:'ui',h:80})
 const mesh=new T.Mesh(new T.PlaneGeometry(.53,.156),new T.MeshBasicMaterial({map:tex}))
 mesh.position.set(0,y,z);mesh.rotation.y=heading;body.add(mesh)
}
function car(v,stage,traffic){
 const {root,color:c,wheels,mat}=v
 const a=new Sculpt(1)
 a.loft([[.18,.777,1.981],[.229,.864,2.087,0,0,.82],[.36,.88,2.139],[.603,.891,2.154],[.717,.873,2.11],[.818,.86,2.026,.037],[.89,.824,1.718,.16],[.919,.81,1.456,.231]],c,{n:48,power:.327})
 a.loft([[.135,.763,1.982],[.181,.854,2.084],[.249,.858,2.094]],ink,{n:28,power:.36})
 const windshield=new Sculpt(1)
 windshield.loft([[.872,.826,1.592,.218],[1.273,.711,1.15,.252],[1.422,.648,.94,.245],[1.451,.621,.897,.23]],0x97a3ae,{n:42,power:.39})
 // Per-vehicle reflective glazing, no network environment probes.
 const m=stage.materials.glass.clone()
 m.color.set(0x183140);m.specular.set(0x6e96b0);m.shininess=87
 m.onBeforeCompile=stage.materials.glass.onBeforeCompile
 m.customProgramCacheKey=stage.materials.glass.customProgramCacheKey
 windshield.finish(root,m)
 a.loft([[1.382,.664,.991,.244],[1.452,.641,.934,.242],[1.481,.59,.872,.242],[1.518,.426,.729,.236]],c,{n:32,power:.526})
 a.box(0,.337,-2.117,1.34,.176,.08,black,.035)
 a.box(0,.349,2.095,1.45,.108,.08,0x292e32,.026)
 a.box(0,.702,2.075,1.45,.081,.146,0x72242d,.017)
 a.box(0,.493,2.128,.578,.184,.052,ink,.019)
 a.box(0,.458,-2.14,.578,.181,.05,ink,.017)
 a.box(0,1.408,1.226,1.25,.047,.212,c,.019)
 for(const s of [-1,1]){
    const f=s*.803
    a.rod(f,.866,-1.078,s*.61,1.441,-.556,.047,c,.04)
    a.rod(s*.825,.86,.053,s*.715,1.414,.093,.041,black)
    a.rod(s*.76,.87,1.39,s*.616,1.434,1.045,.095,c,.068)
    a.rod(s*.812,.89,-1.045,s*.811,.889,1.172,.023,alloy)
    a.rod(s*.777,.921,-.865,s*.973,1.007,-.853,.026,ink)
    a.box(s*.978,1.02,-.855,.203,.127,.157,c,.045)
    a.box(s*.978,1.015,-.771,.174,.096,.02,0x8194a5,.009)
    a.box(s*.849,.467,0,.083,.342,1.698,c,.023)
    a.box(s*.898,.32,0,.016,.026,1.734,alloy)
    for(const z of [-.179,.8])a.box(s*.878,.78,z,.038,.035,.204,alloy,.012)
    for(const z of [-1.328,1.319]){
       a.hoop(s*.791,.322,z,.334,.061,0x292f35)
       wheels.push(wheel(root,s*.849,z,true,z<0,mat))
    }
    a.box(s*.555,.692,-2.069,.48,.113,.086,lens,.03,[0,-s*.3,.057*s])
    a.box(s*.611,.691,2.061,.423,.158,.105,red,.042,[0,s*.31,0])
    a.box(s*.776,.369,-2.002,.07,.08,.07,0xf1d395,.014)
 }
 a.finish(root,mat)
 const leds=new Sculpt(0)
 for(const s of [-1,1]){
    leds.box(s*.526,.708,-2.124,.479,.038,.035,lens,0,[0,-s*.3,s*.061])
    leds.box(s*.61,.724,2.118,.416,.038,.035,0xff2c20,0,[0,s*.31,0])
 }
 const lampM=new T.MeshBasicMaterial({vertexColors:true})
 leds.finish(root,lampM,false)
 v.brakeM=lampM
 if(!traffic){plate(root,.499,2.164);plate(root,.46,-2.173,PI)}
 v.shadow=shadowShape(3.1,6.67,.84)
}
function scooter(v){
 const {root,color:c,wheels,mat}=v
 const a=new Sculpt(1)
 wheels.push(wheel(root,0,.59,false,false,mat),wheel(root,0,-.68,false,true,mat))
 a.box(0,.239,-.129,.411,.134,.89,ink,.047)
 a.box(0,.307,-.186,.449,.085,.697,black,.027)
 a.box(0,.479,.372,.478,.425,.821,c,.174)
 a.box(0,.631,.353,.456,.168,.82,ink,.077)
 a.box(0,.746,.195,.398,.134,.889,tyre,.058,[-.051,0,0])
 a.rod(0,.281,-.495,0,.979,-.621,.145,c,.201)
 a.box(0,.67,-.569,.431,.617,.24,c,.092,[-.19,0,0])
 a.box(0,.761,-.71,.317,.338,.084,0xffe8c0,.037,[-.19,0,0])
 a.rod(0,.948,-.577,0,1.161,-.531,.058,black)
 a.box(0,1.155,-.563,.278,.218,.195,c,.083)
 a.rod(0,1.153,-.667,0,1.15,-.689,.102,alloy)
 a.rod(0,1.153,-.689,0,1.15,-.696,.084,lens)
 a.rod(-.368,1.154,-.513,.368,1.154,-.513,.029,black)
 a.orb(0,.46,-.681,.134,.096,.302,c)
 a.box(0,.578,.793,.225,.098,.054,red,.018)
 a.box(0,.406,.794,.238,.209,.037,ink,.013)
 for(const s of [-1,1]){
    a.rod(s*.087,.217,-.68,s*.087,.72,-.588,.028,alloy)
    a.rod(s*.084,.225,.603,s*.186,.456,.331,.046,ink)
    a.rod(s*.214,1.176,-.55,s*.303,1.413,-.615,.012,alloy)
    a.orb(s*.324,1.428,-.614,.081,.05,.025,black,[0,s*.34,0])
    a.orb(s*.324,1.428,-.603,.073,.043,.022,0xb8d6db,[0,s*.34,0])
    a.box(s*.241,.328,-.187,.122,.041,.321,ink,.012)
    a.box(s*.22,.507,.327,.08,.052,.38,0x353d42,.023)
    a.rod(s*.191,.715,.54,s*.201,.76,.805,.018,alloy)
    a.orb(s*.198,.806,-.67,.036,.037,.024,0xf88c19)
 }
 a.rod(-.2,.76,.81,.2,.76,.81,.017,alloy)
 a.finish(root,mat)
 v.shadow=shadowShape(1.45,2.91,.86)
}
export function spawnVehicle(o,parent,stage,traffic=false,style=null){
 const v={...o,home:{...o},root:group(parent),wheels:[],mat:bodyMaterial(),speed:0,steer:0}
 v.stock=o.color??0x277b9d
 v.carKit=traffic?0:rideStyle(style).kit
 v.paint=JSON.stringify(rideStyle(style))
 v.color=paints[style?.paint]??v.stock
 v.label=v.type==='car'?'两厢车':v.type==='bicycle'?'自行车':'电动车'
 if(v.type==='car')car(v,stage,traffic)
 else if(v.type==='bicycle'){
    bicycle(v)
    v.shadow=shadowShape(1.17,2.87,.73)
 }else scooter(v)
 if(style&&!traffic)addKit(v,rideStyle(style))
 v.shadow.position.y=.029
 v.root.add(v.shadow)
 refreshVehicle(v,0)
 return v
}
// Preserve the parking slot, collision identity and wheel phase when changing kits.
export function equipRide(v,stage,options){
 if(!v||v.paint===JSON.stringify(rideStyle(options)))return
 const model=spawnVehicle({x:v.x,z:v.z,yaw:v.yaw,type:v.type,color:v.stock},v.root.parent,stage,false,options)
 for(const [i,w] of model.wheels.entries())w.spin.rotation.x=v.wheels[i].spin.rotation.x
 model.root.visible=v.root.visible
 discard(v.root);v.pillion=null
 for(const key of ['root','mat','wheels','shadow','carKit','paint','color','label','brakeM','crank','bars','pedals'])
    if(model[key]!==undefined)v[key]=model[key]
 if(v.wear)dent(v)
 refreshVehicle(v,0)
}
export function refreshVehicle(v,dt){
 v.root.position.set(v.x,.056,v.z)
 if(v.type==='bicycle')pedalBike(v,dt)
 v.root.rotation.set(0,-v.yaw,v.type!=='car'?-v.steer*clamp(v.speed*.017,-.23,.23):v.steer*v.speed*.0014,'YXZ')
 for(const wheel of v.wheels){
   if(wheel.front)wheel.fork.rotation.y=-v.steer*(v.type==='bicycle'?.32:.57)
   wheel.spin.rotation.x-=v.speed*dt/wheel.r
 }
 if(v.brakeM)v.brakeM.color.setScalar(v.braking?2.85:1.06)
}
export function traffic(stage,p,parent,space,doors=[]){
 const container=group(parent),cars=[]
 const r=random(130+p.index)
 function align(v){
   const nodes=v.lane.route
   let k=1
   while(k<nodes.length-1&&nodes[k].x<v.x)k++
   const a=nodes[k-1],b=nodes[k],m=(b.z-a.z)/(b.x-a.x||1)
   v.z=a.z+(v.x-a.x)*m+v.sign*Math.abs(v.lane.offset)
   v.yaw=v.sign*HALF+Math.atan(m)
 }
 for(const road of p.lanes||[]){
    const l=road.route[0].x,rgt=road.route.at(-1).x
    for(let i=0;i<road.count;i++){
      const side=road.offset<0?1:i%2?1:-1
      const x=l+(rgt-l)*(i+r(.15,.85))/road.count
      const v=spawnVehicle({x,z:road.route[0].z,yaw:HALF*side,color:pick([0xe5e7e8,0x253541,0x417399,0x535961,0xe6c779,0x414650],r),type:'car'},container,stage,true)
      v.lane=road;v.sign=side;v.max=r(.76,1.14)*road.speed;v.speed=v.max
      align(v);cars.push(v)
    }
 }
 // These idling actors use the traffic collision list until the actual
 // handover. The parking list, map and garage never treat them as empty.
 for(const loc of waitingSpots(p,space,doors)){
    cars.push(spawnVehicle({...loc,unit:-loc.waiting},container,stage))
 }
 for(const [i,v] of cars.entries())v.driverSeed=107+134*p.index+3*i
 const blocks=cars.map(vehicleBlock)
 const visibleAt=(v,focus)=>!!v.held||Math.hypot(v.x-focus.x,v.z-focus.z)<158
 return {cars,container,blocks,
    refocus(focus){
       // Teleports can be followed immediately by a paused results screen.
       // Restore the vehicles in view without ticking the simulation.
       for(const v of cars){
          v.root.visible=visibleAt(v,focus)
          if(v.root.visible&&v.lane&&!v.held&&!v.drift&&!v.dislodged)refreshVehicle(v,0)
       }
    },
    detach(v){
       const i=cars.indexOf(v)
       if(i<0)return false
       cars.splice(i,1);blocks.splice(i,1)
       if(v.lane){plate(v.root,.499,2.164);plate(v.root,.46,-2.173,PI)}
       v.home={x:v.x,z:v.z,yaw:v.yaw,type:v.type,color:v.stock}
       v.lane=null;v.waiting=0;v.held=false;v.braking=false
       parent.add(v.root);v.root.visible=true
       return true
    },update(dt,focus,people,parked,player,guard){
    const hero=player.ride?vehicleBlock(player.ride):null
    for(let i=0;i<cars.length;i++){
       const v=cars[i],lastX=v.x,was=v.speed
       if(v.waiting||v.held||v.dislodged||v.drift||v.speed===0&&v.holdTime>0){
          if(!v.held&&v.holdTime>0)v.holdTime-=dt
          v.root.visible=visibleAt(v,focus)
          continue
       }
       laneStep(v,cars,people,parked,player,dt)
       const l=v.lane.route[0].x,r=v.lane.route.at(-1).x,edge=v.sign>0?l:r
       if(v.x>r||v.x<l){
         if(!cars.some(o=>o!==v&&o.lane===v.lane&&o.sign===v.sign&&Math.abs(o.x-edge)<15))v.x=edge
       }
       align(v)
       // Road cars continue outside the playable box. Check the actual
       // chassis before advancing onto a crossing or around a bend.
       const next=vehicleBlock(v)
       if((space&&firstContact(space,next,true,false,false))||
          (hero&&footprintOverlap(next,hero))||(guard&&footprintOverlap(next,guard))||blocks.some((other,j)=>j!==i&&
            Math.abs(other.x-next.x)<5&&Math.abs(other.z-next.z)<5&&footprintOverlap(next,other))){
          v.x=lastX;v.speed=0;v.braking=true;align(v)
       }else Object.assign(blocks[i],next)
       // Hold an actual stop long enough for someone at the front to step
       // around to the driver's side. A slowly moving car stays off limits.
       if(was!==0&&v.speed===0&&Math.hypot(player.x-v.x,player.z-v.z)<8)v.holdTime=4.5
       v.root.visible=visibleAt(v,focus)
       if(v.root.visible)refreshVehicle(v,dt)
    }
 }}
}

import * as T from 'three'
import {group,Sculpt} from './sculpt.js'
import {PI,HALF,damp,walk,wrap,dist,clamp,formatTime} from './math.js'
import {shadowShape} from './people.js'

const yellow=0xf3bc20,rail=0xeeaa13,chrome=0xb2af9f,tyre=0x33363c
const canvas=0xe5dabc,piping=0xb29069,borrow=.946
// The yellow volunteer trolley at the gate in the 2026 registration
// photographs. The drop-off is a game objective near the dormitory steps.
function model(parent){
 const root=group(parent),cargo=group(root),wheels=[]
 const frame=new Sculpt(1)
 frame.box(0,.193,0,.638,.071,1.029,yellow,.025)
 frame.box(0,.156,0,.611,.028,1.017,rail,.014)
 frame.box(0,.232,-.034,.594,.016,.881,0x695e41,.006)
 for(let j=-2;j<=2;j++)frame.box(j*.109,.241,-.041,.026,.009,.849,0xb9a465,.003)
 frame.rod(-.184,1.019,.477,.184,1.019,.477,.019,yellow)
 frame.box(0,.594,.461,.498,.131,.029,yellow,.014)
 frame.box(0,.592,.477,.312,.075,.009,canvas)
 for(const s of [-1,1]){
    frame.box(.251*s,.267,.446,.061,.118,.112,rail,.017)
    frame.rod(.251*s,.273,.445,.251*s,.949,.477,.018,yellow)
    let x=.251*s,y=.949
    for(let j=1;j<=6;j++){
       const a=j*HALF/6,xx=(.184+.067*Math.cos(a))*s,yy=.949+.07*Math.sin(a)
       frame.rod(x,y,.477,xx,yy,.477,.018,yellow)
       x=xx;y=yy
    }
    frame.rod(.071*s,1.019,.477,.189*s,1.019,.477,.021,0x454544)
    for(const k of [-1,1]){
       const u=s*.238,v=k*.394
       const caster=group(root,u,.072,v),wheel=group(caster)
       const fixed=new Sculpt(1),roll=new Sculpt(1)
       for(const side of [-1,1]){
          fixed.rod(side*.031,.005,0,side*.031,.073,.021,.011,chrome)
          fixed.rod(side*.044,0,0,side*.017,0,0,.013,tyre)
       }
       fixed.rod(0,.046,.017,0,.088,.017,.025,chrome)
       fixed.finish(caster)
       roll.rod(-.023,0,0,.023,0,0,.072,tyre)
       roll.rod(-.029,0,0,.029,0,0,.046,0x8c8981)
       for(let j=0;j<4;j++){
          const a=j*HALF
          roll.rod(-.031,.029*Math.sin(a),.029*Math.cos(a),.031,.029*Math.sin(a),.029*Math.cos(a),.009,0xb9bec2)
       }
       roll.finish(wheel)
       wheels.push({caster,wheel,s,k})
    }
 }
 frame.finish(root)
 const load=new Sculpt(2)
 // Piped canvas bedding roll, hard suitcase and webbing handles.
 load.box(0,.484,.105,.548,.487,.512,canvas,.081)
 load.box(0,.729,.106,.433,.037,.398,0xf5e8ce,.019)
 for(let s of [-1,1]){
    const x=s*.173
    load.box(x,.734,.11,.041,.031,.412,piping,.009)
    for(let j of [-1,1]){
       load.rod(x,.697,.106+j*.238,x,.733,.109+j*.206,.017,piping)
       load.box(x,.491,.106+j*.254,.039,.393,.017,piping,.009)
    }
    load.rod(x,.714,.173,s*.075,.816,.118,.014,0xf1e4c5)
    load.box(s*.217,.534,-.298,.064,.561,.243,0x364856,.022)
 }
 load.rod(-.078,.816,.118,.078,.816,.118,.015,canvas)
 load.box(0,.561,-.31,.484,.586,.244,0x507d8e,.064)
 for(let x=-2;x<=2;x++)load.box(x*.082,.562,-.432,.021,.424,.022,0x678fa1,.009)
 load.box(0,.862,-.312,.189,.022,.043,tyre,.009)
 load.box(.12,.667,-.448,.096,.072,.009,yellow)
 load.finish(cargo)
 const shadow=shadowShape(1.56,1.927,.69)
 root.add(shadow);shadow.position.y=.018
 return {root,cargo,wheels}
}
function position(a,pt,yaw,feet){
 a.root.rotation.y=-yaw
 a.root.position.set(pt.x,feet,pt.z)
}
function park(a,space){
 position(a,a.start,a.start.yaw,.061)
 a.cargo.rotation.z=0
 a.cargo.position.y=0
 for(const w of a.wheels)w.caster.rotation.y=0
 space.setTrolley(a.start)
}
export function newTrolley(plan,space,parent){
 if(!plan.bags)return null
 const a={...model(parent),...plan.bags}
 park(a,space)
 return a
}
export function bagPrompt(g){
 const a=g.world.trolley,p=g.player
 if(!a||g.job||!p.grounded)return
 if(!g.push){
    if(!g.life.current&&dist(p,a.start)<2.49&&g.space.probe(p,a.start,.094)>.98)return {key:'E',type:'bags',text:'迎新志愿者 · 推行李车'}
    return
 }
 const ok=dist(walk(p,p.yaw,borrow),a.goal)<1.924
 if(ok)return {key:'E',type:'dropBags',text:'送到楼前 · 交接行李'}
 return null
}

function clear(g,p,a){
 let y=g.space.floor(p.x,p.z)
 if(y>.184||!g.space.free(p,.341))return false
 for(const d of [.518,.971,1.287]){
    const q=walk(p,a,d)
    const h=g.space.floor(q.x,q.z)
    if(h>.184||Math.abs(y-h)>.085||!g.space.free(q,.364))return false
    y=h
 }
 return true
}
function anchor(g,a){
 for(const delta of [0,-.23,.23,-HALF,HALF,PI]){
    const yaw=a.start.yaw+delta
    const p=walk(a.start,yaw,-borrow)
    if(clear(g,p,yaw))return {...p,yaw}
 }
}
export function pickBags(g){
 const a=g.world.trolley
 if(!a)return
 g.ui.close()
 g.cancelActivity()
 if(g.room)g.leaveRoom(false)
 if(g.player.ride)g.offVehicle(true)
 g.space.setTrolley(null)
 const pt=anchor(g,a)
 if(!pt){
    park(a,g.space)
    g.note('车旁空间不足','先把停在行李车附近的车挪开')
    return
 }
 g.teleport(pt)
 g.push={elapsed:0,pace:0,blocked:0,turn:0,first:g.cam.first}
 g.cam.first=false
 g.cam.pitch=.264
 g.noHud=false
 g.nav(a.goal,'bags',false)
 g.note('迎新志愿者','W 推车，A / D 转向，S 倒车。到宿舍楼前按 E 交接。','parcel')
 g.syncPlayer(0)
}
export function returnBags(g,done=false){
 const a=g.world?.trolley,h=g.push,p=g.player
 if(!h||!a)return
 g.cam.first=h.first
 g.push=null
 g.resetKeys()
 park(a,g.world.space)
 if(!g.space.free(p,.347)){
    const q=g.space.place(p,.414)
    p.x=q.x;p.z=q.z;p.y=g.space.floor(q.x,q.z)
 }
 p.speed=p.vx=p.vz=0
 g.nav(null)
 if(!done)return
 const k='by:trolley',old=g.catalog.records[k]
 if(!old||h.elapsed<old)g.catalog.records[k]=h.elapsed
 g.book.save()
 g.audio.success()
 g.ui.dialog({icon:'check',caption:'北苑  /  迎新志愿者',title:'行李已交接',text:'谢谢你帮忙！本次用时 '+formatTime(h.elapsed)+'，最佳 '+formatTime(g.catalog.records[k])+'。行李车已送回南门。',ok:'继续漫游',done:()=>g.ui.close()})
}
export function pushStep(g,dt,side,forward,fast){
 const p=g.player,h=g.push,c=g.cam,a=g.world.trolley
 if(dt<=0)return
 h.elapsed+=dt
 if(side)c.yaw=wrap(c.yaw+side*dt*2.049)
 const spin=wrap(c.yaw-p.yaw),intent=side||forward?clamp(spin,-2.944*dt,2.944*dt):0
 const goal=forward*(forward<0?1.574:fast?4.78:2.79)*clamp(1.45-Math.abs(spin),0,1)
 h.pace=damp(h.pace,goal,forward?7.2:14.6,dt)
 let yaw=wrap(p.yaw+intent)
 // A turn uses either the pusher or the casters as its pivot. This
 // matters in the narrow gap near the dormitory and in a dead end.
 const old={x:p.x,z:p.z},centre=walk(p,p.yaw,borrow)
 const next=walk(p,yaw,h.pace*dt)
 let move=clear(g,next,yaw)?next:null
 if(!move&&intent){
    const pivot=walk(centre,yaw,-borrow)
    if(clear(g,pivot,yaw))move=pivot
 }
 if(!move){
    yaw=p.yaw
    const q=walk(p,yaw,h.pace*dt)
    if(Math.abs(spin)<.53&&clear(g,q,yaw))move=q
 }
 if(move){
    p.x=move.x;p.z=move.z
    h.blocked=0
 }else{
    h.pace=0
    if(forward||side)h.blocked+=dt
    if(h.blocked>.64){
       h.blocked=-2.145
       g.note('行李车前方受阻','松开前进键，按 S 倒车，再转向','info')
    }
 }
 p.y=g.space.floor(p.x,p.z)
 p.speed=dist(old,p)/dt
 p.phase+=p.speed*dt*2.891*(forward<0?-1:1)
 p.vx=(p.x-old.x)/dt;p.vz=(p.z-old.z)/dt
 const da=wrap(yaw-p.yaw)
 p.yaw=yaw
 const at=walk(p,yaw,borrow)
 position(a,at,yaw,g.space.floor(at.x,at.z))
 const dx=at.x-centre.x,dz=at.z-centre.z
 const roll=dx*Math.sin(yaw)-dz*Math.cos(yaw)
 const drift=dx*Math.cos(yaw)+dz*Math.sin(yaw)
 h.turn=damp(h.turn,da/dt,8.6,dt)
 for(const w of a.wheels){
    const advance=roll-w.s*.238*da,cross=drift-w.k*.394*da
    const angle=Math.atan2(-cross,advance||1e-7)
    const target=dist(at,centre)>.00014?wrap(angle+(advance<0?PI:0)):0
    w.caster.rotation.y=damp(w.caster.rotation.y,target,13,dt)
    w.wheel.rotation.x-=Math.sign(advance||1)*Math.hypot(advance,cross)/.072
 }
 a.cargo.rotation.z=.018*h.turn*clamp(p.speed*.62,0,1)
 a.cargo.position.y=.006*Math.sin(p.phase*2.91)**2*clamp(p.speed*.38,0,1)
}


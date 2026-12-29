import * as T from 'three'
import {group,Sculpt} from './sculpt.js'
import {clamp,damp,TAU} from './math.js'
import {ribbon,tag} from './play-art.js'
import {basic,lightPaint} from './sports-base.js'
import {Challenge} from './action-scene.js'
import {SkyCourse} from './sky-course.js'

function aircraft(parent){
 const node=group(parent)
 const b=new Sculpt(1),lights=new Sculpt(0)
 const rotors=[]
 b.box(0,.02,0,.47,.22,.87,0x192d49,.11)
 b.box(0,.139,-.04,.46,.13,.76,0xf0f5f8,.074)
 b.box(0,-.089,-.4,.28,.2,.21,0x142238,.045)
 b.rod(0,-.085,-.49,0,-.085,-.55,.078,0x618c9f)
 lights.box(0,.07,.436,.34,.056,.033,0xffb74d)
 lights.box(0,.203,-.03,.088,.016,.46,0x009dd6)
 for(const x of [-1,1]){
    b.rod(.16*x,0,.24,.244*x,-.21,.26,.028,0x394551)
    b.rod(.16*x,0,-.25,.244*x,-.21,-.29,.028,0x394551)
    b.rod(.244*x,-.21,.34,.244*x,-.21,-.34,.019,0x435669)
    for(const z of [-1,1]){
       const u=x*.558,v=z*.439
       b.rod(.175*x,0,z*.255,u,.044,v,.053,0xd8e3e6,.043)
       b.rod(u,-.026,v,u,.14,v,.084,0x263e59)
       lights.rod(u,.029,v,u,.078,v,.088,z>0?0xff9652:0x4bffe8)
       b.hoop(u,.06,v,.379,.014,0x233949,[Math.PI/2,0,0],24)
       const wing=new Sculpt(0).box(0,.143,0,.069,.021,.708,0x0d1e31,.008,[0,0,.15])
       for(const side of [-1,1])wing.box(0,.143,.317*side,.064,.024,.038,0xfde9a6)
       const prop=wing.finish(node,undefined,false)
       prop.position.set(u,0,v)
       rotors.push(prop)
       const blade=new T.Mesh(new T.CircleGeometry(.356,22),basic(0xc0e3ee,.24))
       blade.rotation.x=-Math.PI/2;blade.position.set(u,.15,v)
       node.add(blade)
    }
 }
 b.finish(node,undefined,false)
 lights.finish(node,lightPaint(),false)
 return {node,rotors}
}
function portal(parent,pt,n){
 const node=group(parent,pt.x,pt.y,pt.z)
 node.rotation.y=-pt.yaw
 const b=new Sculpt(0)
 b.hoop(0,0,0,3.19,.202,0x162f4d,[0,0,0],64)
 b.hoop(0,0,.156,3.19,.096,0xa6cfe7,[0,0,0],52)
 for(let j=0;j<20;j++){
    const a=j*TAU/20
    b.box(Math.sin(a)*3.28,Math.cos(a)*3.28,.196,j%5?.135:.27,j%5?.28:.89,.15,j%5?0xf2faf7:0xffb33e,0,[0,0,-a])
 }
 b.finish(node,lightPaint(),false)
 const light=new T.Mesh(new T.TorusGeometry(2.984,.124,7,60),basic(0x47ffdd))
 node.add(light)
 const aim=group(node)
 const target=new Sculpt(0)
 for(let i=0;i<4;i++){
    const a=i*TAU/4
    target.box(Math.sin(a)*1.215,Math.cos(a)*1.215,.024,.125,.368,.075,0xffdb60,0,[0,0,-a])
 }
 target.hoop(0,0,0,1.18,.033,0xfef4c8,[0,0,0],36).finish(aim,lightPaint(),false)
 const label=tag(parent,String(n+1).padStart(2,'0')+' / 10','#53ffe7',2.77,.119)
 return {node,light,aim,label,pt}
}
export class AirTrial extends Challenge{
 constructor(g){
    super(g,'air')
    const a=this.air=new SkyCourse(g.plan.bounds,g.plan.index,g.space.blocks)
    this.drone=aircraft(this.root)
    this.gates=a.gates.map((t,i)=>portal(this.root,a.at(t.m,t.side,t.height),i))
    this.sides=[ribbon(this.root,0x77efff,29),ribbon(this.root,0xf2fffd,29)]
    this.id=0;this.fov=62;this.camX=0;this.camH=0
    this.update(0,{})
 }
 pairStart(match){
    const drone=this.second=aircraft(this.root)
    drone.node.visible=false
    this.otherLabel=tag(this.root,match.duo.peerName,'#ffcd60',1.32,.1)
    this.otherLabel.visible=false
    for(const m of drone.node.children)if(m.material){
       m.material=m.material.clone()
       m.material.color?.setHex(0xffbf50)
    }
 }
 otherFlight(m,x,h){
    this.target=this.air.at(m,x,h)
 }
 key(){}
 update(dt,input){
    const a=this.air,dr=this.drone
    if(this.tick(dt))a.advance(dt,input)
    const pt=a.at()
    const speed=a.speed/a.spacing
    dr.node.position.set(pt.x,pt.y,pt.z)
    if(this.second&&this.target){
       const far=this.target,o=this.second.node
       const d=Math.hypot(far.x-pt.x,far.y-pt.y,far.z-pt.z)
       if(o.visible)o.position.lerp(far,1-Math.exp(-16*dt))
       else o.position.set(far.x,far.y,far.z)
       o.visible=this.otherLabel.visible=d>1.1&&d<85
       o.rotation.y=-far.yaw
       this.second.rotors.forEach((r,i)=>r.rotation.y=this.age*(i%2?78:-78))
       if(o.visible)this.otherLabel.face(this.game.stage.camera,o.position.x,o.position.y+.65,o.position.z)
    }
    dr.node.rotation.set(-speed*.4+a.vy*.029,-pt.yaw,-a.vx*.058,'YXZ')
    dr.rotors.forEach((r,i)=>r.rotation.y=(i%3===0?1:-1)*this.age*(52+speed*55))
    for(let i=0;i<2;i++){
       const p=a.at(a.metres-.38,a.side+(i?1:-1)*.56)
       this.sides[i](dt,p,pt.yaw,pt.y+.024,speed>.24&&!a.cool,.052)
    }
    this.gates.forEach((r,i)=>{
       r.node.visible=i>=a.passed&&i<=a.passed+2
       r.label.visible=r.aim.visible=i===a.passed
       r.aim.rotation.z=this.age*.619
       r.light.material.color.setHex(i>a.passed?0x558de5:a.error<=1.18?0xffdf64:a.error<=2.78?0x4dffcd:0x6ebeff)
    })
    if(this.id!==a.id){
       this.id=a.id
       if(a.event==='miss')this.signal('错过光环 · 已退回环前',1.15,174)
       else{
          const center=a.event==='center'
          this.fx.emit(pt.x,pt.y,pt.z,center?0xffbf35:0x50f1ef)
          this.signal(center?'正中！ +90':'穿环成功',.73,center?824:546)
       }
    }
    this.camX=damp(this.camX,a.side,7,dt)
    this.camH=damp(this.camH,a.height,8,dt)
    this.fov=damp(this.fov,60+speed*9,3.4,dt)
    this.done=!a.next||this.left<=0
 }
 camera(){
    const a=this.air,g=this.game
    const cam=a.at(a.metres-4.42,this.camX,this.camH+1.48)
    const focus=a.at(a.metres+Math.min(15,a.gap)*.58,a.side,a.height-.37)
    this.view(cam,focus,this.fov)
    g.hero.root.visible=false;g.shadow.visible=false
    g.stage.scene.fog.density=Math.min(.0044,g.light.density)
    for(const r of this.gates){
       if(r.label.visible)r.label.face(g.stage.camera,r.pt.x,r.pt.y+4.62,r.pt.z)
    }
 }
 hud(){
    const a=this.air,t=a.next||{side:0,height:0},x=t.side-a.side,y=t.height-a.height
    const cue=(v,left,right)=>Math.abs(v)<.55?'':((v>0?right:left)+' '+Math.abs(v).toFixed(1)+' m')
    const aim=[cue(x,'←','→'),cue(y,'↓','↑')].filter(Boolean).join('　')
    return {a:a.passed+' / 10 环',b:'正中 '+a.centres,bar:clamp(1-a.gap/a.spacing,0,1),
       tip:this.feedback||(a.error<=1.18?'正中航线':aim)+'　·　剩 '+Math.ceil(a.gap)+' m',
       alarm:a.cool>0||a.gap<7&&a.error>2.78,aim:{x,y}}
 }
 result(){
    const a=this.air
    return this.summary(a.next?'穿过 '+a.passed+' 环':'飞行完成！',a.centres+' 次正中　最高连穿 '+a.best+' 环',
      a.next?(a.passed>=5?1:0):a.centres>=6?3:2,a.score+(a.next?0:8*this.left))
 }
 dispose(){
    this.game.stage.scene.fog.density=this.game.light.density
    this.game.hero.root.visible=this.game.shadow.visible=true
    super.dispose()
 }
}

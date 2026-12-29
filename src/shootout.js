import * as T from 'three'
import {PenaltySeries} from './spot-kicks.js'
import {EventScene,hoop,lightPaint,movePlayer,scoreBest} from './sports-base.js'
import {Sculpt,group} from './sculpt.js'
import {pose} from './people.js'
import {refreshPitch} from './pitch.js'
import {lerp,clamp,smooth,PI} from './math.js'
import {screenBox} from './viewport.js'

export class Shootout extends EventScene{
 constructor(g,pitch){
   const b=pitch.ball
   super(g,'shootout','五球点射',b.track)
   this.retry={kind:'shootout',venue:g.world.pitches.indexOf(pitch)}
   this.pitch=pitch
   this.series=new PenaltySeries(b)
   this.goalZ=-b.fd*.5
   this.spotZ=b.p.z
   this.keeper=this.athlete(283)
   for(const limb of this.keeper.model.limbs){
      new Sculpt().orb(0,-.348,-.015,.074,.104,.078,0xfdd451)
        .box(0,-.277,0,.116,.052,.116,0x1a2736,.017).finish(limb.fore)
   }
   this.target=group(this.root)
   hoop(this.target,.349,.139,0x102137,.95).rotation.x=0
   hoop(this.target,.314,.073,0xffcf38).rotation.x=0
   const cross=new Sculpt()
   for(let d of [-1,1])cross.box(.319*d,0,0,.179,.043,.03,0xffffff).box(0,.319*d,0,.043,.179,.03,0xffffff)
   cross.orb(0,0,0,.047,.047,.047,0xfff9bc).finish(this.target,lightPaint(),false)
   // Show the reticle even when a moving keeper passes in front of the target.
   let layer=31
   this.target.traverse(o=>{
      if(!o.isMesh)return
      o.renderOrder=layer++
      o.material.transparent=true
      o.material.depthWrite=false
      o.material.depthTest=false
   })
   this.outline=hoop(this.root,.38,.041,0xffdd77,.76)
   this.outline.position.set(0,.079,b.p.z)
   this.caster=new T.Raycaster()
   this.plane=new T.Plane().setFromNormalAndCoplanarPoint(
     new T.Vector3(Math.sin(this.frame.angle),0,Math.cos(this.frame.angle)),
     this.root.localToWorld(new T.Vector3(0,0,this.goalZ)))
   this.update(0,{})
 }
 get ball(){return this.pitch.ball}
 key(code){
    if(['Space','KeyE','Enter'].includes(code))this.series.hold()
 }
 release(code){
    if(['Space','KeyE','Enter'].includes(code))this.series.release()
 }
 cancelHold(){this.series.cancel()}
 aimCursor(x,y){
    const p=new T.Vector3()
    this.caster.setFromCamera({x:x*2-1,y:1-y*2},this.game.stage.camera)
    if(this.caster.ray.intersectPlane(this.plane,p)){
       this.root.worldToLocal(p)
       this.series.aim(p.x,p.y)
    }
 }
 drag(x,y){
    const b=this.ball,s=this.series
    s.aim(s.x+x*b.goalW/(screenBox.height*.48),s.y-y*b.gh/(screenBox.height*.25))
 }
 update(dt,input){
    const s=this.series,g=this.game,b=this.ball
    const event=s.step(dt,input.x,input.forward)
    if(event==='kick'){
       g.audio.noise(390,.181,.68)
       g.audio.tone(148,47,.123,.119)
       this.shotAge=0
    }else if(event==='goal'){
       g.audio.success()
       const key=g.plan.id+':goals'
       g.catalog.records[key]=(g.catalog.records[key]||0)+1
       g.book.save()
    }else if(event==='save'||event==='post'||event==='out'){
       g.audio.noise(event==='post'?2670:520,.11,.46)
    }else if(event==='end')this.done=true
    else if(event==='next')this.shotAge=null
    const wind=s.phase==='approach'?clamp(s.elapsed/.26,0,1):s.shot?1:0
    if(this.shotAge!=null)this.shotAge+=dt
    const k=s.keeper,a=this.keeper.model
    const step=Math.sin(s.clock*9)
    pose(a,s.clock*6,0,g.t)
    this.stand(this.keeper,k.x,k.z,k.y,PI)
    a.root.rotation.z=k.tilt
    a.hips.position.y=.918+k.reach*.04
    a.chest.rotation.x=-.19+.16*k.reach
    a.chest.rotation.y=0
    a.head.rotation.x=.05
    for(const l of a.limbs){
       l.arm.rotation.set(.16,0,l.s*(1.01+1.667*k.reach+.087*step))
       l.fore.rotation.set(.37,0,l.s*.17)
       l.thigh.rotation.set(.234,0,l.s*.22)
       l.shin.rotation.x=-.398
    }
    this.target.position.set(s.x,s.y,this.goalZ+.047)
    this.target.scale.setScalar(.923+.08*Math.sin(s.clock*5))
    this.outline.visible=this.target.visible=s.phase==='aim'||s.phase==='hold'
    const q=this.point(lerp(-.57,-.215,wind),this.spotZ+lerp(1.248,.395,wind))
    movePlayer(g,q,-this.frame.angle+Math.atan2(s.x,this.spotZ-this.goalZ),0)
    refreshPitch(this.pitch,dt)
 }
 pose(){
    const a=this.game.hero,s=this.series
    const phase=s.phase==='approach'?s.elapsed/.26:0
    const back=Math.sin(phase*PI)
    const out=this.shotAge==null?0:Math.sin(clamp((this.shotAge+.069)/.387,0,1)*PI)
    const force=back+out
    a.chest.rotation.z=-.19*force
    a.chest.rotation.y=-.14+out*.47
    a.chest.rotation.x=-.13-.11*force
    a.limbs[1].thigh.rotation.x=1.36*out-.46*back
    a.limbs[1].shin.rotation.x=-.9*back-.18*out
    a.limbs[0].arm.rotation.z=-.47-.86*force
    a.limbs[1].arm.rotation.z=.38+.67*force
 }
 camera(){
    const s=this.series,weight=s.shot?smooth(0,.87,s.shot.t):0
    const x=s.shot?clamp(this.ball.p.x,-3,3)*.11:0
    const at={...this.point(x, this.spotZ+6.22-weight*3.47),y:2.36+weight*.24}
    const target={...this.point(x,this.goalZ),y:-.91+weight*1.82}
    this.view(at,target,39-weight*5)
 }
 result(){
    const n=this.series.points,key=this.game.plan.id+':shootout'
    const {changed,best}=scoreBest(this.game,key,n)
    return {icon:'soccer',caption:'五球点射  /  '+this.game.plan.name+'校区',title:'射进 '+n+' / 5 球',
      text:'守门员扑出 '+this.series.history.filter(s=>s==='save').length+' 球。'+(changed&&n?'刷新个人最佳！':'本校区最佳 '+best+' 球。')}
 }
 dispose(){
    this.ball.reset()
    refreshPitch(this.pitch,0)
    super.dispose()
 }
}

import * as T from 'three'
import {PairShuttle} from './pair-shuttle.js'
import {ShuttleMatch,courtSize,shuttleAt} from './shuttle.js'
import {EventScene,hoop,basic,movePlayer,scoreBest} from './sports-base.js'
import {group,Sculpt,discard} from './sculpt.js'
import {pose} from './people.js'
import {reach} from './poses.js'
import {clamp,lerp,smooth,PI,TAU} from './math.js'

function kit(parent,original){
 const {half:h,line:l,net}=courtSize
 const chalk=0xfff8d6,white=0xfefefe,ink=0x1c3843
 const mat=new Sculpt()
 if(!original){
    mat.box(0,.073,0,2*h+.64,.013,2*l+.58,0x185c5f)
    mat.box(0,.081,0,2*h,.007,2*l,0x248876)
    for(const s of [-1,1]){
       mat.box(0,.085,l*s,2*h,.008,.044,chalk)
       mat.box(0,.086,2.13*s,2*h,.008,.044,chalk)
       mat.box(0,.086,5.93*s,2*h,.008,.044,chalk)
       mat.box(0,.086,4.412*s,.043,.008,4.56,chalk)
       for(const x of [h,2.59])mat.box(s*x,.086,0,.042,.008,l*2,chalk)
    }
 }
 for(const s of [-1,1]){
    mat.box(s*(h+.045),.124,0,.33,.122,.57,ink,.037)
    mat.rod(s*(h+.045),.12,0,s*(h+.045),net+.098,0,.039,0x1f3958)
    mat.box(s*(h+.045),net,0,.094,.142,.094,0xf4c339,.014)
 }
 for(let j=-30;j<=30;j++)mat.box(j*.1,net-.315,0,.009,.741,.009,ink)
 for(let j=0;j<=8;j++)mat.box(0,net-.694+j*.09,0,h*2+.065,.008,.008,ink)
 mat.box(0,net+.041,0,h*2+.1,.061,.027,white)
 mat.box(0,net-.695,0,h*2+.09,.019,.016,white)
 mat.finish(parent)
}
function racket(actor,tint){
 const l=actor.limbs[1],frame=group(l.fore,0,-.334,-.018)
 const a=new Sculpt(1)
 a.rod(0,-.022,0,0,.159,0,.018,0x202538)
 for(let k=0;k<7;k++)a.rod(0,k*.021,0,0,k*.021+.007,0,.0185,tint)
 a.rod(0,.15,0,0,.411,0,.0085,0xf2e7da)
 const mid=.509,w=.111,h=.153
 const pt=t=>[Math.cos(t)*w,mid+Math.sin(t)*h,0]
 for(let i=0;i<30;i++)a.rod(...pt(i*TAU/30),...pt((i+1)*TAU/30),.009,i<16?tint:0xfffaf2)
 for(let i=-6;i<=6;i++){
    const x=i/7,v=Math.sqrt(1-x*x)
    a.rod(x*w,mid-v*h,0,x*w,mid+v*h,0,.0018,0xd4dfd1)
    a.rod(-w*v,mid+x*h,0,w*v,mid+x*h,0,.0018,0xd4dfd1)
 }
 a.finish(frame)
 return frame
}
function birdie(parent){
 const node=group(parent)
 const a=new Sculpt(2)
 a.orb(0,.019,0,.023,.026,.023,0xfffbec)
 a.rod(0,0,0,0,.012,0,.023,0xfeb737)
 for(let i=0;i<12;i++){
    const phi=i*TAU/12,x=Math.cos(phi),z=Math.sin(phi)
    a.rod(.012*x,.001,.012*z,.05*x,-.092,.05*z,.0027,0xfffbef)
    a.orb(.043*x,-.082,.043*z,.013,.027,.007,0xffffe9,[0,-phi-PI/2,.04])
 }
 a.hoop(0,-.044,0,.032,.003,0xe6f590,[PI/2,0,0])
 a.finish(node)
 node.scale.setScalar(1.26)
 return node
}
const up=new T.Vector3(0,1,0),dir=new T.Vector3(),rot=new T.Quaternion(),world=new T.Quaternion()
const contactPoint=new T.Vector3(),line=new T.Vector3(),bend=new T.Vector3(),hand=new T.Vector3()
const racquetWorld=new T.Vector3(),aimed=new T.Quaternion(),facingRotation=new T.Quaternion()
// First solve the wrist on the intersection of the shoulder and racket
// spheres. The elbow solver then keeps the original bone lengths intact.
function meetShuttle(a,frame,side,b,weight){
   const l=a.limbs[1],shoulder=l.arm.position
   contactPoint.set(side*b.x,b.y-.095,side*b.z)
   a.root.localToWorld(contactPoint)
   hand.copy(contactPoint)
   a.chest.worldToLocal(hand)
   line.subVectors(hand,shoulder)
   const d=Math.max(.001,line.length())
   line.normalize()
   const length=clamp(.47+.35*(d-.44),.412,.623)
   const axis=clamp((d*d+length*length-.509*.509)/(2*d),-length,length)
   bend.set(.69,-1,.41)
   bend.addScaledVector(line,-bend.dot(line)).normalize()
   hand.copy(shoulder).addScaledVector(line,axis).addScaledVector(bend,Math.sqrt(Math.max(0,length*length-axis*axis)))
   reach(l,hand.x,hand.y,hand.z,weight,1,.334)
   frame.getWorldPosition(racquetWorld)
   dir.subVectors(contactPoint,racquetWorld).normalize()
   aimed.setFromUnitVectors(up,dir)
}
// Work in the athlete's own facing frame. The racket tracks the wrist
// even during a lunge, backhand, high clear or overhead smash.
function armStroke(a,frame,v,side,match){
 const age=match.t-v.swing
 const hitting=age<.49
 const follow=hitting?Math.sin(age/.49*PI):0
 const snap=hitting?1-smooth(.018,.48,age):0
 const focus=(side===1?match.incoming:match.phase==='play'&&!match.incoming)
 const ball=match.ball
 const anticipate=focus?smooth(2.82,.7,Math.hypot(ball.x-v.x,ball.z-v.z))*smooth(3.4,1.87,ball.y):0
 const contact=side>0?v.hand:-v.hand
 const high=hitting?v.high:ball.y>1.64
 const ax=side*(ball.x-v.x)
 const lean=snap*clamp((v.last?.x||0)*side,-1,1)+anticipate*clamp(ax,-1,1)
 const strong=v.shot==='smash'
 const serving=match.phase==='serve'&&match.server===side
 const blend=hitting?1-smooth(.012,.204,age):serving?.68:anticipate*.61
 const pt=hitting?v.last:{x:ball.x-v.x,y:ball.y,z:ball.z-v.z}
 a.chest.rotation.y=-.27+.55*follow-.44*anticipate
 a.chest.rotation.z=-.44*lean
 a.chest.rotation.x=-.125-.23*follow+(high?-.03:-.14)*anticipate
 const lift=smooth(2.04,2.44,pt.y)*(hitting?snap:anticipate)*.229
 const low=smooth(1.46,.48,pt.y)*(hitting?snap:anticipate)
 a.hips.position.y+=lift-.162*low
 for(const leg of a.limbs){
    leg.thigh.rotation.x+=.61*low+lift*(leg.s>0?1.8:-.97)
    leg.shin.rotation.x-=1.12*low+lift*2.27
 }
 a.head.rotation.y=clamp((v.x-ball.x)*.155*side,-.62,.62)-a.chest.rotation.y
 a.head.rotation.x=clamp((ball.y-1.62)*.135,-.33,.61)-a.chest.rotation.x
 const l=a.limbs[1]
 const x=.482+lean*.27-.65*follow
 const y=.426+(high?.516:.126)*anticipate+snap*(high?.454:-.17)-.22*follow
 const z=-.365+.136*anticipate-.282*follow
 reach(l,x,y,z,1)
 a.limbs[0].arm.rotation.set(.38+.74*anticipate,.03,-.48-.56*snap)
 if(l.wrist){
    l.wrist.fist.visible=true;l.wrist.relaxed.visible=false
 }
 const dx=.37+lean*.34-.96*follow-.57*anticipate*(ax<0?1:0)
 const dy=(high?1:.27)+anticipate*.26-(strong?1.32:.69)*follow
 const dz=-.48+anticipate*.52-.43*follow
 dir.set(dx,dy,dz).normalize()
 rot.setFromUnitVectors(up,dir)
 const facing=side===1?match.frameAngle:match.frameAngle+PI
 rot.premultiply(facingRotation.setFromAxisAngle(up,facing))
 if(blend>0){
    meetShuttle(a,frame,side,pt,blend)
    rot.slerp(aimed,blend)
 }
 l.fore.getWorldQuaternion(world)
 frame.quaternion.copy(world.invert()).multiply(rot)
 frame.rotateY(.27*contact)
}
export class Badminton extends EventScene{
 constructor(g,court){
    if(g.duo?.match&&!g.duo.host)court={...court,angle:court.angle+PI}
    super(g,'badminton','羽毛球单打',court)
    this.retry={kind:'badminton',venue:court.index}
    this.match=new ShuttleMatch()
    this.match.frameAngle=court.angle
    kit(this.root,court.native)
    this.opponent=this.athlete(133,g.duo?.match?g.duo.peerStyle:null)
    this.rackets=[racket(g.hero,0xffae24),racket(this.opponent.model,0x2aaff2)]
    this.shuttle=birdie(this.root)
    this.drop=hoop(this.root,.42,.049,0x46ffe6,.96)
    this.echo=hoop(this.root,.34,.062,0xeaff9b,.53)
    this.shadow=hoop(this.root,.142,.141,0x0d2830,.63)
    this.blink=hoop(this.root,.276,.061,0xffeb78,.97)
    this.blink.renderOrder=40
    this.blink.material.depthTest=false
    this.edge=hoop(this.blink,.304,.113,0x12293e,.87)
    this.edge.rotation.x=0
    this.edge.renderOrder=39
    this.edge.material.depthTest=false
    this.trail=Array.from({length:7},(_,i)=>{
       const dot=new T.Mesh(new T.SphereGeometry(.043-i*.004,7,6),basic(0xfff6bb,.81-i*.092))
       this.root.add(dot)
       return dot
    })
    this.update(0,{})
 }
 pairStart(m){return this.duel=new PairShuttle(m)}
 outfit(){
    discard(this.rackets[0])
    this.rackets[0]=racket(this.game.hero,0xffae24)
 }
 key(code){
    const shot=({KeyQ:'smash',KeyE:'drop',Space:'clear',Enter:'clear'})[code]
    if(shot){if(this.duel)this.duel.button(shot);else this.match.command(shot)}
 }
 update(dt,input){
    const m=this.match,g=this.game
    const event=this.duel?this.duel.advance(dt,input):m.update(dt,input)
    if(event==='end')this.done=true
    else if(event==='win')g.audio.success()
    else if(event==='loss')g.audio.tone(325,154,.18,.092)
    else if(event){
       g.audio.noise(event==='smash'?5810:3980,.082,event==='smash'?.38:.23)
       g.audio.tone(645,220,.041,.065)
    }
    const v=m.player,n=m.cpu,b=m.ball
    movePlayer(g,this.point(v.x,v.z),-this.frame.angle,v.pace)
    g.player.y=.095;g.player.phase=v.stride
    const a=this.opponent.model
    this.stand(this.opponent,n.x,n.z,.095,PI)
    this.opponent.shadow.position.y=.105
    pose(a,n.stride,n.pace,g.t)
    armStroke(a,this.rackets[1],n,-1,m)
    this.shuttle.position.set(b.x,b.y,b.z)
    this.shuttle.quaternion.setFromUnitVectors(up,dir.set(b.vx,b.vy,b.vz).normalize())
    this.shadow.position.set(b.x,.097,b.z)
    this.blink.position.copy(this.shuttle.position)
    this.blink.scale.setScalar((.76+b.y*.035)*clamp((12-b.z)/10,.86,1.67))
    this.blink.material.color.setHex(m.canHit?0x42ffe0:0xffeb67)
    this.blink.visible=m.phase!=='point'
    this.drop.visible=this.echo.visible=m.phase==='play'
    if(m.flight){
       const end=m.flight.end
       this.drop.position.set(end.x,.102,end.z)
       this.drop.material.color.setHex(m.incoming?0x62ffde:0xffcd4e)
       this.echo.position.copy(this.drop.position)
       this.echo.scale.setScalar(1+.64*(m.t*1.9%1))
    }
    for(const [i,mote] of this.trail.entries()){
       const t=(m.flight?.t||0)-.015*(1+i)
       mote.visible=m.phase==='play'&&t>=0
       if(mote.visible){
          const v=shuttleAt(m.flight,t)
          mote.position.set(v.x,v.y,v.z)
       }
    }
 }
 pose(){
    const m=this.match
    armStroke(this.game.hero,this.rackets[0],m.player,1,m)
    this.game.shadow.position.y=.103
 }
 camera(){
    const m=this.match,a=m.player,b=m.ball
    const height=clamp((b.y-3.6)/3.5,0,1)
    const cam={...this.point(a.x*.38,11.09+a.z*.156),y:5.75+height*.71}
    const look={...this.point((a.x+b.x)*.134,.08),y:1.31+height*1.37}
    const ratio=this.game.stage.camera.aspect
    const fov=Math.max(51.5,2*Math.atan(.643/ratio)*180/PI)+height*5
    this.view(cam,look,fov)
    this.blink.quaternion.copy(this.root.getWorldQuaternion(world).invert()).multiply(this.game.stage.camera.quaternion)
 }
 result(){
    const g=this.game,m=this.match,prefix=g.plan.id+':'
    const record=scoreBest(g,prefix+'rally',m.best)
    scoreBest(g,prefix+'badminton',m.you)
    if(m.you>m.them)scoreBest(g,prefix+'shuttleWins',(g.catalog.records[prefix+'shuttleWins']||0)+1)
    return {icon:'racket',caption:'羽毛球单打  /  '+(m.you>m.them?'获胜':'比赛结束'),title:m.you+' : '+m.them,
      text:'最长回合 '+m.best+' 拍，本校区纪录 '+record.best+' 拍。已获胜 '+(g.catalog.records[prefix+'shuttleWins']||0)+' 场。'}
 }
 dispose(){
    discard(this.rackets[0])
    super.dispose()
 }
}

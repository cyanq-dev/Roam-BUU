import * as T from 'three'
import {canvasTexture,radialTexture,planeGeo} from './geometry.js'
import {PI,HALF,TAU,smooth,clamp,lerp,damp,wrap} from './math.js'
import {surfacePoint} from './viewport.js'
import {FIELD as f} from './robot-field.js'
import {booster,animateBooster,showcase} from './booster.js'
import {sampleKick,shooterAt,targetAt,keeperMovingLeft} from './kick-model.js'
import {passTarget,aimGoal,choosePlayer} from './robot-soccer.js'

function label(g,text,bg,arrow=false){
 const map=g.own(canvasTexture(120,96,c=>{
    c.fillStyle=bg
    if(arrow){
       c.beginPath();c.moveTo(60,94);c.lineTo(34,61);c.lineTo(86,61);c.fill()
    }
    c.beginPath();c.arc(36,35,31,HALF,PI+HALF);c.arc(84,35,31,-HALF,HALF);c.fill()
    c.fillStyle=arrow?'#012431':'#ffffff';c.textAlign='center';c.textBaseline='middle'
    c.font='bold 48px Arial';c.fillText(text,60,38)
 }))
 const material=g.own(new T.SpriteMaterial({map,toneMapped:false,depthTest:false,depthWrite:false,transparent:true}))
 const sprite=new T.Sprite(material)
 sprite.scale.set(.54,.432,1);sprite.renderOrder=arrow?57:53
 return sprite
}
// Use the rendered projection, including the landscape transform on phones.
export function pickRobot(g,e,canvas){
 const m=g.room.match.sim
 if(!m||g.room.match.replay||e.button!==0)return
 const c=g.stage.camera,a=surfacePoint(e,canvas),v=new T.Vector3()
 const margin=Math.max(18,a.height*.048)
 let found=null,nearest=Infinity
 for(const p of m.teams[0]){
    if(p.keeper)continue
    const h=g.room.g.match.roster[p.id].height
    for(const y of [.19,h*.69,h+.244]){
       v.set(p.x,y,p.z).project(c)
       if(v.z>1||v.z< -1)continue
       const d=Math.hypot((v.x+1)*a.width/2-a.x,(1-v.y)*a.height/2-a.y)
       if(d<margin&&d<nearest){nearest=d;found=p}
    }
 }
 if(found){if(g.room.match.duel)g.room.match.duel.select(found.id);else choosePlayer(m,found.id)}
}
function marker(g,r,color,width=.042){
 const geom=g.own(new T.RingGeometry(r-width,r,48))
 const mat=g.own(new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide}))
 const obj=new T.Mesh(geom,mat)
 obj.rotation.x=-HALF;obj.renderOrder=31
 return obj
}
function ballMesh(g){
 const geom=g.own(new T.SphereGeometry(f.ball,36,24))
 const dirs=new T.IcosahedronGeometry(1,0),faces=dirs.attributes.position
 const n=new T.Vector3(),vec=[]
 for(let i=0;i<faces.count;i++){
    const v=new T.Vector3().fromBufferAttribute(faces,i)
    if(!vec.some(p=>p.distanceTo(v)<.01))vec.push(v)
 }
 dirs.dispose()
 const tex=g.own(canvasTexture(512,256,(c,w,h)=>{
    const img=c.createImageData(w,h)
    for(let i=0,j=0;i<h;i++)for(let k=0;k<w;k++,j+=4){
       const phi=TAU*k/w,theta=PI*i/h
       n.set(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta))
       let a=-2,b=-2
       for(const v of vec){
          const d=n.dot(v)
          if(d>a){b=a;a=d}else b=Math.max(b,d)
       }
       const black=a-b>.225,seam=a-b<.009||Math.abs(a-b-.219)<.009
       img.data[j]=black?21:seam?160:253;img.data[j+1]=black?34:seam?169:251
       img.data[j+2]=black?49:seam?170:238;img.data[j+3]=255
    }
    c.putImageData(img,0,0)
 }))
 const mat=g.own(new T.MeshStandardMaterial({map:tex,roughness:.77,emissive:0x11110a}))
 const ball=new T.Mesh(geom,mat)
 ball.castShadow=true;return ball
}
function shadow(view,w,d){
 const blob=new T.Mesh(planeGeo,view.soft)
 blob.rotation.x=-HALF
 blob.scale.set(w,d,1);blob.renderOrder=8;return blob
}
function placeBall(v,b,dt){
 const {ball,shade}=v
 ball.position.set(b.x,f.floor+b.y,b.z)
 if(dt>0){
    ball.rotation.x+=(b.vz||0)*dt/f.ball
    ball.rotation.z-=(b.vx||0)*dt/f.ball
 }
 shade.position.set(b.x,f.floor+.008,b.z)
 shade.scale.setScalar(.364+.126*b.y)
}
// Render the referee's marks on the grass, keeping the touch controls free.
// Reuse a single dynamic mesh across all restarts, at most 96 short dashes.
function avoidanceZone(g){
 const geom=g.own(new T.BufferGeometry())
 const positions=new T.BufferAttribute(new Float32Array(96*18),3)
 positions.setUsage(T.DynamicDrawUsage)
 geom.setAttribute('position',positions)
 const surface=g.own(new T.MeshBasicMaterial({color:0xffd461,toneMapped:false,
    transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false}))
 const zone=new T.Mesh(geom,surface)
 zone.frustumCulled=false;zone.renderOrder=11;zone.visible=false
 zone.set=k=>{
    zone.visible=!!k
    if(!k||k===zone.play)return
    zone.play=k
    const X=f.length/2,Z=f.width/2
    let n=0
    function dash(x,z,u,v){
       const d=Math.hypot(u-x,v-z)
       const i=(v-z)*.025/d,j=(x-u)*.025/d
       const pt=(a,b)=>positions.setXYZ(n++,a,f.floor+.014,b)
       pt(x+i,z+j);pt(x-i,z-j);pt(u+i,v+j)
       pt(u-i,v-j);pt(u+i,v+j);pt(x-i,z-j)
    }
    if(k.kind==='goalKick'){
       const sx=Math.sign(k.x),x=sx*(X-f.area),z=f.areaWidth/2
       for(let i=0;i<24;i++)dash(x,-z+i*.25,x,-z+i*.25+.155)
       for(const a of [-z,z])for(let i=0;i<12;i++)dash(x+sx*i*.25,a,x+sx*(i*.25+.155),a)
    }
    for(let i=0;i<40;i++){
       const a=i*TAU/40,b=a+.097
       const x=k.x+f.circle*Math.cos(a),z=k.z+f.circle*Math.sin(a)
       const u=k.x+f.circle*Math.cos(b),v=k.z+f.circle*Math.sin(b)
       if(Math.max(Math.abs(x),Math.abs(u))<=X+.001&&Math.max(Math.abs(z),Math.abs(v))<=Z+.001)dash(x,z,u,v)
    }
    geom.setDrawRange(0,n);positions.needsUpdate=true
 }
 return zone
}
export function installMatch(g,cover){
 const soft=g.own(new T.MeshBasicMaterial({map:g.own(radialTexture(.93)),transparent:true,opacity:.87,depthWrite:false,color:0x0c161f}))
 const all=new T.Group(),field=new T.Group(),guide=new T.Group()
 const v=g.match={all,field,cover,guide,zone:avoidanceZone(g),soft,ball:ballMesh(g),cache:new Map(),roster:[],
    active:marker(g,.438,0x76fff2,.05),receiver:marker(g,.38,0xf9db77,.037),
    aim:marker(g,.176,0xffef70,.052),sprites:new Map()}
 v.shade=shadow(v,.39,.39)
 for(const r of g.demonstrators){
    r.shade=shadow(v,.87,.65)
    all.add(r.shade)
 }
 v.aim.rotation.set(0,-HALF,0)
 const dots=g.own(new T.CircleGeometry(.033,12))
 for(let j=0;j<14;j++){
    const m=new T.Mesh(dots,v.aim.material)
    m.rotation.x=-HALF;guide.add(m)
 }
 placeBall(v,{x:0,y:f.ball,z:0},0)
 all.add(v.ball,v.shade,field)
 field.add(v.active,v.receiver,v.aim,guide,v.zone)
 field.visible=false
 g.group.add(all)
 g.tickers.push((dt,t)=>{
    for(const r of g.demonstrators){
       const p=r.bones[0].position,base=r.root.position,a=r.root.rotation.y
       r.shade.position.set(base.x+p.x*Math.cos(a)-p.y*Math.sin(a),f.floor+.007,
                            base.z-p.x*Math.sin(a)-p.y*Math.cos(a))
    }
    const s=v.game
    if(!s)return
    if(s.replay)squad(v,s.replay.view,dt*.55,t,true)
    else if(s.sim)squad(v,s.sim,dt,t)
    else penalty(v,s,dt,t)
 })
}
function pointer(g,v,n,selected,red){
 const key=n+'_'+selected+'_'+red
 if(!v.sprites.has(key)){
    const sprite=label(g,String(n),selected?'#78fff1':red?'#af2f21':'#11487b',selected)
    v.sprites.set(key,sprite)
    v.field.add(sprite)
 }
 return v.sprites.get(key)
}
export function changeRoster(g,game){
 const v=g.match
 v.game=game;v.field.visible=!!game;v.cover.visible=!game?.sim;v.zone.set(null)
 for(const a of v.sprites.values())a.visible=false
 for(const r of v.roster)v.field.remove(r.root,r.shade)
 v.roster=[]
 if(!game){placeBall(v,{x:0,y:f.ball,z:0},0);return}
 const players=game.sim?.players||[
    {type:game.home,team:0,slot:1},{type:game.away,team:1,slot:0,keeper:true}]
 for(const p of players){
    const key=[p.type,p.team,p.slot].join('/')
    if(!v.cache.has(key)){
       const robot=booster(g,p.type,p.team+1+(p.keeper?2:0))
       robot.shade=shadow(v,.929,.747)
       v.cache.set(key,robot)
    }
    const r=v.cache.get(key)
    r.motion.set(r.basis);r.phase=0;r.facing=undefined
    v.roster.push(r)
    v.field.add(r.root,r.shade)
    if(game.sim){
       r.number=pointer(g,v,p.number,false,!!p.team)
       if(!p.team)r.mark=pointer(g,v,p.number,true,false)
    }
 }
}
function poseAt(r,x,z,yaw){
 r.root.position.set(x,f.floor+.002,z)
 r.root.rotation.y=-yaw
 r.shade.position.set(x,f.floor+.006,z)
}
function dots(v,b,x,z){
 for(let i=0;i<14;i++){
    const k=(i+1)/15
    v.guide.children[i].position.set(lerp(b.x,x,k),f.floor+.019,lerp(b.z,z,k))
 }
}
function squad(v,s,dt,t,review=false){
 const k=review?null:s.setPlay
 const b=s.ball,player=s.players[s.control],has=player.id===(k?.taker??s.owner)
 const shooter=k&&!k.team?s.players[k.taker]:player
 v.zone.set(k)
 for(const p of s.players){
    const r=v.roster[p.id],a=p.skill,selected=p.id===s.control
    const speed=Math.hypot(p.vx,p.vz)
    const angle=wrap(p.yaw-(r.facing??p.yaw)),turn=Math.abs(angle)>.13
    r.facing=r.facing===undefined||s.phase!=='live'?p.yaw:wrap(r.facing+angle*(1-Math.exp(-(a?34:19)*dt)))
    poseAt(r,p.x,p.z,r.facing)
    const celebrate=s.phase==='goal'&&p.id===s.lastGoal?.id
    if(celebrate)showcase(r,2.31-s.wait)
    else{
       const strike=a?.release>0,reach=a?.kind==='save'?a.side*Math.sin(PI*a.age/a.duration):0
       const active=s.phase==='live'
       const lateral=p.keeper&&speed>.16&&Math.abs(p.vz)>Math.abs(p.vx)
       const back=speed>.18&&Math.cos(p.yaw)*p.vx+Math.sin(p.yaw)*p.vz<-.14
       animateBooster(r,dt,{
          speed:active?speed:0,
          gait:!active?'idle':lateral?'step':back?'back':turn&&speed<.4?'pivot':null,
          mirror:lateral?p.vz*p.dir>0:!back&&turn&&angle>0&&speed<.4,
          wind:strike?(1-smooth(.6,1,a.age/a.release))*smooth(0,.53,a.age/a.release):p===shooter&&s.charge!==null?.28*smooth(0,.67,s.charge):0,
          follow:strike?smooth(.66,1.09,a.age/a.release)*(1-smooth(a.release+.042,a.duration,a.age))*(a.kind==='shot'?1:.81):0,
          tackle:a?.kind==='tackle'?Math.sin(PI*a.age/a.duration):0,reach,keeper:p.keeper})
    }
    r.number.visible=!review&&!selected&&(!p.keeper||s.owner===p.id||k?.taker===p.id)
    if(r.mark)r.mark.visible=!review&&selected
    const tag=selected?r.mark:r.number
    tag.position.set(p.x,f.floor+r.height+(selected?.55+.046*Math.sin(4*t):.321),p.z)
    if(selected)tag.scale.set(.69,.552,1)
 }
 v.active.visible=!review;v.active.position.set(player.x,f.floor+.011,player.z)
 const target=has&&!review?passTarget(s):null
 v.receiver.visible=!!target&&s.charge===null
 if(target)v.receiver.position.set(target.x,f.floor+.012,target.z)
 v.aim.visible=!review&&(has||!!k&&!k.team)&&s.charge!==null
 const receive=!!k&&!k.team&&!k.kicked&&s.charge===null
 v.guide.visible=v.aim.visible||receive
 if(receive){
    const mate=has?target:player
    dots(v,b,mate.x,mate.z)
 }
 if(v.aim.visible){
    const a=aimGoal(s,shooter)
    dots(v,b,a.x,a.z)
    v.aim.position.set(a.x-.07,f.floor+.18+1.22*clamp(.13+s.charge/.87,0,1)**2,a.z)
 }
 placeBall(v,b,dt)
}
function penalty(v,s,dt,t){
 const {x,y,z,age,keeper,cock,follow}=sampleKick(s,t)
 const [a,b]=v.roster
 const x0=5,z0=shooterAt(s.i)*1.72,goal=targetAt(s.k)*1.72
 const yaw=Math.atan2(goal-z0,2)
 const sx=x0-.34*Math.cos(yaw)+.068*Math.sin(yaw),sz=z0-.34*Math.sin(yaw)-.068*Math.cos(yaw)
 poseAt(a,sx,sz,yaw)
 animateBooster(a,dt,{wind:cock,follow})
 poseAt(b,7-(1.219-.933)*2/2.062,keeper*1.72,PI)
 const reach=s.shot?.saved?-Math.sign(s.shot.x-s.shot.keeper)*Math.max(0,1-Math.abs(age-s.shot.hitAt)*5.4):0
 animateBooster(b,dt,{gait:'step',mirror:keeperMovingLeft(t,s.i),keeper:true,reach})
 const ball={x:7-(z+1.219)*2/2.062,z:x*1.72,y:y-.056+f.ball,vx:age>.436&&age<.928?4.1:0}
 placeBall(v,ball,dt)
 v.active.visible=v.receiver.visible=false
 v.guide.visible=v.aim.visible=!s.shot&&!s.done
 v.aim.position.set(6.979,.264,goal)
 dots(v,ball,7,goal)
}
const target=new T.Vector3()
export function robotCamera(g,dt){
 const s=g.room.match,sim=s.sim,c=g.stage.camera
 // The elevated cameras need a cutaway. Keep the room enclosed for the
 // low replay angle and penalties, including very wide phone screens.
 g.room.g.match.cover.visible=!!s.replay||!sim
 g.hero.root.visible=false;g.shadow.visible=false
 let x,y,z,tx,ty,tz,fov
 if(s.replay){
    const a=s.replay,b=a.view.ball,d=a.side
    const u=clamp(a.seconds/a.duration,0,1)
    const far=a.view.phase==='goal'
    tx=lerp(b.x,d*7,.13);tz=b.z*.75;ty=far?.63:.54
    x=clamp(tx-d*(1.88+u*.95),-7.2,7.2);z=clamp(tz+4.71-u*.78,2.25,5.48)
    y=2.34-.92*u
    fov=Math.max(44,2*Math.atan(.736/c.aspect)*180/PI)
 }else if(sim){
    const a=sim.players[sim.control],b=sim.ball
    const close=s.camera===1
    // Pan a little further when a mark lies near a touchline so that
    // the kicker is clear of the on-screen stick and shot button.
    // Keep the restart visible even if Q selects a receiver on the far wing.
    const mark=sim.setPlay,near=mark&&g.ui?.touch&&c.aspect<2.04&&b.z>1
    const k=close?.67:near?.50:mark?.31:.143
    const limit=near?4.62:4.17
    const wantX=clamp((mark?b.x:.69*b.x+.31*a.x)*k,-limit,limit)
    const wantZ=clamp((mark?b.z:.77*b.z+.23*a.z)*(close?.66:near?.53:mark?.46:.266),-2.85,2.85)
    s.focusX=damp(s.focusX??0,wantX,6.1,dt);s.focusZ=damp(s.focusZ??0,wantZ,6.1,dt)
    x=tx=s.focusX;y=close?5.8:8.66;z=(close?6.37:8.6)+s.focusZ
    ty=.32;tz=(close?.273:.635)+s.focusZ
    fov=Math.max(close?52:51,2*Math.atan((close?.714:.895)/c.aspect)*180/PI)
 }else{
    x=1.944;y=2.4;z=shooterAt(s.i)*1.73;tx=6;ty=.589;tz=0
    fov=Math.max(44,2*Math.atan(.591/c.aspect)*180/PI)
 }
 c.position.set(x,y,z);c.lookAt(target.set(tx,ty,tz))
 if(Math.abs(c.fov-fov)>.01){c.fov=fov;c.updateProjectionMatrix()}
}

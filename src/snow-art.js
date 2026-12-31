import * as T from 'three'
import {Sculpt,group,discard} from './sculpt.js'
import {radialTexture,decalMat} from './geometry.js'
import {atTime,lanes,targetRadius,boardHeight} from './snow-volley.js'
import {random,TAU,HALF} from './math.js'

const frost=0xf3fbff,blue=0xd3ebf6,coal=0x192838,orange=0xf26727,twig=0x754123
const palettes=[[0xe84235,0x8d2420],[0x04898c,0x0c4c64],[0x5655bd,0x2b347d]]
const disk=new T.CylinderGeometry(1,1,1,44).rotateX(HALF)
function medals(s,x,y,z,r,d,col){
 s.pushGeo(disk,x,y,z,r,r,d,col)
}
function skier(parent,index,face,shade,round){
 const body=group(parent),s=new Sculpt(2)
 const [coat,cuff]=palettes[index]
 // Short skis with curled tips, a scarf and three distinct hats.
 for(const a of [-1,1]){
    s.box(0,.143,a*.32,1.45,.073,.173,cuff,.033)
    s.box(.768,.19,a*.32,.24,.068,.17,coat,.032,[0,0,.46])
    s.rod(.31*a,1.11,0,.81*a,1.36,-.1,.039,twig,.029)
    s.rod(.78*a,1.338,-.1,.98*a,1.67,-.082,.032,twig,.025)
    s.orb(a*.978,1.641,-.082,.124,.145,.099,coat)
    s.orb(a*.878,1.665,-.033,.064,.088,.075,coat)
    s.rod(a*.896,1.51,-.092,.942*a,1.578,-.083,.116,cuff)
 }
 s.orb(0,.677,0,.693,.574,.62,blue)
 s.orb(0,1.176,0,.512,.462,.488,frost)
 s.orb(0,1.926,.008,.452,.442,.434,frost)
 s.orb(0,1.566,0,.494,.116,.481,coat)
 s.orb(0,1.501,.012,.472,.071,.476,cuff)
 s.box(-.42,1.284,.316,.169,.56,.104,coat,.04,[0,0,-.36])
 for(const y of [1.061,1.128])s.box(-.5+(y-1.061)*.37,y,.324,.17,.036,.102,frost,.016,[0,0,-.36])
 for(const a of [-1,1]){
    s.orb(.153*a,1.947,.413,.042,.053,.023,coal)
    s.orb(.153*a-.01,1.968,.439,.011,.012,.004,frost)
    s.orb(.231*a,1.848,.371,.066,.037,.022,0xfaa780)
 }
 s.rod(0,1.877,.405,.059,1.913,.676,.077,orange,.006)
 for(let i=-2;i<=2;i++)s.orb(.071*i,1.755+.012*i*i,.403-.0012*i*i,.019,.018,.021,coal)
 if(index===0){
    s.orb(0,2.208,0,.414,.293,.415,coat)
    s.rod(0,2.095,0,0,2.222,0,.466,cuff)
    for(let i=0;i<21;i++)s.orb(Math.sin(i*.3)*.457,2.161,Math.cos(i*.3)*.457,.043,.081,.034,coat)
    s.orb(.026,2.521,0,.119,.109,.113,frost)
 }else if(index===1){
    s.rod(0,2.146,0,0,2.529,0,.323,coal,.368)
    s.rod(0,2.128,0,0,2.209,0,.544,coal)
    s.rod(0,2.209,0,0,2.305,0,.352,coat)
    s.orb(0,2.53,0,.365,.046,.365,frost)
    s.orb(.2,2.27,.303,.066,.065,.05,0xffba33)
 }else{
    for(const a of [-1,1]){
       s.orb(.438*a,1.994,0,.128,.19,.176,coat)
       s.orb(.534*a,1.998,0,.053,.123,.122,cuff)
       s.orb(a*.174,2.353,0,.128,.293,.112,frost,[0,0,-a*.244])
       s.orb(a*.179,2.392,.087,.066,.186,.036,0xf8a6af,[0,0,-a*.244])
    }
    s.hoop(0,1.975,-.04,.448,.031,cuff,[0,0,0])
 }
 medals(s,0,boardHeight,.597,targetRadius+.048,.092,cuff)
 s.finish(body,round,false)
 const bull=new Sculpt()
 for(const [n,r] of [1,.84,.69,.53,.34].entries()){
    medals(bull,0,boardHeight,.653+n*.006,r*targetRadius,.006,n%2?0xfff7e9:0xd63736)
 }
 bull.finish(body,face,false)
 const rim=new Sculpt()
 rim.hoop(0,boardHeight,.681,targetRadius+.031,.044,0xffc62d,[0,0,0],48)
 const gold=rim.finish(body,face,false)
 const star=new Sculpt()
 for(let j=0;j<4;j++)star.box(0,0,0,.098,.574,.125,0xffb726,.034,[0,0,j*Math.PI/4])
 star.orb(0,0,0,.147,.147,.147,0xffea81)
 const spark=star.finish(body,face,false)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.63,1.91).rotateX(-HALF),shade)
 shadow.position.y=.106;body.add(shadow)
 return {body,spark,gold,shadow}
}
export class SnowArt{
 constructor(g,origin){
    this.g=g
    const root=this.root=group(g.stage.scene,origin.x,0,origin.z,'winter-range')
    root.rotation.y=origin.angle
    const shade=decalMat(radialTexture(.48),{color:0x213b51})
    const face=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
    const clay=new T.MeshLambertMaterial({vertexColors:true,emissive:0x151e25})
    this.boards=lanes.map((_,i)=>skier(root,i,face,shade,clay))
    const r=random(4839),s=new Sculpt()
    // Two alternating bands on the lane mark the throwing game boundary.
    for(const side of [-1,1]){
       for(let j=0;j<16;j++){
          const x=side*(5.29+r(-.05,.12)),z=-4.21-j*.439
          s.orb(x,.052,z,.317,r(.099,.221),.346,j%2?frost:blue)
       }
       const x=side*5.28
       for(let j=0;j<7;j++)s.rod(x,.153+j*.17,-10.57,x,.323+j*.17,-10.57,.065,j%2?frost:0xdb4046)
       s.orb(x,1.35,-10.57,.101,.099,.106,frost)
    }
    for(let j=-20;j<=20;j++)s.orb(.265*j,.088,-10.74+r(-.19,.11),.39,r(.251,.446),.5,j%3?frost:blue)
    s.finish(root,clay,false)
    this.ball=new T.Mesh(new T.IcosahedronGeometry(.106,2),new T.MeshLambertMaterial({color:0xffffff,emissive:0x768993}))
    this.ball.visible=false;root.add(this.ball)
    this.ballShade=new T.Mesh(new T.PlaneGeometry(.59,.484).rotateX(-HALF),shade)
    this.ballShade.visible=false;root.add(this.ballShade)
    const puff=this.puff=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),38)
    puff.frustumCulled=false;puff.count=0;root.add(puff)
    this.temp=new T.Object3D()
    this.grains=Array.from({length:34},(_,i)=>{
       const angle=i*2.399963,speed=r(.5,2.7)
       return {vx:Math.sin(angle)*speed,vy:Math.cos(angle)*speed+1.67,vz:r(.35,1.97),r:r(.021,.089)}
    })
    this.color=new T.Color()
 }
 paint(sim){
    const hit=sim.notice,t=sim.clock,age=hit?t-hit.when:Infinity
    for(let i=0;i<3;i++){
       const b=this.boards[i],p=sim.position(i)
       b.body.position.set(p.x,p.y-boardHeight,-p.d-.68)
       b.shadow.position.y=.106-(p.y-boardHeight)
       b.gold.visible=b.spark.visible=sim.gold===i
       b.spark.position.set(0,2.989+.087*Math.sin(t*4),.14)
       b.spark.rotation.z=t*1.8
       b.body.rotation.x=age<.38&&hit.index===i?-.17*Math.sin(age*8.267):0
    }
    const f=sim.flight,m=this.puff
    this.ball.visible=this.ballShade.visible=!!f
    let n=0
    if(f){
       const time=t-f.start,p=atTime(f,time)
       this.ball.position.set(p.x,p.y,-p.d)
       this.ballShade.position.set(p.x,.11,-p.d)
       for(let j=1;j<=4&&j*.014<time;j++){
          const q=atTime(f,time-j*.014)
          this.particle(n++,q.x,q.y,-q.d,.068-j*.013,0xbadff8)
       }
    }else if(age<.61){
       const q=hit.pos
       for(const v of this.grains){
          const y=q.y+age*(v.vy-4.905*age)
          if(y<.11)continue
          this.particle(n++,q.x+v.vx*age,y,-q.d+v.vz*age,v.r*(1-age/.61),hit.gold&&n%3===1?0xffc437:n%2?0xffffff:0xc2e6fe)
       }
    }
    m.count=n;m.visible=!!n
    if(n)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
 }
 particle(i,x,y,z,r,c){
    const o=this.temp
    o.position.set(x,y,z);o.scale.setScalar(r);o.updateMatrix()
    this.puff.setMatrixAt(i,o.matrix);this.puff.setColorAt(i,this.color.set(c))
 }
 dispose(){discard(this.root)}
}

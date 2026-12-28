// 校园景色 > 图书馆 and 学院简介 of Business College.
// The street-facing arch and the passage here are two different openings.
import * as T from 'three'
import {mass,obstacle} from './surface.js'
import {PI,HALF,TAU,random,local} from './math.js'
import {section,perimeter} from './outlines.js'
import {flight} from './steps.js'
const edge=0xb7bcbd,glass=0x8aa4ab,leaf=0x4e6c26,marble=0xb2aea3,iron=0x9ca3a4,tile=0xc9c8c2,white=0xe4e5e0

// A continuous pair of turned gold ribbons, raised on the dark plinth.
// Their changing cross-section is visible from the path and the steps.
function twirl(g){
 const gold=g.own(new T.MeshPhongMaterial({color:0xdf9f36,shininess:39,specular:0xffedbb,emissive:0x341600,side:T.DoubleSide}))
 const points=[],idx=[]
 for(let j=0;j<2;j++){
    const a0=points.length/3
    for(let i=0;i<=88;i++){
       const u=i/88,phi=u*TAU*1.122+j*PI-.751
       const radius=.483+.273*Math.sin(PI*3*u+.421)
       for(const s of [-1,1]){
          const a=phi+s*(.28+.112*Math.cos(4*u*PI)),span=radius-.065*s
          points.push(Math.sin(a)*span,1.031+u*3.187+.145*s,Math.cos(a)*span)
       }
       const a=a0+2*i
       if(i!==88)idx.push(a,a+1,a+2,a+2,a+1,a+3)
    }
 }
 const geo=g.own(new T.BufferGeometry())
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 g.simple(geo,gold,0,0,0)
 for(const s of [-1,1]){
    const nodes=[]
    for(let j=0;j<=40;j++){
       const a=j*TAU/40
       nodes.push(new T.Vector3(Math.sin(a)*.541,.097*Math.cos(a),Math.cos(a)*.637))
    }
    const geo=g.own(new T.TubeGeometry(new T.CatmullRomCurve3(nodes,true),38,.039,5,true))
    const m=g.simple(geo,gold,0,s<0?1.057:4.21,0)
    m.rotateZ(s*.34)
 }
 for(const s of [-1,1]){
   const unit=g.own(new T.EdgesGeometry(new T.OctahedronGeometry(.826,0)))
   const cube=new T.LineSegments(unit,g.own(new T.LineBasicMaterial({color:0xf4f3ed})))
   const center=g.point(s*2.315,0)
   cube.position.set(center.x,1.095,center.z)
   cube.rotateY(.52*s);cube.rotateX(.57)
   g.group.add(cube)
   const x=2.315*s
   for(let j=0;j<4;j++){
       const a=j*HALF+.3,b=a+HALF
       for(const y of [-1,1])g.beam(x,.985+y*.57,0,x+Math.sin(a)*.527,.993,Math.cos(a)*.527,.041,white,'trim')
       g.beam(x+Math.sin(a)*.527,.993,Math.cos(a)*.527,x+Math.sin(b)*.527,.993,Math.cos(b)*.527,.031,white,'trim')
   }
 }
}
function fountain(g){
 const w=10.718,d=10.535
 g.mark(0,0,w+5,d+5)
 g.box(0,.136,0,w,.238,d,0x706c68,'stone')
 g.box(0,.212,0,w+.34,.133,d+.34,0x93908b,'stone')
 g.box(0,.326,0,w-.281,.039,d-.28,0x5c8b85,'clearGlass')
 g.block(0,0,w+.1,d+.1,.432,'water')
 g.block(0,0,2.315,2.216,4.347,'monument')
 for(const z of [-1,1]){
    g.box(0,.261,z*(d/2-.143),w,.301,.286,marble,'stone')
    g.box(z*(w/2-.143),.261,0,.286,.301,d,marble,'stone')
    g.box(0,.399,z*(d/2-.139),w,.081,.312,0xc8c5ba,'stone')
    g.box(z*(w/2-.139),.399,0,.312,.081,d,0xc8c5ba,'stone')
    g.box(0,.408,z*3.466,7.131,.179,.17,marble,'stone')
    g.box(z*3.481,.408,0,.172,.179,7.11,marble,'stone')
 }
 g.box(0,.433,0,6.85,.094,6.85,0x6b813e,'grass')
 g.box(0,.719,0,1.884,.594,1.412,0x35373b,'stone')
 g.box(0,1.036,0,1.967,.113,1.481,0x333438,'trim')
 twirl(g)
 const rand=random(30815)
 for(let j=0;j<54;j++){
   const a=j*2.4,x=Math.sin(a)*1.2,z=Math.cos(a)*1.06
   g.oval(x,.584,z,.326,.259,.318,leaf)
   g.oval(x,.8+rand(-.05,.05),z,.187,.124,.19,j%3?0xaf2019:0xd73c27,'solid',false)
 }
 const nozzles=[]
 for(let s of [-1,1])for(let j=-1;j<=1;j++){
   nozzles.push([s*4.322,3.14*j],[3.14*j,s*4.141])
 }
 for(const [x,z] of nozzles){
   g.pole(x,.355,z,.084,.157,0xb0b9b5,'trim')
   g.oval(x,.391,z,.093,.042,.093,0xe1fcfc,'light')
 }
 const pool=g.fountain={pos:g.point(0,0),angle:g.origin.angle,w,d,on:true,mode:0,flow:1}
 // Ballistic drops: a pulse at each jet followed by gravity, spray drifts
 // and fades as it returns to the water. No permanent switch box is placed.
 const drops=[]
 for(let i=0;i<nozzles.length;i++){
    const [x,z]=nozzles[i]
    for(let j=0;j<96;j++){
       const a=rand(0,TAU),v=rand(.027,.579)
       drops.push({x,z,i,dx:Math.cos(a)*v,dz:Math.sin(a)*v,dh:rand(2.23,5.899),dt:rand(0,3)})
    }
 }
 const values=new Float32Array(drops.length*3)
 const geo=g.own(new T.BufferGeometry())
 const position=new T.BufferAttribute(values,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',position)
 const spray=new T.Points(geo,g.own(new T.PointsMaterial({color:0xeaf8ff,transparent:true,opacity:.624,size:.078,depthWrite:false})))
 spray.position.set(pool.pos.x,0,pool.pos.z);spray.rotation.y=pool.angle
 spray.frustumCulled=false
 g.group.add(spray)
 g.tickers.push((dt,time,cam)=>{
    pool.flow+=((pool.on?1:0)-pool.flow)*(1-Math.exp(-dt*4.78))
    spray.visible=pool.flow>.022&&cam.position.distanceToSquared(spray.position)<14400
    if(!spray.visible)return
    for(let j=0;j<drops.length;j++){
       const {x,z,i,dx,dz,dh,dt}=drops[j]
       const speed=pool.flow*dh*(pool.mode===1?.773+.438*Math.cos(time*2.219+i*1.285):.912+.087*Math.cos(time*1.742))
       const t=(time+dt)%(2*speed/9.81)
       position.setXYZ(j,x+dx*t,.419+t*(speed-4.905*t),z+dz*t)
    }
    position.needsUpdate=true
 })
}
export function commerceLibrary(g,b,{pane}){
 const {width,axis,clearance}=b.portal,plane=g.plan.offset.x+axis
 const wing=7.61,h=b.height,top=3.47
 const edges=perimeter(b.ring),front=edges[b.front]
 const rel=(plane-front.x)/Math.cos(front.angle)
 const center=local(front,rel,0)
 b.gap={x:plane,w:width}
 for(const [lo,hi] of [[-Infinity,plane-width/2],[plane+width/2,Infinity]]){
   const r=section(b.ring,'x',lo,hi)
   mass(g,r,0,clearance,tile)
   obstacle(g,r,clearance)
 }
 mass(g,b.ring,clearance,wing,tile,edge,'wall',true,true)
 obstacle(g,b.ring,wing,'building',clearance)
 const raised=section(b.ring,'x',plane-7.989,plane+7.989)
 mass(g,raised,wing,h,tile)
 for(const e of edges){
    const face=b.front===e.i
    g.at(e.x,e.z,e.angle,()=>{
       if(e.len<11){
         for(let j=0;j<2;j++)pane(g,0,1.738+j*top,.041,2.29,1.798,0x869392,white,3)
         return
       }
       const n=8
       for(let s of [-1,1]){
          const start=s*8.,unit=(e.len/2-8)/n
          g.box(s*(8+n*unit*.5),top,.33,n*unit,.298,.798,edge,'stone')
          g.box(s*(8+n*unit*.5),wing-.39,.381,n*unit,.469,.803,0xb8b8b1,'stone')
          if(face){
            for(const dx of [7.96,13.829,17.67]){
              g.box(s*dx,wing+.689,-1.697,.198,1.596,.194,edge)
              g.box(s*dx,wing+1.446,-1.711,.175,.187,3.711,edge)
            }
            g.box(s*12.812,wing+1.453,.087,10.06,.183,.317,edge)
          }
          for(let i=0;i<n;i++){
             const x=start+s*(i+.5)*unit
             for(let j=0;j<2;j++){
                const narrow=i%3===0
                pane(g,x,1.726+j*top,.063,narrow?1.04:1.95,1.839,0x879995,0xd7d5cd,2)
             }
          }
          for(let i=0;i<2;i++){
            const x=s*(3.096+2.622*i)
            g.box(x,4.48,.029,2.629,h-.09,.119,tile,'wall')
            for(let j=0;j<2;j++)pane(g,x,1.981+j*top,.141,1.367,1.721,0x879693,white,2)
          }
       }
       if(!face)return
       g.sign('图书馆',rel,5.762,.112,3.227,.998,{font:'kai',color:'gold',padding:.027,spacing:.212,shadow:true})
       g.mark(rel,1.734,6.24,5.99)
       g.box(rel,3.271,-1.558,1.672,.072,.201,0xfff4e4,'light')
       g.box(rel,h-.642,-.016,width-.075,1.347,.158,0xa6a7a4,'wall')
    })
 }
 g.at(center.x,center.z,front.angle,()=>{
    // Entry point inside the photographed passage. The actual circulation
    // beyond the threshold is not visible in the published views.
    g.at(-width*.5,-b.d*.513,HALF,()=>{
       g.box(0,1.408,.083,2.755,2.77,.153,0x575b55,'stone')
       for(let s of [-1,1])pane(g,.603*s,1.407,.174,1.052,2.44,glass,edge,1)
       g.doors.push({...g.point(0,1.29),floor:.061,angle:g.origin.angle,yaw:-g.origin.angle,kind:'library',name:b.name,caption:'图书馆 · 一层阅览体验'})
    })
    g.at(-11.748,10.055,0,()=>fountain(g))
    const tx=13.844
    g.box(tx,1.726,1.831,4.213,3.457,3.687,marble,'stone')
    g.block(tx,1.789,4.219,3.617,3.453,'noDrive')
    for(const side of [-1,1])g.block(tx+(side<0?-2.07:1.979),1.74,.136,3.663,4.61,'cheek')
    g.block(tx+1.052,3.559,2.035,.139,4.61,'cheek')
    g.box(tx,3.482,1.807,4.249,.115,3.675,edge,'stone')
    g.box(tx,4.847,.163,2.72,2.786,.272,0x5c615e,'stone')
    for(let s of [-1,1])pane(g,tx+.528*s,4.844,.297,.924,2.43,glass,edge,1)
    for(let i=0;i<=12;i++)g.pole(tx+2.036,4.061,.43+i*.498,.041,1.059,edge)
    g.box(tx+2.036,4.596,3.392,.068,.091,5.97,edge)
 })
 flight(g,b,{kind:null,cheeks:true,rail:true})
 g.doors.push({...local({...center,angle:front.angle},12.819,1.592),floor:3.53,angle:front.angle,yaw:-front.angle,kind:'library',name:b.name,caption:'图书馆 · 二层阅览体验'})
}

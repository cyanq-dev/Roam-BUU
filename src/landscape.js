import {seasonLeaves} from './winter-boughs.js'
import {context} from './context.js'
import peaks from './survey-canopy.js'
import {mass,obstacle} from './surface.js'
import {pointInside} from './outlines.js'
import * as T from 'three'
import {PI,TAU,HALF,random,pick,clamp,contains,dist,segmentDistance} from './math.js'
import {canvasTexture,planeGeo,v3} from './geometry.js'

const color=new T.Color()
// Twigs are drawn recursively into alpha-cut leaf clusters. No camera-facing tree sprites.
function canopyMap(kind){
 const r=random(1995+kind.length*107+kind.charCodeAt(0)),gold=kind==='ginkgo'
 const bloom=kind==='bloom'||kind==='pink'
 const spray=kind==='ivory'||kind==='buds'
 const pine=kind==='pine'
 return canvasTexture(512,512,(c,W,H)=>{
   const fill=kind==='bloom'||kind==='ivory'?['#fff8ef','#eff3f1','#fff1fc','#f2e6e6','#f2dee5']:['#ef6e94','#b62b52','#ed79a4','#ea4b71','#f7abca']
   function leaf(x,y,t,s){
     c.save()
     c.translate(x,y);c.rotate(t)
     const l=r(5.6,12.8)*s,w=l*r(.25,.49)
     c.scale(l,w)
     c.beginPath();c.moveTo(-.7,0)
     c.bezierCurveTo(-.25,-.93,.55,-1.14,1,0)
     c.bezierCurveTo(.59,1.04,-.25,1,-.7,0)
     const fg=c.createLinearGradient(0,-1,0,.8)
     const k=clamp(.65+r(-.35,.21)-y*.00029,0,1)
     const hue=r(0,1)
     fg.addColorStop(.03,'hsl('+(66+27*hue)+',58%,'+(34+35*k)+'%)')
     fg.addColorStop(.44,'hsl('+(70+25*hue)+',56%,'+(25+32*k)+'%)')
     fg.addColorStop(.56,'hsl('+(73+30*hue)+',47%,'+(22+24*k)+'%)')
     fg.addColorStop(1,'hsl('+(79+29*hue)+',48%,'+(14+27*k)+'%)')
     if(gold){
        c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.3,-.217,.1,-1.53,.81,-1.286)
        c.bezierCurveTo(1,-.417,.73,-.16,.44,.02)
        c.bezierCurveTo(1,.411,1.12,.812,.859,1.527)
        c.quadraticCurveTo(.3,1.26,-1,0)
        c.fillStyle='hsl('+(36+18*hue)+',83%,'+(29+k*42)+'%)'
     }else c.fillStyle=fg
     c.fill()
     c.restore()
   }
   function flower(x,y){
     const n=spray?r(4.2,9.1):r(5.3,10.7)
     c.save();c.translate(x,y);c.rotate(r(0,TAU))
     for(let j=0;j<5;j++){
       c.rotate(TAU/5)
       c.fillStyle=pick(fill,r)
       c.beginPath();c.ellipse(0,n*.47,n*.39,n*.56,r(-.36,.36),0,TAU);c.fill()
     }
     c.fillStyle='#ffdda2';c.beginPath();c.arc(0,0,n*.18,0,TAU);c.fill()
     c.restore()
   }
   function twig(x,y,a,len,level){
     const dx=Math.sin(a)*len,dy=-Math.cos(a)*len
     c.strokeStyle=level>1?'#705138':'#746339'
     c.lineWidth=Math.max(1,level*1.4)
     c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.3+r(-8,8),y+dy*.4,x+dx,y+dy);c.stroke()
     if(level>0)for(const side of [-1,0,1]){
       const f=side===0?1:r(.49,.95)
       twig(x+f*dx,y+f*dy,a+(side===0?r(-.32,.32):side*r(.42,1.13)),len*r(.63,.83),level-1)
     }
     if(level<2&&spray){
       // March photographs show fine open twigs between small flower clusters.
       const n=kind==='buds'?1:4
       for(let j=0;j<n;j++){
          const f=r(.2,1.1)
          if(kind==='buds'&&r()>.13)continue
          flower(x+dx*f+r(-6,6),y+dy*f+r(-6,6))
       }
    }else if(level<2){
       for(let j=0;j<(pine?15:level===0?6:3);j++){
          const f=r(-.14,1.21),side=j%2?1:-1,theta=a+side*r(.2,1.52)
          const cx=x+dx*f+Math.sin(theta)*15,cy=y+dy*f-Math.cos(theta)*14
          leaf(cx,cy,theta-HALF,pine?1.15:r(.87,1.4))
          if(bloom&&r()<(kind==='bloom'?.818:.657))flower(cx+r(-9,9),cy+r(-10,10))
       }
     }
   }
   twig(255,476,.06,139,4)
   twig(256,435,-.64,111,3)
   twig(254,443,.62,117,3)
   // soften the outer edge of each cluster
   c.globalCompositeOperation='destination-in'
   const mg=c.createRadialGradient(256,256,192,256,256,258)
   mg.addColorStop(0,'#fff');mg.addColorStop(.65,'#fff');mg.addColorStop(1,'#fff0')
   c.fillStyle=mg;c.fillRect(0,0,512,512)
 })
}
// Weeping willow fronds attach to arched secondary boughs. Keep their
// top edge on the fitted canopy line in the south facing sports photograph.
function willowMap(){
 const r=random(3101)
 return canvasTexture(256,512,(c,w,h)=>{
    const strand=(x,y,len,dx,n)=>{
       const a=x+r(-21,19)
       c.beginPath();c.moveTo(x,y)
       c.bezierCurveTo(a,y+len*.19,a+dx,y+len*.64,x+dx,y+len)
       c.lineWidth=n===1?2.1:.886
       c.strokeStyle=n?'#717048':'#688331'
       c.stroke()
       const count=Math.ceil(len/6.1)
       for(let j=1;j<count;j++){
          const f=j/count,S=j%2?1:-1
          const t=y+len*f,p=x+3*(a-x)*(1-f)*f+dx*f*f*(3-2*f)
          if(n&&j%6===1)strand(p,t,(len-(t-y))*.821,S*r(9,34),0)
          c.fillStyle='hsl('+r(59,92)+' '+r(32,61)+'% '+r(27,63)+'%)'
          c.save();c.translate(p,t)
          c.rotate(S*r(-.738,-.156));c.beginPath();c.ellipse(0,9,r(1.17,2.36),r(8,17),0,0,TAU);c.fill();c.restore()
       }
    }
    for(let i=0;i<11;i++)strand(32+i*17,r(1,28),r(286,476),r(-25,26),1)
 })
}
function willow(g,t,trunk,bark){
 const H=t.actual.height,R=t.actual.radius,r=g.rand
 g.at(t.x,t.z,0,()=>{
   g.block(0,0,trunk*2.54,trunk*2.54,H*.51,'tree')
   g.mark(0,0,2.11*R,2.283*R);g.mark(0,0,2.733,2.311)
   g.beam(0,0,0,-.166,H*.282,.324,trunk*1.782,bark,'solid',true)
   for(let i=0;i<11;i++){
      const ang=i*2.39996
      const y=H*(i<6?r(.712,.834):r(.847,1.02)),length=R*(i<6?r(.683,.915):r(.1,.583))
      g.at(-.166,.324,ang,()=>{
         g.beam(0,H*.234,0,.097,H*.576,length*.32,trunk*.548,bark,'solid',true)
         g.beam(.097,H*.567,length*.32,0,y-.35,length,trunk*.362,bark,'solid',true)
         for(let k=-3;k<=3;k++){
            const x=R*k*.134+r(-.23,.32),z=length+r(-.366,.681),Y=y+r(-.34,.43)
            g.beam(0,y-.35,length,x,Y-.085,z,.03,bark,'solid',true,false)
            const span=H*r(.271,.564)
            g.card(g.foliageGeo,x,Y-.45*span,z+.141,r(.92,1.846),span,0xd7efbc,'willow',r(-1.56,1.56),r(-.288,.089),r(-.286,.213))
            g.card(g.foliageGeo,x,Y-.311,z,1.945,1.854,0xc7d8a6,'green',r(-1,1),r(-1.093,.136),r(-1.251,1.116))
         }
      })
   }
 })
}
function leafMat(g,kind){
 // The same four procedural textures are used by all districts and rooms.
 const pool=g.stage.canopies??=new Map()
 if(!pool.has(kind))pool.set(kind,kind==='willow'?willowMap():canopyMap(kind))
 const m=g.own(new T.MeshLambertMaterial({side:T.DoubleSide,map:pool.get(kind),alphaTest:.295,alphaToCoverage:true}))
 m.onBeforeCompile=sh=>{
    sh.uniforms.wind=g.stage.shared.phase
    sh.vertexShader='uniform float wind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
      float t=wind*1.08+instanceMatrix[3].x*.71+instanceMatrix[3].z*.59;
      transformed.x+=sin(t+uv.x*.4)*.014*uv.y;
      transformed.y+=cos(t*1.13)*.009*uv.y;
      #endif
    `)
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(normal*.55+mat3(viewMatrix)*vec3(0.,.75,0.));
    `)
 }
 seasonLeaves(g,m,kind)
 return m
}
// Narrow, separated whorls on a cedar. Each primary branch has its own
// downward tip and several alternating fans of needles. Both the wind and
// the sun use the actual inclination of the fans.
function cedar(g,t,trunk,bark){
 const H=t.actual.height,R=t.actual.radius,r=g.rand
 const whorls=Math.max(7,Math.round(H*1.091))
 const cx=h=>Math.sin(h*1.8/H)*.115, cz=h=>Math.sin(h*2.97/H)*.123
 g.at(t.x,t.z,0,()=>{
   g.block(0,0,trunk*2.437,trunk*2.437,H*.746,'tree')
   g.mark(0,0,R*2.28,R*2.03)
   g.mark(0,0,2.82,2.71)
   g.beam(0,0,0,cx(H*.44),H*.44,cz(H*.44),trunk*1.13,bark,'solid',true)
   g.beam(cx(H*.44),H*.426,cz(H*.44),cx(H),H,cz(H),trunk*.636,bark,'solid',true)
   for(let j=0;j<whorls;j++){
      const f=j/(whorls-1),y=H*(.156+.829*f)
      const N=6-j%3
      for(let i=0;i<N;i++){
         const a=TAU*i/N+f*6.61+r(-.255,.264)
         const l=R*(1.093-.872*f)*r(.686,1.058)
         const h=y+r(-.16,.191)
         const end=l*r(.762,1.021),dip=l*r(.041,.234)
         g.at(cx(h),cz(h),a,()=>{
            const mid=l*.53
            g.beam(0,h,0,0,h+.073,mid,trunk*(.252-f*.122),bark,'solid',true,false)
            g.beam(0,h+.064,mid,0,h-dip,l,trunk*(.11-f*.062),bark,'solid',true,false)
            for(let k=0;k<4;k++){
               const q=k/3,z=(.37+.586*q)*end
               const ty=h+.184-q*q*dip
               const side=k%2?1:-1,w=l*r(.362,.657)
               const tint=color.setHex(f>.737?0xb7c7ac:0x88ae95).multiplyScalar(r(.682,1.027))
               g.card(g.foliageGeo,side*w*.128,ty,z,w*1.216,w*.817,tint,'pine',r(-.46,.46),-HALF+r(-.33,.21),r(-.17,.23))
               g.card(g.foliageGeo,-side*w*.14,ty-.035,z,w*.983,w*r(.282,.425),tint,'pine',side*.817,r(-.93,.91),side*.166,false)
            }
         })
      }
   }
 })
}
function mottledTrunk(g){
 if(g.trunkPaint)return g.trunkPaint
 const map=g.own(canvasTexture(320,1024,(c,w,h)=>{
    const rand=random(881)
    c.fillStyle='#e0dbd3';c.fillRect(0,0,w,h)
    for(let i=0;i<5217;i++){
       const y=rand(-4,h),sc=rand(.52,1.5)
       const x=rand(-7,w)
       c.fillStyle=i%3===0?'#847e73':i%4===0?'#f2e9da':'#babab6'
       c.fillRect(x,y,rand(.86,5.4)*sc,rand(.71,3.24)*sc)
    }
    for(let i=0;i<1828;i++){
       const y=rand(-4,h),x=rand(-9,w)
       const s=(.3+y/h)*rand(1.21,5.77)
       for(let k=0;k<8;k++){
          c.fillStyle=k%4?'#4b4544':'#716762'
          c.fillRect(x+rand(-s,s),y+rand(-s,s),rand(.71,1.11)*s,rand(.49,2.41))
       }
    }
 }))
 return g.trunkPaint=g.own(new T.MeshLambertMaterial({map}))
}
function tree(g,t,small=false){
 const {x,z,kind}=t
 const mapped=!!t.canopy,r=mapped?random(t.canopy):g.rand,isPink=kind==='pink'||kind==='bloom',pine=kind==='pine'
 const sz=mapped?clamp(t.referenceH/10,.54,1.24):(t.scale||1)*r(.85,1.16)
 const shape=t.silhouette
 const height=shape?.height??t.referenceH??(pine?10.1:isPink?(t.photo==='gallery0'?5.96:7.12):kind==='plane'?11.45:9.12)*sz
 const radius=shape?.radius??t.radius??(pine?2.5:isPink?3.58:kind==='plane'?4.39:3.31)*sz
 t.actual={height,radius}
 const low=height*(shape?(shape.wash?.22:.287):pine?.22:isPink?.32:.395)
 const trunk=(isPink?.139:t.whiteBark?.134:.196)*sz
 const bark=pick([0x665445,0x6f5b46,0x52483a,0x534336],r)
 if(t.willow&&!small){willow(g,t,trunk,bark);return}
 if(pine&&t.layered&&!small){cedar(g,t,trunk,bark);return}
 const skew=r(-.4,.43)*(mapped?.51:1),skewZ=r(-.27,.25)*(mapped?.51:1)
 const leaf=shape?(shape.buds?'buds':kind==='pink'?'pink':'ivory'):t.ginkgo?'ginkgo':isPink?kind:pine?'pine':'green'
 const hue=shape?0xffffff:t.maroon?0xcf4d4d:t.ginkgo?0xffe8b4:isPink?0xffffff:pine?0x85afa0:kind==='plane'?pick([0xcdd68f,0xdfd9a7,0xacd4a1,0xc8d4ab],r):pick([0x98b881,0x9ac99a,0xb6cd95,0xa9c581],r)
 g.at(x,z,0,()=>{
    if(!small){
       // Enclose the visible lean from road level to the roof of a car.
       const t0=Math.min(.5,.84/low),r=trunk*1.284+Math.hypot(skew,skewZ)*t0
       g.block(skew*t0,skewZ*t0,2*r,2*r,low*1.45,'tree')
       g.mark(0,0,radius*1.87,radius*1.91)
       g.mark(0,0,2.42,2.08)
       if(t.planter==='square'){
          const half=1.61
          g.block(0,0,half*2,half*2,.538,'planter')
          g.box(0,.216,0,3.09,.35,3.09,0x897d6f,'stone')
          g.tile(0,0,2.52,2.52,0x634b32,'stone',.428)
          for(let i=0;i<4;i++)g.at(0,0,i*HALF,()=>{
             g.box(0,.28,half-.182,2.81,.36,.316,0xa6998b,'stone')
             if(t.rim==='wood'){
                for(let j=0;j<4;j++)g.box(0,.478,half-.384+j*.107,2.88,.123,.102,0x704d37)
                for(let j=0;j<3;j++)g.box(0,.193+.129*j,half-.01,2.868,.118,.075,0x78513a)
             }else g.box(0,.468,half-.176,2.86,.138,.422,0xe1dbcc,'stone')
             g.box(0,.409,half+.016,2.86,.028,.043,0x857b72,'solid',0,false)
             g.seats.push({...g.point(0,half-.108),angle:g.origin.angle,y:.537,kind:'海棠花池'})
          })
       }else if(t.planter==='bed'){
          g.box(0,.096,0,3.16,.097,3.16,0x7f7666,'stone')
          g.tile(0,0,3,3,0xacc287,'grass',.149)
          for(const q of [.48,2.54,4.68])g.beam(Math.cos(q)*1.22,.115,Math.sin(q)*1.22,skew,low*.91,skewZ,.05,0x9b7551)
       }else if(t.grate){
          g.box(0,.047,0,1.56,.078,1.56,0x7f7a69,'stone',0,false)
          g.tile(0,0,1.39,1.39,0x555043,'solid',.092)
          for(let j=-4;j<=4;j++)g.tile(0,j*.124,1.31,.078,0x665e4f,'solid',.094)
       }
    }
    const base=shape?.wash?1.11:t.whiteBark?.17:isPink?.84:1.32
    g.beam(0,0,0,skew,low,skewZ,trunk*1.28,t.whiteBark?0xf9f8f8:bark,t.whiteBark?mottledTrunk(g):'solid',true,!small)
    if(!small&&(!isPink||shape?.wash)&&g.plan.index!==5)g.beam(0,0,0,skew*base/low,base,skewZ*base/low,trunk*1.314,0xeae5d5,'solid',false,false)
    g.beam(skew,low-.06,skewZ,skew*.5,height*.89,skewZ*.53,trunk*.72,t.whiteBark?0xcdcabe:bark,'solid',true,!small)
    const branch=shape&&random(3307+Math.round(x*189+z*37))
    const count=mapped?9:small?7:pine?16:13
    for(let i=0;i<count;i++){
       const theta=i*2.4+r(-.29,.29),f=i/count
       const dist=radius*(pine?(1-f*.72):shape?.96-.52*f*f:Math.sqrt(1-f*f))*r(.48,.99)
       const tx=Math.cos(theta)*dist+skew,tz=Math.sin(theta)*dist+skewZ
       const ty=shape?low+(height-low)*(.172+f*.804+r(-.072,.071)):mapped?low+(height-low)*(.195+f*.67+r(-.047,.047)):low+(height-low)*(f*.73+(pine?.026:.231)+r(-.124,.129))
       const my=low+(ty-low)*(shape?branch(.26,.64):.46)
       const mx=skew+(tx-skew)*.47+(shape?branch(-.22,.22):0),mz=skewZ+(tz-skewZ)*.47+(shape?branch(-.22,.22):0)
       if(!small){
          g.beam(skew,low+(ty-low)*.14,skewZ,mx,my,mz,trunk*.399,bark,'solid',true,true)
          g.beam(mx,my-.03,mz,tx,ty,tz,trunk*.28,bark,'solid',true,true)
          if(shape){
           const y=height*(.056+.125*f)
           g.beam(mx,my,mz,mx*.85+branch(-.43,.43),my+y,mz*.81+branch(-.43,.43),.027,bark,'solid',true,false)
           g.beam(tx,ty,tz,tx+branch(-.28,.28),ty+branch(.15,.71),tz+branch(-.26,.26),.014,bark,'solid',true,false)
        }
        if(!pine&&!mapped)g.beam(mx,my,mz,tx*.69-.52*Math.sin(theta),ty+.46,tz*.69+.52*Math.cos(theta),trunk*.18,bark,'solid',true,false)
       }
       const num=mapped?4:small?3:pine?8:5
       for(let j=0;j<num;j++){
          const a=theta+j*TAU/num+r(-.3,.3)
          const dw=radius*(shape?(shape.buds?.85:.675):mapped?1.04:small?1.39:isPink?.726:.869)*r(.76,1.18)*(pine?1.47-f*.81:1.)
          const shift=j===0?0:radius*r(.08,.31)
          const dark=r(.66,1.08)*(.74+f*.31)
          color.set(hue).multiplyScalar(dark)
          g.card(g.foliageGeo,tx+Math.cos(a)*shift,ty+r(-.31,.43)*sz,tz+Math.sin(a)*shift,
               dw,dw*r(.78,1.1)*(shape?1.32:1),color,leaf,a, pine?r(-1.35,.04):shape?r(-.39,.28):r(-1.19,.93),shape?r(-.62,.62):r(-1.09,1.09),!small)
       }
    }
 })
}
function blossomDrift(g,trees){
 if(!trees.length)return
 const petal=g.own(new T.BufferGeometry())
 petal.setAttribute('position',new T.Float32BufferAttribute([
   0,.08,0, -.27,.23,-.33,0,0,-.61,.27,.23,-.33,.38,.17,.13,.17,.16,.42,-.17,.16,.42,-.38,.17,.13
 ],3))
 petal.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7,0,7,1])
 petal.computeVertexNormals()
 const mat=g.own(new T.MeshLambertMaterial({side:T.DoubleSide}))
 mat.onBeforeCompile=sh=>{
   sh.uniforms.petalsTime=g.stage.shared.phase
   sh.vertexShader='uniform float petalsTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 base=instanceMatrix[3].xyz;
     float scale=length(instanceMatrix[0].xyz);
     float seed=base.x*3.192+base.z*5.21;
     float t=petalsTime;
     float age=fract(seed*.317+t*(.074+.012*sin(seed)));
     float k=clamp(age*1.29,0.,1.);
     float distanceScale=1.-smoothstep(24.,46.,distance(base,cameraPosition));
     float size=smoothstep(0.,.04,age)*(1.-smoothstep(.90,1.,age))*distanceScale;
     float roll=sin(t*4.+seed)*1.04+cos(seed+t*1.9)*.67;
     roll*=1.-smoothstep(.91,1.,k);
     transformed.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*transformed.yz;
     transformed*=size;
     float sway=(t*1.68+seed*.263);
     vec2 offset=vec2(.74+1.3*k+.62*sin(sway),.54*cos(sway*.76)+.25*sin(t*.76));
     vec3 delta=vec3(offset.x,(.064-base.y)*k+.116*sin(sway*1.93)*(1.-k),offset.y);
     transformed+=transpose(mat3(instanceMatrix))*delta/(scale*scale);
   `)
 }
 mat.customProgramCacheKey=()=> 'blossomPetal'
 const per=23,total=per*trees.length
 const mesh=g.petalMesh=new T.InstancedMesh(petal,mat,total)
 g.petals=new Map()
 const rng=random(g.plan.seed+197),o=new T.Object3D(),tint=new T.Color()
 for(let i=0;i<total;i++){
   const tree=trees[i%trees.length],s=tree.scale||1,r=rng(.22,2.76)*s,a=rng(0,TAU)
   o.position.set(tree.x+Math.sin(a)*r,s*rng(3.7,6.8),tree.z+Math.cos(a)*r)
   o.rotation.y=rng(0,TAU)
   o.scale.setScalar(rng(.045,.097))
   o.updateMatrix()
   mesh.setMatrixAt(i,o.matrix)
   const list=g.petals.get(tree)||[]
   list.push(i);g.petals.set(tree,list)
   mesh.setColorAt(i,tint.set(pick([0xf9d5e2,0xfa82a5,0xff9ab4,0xf991bd,0xffbfd7],rng)))
 }
 mesh.frustumCulled=false
 mesh.receiveShadow=true
 g.group.add(mesh)
 g.tickers.push(()=>{mesh.visible=g.stage.level>0&&g.stage.shared.frost.value<=.015;mesh.count=g.stage.level===1?trees.length*9:total})
}

export function landscape(g){
 const p=g.plan,r=g.rand
 const geometry=g.foliageGeo=g.own(new T.PlaneGeometry(1,1,2,2))
 const pos=geometry.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getX(i)*3.14+HALF)*.19-Math.abs(pos.getY(i))*.132)
 geometry.computeVertexNormals()
 for(const kind of ['green','pine','bloom','pink'])g.materials[kind]=leafMat(g,kind)
 if(p.id==='bsh')for(const kind of ['ivory','buds'])g.materials[kind]=leafMat(g,kind)
 if(p.trees.some(t=>t.willow))g.materials.willow=leafMat(g,'willow')
 if(p.trees.some(t=>t.ginkgo))g.materials.ginkgo=leafMat(g,'ginkgo')
 const placed=p.planted
 for(const t of p.trees){
   if(p.buildings.some(b=>pointInside(b.ring,t.x,t.z))||placed.some(b=>dist(b,t)<2.13)||p.stops.some(a=>dist(a,t)<1.36))continue
   if(p.extras.some(e=>dist(e,t)<1.12)||p.vehicles.some(e=>dist(e,t)<2.1)||p.races.some(s=>s.points.some(q=>dist(q,t)<1.56)))continue
   if(p.sports.some(s=>contains(s,t.x,t.z,.18)))continue
   t.grate=(p.areas.some(a=>a.type!=='grass'&&pointInside(a.ring,t.x,t.z))&&!p.areas.some(a=>a.type==='grass'&&pointInside(a.ring,t.x,t.z))||p.roads.some(rd=>segmentDistance(t.x,t.z,rd.a,rd.b)<rd.w*.5+1.12))
   g.treeIndex=g.grove.length
   g.grove.push([])
   tree(g,t);placed.push(t)
   g.treeIndex=-1
 }
 blossomDrift(g,placed.filter(t=>t.kind==='bloom'||t.kind==='pink'))
}

// Add only measured crown peaks after the existing collision list. Stable
// indices and an independent twig seed keep old trees and scenery intact.
export function canopy(g){
 const p=g.plan
 for(const [east,south,height,radius] of peaks[p.id]||[]){
    const x=p.offset.x+east,z=p.offset.z+south
    const t={x,z,kind:'green',referenceH:height,radius,canopy:1+Math.round(x*10)*8192+Math.round(z*10)}
    if(p.id==='bsh'&&east===-3.8&&south===103.8){
       // Do not stack multiple independent collision boxes at one peak.
       // The room-side flower bed is visible in gallery 0.
       t.kind='bloom'
       t.silhouette={height:10.9,radius:2.39,wash:true,buds:false}
    }
    g.treeIndex=g.grove.length
    g.grove.push([])
    tree(g,t)
    p.planted.push(t)
    g.treeIndex=-1
 }
}

// Surrounding blocks are deliberately low-detail contextual scenery.
function neighborhood(g,red=false){
 const tex=g.own(canvasTexture(1024,1024,(c,w,h)=>{
    const r=random(82)
    c.fillStyle='#d4cec6';c.fillRect(0,0,w,h)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*128,y=j*128,k=r(0,1)
      c.fillStyle=i%4===0?'#a8a5a0':'#d8d8d2'
      if(red)c.fillStyle=i===2||i===3||i===7?'#e1d4c0':i===4?'#a46958':'#996557'
      c.fillRect(x,y,128,128)
      c.fillStyle=red?(i===2||i===3||i===7?'#d5c3a8':'#804e44'):'#a9a6a1';c.fillRect(x,y+119,128,7)
      if(red){
         if(j===6||j===1){
            c.fillStyle='#f4e2cb';c.fillRect(x,y+122,128,6)
         }
         const s=i===2||i===7?1:.647
         c.fillStyle='#634940';c.fillRect(x+54-44*s,y+21,108*s,71)
         c.fillStyle='#f1e5d4';c.fillRect(x+52-44*s,y+22,105*s,69)
         c.fillStyle=k<.42?'#484e5b':k<.62?'#777f86':'#62636c'
         c.fillRect(x+56-44*s,y+26,96*s,60)
         c.fillStyle='#bcb8b1';c.fillRect(x+55,y+26,3,60);c.fillRect(x+56-44*s,y+42,96*s,3)
         if(i===2||i===3||i===7){
            c.fillStyle='#989797';c.fillRect(x+8,y+106,112,6)
            c.fillStyle='#d3c3a7';c.fillRect(x+8,y+96,112,12)
         }else{
            c.fillStyle='#a79480';c.fillRect(x+18,y+97,84,4)
            if(k<.7){c.fillStyle='#e8e0d3';c.fillRect(x+81,y+84,31,21);c.fillStyle='#686360';c.beginPath();c.arc(x+90,y+94,7,0,TAU);c.fill()}
         }
         continue
      }
      c.fillStyle='#f5efe3';c.fillRect(x+13,y+14,100,84)
      const grd=c.createLinearGradient(x,y+18,x,y+97)
      grd.addColorStop(0,'#46505b');grd.addColorStop(.67,pick(['#728fa1','#55626c','#647884','#adb3ac','#788791'],r))
      grd.addColorStop(1,'#444f58')
      c.fillStyle=grd;c.fillRect(x+16,y+18,94,77)
      c.fillStyle='#d8d6d0';c.fillRect(x+45,y+17,4,78);c.fillRect(x+78,y+17,4,78);c.fillRect(x+15,y+37,96,4)
      c.fillStyle='#bcbab6';c.fillRect(x+12,y+96,107,5)
      if(k<.45){
         c.fillStyle='#8d8d89';c.fillRect(x+86,y+102,36,23)
         c.fillStyle='#e8e4d9';c.fillRect(x+84,y+100,34,22)
         c.fillStyle='#8c9396';c.beginPath();c.arc(x+96,y+111,9,0,TAU);c.fill()
      }
    }
 }))
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 const m=g.own(new T.MeshLambertMaterial({map:tex}))
 m.onBeforeCompile=sh=>{
   sh.uniforms.afterDark=g.stage.shared.night
   sh.fragmentShader='uniform float afterDark;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
     float rnd=fract(sin(dot(floor(vMapUv*8.),vec2(129.3,96.32)))*461.37);
     vec2 a=abs(fract(vMapUv*8.)-.5);
     outgoingLight+=vec3(1.3,.8,.39)*step(.69,rnd)*step(a.x,.343)*step(a.y,.275)*afterDark;
     #include <opaque_fragment>
   `)
 }
 return m
}
export function skyline(g){
 const p=g.plan,city=neighborhood(g),west=p.index===7||p.teacherYard?neighborhood(g,true):null
 context(g,city)
 for(const a of p.outside){
   const inside=a.x+a.w/2>=-17&&a.x-a.w/2<p.w+17&&a.z+a.d/2>=-17&&a.z-a.d/2<p.d+17
   if(inside)obstacle(g,a.ring,a.height,'urban')
   // Shape and height are measured layers. Desaturate the unverified facades.
   // Match only the color bands of the three western footprints visible
   // beyond the Beiyuan bleachers in the 2023–25 pictures.
   if(a.redEstate||west&&['w277745318','w277745319','w277745320'].includes(a.sourceKey))mass(g,a.ring,0,a.height,0xf5eeec,0xb9bfc2,west,inside)
   else mass(g,a.ring,0,a.height,0xd1d4d3,0xb9bfc2,city,inside)
 }
 if(p.river){
   const water=g.own(new T.MeshPhongMaterial({color:0x609eae,specular:0xe9f8ff,shininess:79}))
   water.onBeforeCompile=sh=>{
     sh.uniforms.waterTick=g.stage.shared.phase
     sh.fragmentShader='uniform float waterTick;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
       vec2 q=vViewPosition.xz;
       float f=sin(q.x*.9+q.y*7.+sin(q.x*2.)+waterTick)*sin(.35*q.x+q.y*11.-waterTick*1.5);
       outgoingLight+=vec3(.32,.44,.54)*pow(abs(f),7.);
       #include <opaque_fragment>
     `)
   }
   const {width,center}=p.river
   for(let j=1;j<center.length;j++){
     const a=center[j-1],b=center[j],len=dist(a,b)
     g.at((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(a.z-b.z,b.x-a.x),()=>{
       g.tile(0,0,len+.69,width,0xffffff,water,.028)
       for(const side of [-1,1]){
         const offset=side*(width/2+.33)
         g.box(0,.168,offset,len+.6,.47,.84,0x8c867c,'stone')
         for(let i=0;i<3;i++)g.box(0,.43+i*.39,offset,len+.33,.068,.069,0x667777)
         for(let x=-len/2;x<len/2;x+=2.4)g.pole(x,.77,offset,.066,.982,0x647678)
         g.block(0,offset,len+.24,.74,2.12,'rail')
       }
       g.block(0,0,len+.1,width,2.14,'water')
     })
   }
 }
}

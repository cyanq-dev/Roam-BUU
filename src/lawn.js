import * as T from 'three'
import {winterShrub} from './winter-boughs.js'
import {pointInside} from './outlines.js'
import {clamp,random,pick,PI,TAU,HALF,contains} from './math.js'

const light=0xcac6bb,silver=0xa6a99b,black=0x414b4d,soil=0x413927

export function lightWell(g,item){
 const {w,d,cover}=item
 const vent=cover==='vent',grille=cover==='rail',height=vent?.713:.471
 g.box(0,.205,0,w+.08,.41,d+.08,light,'stone')
 for(const z of [-1,1])g.at(0,z*d/2,z<0?PI:0,()=>side(w))
 for(const x of [-1,1])g.at(x*w/2,0,x*HALF,()=>side(d))
 function side(span){
   g.box(0,height*.5,0,span,height,.097,vent?black:light,'stone')
   if(vent){
      for(let j=0;j<=7;j++)g.box(0,.154+j*.073,.044,span,.045,.083,silver,'trim',0,false)
      const count=Math.max(2,Math.round(span/1.57))
      for(let j=0;j<=count;j++)g.box(span*(j/count-.5),height*.5,.097,.052,height,.045,silver,'trim')
   }else{
      const n=Math.round(span/.73)
      for(let i=1;i<n;i++)g.box(span*(i/n-.5),.237,.047,.013,.411,.016,0x737b72,'solid',0,false)
      for(let i=1;i<=3;i++)g.box(0,i*.113,.049,span,.013,.022,0x6b6e65,'solid',0,false)
   }
   if(!grille)return
   // Glass panels are placed between the top and bottom steel tubes.
   const n=Math.round(span/1.47)
   for(let k=0;k<=n;k++)g.pole(span*(k/n-.5),height+.466,0,.031,.976,silver,'trim')
   for(const y of [height+.087,height+.915])g.beam(-span/2,y,0,span/2,y,0,.037,silver,'trim')
   g.box(0,height+.67,0,span,.039,.061,silver,'trim')
 }
 g.box(0,height,0,w+.218,.121,d+.229,0xc8c8be,'trim')
 if(!vent){
    g.box(0,height+.081,0,w,.075,d,0x65999e,'glass')
    const n=Math.round(w/1.15)
    for(let i=0;i<=n;i++)g.box(w*(i/n-.5),height+.13,0,.031,.026,d,silver,'trim')
    for(let j=0;j<=3;j++)g.box(0,height+.13,d*(j/3-.5),w,.021,.051,silver,'trim')
 }
 g.block(0,0,w+.17,d+.156,height+(grille?1.04:.115),'well')
 g.mark(0,0,w*1.94,d*1.643)
}
export function flowerMat(g){
 return g.seasonBed??=winterShrub(g,g.own(new T.MeshLambertMaterial()))
}
export function flowerGroup(g){
 const mat=flowerMat(g)
 // Three white bowls on a tubular stand. Visible in photos 7, 18 and the
 // admissions view through the west entrance.
 const r=g.rand
 for(const s of [-1,1]){
    g.beam(s*.982,.447,0,s*.16,.347,0,.036,light)
    g.beam(s*.19,.777,0,s*.37,.22,0,.044,light)
    for(const x of [-.925,.356])g.pole(x*s,.209,0,.052,.407,light)
 }
 for(const [x,y] of [[-.716,.452],[.716,.452],[0,.794]]){
    g.pole(x,y+.019,0,.259,.182,light)
    g.pole(x,y+.116,0,.421,.174,light)
    g.pole(x,y+.223,0,.485,.087,0xf7f6ef)
    g.pole(x,y+.264,0,.462,.037,soil)
    for(let k=0;k<35;k++){
       const t=k*2.399963,d=Math.sqrt(k/35)*.491
       const px=x+d*Math.sin(t),pz=d*Math.cos(t),py=y+.46-d*.262
       g.oval(px,py-.062,pz,.096,.107,.098,pick([0x55772e,0x407733,0x426a28],r),mat,false)
       const col=pick(x?[0xbe1951,0xe53992,0xda1763,0xf4bccb,0xf6539a]:[0xfdb417,0xf5d470,0xe4ad0d],r)
       for(let i=0;i<3;i++)g.oval(px+.041*Math.cos(i*2.1+t),py,pz+.047*Math.sin(i*2.1+t),.063,.053,.058,col,mat,false)
       g.oval(px,py+.044,pz,.028,.023,.031,0xeec55a,mat,false)
    }
 }
 g.block(0,0,2.43,.966,1.13,'planter')
 g.mark(0,0,4.5,1.76)
}

// Ground clumps use actual triangular blades with undulating tips, clipped to
// the photographed lawn. The array for a cell draws only inside a set distance.
export function livingLawn(g){
 const site=g.plan.lawn
 if(!site||!g.stage.shared.phase)return
 const r=random(452),blades=6,geometry=g.own(new T.BufferGeometry())
 const pos=[],normal=[],color=[]
 const put=(x,y,z,nx,ny,nz,a,b,c)=>{
   pos.push(x,y,z)
   normal.push(nx,ny,nz)
   color.push(a,b,c)
 }
 for(let i=0;i<blades;i++){
   const angle=i*TAU/blades,s=Math.sin(angle),c=Math.cos(angle)
   const h=r(.068,.123),w=r(.007,.015),bend=r(.022,.063)
   const x=r(-.044,.044),z=r(-.044,.044)
   const a=s*.38,b=c*.38
   put(x-w*c,-.012,z+w*s,a,.925,b,.07,.139,.019)
   put(x+w*c,-.012,z-w*s,a,.925,b,.114,.194,.022)
   put(x+s*bend,h,z+c*bend,a,.902,b,.372,.599,.082)
 }
 for(const [attr,array] of [['position',pos],['normal',normal],['color',color]])geometry.setAttribute(attr,new T.Float32BufferAttribute(array,3))
 const material=g.own(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 material.onBeforeCompile=sh=>{
    sh.uniforms.lawnTime=g.stage.shared.phase
    sh.uniforms.frost=g.stage.shared.frost
    sh.vertexShader='uniform float lawnTime,frost;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vec3 patchPos=(modelMatrix*instanceMatrix[3]).xyz;
       vec2 ray=cameraPosition.xz-patchPos.xz;
       float falloff=1.-smoothstep(100.,480.,dot(ray,ray));
       float gust=sin(dot(patchPos.xz,vec2(1.87,.695))+lawnTime*2.65);
       float breezy=sin(dot(patchPos.xz,vec2(.81,1.023))+lawnTime*1.82+gust*.52);
       transformed.x+=max(0.,position.y)*(.151*gust+.152*breezy);
       transformed.z+=max(0.,position.y)*(.081*breezy);
       transformed.y=transformed.y*falloff-.041*(1.-falloff)-.084*frost;
       transformed.xz*=.52+.48*falloff;
    `)
    sh.fragmentShader='uniform float frost;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float hue=diffuseColor.g;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.211,.124)+hue*.64,smoothstep(.015,.46,frost));
    `).replace('#include <normal_fragment_begin>',`
       #include <normal_fragment_begin>
       normal*=faceDirection;
    `)
 }
 material.customProgramCacheKey=()=>'buu-grass-v3'
 const cells=[],matrix=new T.Matrix4(),tint=new T.Color()
 const size=10,nx=Math.ceil(site.w/size),nz=Math.ceil(site.d/size)
 const m=site.marker
 const gaps=site.wells.map(w=>({...w,w:w.w+.21,d:w.d+.21})).concat([{...m,w:1.79,d:m.w+.42}])
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const ax=site.x-site.w/2+(i+.5)*size,az=site.z-site.d/2+(j+.5)*size
    const patches=site.paving.filter(a=>Math.abs(ax-a.x)<a.w/2+size*.54&&Math.abs(az-a.z)<a.d/2+size*.54)
    const obstacles=gaps.filter(a=>Math.abs(ax-a.x)<a.w/2+size*.56&&Math.abs(az-a.z)<a.d/2+size*.56)
    const count=5200,cell=new T.InstancedMesh(geometry,material,count)
    let valid=0
    for(let k=0;k<count;k++){
       const x=ax+r(-5,5),z=az+r(-5,5)
       if(!pointInside(site.ring,x,z)||patches.some(a=>pointInside(a.ring,x,z))||obstacles.some(a=>contains(a,x,z)))continue
       const scale=r(.535,1.095)*(1+.123*Math.cos(x*1.326+.213*z))
       matrix.makeRotationY(r(0,TAU)).scale(new T.Vector3(scale,scale,scale))
       matrix.setPosition(x-ax,.035,z-az)
       const u=r(.492,.99)
       tint.setRGB(u*r(.761,1.05),u*r(.825,1.04),u*.718)
       cell.setMatrixAt(valid,matrix)
       cell.setColorAt(valid,tint)
       valid++
    }
    if(!valid){cell.dispose();continue}
    cell.position.set(ax,0,az)
    cell.receiveShadow=true;cell.count=valid
    cell.boundingSphere=new T.Sphere(new T.Vector3(0,.09,0),size*.737)
    cells.push([cell,valid]);g.group.add(cell)
 }
 g.tickers.push((_,__,camera)=>{
   const q=g.stage.level,pt=camera.position
   for(const [c,n] of cells){
     const d=pt.distanceToSquared(c.position)
     c.visible=q!==0&&d<(q===2?896:449)
     if(c.visible)c.count=Math.floor(n*(q===2?1:.542)*clamp((817-d)/420,.19,1))
   }
 })
}

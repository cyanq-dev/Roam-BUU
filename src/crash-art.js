import * as T from 'three'
import {canvasTexture,decalMat} from './geometry.js'
import {Sculpt,discard,group} from './sculpt.js'
import {PI,TAU,random,clamp,lerp,smooth} from './math.js'
import {wear} from './crash-physics.js'

// Deform the individual vehicle's existing vertices from an immutable rest
// pose. Mirrors, number plates and lights stay with the crushed panel.
const rest=new WeakMap()
export function dent(v){
 const car=v.type==='car',total=wear(v)
 const [front,back,left,right]=(v.wear||[0,0,0,0]).map(n=>Math.sqrt(n/100))
 if(v.scuffs){discard(v.scuffs);v.scuffs=null}
 for(const part of v.root.children){
    if(!part.isMesh||part===v.shadow)continue
    if(!part.geometry.attributes.color){
       if(part.material.map&&Math.abs(part.position.z)>2){
          const z=part.position.z
          if(!rest.has(part))rest.set(part,z)
          part.position.z=rest.get(part)+(z<0?front:-back)*.236
       }
       continue
    }
    const geo=part.geometry,a=geo.attributes.position
    if(!rest.has(geo))rest.set(geo,a.array.slice())
    const raw=rest.get(geo)
    for(let i=0;i<a.count;i++){
       const x=raw[3*i],y=raw[3*i+1],z=raw[3*i+2]
       const end=(z<0?front:back)*smooth(car?1.21:.11,car?2.113:.786,Math.abs(z))
       const side=(x<0?left:right)*smooth(car?.23:.06,car?.85:.24,Math.abs(x))*smooth(.17,.484,y)
       const crinkle=Math.sin(15*x+8*z)*Math.cos(13*y-6*z)
       a.setXYZ(i,x-Math.sign(x)*side*(car?.193:.092)*(1+.115*crinkle),
          y+(.052*crinkle+.114*Math.sin(y*3.6))*end+.042*side*crinkle,
          z-Math.sign(z)*end*(car?.244:.118)*(1-.102*crinkle))
    }
    a.needsUpdate=true
    if(car){
       const normals=geo.attributes.normal
       if(!rest.has(normals))rest.set(normals,normals.array.slice())
       if(total)geo.computeVertexNormals()
       else{normals.array.set(rest.get(normals));normals.needsUpdate=true}
    }
    geo.computeBoundingSphere()
 }
 if(!total)return
 const r=random(183+total),a=new Sculpt(0)
 v.scuffs=group(v.root,0,0,0,'paint-chips')
 if(car){
    for(const dir of [-1,1]){
       const side=dir===-1?left:right
       if(side>.02){
          for(let i=0;i<9;i++){
             const z=r(-.88,.67),y=r(.411,.722)
             const x=dir*(.91-.178*side)
             a.rod(x,y,z,x,y+r(-.072,.057),z+.089+.3*side,.004+side*.006,i%3?0x313945:0xd9dce5)
          }
       }
       const crush=dir<0?front:back
       if(crush>.12){
          // Chipped paint and broken chrome on the actual deformed bumper.
          for(const sign of [-1,1]){
             const x=sign*(.43+r(.018,.124)),y=.43+r(.025,.066)
             const z=dir*(2.146-.24*crush)
             for(let i=0;i<7;i++){
                const off=r(-.088,.077),h=y+r(-.079,.054)
                const c=i%3===0?0xd3d4d3:0x333234
                a.rod(x+off,h,z,x+off+sign*r(.042,.14),h+r(-.052,.031),z-dir*.013,r(.004,.013),c,.002)
             }
          }
       }
       if(crush>.19){
          // Fine fractures follow the inclination of the two windows.
          const mid=dir<0?-1.401:1.846
          const slope=dir<0?1.09:-1.12
          const place=(x,y)=>[x,y,mid+slope*(y-.87)]
          const cx=dir<0?-.163:.118
          for(let i=0;i<9;i++){
             const t=i*TAU/9
             let from=place(cx,1.098)
             for(let j=1;j<=4;j++){
                const to=place(cx+Math.cos(t)*.087*j*crush+r(-.016,.016),1.098+Math.sin(t)*.053*j*crush+r(-.014,.014))
                a.rod(...from,...to,.004,0xd7ebee)
                from=to
             }
          }
       }
    }
 }else{
    for(const s of [-1,1]){
       const x=s*(v.type==='scooter'?.233:.047)
       for(let i=0;i<7;i++){
          const y=.427+r(0,.175),z=r(.245,.413)
          a.rod(x,y,z,x,y+.042,z+.128,.007,0x787777)
       }
    }
 }
 if(a.I.length)a.finish(v.scuffs)
}
export function updateWear(v,levels){
 if((v.wear||[0,0,0,0]).every((n,i)=>n===levels[i]))return
 v.wear=levels.slice()
 dent(v)
}

// Align scuffs to the outer surface of the cladding. The collision shell
// describes a building outline. Recessed glass, piers, stonework and sills
// may be some distance in front of that outline.
export function damageSurface(data,hit){
 const {x,z,nx,nz}=hit
 let best=null,score=-.032
 const add=(i,ax,az,thick,width)=>{
    const dot=nx*ax+nz*az
    if(Math.abs(dot)<.984||width<.31)return
    if(dot<0){ax=-ax;az=-az}
    const dx=data[i]-x,dz=data[i+1]-z
    const depth=dx*ax+dz*az+thick*.5
    if(depth<-.04||depth>1.08)return
    const u=dx*az-dz*ax,lo=u-width*.5,hi=u+width*.5
    if(lo>.28||hi<-.28)return
    const glass=!!data[i+7]
    const base=data[i+2]-data[i+3]*.5,top=base+data[i+3]
    const vertical=Math.max(0,base-.958,.958-top)
    if(vertical>.44)return
    const rank=depth-vertical*.76-Math.max(lo,-hi,0)*.6+(glass?.032:0)
    if(rank<=score)return
    score=rank
    const size=Math.min(3.1,width-.035,(top-base-.038)/.75)
    const pad=Math.min(size*.5,.48)
    const offset=clamp(0,lo+pad,hi-pad)
    const y=clamp(.986,base+pad*.75,top-pad*.75)
    best={x:x+depth*ax+offset*az,z:z+depth*az-offset*ax,nx:ax,nz:az,glass,y,
       span:Math.min(offset-lo,hi-offset,(top-y)/.75,(y-base)/.75)*2-.014}
 }
 for(let i=0;i<data.length;i+=8){
    const dx=x-data[i],dz=z-data[i+1]
    const reach=1.34+(data[i+4]+data[i+5])*.5
    if(Math.abs(dx)>reach||Math.abs(dz)>reach)continue
    const a=data[i+6],s=Math.sin(a),c=Math.cos(a)
    add(i,s,c,data[i+5],data[i+4])
    add(i,c,-s,data[i+4],data[i+5])
 }
 return best||hit
}

function crackedGlass(seed){
 const randomAt=random(seed)
 return canvasTexture(512,384,c=>{
    c.translate(256,192)
    c.lineCap='round'
    const draw=(a,b,width,opacity)=>{
       c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)
       c.lineWidth=width+.84;c.strokeStyle='rgba(10,26,43,'+opacity*.53+')';c.stroke()
       c.lineWidth=width;c.strokeStyle='rgba(237,254,255,'+opacity+')';c.stroke()
    }
    const rays=[]
    for(let i=0;i<22;i++){
       const segments=[{x:0,y:0}],t=(i+randomAt(-.23,.23))*TAU/22
       const n=Math.floor(randomAt(4,9))
       for(let j=1;j<=n;j++){
          const angle=t+randomAt(-.069,.069)
          const r=(j+randomAt(-.38,.38))*25
          const pt={x:r*Math.cos(angle),y:r*Math.sin(angle)*.762}
          draw(segments.at(-1),pt,3.05-j*.294,.98-j*.057)
          if(j>=3&&randomAt(0,1)<.32){
             const a=angle+randomAt(.36,1.14)
             draw(pt,{x:pt.x+Math.cos(a)*25,y:pt.y+Math.sin(a)*17},1.02,.61)
          }
          segments.push(pt)
       }
       rays.push(segments)
    }
    for(let i=0;i<rays.length;i++){
       const a=rays[i],b=rays[(i+1)%rays.length]
       for(let k=1;k<Math.min(a.length,b.length);k++){
          if(randomAt(0,1)<.95-.14*k)draw(a[k],b[k],2.16-.186*k,.74)
       }
    }
    const fog=c.createRadialGradient(0,0,2,0,0,49)
    fog.addColorStop(0,'#f8fffff5');fog.addColorStop(.4,'#bceaff6c');fog.addColorStop(1,'#b8ddff00')
    c.fillStyle=fog;c.fillRect(-52,-52,104,104)
 })
}
function spallTexture(seed,large){
 const r=random(seed)
 return canvasTexture(512,384,c=>{
    c.translate(256,192)
    const circle=(size,n)=>{
       c.beginPath()
       for(let i=0;i<n;i++){
          const a=TAU*i/n,rad=size*r(.72,1.1)
          c.lineTo(Math.cos(a)*rad,Math.sin(a)*rad*.765)
       }
       c.closePath()
    }
    const shade=c.createRadialGradient(0,0,8,0,0,186)
    shade.addColorStop(0,'#211c19dd');shade.addColorStop(1,'#362a2100')
    c.fillStyle=shade;c.fillRect(-235,-175,470,350)
    for(let j=0;j<17;j++){
       let x=0,y=0,t=j*TAU/17
       const count=Math.floor(r(5,11))
       for(let k=0;k<count;k++){
          const dx=Math.cos(t)*r(13,26),dy=Math.sin(t)*r(11,18)
          c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy)
          c.strokeStyle='#ddd4c5cc';c.lineWidth=(1-k/count)*5+.85;c.stroke()
          c.beginPath();c.moveTo(x,y+2);c.lineTo(x+=dx,(y+=dy)+2)
          c.strokeStyle='#241e1df2';c.lineWidth=(1-k/count)*5;c.stroke()
          t+=r(-.583,.583)
          if(k>2&&r(0,1)>.69){
             c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*1.6-dy,y+dy*1.5+dx)
             c.lineWidth=1.414;c.stroke()
          }
       }
    }
    circle(large?112:51,28)
    c.fillStyle='#d8cfc0';c.fill();c.lineWidth=6;c.strokeStyle='#605345';c.stroke()
    c.save();circle(large?97:39,24);c.clip()
    c.fillStyle='#342823';c.fillRect(-110,-94,220,188)
    for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){
       const x=j*48+(i%2)*24,y=i*23
       c.fillStyle=['#a77857','#8b5740','#987462','#a58c72'][Math.floor(r(0,4))]
       c.fillRect(x,y,44,20)
       c.fillStyle='#573624';c.fillRect(x,y+16,44,4)
       c.fillStyle='#dac3ad';c.fillRect(x,y,44,2)
    }
    c.restore()
    for(let i=0;i<180;i++){
       const a=r(0,TAU),d=r(24,large?126:74),x=Math.cos(a)*d,y=Math.sin(a)*d*.767
       c.fillStyle=i%2?'#1f1b185a':'#d6c8b798'
       c.fillRect(x,y,r(1,5),r(1,4))
    }
 })
}
export function spall(parent,at,nx,nz,severity,seed){
 const base=group(parent,at.x,.936,at.z,at.glass?'glass-damage':'wall-damage')
 base.rotation.y=Math.atan2(nx,nz)
 const size=Math.min(at.span||Infinity,1.45+severity*1.57)
 const tex=at.glass?crackedGlass(seed):spallTexture(seed,severity>.46)
 const mat=decalMat(tex,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 const plane=new T.Mesh(new T.PlaneGeometry(size,size*.75),mat)
 plane.position.y=(at.y??.936)-.936;plane.position.z=at.span?.011:.044;plane.renderOrder=3;base.add(plane)
 const r=random(seed),a=new Sculpt(0)
 for(let i=0;i<23;i++){
    const d=r(.039,.135)*(.6+severity)*(at.glass?.49:1)
    a.box(r(-.41,.41)*size,-.878+d*.23,r(.086,.465),d,d*.57,d*.83,at.glass?(i%2?0xb8d6e0:0xe1f7ff):i%2?0xa07962:0xc9bdb0,0,[r(-.57,.43),r(0,PI),r(-.43,.64)])
 }
 a.finish(base)
 return base
}

const up=new T.Vector3(0,1,0)
export function treeStrike(world,block,dx,dz,power,fall){
 const parts=world.g.grove[block.treeIndex]||[]
 const sources=[]
 for(let i=0;i<parts.length;i+=2){
    sources.push(new T.Matrix4().fromArray(parts[i].array,parts[i+1]))
 }
 const origin=world.p.planted[block.treeIndex]||block
 const petals=world.g.petals?.get(origin)
 let restorePetals=null
 if(fall&&petals){
    // Petal drift is a separate instanced shader. Move only this tree's
    // emitters outside its visibility radius when the crown comes down.
    const m=world.g.petalMesh.instanceMatrix
    const before=Array.from(petals,j=>[j*16+12,m.array[j*16+12]])
    for(const [i,x] of before)m.array[i]=x+20000
    restorePetals=()=>{for(const [i,x] of before)m.array[i]=x;m.needsUpdate=true}
    m.needsUpdate=true
 }
 const axis=new T.Vector3().crossVectors(up,new T.Vector3(dx,0,dz)).normalize()
 const pivot=new T.Matrix4().makeTranslation(origin.x,.14,origin.z)
 const center=new T.Matrix4().makeTranslation(-origin.x,-.14,-origin.z)
 const spin=new T.Matrix4(),offset=new T.Matrix4(),temp=new T.Matrix4()
 // The mobile renderer compacts matrices into visible cells. Change the
 // backing store and invalidate just the batches that contain this tree.
 const apply=(angle,sink,size=1)=>{
    if(size===1)spin.makeRotationAxis(axis,angle)
    else spin.makeScale(size,size,size)
    offset.copy(pivot).multiply(spin).multiply(center)
    offset.elements[13]-=sink
    for(let i=0;i<sources.length;i++){
       const buf=parts[i*2]
       if(buf.mesh.material===world.g.materials.blob){
          temp.copy(sources[i]);temp.elements[13]-=sink
          if(size!==1){const a=temp.elements;for(const k of [0,1,2,4,5,6,8,9,10])a[k]*=size}
       }else temp.multiplyMatrices(offset,sources[i])
       temp.toArray(buf.array,parts[2*i+1])
       if(buf.batch)buf.batch.dirty=true
       else buf.mesh.instanceMatrix.needsUpdate=true
    }
    if(world.g.mobileBatches)world.g.mobileBatches.fov=NaN
 }
 const bark=new Sculpt(1),r=random(77+Math.round(block.x*10))
 const size=Math.max(.082,block.radius*.796)
 if(fall){
    bark.rod(0,.031,0,0,.242,0,size*1.35,0x734e30,size)
    bark.rod(0,.236,0,0,.251,0,size*.926,0xdab079)
    bark.rod(0,.251,0,0,.254,0,size*.689,0xc59656)
    for(let i=0;i<14;i++){
       const t=i*TAU/14,rad=size*r(.56,.94),x=rad*Math.cos(t),z=rad*Math.sin(t)
       const lean=r(.016,.079)
       bark.rod(x,.231,z,x+dx*lean,r(.266,.384),z+dz*lean,r(.012,.029),i%2?0xe8c98e:0xad773b,.003)
    }
 }else{
    for(let i=0;i<13;i++){
       const x=-dx*size,z=-dz*size,y=r(.41,.92)
       bark.rod(x,y,z,x+r(-.039,.049),y+r(.045,.202),z+r(-.031,.034),.022,0xd4ad71,.014)
    }
 }
 const stump=group(world.moving,origin.x,0,origin.z,fall?'tree-stump':'bark-scar')
 bark.finish(stump)
 let t=0
 const reset=()=>{apply(0,0);restorePetals?.();restorePetals=null}
 return {stump,reset,grow(u){
    if(u>=1)reset()
    else apply(0,0,.075+.925*smooth(0,1,u))
 },step(dt){
    t+=dt
    if(fall){
       const u=clamp(t/1.29,0,1)
       const lean=.5*PI*u*u+.068*Math.sin(t*17)*Math.exp(-t*2.5)
       apply(lean,32*smooth(1.48,2.23,t))
       return t>=2.23
    }
    if(t>=1.23)reset()
    else apply(.081*power*Math.sin(14*t)*Math.exp(-2.85*t)*(1-smooth(.8,1.23,t)),0)
    return t>=1.23
 }}
}

// One draw call for glass, bark, gravel, and paint chips. Pool across hits.
export class Fragments{
 constructor(parent){
    const mesh=this.mesh=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.78}),108)
    mesh.frustumCulled=false;mesh.count=0;mesh.name='impact-debris'
    parent.add(mesh)
    this.pieces=[];this.o=new T.Object3D();this.col=new T.Color()
 }
 spray(pt,nx,nz,tag,power,snow=false){
    const palette=tag==='tree'?(snow?[0xeaf1f9,0xd1dee8,0xbd804b,0x725241]:[0x8ebf43,0x739947,0xce9b58,0x856042]):tag==='vehicle'?[0x99c0cb,0x202b30,0xfc9b3d,0xd5e2eb]:[0xbcb0a1,0x998e82,0x81593d,0xded1c9]
    const r=random(Math.floor((pt.x+pt.z)*70)+432)
    for(let i=0;i<10+23*power;i++){
       const l=r(-2.86,2.86),f=r(.25,3.7)*power,sc=r(.024,.097)*(.54+power)
       this.pieces.push({x:pt.x+r(-.055,.055),y:r(.4,1.04),z:pt.z+r(-.07,.07),
          vx:nx*f-nz*l,vy:r(.5,5.238),vz:nz*f+nx*l,color:palette[i%4],sc,age:0,spin:r(-8,9),phase:r(0,TAU)})
    }
    if(this.pieces.length>108)this.pieces.splice(0,this.pieces.length-108)
 }
 update(dt){
    const m=this.mesh,o=this.o
    if(!this.pieces.length){m.count=0;return}
    let k=0
    for(const b of this.pieces){
       b.age+=dt
       if(b.age>=2.69)continue
       b.x+=dt*b.vx;b.y+=dt*b.vy;b.z+=dt*b.vz;b.vy-=dt*13
       if(b.y<.082){b.y=.082;b.vy=Math.abs(b.vy)*.36;b.vx*=.56;b.vz*=.56}
       o.position.set(b.x,b.y,b.z)
       const d=b.sc*(1-smooth(1.91,2.69,b.age))
       o.scale.set(d*1.09,d*.53,d*.34)
       o.rotation.set(b.phase+b.spin*Math.min(b.age,.95),b.spin,b.phase+Math.min(b.age*6,5))
       o.updateMatrix()
       m.setMatrixAt(k,o.matrix);m.setColorAt(k,this.col.set(b.color))
       this.pieces[k++]=b
    }
    m.count=this.pieces.length=k
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
 }
}

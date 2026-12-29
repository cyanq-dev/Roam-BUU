// Rigid skinning of the official Booster MJCF link meshes. One draw per robot.
// See tools/bake-booster.py for the pinned inputs, coordinate formats and clips.
import * as T from 'three'
import data from '../assets/booster.json' with {type:'json'}
import {HALF,clamp,lerp,smooth} from './math.js'

function decode(s,Type=Int16Array){
 const raw=atob(s),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return new Type(bytes.buffer)
}
function description(type){
 const {bones,motions}=data[type],stride=bones.length+5
 const clips={}
 for(const [name,str] of Object.entries(motions)){
    const a=Float32Array.from(decode(str),x=>x/10000)
    clips[name]={a,count:a.length/stride}
 }
 const axes=bones.map(b=>new T.Vector3(...b.axis))
 const rest=bones.map(b=>new T.Quaternion(...b.rotation).normalize())
 const names=bones.map(b=>b.name.replace(/^aa_?/,'').replace(/_link$/,''))
 const joint=Object.fromEntries(names.map((n,i)=>[n,i+3]))
 return {bones,axes,rest,names,clips,stride,joint}
}
function bonesFor(d){
 const a=d.bones.map(({name,pos},i)=>{
    const b=new T.Bone()
    b.position.set(...pos)
    b.quaternion.copy(d.rest[i])
    b.name=name
    return b
 })
 d.bones.forEach((b,i)=>{if(i)a[b.parent].add(a[i])})
 a[0].updateMatrixWorld(true)
 return a
}
export const kits=[0xe1e6e8,0x1689fc,0xff422d,0xffca2c,0x57dfad]
function bodyGeometry(d,bones,kit){
 const xyz=[],idx=[],col=[],links=[],weights=[],p=new T.Vector3(),c=new T.Color()
 let count=0
 d.bones.forEach((b,i)=>{
    const n=d.names[i]
    for(const [part,positions,faces] of b.parts){
       const verts=decode(positions),tri=decode(faces,Uint16Array),logo=part.toLowerCase().includes('logo')
       const chest=n==='trunk'||n==='waist_yaw'
       const key=n.includes('shoulder_pitch')||n.includes('hip_yaw')||n.includes('knee_pitch')
       const light=chest||key&&kit||n.includes('elbow_pitch')||n.includes('wrist_pitch')
       const base=logo?0x1c2936:light?(chest||key?kits[kit]:0xa3acb5):n.includes('head')?0x232934:0x353c46
       for(let j=0;j<verts.length;j+=3){
          const x=verts[j]/10000,y=verts[j+1]/10000,z=verts[j+2]/10000
          p.set(x,y,z).applyMatrix4(bones[i].matrixWorld)
          xyz.push(p.x,p.y,p.z)
          let color=base
          if(n==='head_pitch'&&x>.036&&z>.059&&z<.116)color=0x0a121a
          if(n==='ankle_roll'&&z<-.018)color=kit?kits[kit]:0x11161e
          if(n==='trunk'&&!logo&&z<-.044)color=0x35404a
          if(key&&!kit&&z<-.07)color=0x535c69
          c.setHex(color)
          col.push(c.r,c.g,c.b)
          links.push(i,0,0,0);weights.push(1,0,0,0)
       }
       for(const k of tri)idx.push(k+count)
       count+=verts.length/3
    }
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(links,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geo.setIndex(idx)
 geo.computeVertexNormals()
 return geo
}
function interpolate(d,name,phase,out,loop=true){
 const {a,count}=d.clips[name],n=d.stride
 const t=loop?(phase%1+1)%1*count:clamp(phase,0,1)*(count-1)
 const i=Math.floor(t),k=(i+1)%count
 for(let j=0;j<n;j++)out[j]=lerp(a[i*n+j],a[k*n+j],t-i)
}
const tmp=new T.Quaternion(),angles=new T.Euler()
function apply(r,v){
 const {d,bones}=r,N=v.length
 bones[0].position.set(v[N-2],v[N-1],v[0])
 bones[0].quaternion.setFromEuler(angles.set(v[1],v[2],v[3],'ZYX'))
 for(let i=1;i<bones.length;i++){
    const [min,max]=d.bones[i].limit
    const angle=clamp(v[i+3],min,max)
    bones[i].quaternion.copy(d.rest[i]).multiply(tmp.setFromAxisAngle(d.axes[i],angle))
 }
}
export function booster(g,type,kit=0){
 const cache=g.boosterCache??={geo:{},desc:{},mat:g.own(new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.42}))}
 const d=cache.desc[type]??=description(type),bones=bonesFor(d)
 const geo=cache.geo[type+kit]??=g.own(bodyGeometry(d,bones,kit))
 const mesh=new T.SkinnedMesh(geo,cache.mat)
 mesh.add(bones[0])
 mesh.bind(g.own(new T.Skeleton(bones)))
 mesh.frustumCulled=false
 mesh.castShadow=mesh.receiveShadow=true
 // MuJoCo +X forward, +Y left, +Z up. Three world +Y up, +Z near.
 mesh.rotation.x=-HALF
 const root=new T.Group()
 root.add(mesh);root.name='Booster '+type
 const rest=d.clips.idle.a.slice()
 const r={type,kit,root,mesh,bones,d,height:type==='K1'?.954:1.41,phase:0,
          out:rest.slice(),target:rest.slice(),motion:rest.slice(),basis:rest}
 apply(r,rest)
 return r
}
// Demonstration clips retain the original joint channels and root translation.
// Only the first/last transition is blended to the standing stance.
export function showcase(r,seconds){
 const {d,out,basis}=r,t=seconds*50/(d.clips.demo.count-1)
 const a=smooth(0,.17,t)*(1-smooth(.8,1,t))
 if(a>0){
    interpolate(d,'demo',t,out,false)
    for(let i=0;i<out.length;i++)out[i]=lerp(basis[i],out[i],a)
 }else out.set(basis)
 apply(r,out)
}
// Strikes, blocks, keeper reaches and anticipatory weight shifts below are
// authored for the game. None of these are real robot control commands.
function actionPose(r,v,wind,follow,reach,tackle,keeper){
 const J=r.d.joint,sign=Math.sign(reach),dive=Math.abs(reach)
 const balance=Math.max(wind,follow,tackle)
 const h=r.type==='K1'?1:.77
 const change=(name,a)=>{v[J[name]]+=a}
 if(balance){
    const k=balance
    for(let i=0;i<v.length;i++)v[i]=lerp(v[i],r.basis[i],k)
    v[1]+=.105*k;v[2]+=.16*wind-.085*follow+.24*tackle
    v[3]+=.17*wind-.2*follow
    v[v.length-1]+=.044*k
    change('right_hip_pitch',.23*wind-.88*h*follow-.72*h*tackle)
    change('right_knee_pitch',.91*wind+.17*follow+.14*tackle)
    change('right_ankle_pitch',-.36*wind+.28*follow)
    change('left_knee_pitch',.21*k)
    change('left_hip_pitch',-.14*k)
    change('left_ankle_pitch',-.07*k)
    change('left_shoulder_pitch',-.49*wind+.64*follow)
    change('right_shoulder_pitch',.64*wind-.66*follow)
    change('left_shoulder_roll',.6*k);change('right_shoulder_roll',-.46*k)
 }
 if(keeper||dive){
    const ready=keeper?.28:0
    v[0]-=(ready*.031+dive*.17)*r.height
    v[1]+=sign*dive*.61
    v[2]+=.12*ready
    for(const side of ['left','right']){
       const m=side==='left'?1:-1
       change(side+'_shoulder_roll',m*(ready*1.6+dive*(.8-.36*sign*m)))
       change(side+'_shoulder_pitch',-.48*dive)
       change(side+'_hip_roll',m*(ready*.3+dive*.25))
       change(side+'_hip_pitch',-ready*.39-.38*dive)
       change(side+'_knee_pitch',ready*.8+.75*dive)
       change(side+'_ankle_pitch',-ready*.4-.33*dive)
    }
 }
}
export function animateBooster(r,dt,state={}){
 const {d,target,motion,out}=r
 const speed=state.speed||0
 const name=state.gait||(speed>.13?speed>1.45?'run':'walk':'idle')
 const clip=d.clips[name],rate=clamp(speed/(r.type==='K1'?1.75:2.45),.79,1.45)
 r.phase+=dt*50/clip.count*(name==='run'?rate:name==='walk'?clamp(speed,.75,1.45):1)
 interpolate(d,name,r.phase,target)
 // Reflect the recorded left strafe/turn for a right strafe/turn.
 if(state.mirror){
    target[1]*=-1;target[3]*=-1
    for(let i=1;i<d.bones.length;i++){
       const n=d.names[i],j=i+3
       const sign=d.axes[i].y?1:-1
       if(n.startsWith('right'))continue
       if(!n.startsWith('left'))target[j]*=sign
       else{
          const k=d.joint[n.replace('left','right')],v=target[j]
          target[j]=sign*target[k];target[k]=sign*v
       }
    }
 }
 const f=1-Math.exp(-dt*27)
 for(let i=0;i<out.length;i++)out[i]=motion[i]=lerp(motion[i],target[i],f)
 actionPose(r,out,state.wind||0,state.follow||0,state.reach||0,state.tackle||0,state.keeper)
 apply(r,out)
}

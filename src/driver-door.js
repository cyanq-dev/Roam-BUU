import * as T from 'three'
import {Sculpt,group} from './sculpt.js'

const HINGE_X=-.853,HINGE_Z=-.964
const ash=0x202a36,seat=0x3b4756,edge=0x9ba8ad,rubber=0x101720
// Clip only the active car. Reuse the actual skin (including the mirror, handle
// and stripe), with a second cut inside the panel so the bonnet and roof caps
// don't swing out with it. Keep the original meshes intact for the closed car.
const planes=[p=>-.09-p[0],p=>p[1]-.273,p=>1.392-p[1],p=>.012-p[2],
 p=>p[2]-HINGE_Z,p=>p[2]-HINGE_Z-.94*(p[1]-.898)]
function split(poly,plane){
 const yes=[],no=[]
 let a=poly.at(-1),da=plane(a)
 for(const b of poly){
    const db=plane(b)
    if((da>=0)!==(db>=0)){
       const t=da/(da-db),v=a.map((n,k)=>n+(b[k]-n)*t)
       yes.push(v);no.push(v)
    }
    ;(db>=0?yes:no).push(b)
    a=b;da=db
 }
 return [yes,no]
}
function fan(out,poly){
 if(poly.length<3)return
 const start=out.P.length/3
 for(const v of poly){
    out.P.push(v[0],v[1],v[2]);out.N.push(v[3],v[4],v[5]);out.C.push(v[6],v[7],v[8])
 }
 for(let i=1;i<poly.length-1;i++)out.I.push(start,start+i,start+i+1)
}
function partition(mesh,body,door,glass){
 const geo=mesh.geometry,{position:P,normal:N,color:C}=geo.attributes
 const points=Array.from({length:P.count},(_,i)=>[P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i),C.getX(i),C.getY(i),C.getZ(i)])
 const base=new Sculpt(0),panel=new Sculpt(0),idx=geo.index.array
 for(let i=0;i<idx.length;i+=3){
    const tri=[points[idx[i]],points[idx[i+1]],points[idx[i+2]]]
    if(planes.some(f=>tri.every(p=>f(p)<0))){fan(base,tri);continue}
    let inside=tri
    for(const f of planes){
       const [yes,no]=split(inside,f)
       fan(base,no);inside=yes
       if(inside.length<3)break
    }
    if(inside.length>=3)fan(panel,split(inside,p=>-.727+.25*Math.max(0,p[1]-.84)-p[0])[0])
 }
 if(!panel.I.length)return false
 base.finish(body,mesh.material)
 panel.finish(door,mesh.material.isMeshPhongMaterial?glass:mesh.material)
 mesh.visible=false
 return true
}

function interior(shell,door,mat){
 const a=new Sculpt(1),b=new Sculpt(1)
 a.box(-.403,.28,-.47,.81,.054,1.02,rubber)
  .box(-.403,.587,-.922,.759,.498,.082,ash,.016)
  .box(-.407,.771,-.824,.79,.133,.253,seat,.026)
  .box(-.081,.647,-.36,.062,.77,1.14,rubber,.02)
  .box(-.44,.391,-.231,.51,.129,.509,seat,.045)
  .box(-.44,.733,.005,.516,.626,.092,ash,.038,[.12,0,0])
  .box(-.44,1.115,.019,.304,.21,.122,seat,.042)
  .rod(-.43,.653,-.86,-.43,.807,-.63,.046,ash)
  .hoop(-.43,.802,-.644,.153,.017,rubber,[-.37,0,0])
  .box(-.43,.804,-.645,.263,.034,.035,edge,.01)
  .box(-.43,.806,-.634,.089,.072,.053,ash,.012)
  .box(-.441,.906,-.885,.238,.074,.024,0x455966,.008)
  .box(-.847,.281,-.473,.086,.04,.983,edge,.011)
  .rod(-.836,.287,.018,-.828,.9,.018,.027,rubber)
  .rod(-.836,.283,HINGE_Z,-.81,.893,HINGE_Z,.024,rubber)
 a.finish(shell,mat)
 b.box(-.827,.572,-.473,.069,.573,.954,ash,.015)
  .box(-.784,.626,-.407,.04,.263,.756,seat,.02)
  .box(-.747,.574,-.464,.106,.074,.479,rubber,.013)
  .box(-.732,.729,-.559,.038,.031,.139,edge,.008)
  .rod(-.842,.875,.007,-.663,1.39,.012,.022,rubber)
  .rod(-.663,1.39,.012,-.643,1.39,-.5,.025,rubber)
  .rod(-.643,1.39,-.5,-.818,.879,HINGE_Z,.023,rubber)
  .box(-.855,.45,.003,.061,.322,.029,ash,.009)
  .box(-.874,.59,.012,.018,.061,.018,0xf68143)
 b.finish(door,mat)
}

export function driverDoor(v){
 const shell=group(v.root,0,0,0,'driver-cabin')
 const hinge=group(shell,HINGE_X,0,HINGE_Z,'driver-hinge')
 const leaf=group(hinge,-HINGE_X,0,-HINGE_Z,'driver-panel')
 const glass=new T.MeshPhongMaterial({color:0x779fac,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide})
 const hidden=[]
 for(const m of v.root.children){
    if(!m.isMesh||!(m.material===v.mat||m.material.isMeshPhongMaterial)||!m.geometry.attributes.color)continue
    if(partition(m,shell,leaf,glass))hidden.push(m)
 }
 interior(shell,leaf,v.mat)
 return {hinge,leaf,set(t){hinge.rotation.y=-1.194*t},
    dispose(){
       for(const m of hidden)m.visible=true
       shell.traverse(m=>m.geometry?.dispose())
       glass.dispose();shell.removeFromParent()
    }}
}

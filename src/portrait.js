import * as T from 'three'
import {Sculpt} from './sculpt.js'
import {eyeColors,shade} from './style-book.js'

// The sculpted surface and its photo overlay use the same jaw profile. The
// outer edges are feathered, so hair, ears and the side profile stay in 3D.
export function faceRows(f){
 const j=1+.018*(f?.jaw||0)
 return [[-.012,.024*j,.032,-.059],[.003,.055*j,.067,-.046],[.028,.076*j,.087,-.032],[.059,.088*(.5+.5*j),.102,-.021],[.086,.093,.104,-.017],[.112,.094,.099,-.015],[.14,.093,.104,-.008],[.184,.087,.095],[.222,.057,.07],[.237,.026,.036]]
}
export function fitPhoto(head,f,photo){
 const columns=34,n=38,rows=faceRows(f),pos=[],uv=[],tris=[]
 for(let j=0;j<=n;j++){
    const v=j/n,y=-.009+.189*v
    const b=rows.findIndex(r=>r[0]>y),a=b-1
    const pct=(y-rows[a][0])/(rows[b][0]-rows[a][0])
    const lerp=i=>(rows[a][i]||0)*(1-pct)+(rows[b][i]||0)*pct
    for(let i=0;i<=columns;i++){
       const u=i/columns,t=(.5-u)*2.48,x=Math.sin(t)*lerp(1)
       const nose=Math.exp(-((x/.014)**2+((y-.08)/.032)**2))*(.019+.0008*f.nose)
       pos.push(x,y,lerp(3)-.0016-Math.cos(t)*lerp(2)-nose)
       uv.push(u,v)
       const p=j*(columns+1)+i
       if(j<n&&i<columns)tris.push(p,p+1,p+columns+2,p,p+columns+2,p+columns+1)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(tris);g.computeVertexNormals()
 const c=document.createElement('canvas');c.width=300;c.height=360
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const m=new T.MeshStandardMaterial({map,transparent:true,alphaTest:.016,roughness:.93,polygonOffset:true,polygonOffsetFactor:-1})
 const mesh=new T.Mesh(g,m);head.add(mesh);mesh.name='localPortrait'
 const img=new Image()
 img.onload=()=>{
    const ctx=c.getContext('2d')
    ctx.drawImage(img,0,0,300,360)
    ctx.globalCompositeOperation='destination-in'
    ctx.save();ctx.translate(150,184);ctx.scale(151,181)
    const edge=ctx.createRadialGradient(0,0,.64,0,0,1)
    edge.addColorStop(0,'rgba(0,0,0,1)');edge.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=edge;ctx.fillRect(-2,-2,4,4);ctx.restore()
    map.needsUpdate=true
    mesh.userData.ready=true
 }
 img.src=photo
}
export function details(head,b,eyes,f,skin,hair,photo){
 const x=.036+.00064*f.gap,w=1+f.eyes*.024
 if(!photo){
    b.orb(0,.089,-.12,.011,.025+.0005*f.nose,.013+.00042*f.nose,skin)
    b.orb(0,.078,-.131-.00074*f.nose,.013,.009,.01,skin)
 }
 for(const s of [-1,1]){
   b.orb(s*.092,.087,.002,.014,.03,.023,skin)
   b.orb(s*.103,.088,-.006,.005,.018,.011,shade(skin,.88))
   if(!photo){
     const rot=[.002,-s*.38,s*.075],cx=s*x,z=(x-.036)*.36
     b.orb(cx,.127+f.brow*.0004,-.107+z,.025,.0047,.0044,hair,[0,-s*.38,s*(.075+f.brow*.025)])
     eyes.orb(cx,0,.002+z,.018*w,.0097*w,.0054,0xf0ded1,rot)
     eyes.orb(cx,.0001,-.002+z,.0093*w,.0096*w,.0043,eyeColors[f.iris],rot)
     eyes.orb(cx,.0001,-.004+z,.0066*w,.0076*w,.0035,0x232227,rot)
     eyes.orb(cx-.002,.003,-.0079+z,.0023,.0023,.0013,0xf7f7f4)
     eyes.orb(cx,.007*w,.0007+z,.019*w,.0028,.004,0x382422,rot)
     const mouth=1+.02*f.mouth
     const lip=t=>[s*.025*mouth*t,.039+(.003+.00105*f.smile)*t*t,-.122+.0042*mouth*mouth*t*t]
     for(let j=0;j<4;j++)b.rod(...lip(j/4),...lip((j+1)/4),.0021-.00014*j,0x843d36)
     b.orb(s*.006*mouth,.035,-.12,.011*mouth,.0022,.0023,0xcf755e)
   }
 }
 if(photo)fitPhoto(head,f,photo)
 head.scale.set(1+.014*f.width,1+.012*f.length,1)
}
export function hairdo(b,f,hair){
 if(f.cut===2){
   b.loft([[.146,.096,.112,.001],[.186,.093,.112],[.22,.08,.085],[.241,.047,.054],[.25,.009,.015]],hair,{n:32,fold:.022})
   for(const s of [-1,1])b.orb(s*.091,.137,.018,.009,.035,.05,hair)
   b.orb(0,.125,.082,.088,.072,.043,hair)
 }else if(f.cut===3){
   for(const s of [-1,1]){
     b.orb(s*.085,.222,.059,.055,.052,.052,hair)
     b.orb(s*.077,.21,.056,.051,.02,.05,0xc18a3f,[.15,0,-s*.57])
     b.orb(s*.09,.09,-.021,.019,.115,.044,hair,[.25,0,0])
   }
 }else if(f.cut===4){
   for(let i=0;i<9;i++)b.orb(-.05+i*.009,.172+i*.006,-.097+i*.001,.027,.076-i*.003,.028,hair,[.3,.1,-.89],2)
   for(const s of [-1,1])b.orb(s*.089,.09,.039,.025,.124,.066,hair,[.17,0,-s*.07])
 }
}
export function headwear(head,f,mat,c){
 if(!(f.cap||f.glasses))return
 const a=new Sculpt(2),black=0x1d242d
 if(f.glasses){
    for(const s of [-1,1]){
       const x=.039*s
       a.hoop(x,.102,-.121,.031,.003,black,[0,-s*.18,0],32)
       a.rod(s*.07,.107,-.115,s*.096,.111,0,.0036,black)
       if(f.glasses===2)a.orb(x,.102,-.121,.032,.031,.0055,0x1a3646,[0,-s*.18,0])
    }
    a.rod(-.009,.104,-.131,.009,.104,-.131,.0035,black)
 }
 if(f.cap===1){
    a.loft([[.162,.118,.145],[.202,.121,.148],[.253,.101,.129],[.28,.063,.082],[.292,.016,.023]],c,{n:30})
    a.orb(0,.168,-.153,.115,.009,.082,c,[.13,0,0])
    a.box(0,.219,-.147,.052,.035,.009,0xffdc90,.004)
    a.orb(0,.293,0,.013,.01,.013,0xffcd76)
 }else if(f.cap===2){
    a.loft([[.154,.117,.143],[.183,.124,.153],[.241,.11,.142],[.286,.086,.103],[.312,.024,.042]],c,{fold:.044,n:36})
    a.loft([[.145,.12,.148],[.19,.129,.16]],shade(c),{fold:.038,n:38})
    a.orb(0,.313,.015,.035,.037,.035,0xffdc90)
 }else if(f.cap===3){
    for(const s of [-1,1]){
       a.rod(s*.108,.092,0,s*.108,.216,0,.013,black)
       a.rod(s*.108,.216,0,s*.064,.26,0,.014,black)
       a.orb(s*.114,.097,.001,.031,.056,.044,black)
       a.orb(s*.14,.097,.001,.011,.037,.033,c)
    }
    a.rod(-.064,.26,0,.064,.26,0,.014,black)
 }
 a.finish(head,mat)
}

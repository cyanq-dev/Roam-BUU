import {teachingWalk} from './by-murals.js'
import * as T from 'three'
import {HALF,PI,local,dist,lerp} from './math.js'
import {mass,obstacle} from './surface.js'
import {perimeter,relative} from './outlines.js'

const metal=0xb6b4ad,white=0xf3f3ec,slate=0x585858,cool=0x687277,blue=0x719097

// The OSM quadrilateral is skewed. Join the exact ends of each wall to
// the gable, including the longer north edge of the metal roof.
function roof(g,b,h){
 const [a,e,w,c]=b.ring
 const mid=(v,u)=>({x:(v.x+u.x)*.5,z:(v.z+u.z)*.5})
 const m=mid(w,c),n=mid(a,e),H=b.height
 const pts=[a,e,w,c,m,n]
 const xyz=pts.flatMap((q,i)=>[q.x,i<4?h:H,q.z])
 const geo=g.own(new T.BufferGeometry())
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setIndex([2,4,5,2,5,1,0,5,4,0,4,3,1,5,0,2,3,4])
 const plain=geo.toNonIndexed()
 g.own(plain);plain.computeVertexNormals()
 const mat=g.own(new T.MeshLambertMaterial({color:0xd5d9da,side:T.DoubleSide}))
 g.simple(plain,mat,0,0,0)
 for(const [u,v] of [[w,e],[c,a]]){
    const point=(a,b,t)=>({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)})
    g.beam(u.x,h,u.z,v.x,h,v.z,.071,metal)
    for(let j=0;j<=93;j++){
       const x=point(u,v,j/93),y=point(m,n,j/93)
       g.beam(x.x,h+.019,x.z,y.x,H+.021,y.z,.017,0xf4f5ef,'trim')
    }
 }
 g.beam(m.x,H,m.z,n.x,H,n.z,.112,0xc0c7ca,'trim')
}
export function northShed(g,b){
 const h=4.538
 mass(g,b.ring,0,h,0xf2f1ed,0xd7d6ce)
 obstacle(g,b.ring,b.height)
 roof(g,b,h)
 for(const e of perimeter(b.ring)){
   const L=e.len
   g.at(e.x,e.z,e.angle,()=>{
      g.box(0,.319,.036,L,.502,.078,0x939394,'wall')
      if(e.i!==b.front)return
      g.box(0,h-.023,.099,L+.182,.178,.23,metal)
   })
 }
 teachingWalk(g,b)
}

// The west gallery faces the basketball courts. It has its own projecting
// floor plate above the notice board. The ground is open beneath the bay.
function gallery(g,e){
 const s=-5.32942-5.01868*.5+e.len*.5
 const span=5.019,begin=3.381,end=17.953
 g.at(s,0,0,()=>{
    g.box(0,begin-.084,.599,span,.195,1.234,0xaaa7a2)
    g.box(0,end+.021,.611,span,.117,1.32,metal)
    g.block(0,.713,span,1.533,end,'canopy',0,begin-.199)
    for(let side of [-1,1]){
       g.at(side*span*.5,.587,side*HALF,()=>{
          g.box(0,(begin+end)/2,0,1.174,end-begin,.051,slate)
          for(let j=1;j<6;j++){
             const y=2.097+j*2.987
             g.box(0,y,.031,1.137,1.879,.034,0x6a7d81,'glass')
             g.box(0,y+.382,.066,1.148,.06,.039,white)
             g.box(0,y-1.398,.059,1.172,.967,.041,metal)
             for(let b=-3;b<=3;b++)g.box(b*.157,y-1.388,.101,.049,.97,.063,0x929698)
          }
       })
    }
    // Curve the vertical mullion frame without bending the panes.
    const pt=x=>({x,z:1.145+.387*(1-(x*2/span)**2)})
    for(let j=0;j<7;j++){
       const a=pt(span*(j/7-.5)),b=pt(span*((j+1)/7-.5))
       const w=dist(a,b)
       g.at((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(a.z-b.z,b.x-a.x),()=>{
         g.box(0,(begin+end)/2,0,w,end-begin,.061,cool)
         g.box(w*.5,10.669,.081,.064,14.604,.084,white)
         if(j===0)g.box(-w*.5,10.669,.081,.069,14.604,.084,white)
         for(let k=1;k<6;k++){
            const y=2.097+k*2.987
            g.box(0,y,.057,w-.036,1.884,.047,0x667681,'glass')
            g.box(0,y+.481,.091,w,.054,.053,white)
            for(const m of [-.949,.964])g.box(0,y+m,.087,w+.022,.097,.084,0xc7c6c1,'trim')
            g.box(0,y-1.478,.058,w,1.002,.109,0xa5a49f)
            for(let l=-2;l<=2;l++)g.box(l*w/5,y-1.473,.121,.041,.911,.021,0x737578)
         }
       })
    }
    // The exposed lower face has a roofed campus notice case.
    g.box(1.138,1.982,.09,4.126,1.756,.164,0x7a5935)
    for(let i=-1;i<2;i++){
       const x=1.138+i*1.317
       g.box(x,1.996,.188,1.263,1.629,.065,0x3a6878)
       g.box(x,1.946,.235,1.096,1.316,.026,0xd6d7cc)
       for(let p=0;p<11;p++)g.box(x,2.407-p*.093,.264,.801-.106*(p%3),.027,.018,0x919893)
    }
    g.slopeBox(1.124,2.991,.401,4.636,.095,.804,-.198,slate,'trim')
 })
}

export function northDorm(g,b,{pane,cooling}){
 const h=18.95,d=2.987,W=1.451,H=1.477
 mass(g,b.ring,0,h,0xe9e6df,0xb7b5ae)
 obstacle(g,b.ring,h)
 const [n,e,s,w]=perimeter(b.ring)
 for(const a of [w,e,s,n]){
   g.at(a.x,a.z,a.angle,()=>{
      const L=a.len
      for(let j=0;j<6;j++)g.box(0,3.201+d*j,.018,L+.003,.031,.019,0x787a75,'solid',0,false)
      if(a===w||a===e){
         if(a===w)gallery(g,w)
         const pts=[[0,.1],[1.39,.521],[2.47,.431],[4.718,1.044],[5.682,1.404],[7.421,1.584],[10.517,1.622],[11.45,2.008],[14.76,2.029]]
         const sign=a===w?1:-1
         for(let i=1;i<pts.length;i++){
            const [x0,y0]=pts[i-1],[x1,y1]=pts[i]
            const step=x1-x0
            g.box(sign*((x1+x0-L)*.5),h+y0*.5-.016,-.138,step+.02,Math.max(y0,.144)+.039,.268,0xe0ded9)
            const u=sign*(x0-L*.5),v=sign*(x1-L*.5)
            g.beam(u,h+y0,-.104,v,h+y1,-.104,.066,metal,'trim')
         }
         return
      }
      for(let j=0;j<6;j++){
         const y=2.09747+j*d
         for(let i=0;i<13;i++){
            const x=1.8473+i*3.25328-L*.5
            if(a===s&&!j&&i===1)continue
            g.box(x,y,.031,W+.262,H+.182,.066,0xd6d3cb)
            g.box(x,y,.078,W+.075,H+.015,.061,0x5c5c56)
            g.box(x,y,.122,W-.066,H-.078,.053,0x687579,'glass')
            g.box(x,y+.321,.173,W,.073,.068,white)
            g.box(x-.44,y-.212,.173,.061,.961,.061,white)
            for(let sign of [-1,1])g.box(x+sign*(W/2-.017),y,.146,.061,H,.047,white)
            g.box(x,y-H*.5,.147,W+.176,.072,.225,white)
            if(i>0&&(j!==0||i>1)&&a===s)cooling(g,x+(i%2===1?-1.041:1.041),y-.033,.346)
            if(j===1&&a===s&&i%2===1)g.pole(x-1.621,11.23,.252,.03,14.178,0x8a8a86)
         }
      }
      if(a!==s)return
      const x=5.1827-.5*L
      for(const u of [-1,1]){
         g.box(u*(L*.5-3.759),19.435,-.095,7.543,.997,.206,0xe7e5df)
         g.box(u*(L*.5-2.14),20.267,-.089,4.31,1.365,.199,0xe7e5df)
      }
      g.box(0,19.571,-.116,11.171,1.246,.241,0xe7e5df)
      g.box(x,1.812,.086,2.588,2.485,.212,slate)
      for(let k=-3;k<=3;k++)g.box(x+k*.337,1.811,.238,.329,2.327,.056,0x696663,'wall',k%2*.102)
      g.box(x,3.331,.673,3.047,.143,1.351,steelGrey)
      for(let i=-2;i<=2;i++)g.box(x+i*.695,3.201,.691,.078,.124,1.429,0xa6aba7,'trim')
      for(const i of [-1,1])g.beam(x+i*1.294,3.079,.036,x+i*1.294,3.183,1.321,.051,slate)
      g.box(x-1.527,2.369,.116,.591,.437,.072,0xa47c42)
      g.sign('学生公寓',x-1.528,2.377,.165,.518,.125,{color:'#372416',font:'kai'})
      for(let j=0;j<4;j++){
         const h=.58-j*.145,d=.682+j*.31
         g.box(x,h*.5+.031,d*.5,2.677,h,d,steelGrey,'stone')
         g.box(x,h+.032,d-.068,2.713,.03,.138,metal)
      }
   })
 }
}
const steelGrey=0x979996

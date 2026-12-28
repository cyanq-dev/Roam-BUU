import * as T from 'three'
import {planeGeo} from './geometry.js'
import {mass,obstacle} from './surface.js'
import {perimeter} from './outlines.js'
import {HALF} from './math.js'

const white=0xe4dfd8,wall=0xc1bbb5,chrome=0xabaeb2,steel=0x777b7e
function door(g,x,z,level,w,h){
   for(let i of [-1,1]){
     const u=x+i*w*.25
     g.box(u,level+h*.5,z,w*.5,h,.087,chrome,'trim')
     g.box(u,level+h*.5,z+.052,w*.5-.117,h-.218,.023,0x45454d,'clearGlass',0,false)
     g.box(u,level+h*.526,z+.078,w*.5-.081,.093,.036,0x155586)
     g.pole(x+i*.105,level+1.117,z+.192,.019,.636,chrome,'trim')
     for(const k of [-1,1])g.box(x+i*.105,level+1.117+k*.287,z+.131,.029,.039,.141,chrome)
   }
}
function fan(g){
 const width=2.23,height=2.35,Y=3.046
 g.box(5.932,Y,.782,width,height,1.38,0x666768,'stone')
 for(let i=-1;i<=1;i++)for(const j of [-1,1]){
    const x=5.932+i*.746,y=Y+j*.589
    g.box(x,y,1.491,.74,1.156,.242,0x373a3b,'solid')
    for(let k=-6;k<=6;k++)g.box(x+k*.058,y,1.626,.022,1.166,.034,chrome,'solid',0,false)
    for(let k=-9;k<=9;k++)g.box(x,y+k*.061,1.625,.744,.018,.034,chrome,'solid',0,false)
 }
 for(let z=.15;z<1.63;z+=.069)g.box(4.797,Y,z,.025,height,.025,chrome,'solid',0,false)
 g.box(5.931,1.727,.842,width+.097,.217,1.66,0x252324)
 for(let i=-5;i<=5;i++)g.beam(5.943+i*.202,1.643,1.698,5.846+i*.202,1.815,1.698,.039,0xeab440,'solid',false,false)
 g.pole(5.946,.881,.336,.078,1.794,steel)
 g.block(5.939,.829,2.307,1.707,Y+height*.5,'cabinet',0,1.621)
}
function stair(g,t){
  const width=t.d,start=7.065,d=t.first,h=t.h,a=t.split
  const parts=[[0,d,0,a*h,12],[d,t.second,a*h,a*h,1],
    [t.second,t.second+t.final,a*h,h,6],[t.second+t.final,t.span,h,h,1]]
  // 12 lower risers, an intermediate rest, a shorter second flight and
  // the guard visible in the southwestern view.
  for(const [left,right,y0,y1,n] of parts){
    const len=right-left,mid=start+(left+right)*.5,z=width+.056
    for(let i=0;i<n;i++){
       const x=start+left+(i+.5)*len/n,y=.029+y0+(i+1)*(y1-y0)/n
       g.box(x,y*.5,width*.5,len/n+.002,y,width,0xa79f97,'stone')
       g.box(x-.5*len/n+.021,y-.019,width*.5,.048,.036,width,0xd5cabe,'stone')
       g.block(x,z,len/n+.004,.142,y+.948,'stair-side')
    }
    const y=(y0+y1)*.5
    g.at(mid,z,HALF,()=>{
       g.slopeBox(0,y+.171,0,.147,.985,len+.036,y1-y0,0xc8beba)
       g.slopeBox(0,y+.674,0,.177,.071,len+.034,y1-y0,0xd3ceca)
       for(let i=0;i<n;i+=4)g.box(0,y0+.169+i*(y1-y0)/n,(i/n-.5)*len,.152,1.035,.018,0x928983,'solid',0,false)
    })
    g.beam(start+left,y0+.934,z,start+right,y1+.934,z,.031,chrome,'trim')
    const count=Math.ceil(len/1.04)
    for(let k=0;k<=count;k++)g.pole(start+left+len*k/count,y0+.804+(y1-y0)*k/count,z,.019,.262,chrome,'trim')
  }
  g.block(start,.5*width,.035,width,2.04,'noDrive')
  g.block(start+t.span,width*.5,.137,width,4.41,'wall')
  g.box(start+t.span,1.819,width*.5,.161,3.642,width,wall,'stone')
  // Glassed entrance at the landing. Use its photographed direction, and
  // leave the indoor floor number unspecified.
  const u=start+t.span-1.406
  g.box(u,h+1.28,.274,2.93,2.56,.594,steel,'trim')
  g.box(u,h+1.349,.594,2.811,2.385,.113,0x526169,'clearGlass')
  door(g,u,.722,h,2.102,2.111)
  g.box(u,h+2.612,1.37,3.176,.282,2.78,steel,'trim')
  g.box(u,h+2.79,1.37,3.262,.088,2.88,white)
  g.box(u+1.443,h+1.22,1.236,.102,2.43,2.497,0x616e76,'clearGlass')
  for(const z of [.599,1.546,2.409])g.box(u+1.471,h+1.22,z,.128,2.418,.068,chrome,'trim')
  g.block(u,.422,2.917,.758,h+2.69,'entrance')
  g.doors.push({...g.point(u,1.594),name:'南院食堂',caption:'南院食堂 · 外楼梯入口',
     kind:'canteen',floor:h+.061,route:'upper',yaw:-g.origin.angle,angle:g.origin.angle})
}

function sideBay(g){
  // Corner outline and y-intervals by tools/meal-solve.py.
  const w=6.99
  g.box(w/2,8.546,-3.39,w,17.092,6.814,wall,'wall')
  g.box(3.02,17.437,.022,6.104,.312,.184,0xc1bdb8,'stone')
  g.box(3.49,17.338,-.051,6.99,.508,.178,wall)
  for(const x of [.092,6.894])g.box(x,17.338,-3.373,.17,.508,6.749,wall)
  g.box(3.49,17.338,-6.63,6.99,.508,.178,wall)
  g.box(3.006,17.227,.106,6.04,.058,.054,0x514f50)
  // The red hip is seen from above. Recess it behind the parapet,
  // leaving the upper silhouette at the level solved in elevation.
  const face=g.own(new T.BufferGeometry())
  face.setAttribute('position',new T.Float32BufferAttribute([-3.24,0,3.24,3.24,0,3.24,0,.471,0],3))
  face.computeVertexNormals()
  for(let j=0;j<4;j++)g.shape(face,3.49,17.101,-3.36,1,1,1,0xbb5140,'solid',j*HALF)
  for(const [lo,hi] of [[3.99,6.94],[7.54,9.45],[10.09,13.898],[14.7,17.44]]){
    const y=(lo+hi)*.5,span=hi-lo
    g.box(6.434,y,.056,.586,span+.078,.051,white)
    g.box(6.434,y,.09,.541,span,.035,0x46484b)
    const n=Math.ceil(span/.068)
    for(let i=0;i<n;i++)g.box(6.434,lo+(i+.5)*span/n,.117,.532,.024,.064,0x73706c,'solid',0,false)
  }
  g.card(planeGeo,3.038,15.3,.038,1.162,1.162,steel,'trim',0,0,Math.PI*.25)
  g.card(planeGeo,3.038,15.3,.048,1.044,1.044,0x86969e,'clearGlass',0,0,Math.PI*.25)
  for(const s of [-1,1]){
    g.beam(3.038,16.132,.086,3.038+s*.832,15.3,.086,.071,0x595655)
    g.box(3.038+s*.365,15.28,.118,.039,.789,.064,chrome)
  }
  g.box(3.038,15.515,.114,1.01,.045,.064,chrome)
}

function lowEntrance(g,b){
  const x=2.709
  g.box(x,1.394,.094,4.096,2.83,.205,0x2a3035,'clearGlass')
  g.box(x,1.417,1.456,4.12,2.83,.076,0x38424d,'clearGlass')
  for(const dx of [-2.031,-.875,.852,2.034]){
    g.box(x+dx,1.42,1.526,.086,2.852,.109,chrome,'trim')
  }
  for(const dx of [-2.013,2.016]){
    g.box(x+dx,1.412,.783,.079,2.82,1.474,0x596975,'clearGlass')
    g.box(x+dx,1.15,.783,.113,.093,1.484,0x155586)
  }
  g.box(x,1.15,1.571,4.028,.105,.037,0x135694)
  g.box(x,2.192,1.56,4.061,.087,.092,chrome,'trim')
  door(g,x,1.636,.053,1.723,2.127)
  g.box(x,3.047,.816,4.291,.508,1.735,0x5a5657,'trim')
  g.box(x,3.319,.816,4.33,.047,1.773,0x48454a)
  g.box(x,3.046,1.709,.53,.332,.063,0xe0dfd8)
  g.box(x,2.906,1.751,.53,.069,.028,0x145582)
  g.sign('南院食堂',x,3.072,1.753,.463,.123,{color:'#27282d',h:96,padding:0,spacing:.12})
  for(const dx of [-1.52,-.22,1.348])g.pole(x+dx,2.774,1.17,.049,.052,0xffe8c2,'light')
  g.light(x,2.564,1.424,13,4.8,0xffebd1)
  g.block(x,.787,4.142,1.667,3.36,'entrance')
  g.doors.push({...g.point(2.85,2.62),yaw:-g.origin.angle,angle:g.origin.angle,kind:'canteen',name:b.name,caption:'南院食堂 · 西南门',floor:.061})
  g.mark(x,1.27,6.5,5)
}

export function southCanteen(g,b){
  mass(g,b.ring,0,b.eave,wall,0x92928c)
  obstacle(g,b.ring,b.eave)
  const faces=perimeter(b.ring),e=faces[b.front]
  // Evidence for individual windows ends partway through the third bay.
  // Keep the spandrel lines on the remaining length of the south wall.
  g.at(e.b.x,e.b.z,e.angle,()=>{
     g.tile(7.911,1.482,16.34,2.964,0xb4b1ac,'pave',.0465)
     g.tile(7.911,2.971,16.34,.135,0xaaa49d,'stone',.049)
     g.tile(7.911,6.611,16.34,7.245,0xb4b3b6,'road',.038)
     sideBay(g)
     for(const y of [5.61,7.11,9.7,11.67,14.02]){
        g.box(e.len*.5,y,.054,e.len,.127,.117,0xe4dfd5)
        g.box(.049,y,-3.29,.154,.127,6.71,0xe4dfd5)
     }
     const xs=[7.044,12.517,18.312,20.851]
     for(const [lo,hi] of [[4.023,5.515],[7.207,9.611],[11.689,13.941]]){
       for(let i=0;i<xs.length-1;i++){
         const u=(xs[i]+xs[i+1])/2,width=xs[i+1]-xs[i]-.301,h=hi-lo,cy=(hi+lo)*.5
         if(i===2&&hi<9)continue
         g.box(u,cy,.056,width+.068,h+.132,.125,0x5c595b)
         g.box(u,cy,.132,width,h,.049,0x677078,'glass',0,false)
         for(const k of i===2?[.19,.71]:[.101,.428,.539,.629,.918]){
           g.box(u+(k-.5)*width,cy,.181,.063,h+.082,.078,0x848284,'trim',0,false)
         }
         g.box(u,cy+.26,.169,width,.053,.059,0x868485,'trim',0,false)
         g.box(u,lo-.065,.096,width+.333,.122,.219,white)
         g.box(u,hi+.087,.068,width+.327,.134,.211,white)
       }
     }
     g.box(10.894,3.651,.064,2.159,3.759,.163,0x474548,'clearGlass')
     for(const y of [2.267,2.513,2.841])g.box(10.95,y,.41,2.178,.047,.078,chrome,'trim')
     for(let i=0;i<6;i++)g.pole(10.018+i*.383,2.332,.41,.027,1.064,chrome,'trim')
     g.box(9.531,3.594,.149,.103,.204,.289,0x343539)
     lowEntrance(g,b)
     fan(g)
     stair(g,b.stairs)
  })
  for(const s of faces){
    g.at(s.x,s.z,s.angle,()=>g.box(0,15.923,0,s.len+.018,.153,.179,white))
  }
}


// 红领巾桥. See the seven camera registrations in tools/commerce-solve.py.
// Front-facing units run WEST, from the tower at the north-east corner.
// In the school diagram the classroom front and the globe are illustrated
// facing the river. The second front, courts, gate and tower actually pin
// down the entrance to the north. Their sight lines should remain open.
import {shrub as plantedShrub} from './shrub.js'
import * as T from 'three'
import {PI,HALF,local} from './math.js'
import {mass,obstacle} from './surface.js'
import {perimeter} from './outlines.js'
import {cooling,rooftop} from './facades.js'
import {flight} from './steps.js'
import {commerceLibrary} from './commerce-library.js'

const white=0xe2e3de,face=0xd9d6cd,tile=0xdcd9d4,edge=0xb8b8b5,glass=0x8cb3c6,iron=0x949d9f
function collegeWord(g,x,y,z,h,w){
 const blue='#194477'
 const t=h*.126
 for(const s of [-1,1]){
   const cx=x+t*.165*s,cy=y+h*.5-t*.596-.171*s
   for(let i=0;i<10;i++){
     const a=i*.34
     const q=t*.185
     g.beam(cx+q*Math.sin(a),cy+q*Math.cos(a),z+.166,cx+q*Math.sin(a+.34),cy+q*Math.cos(a+.34),z+.166,t*.064,s<0?0x255d8f:0xcd6140,'trim')
   }
 }
 g.sign('BUSINESS',x,y+h*.123,z+.018,w,h*.442,{color:blue,font:'latin',h:124,vertical:true,shadow:true,weight:900})
 g.sign('COLLEGE',x,y-h*.306,z+.018,w,h*.372,{color:blue,font:'latin',h:124,vertical:true,shadow:true,weight:900})
}
// Both elevations have eight continuous ribbons of glass above the
// ground floor. The rear has a shallower, more regular return.
function commerceHall(g,b,{pane,curtain}){
 const e=perimeter(b.ring)[b.front],h=b.eave,H=b.height,w=e.len,d=b.d
 mass(g,b.ring,0,h,face,0xabafaf)
 obstacle(g,b.ring,h)
 g.at(e.b.x,e.b.z,e.angle,()=>{
   // NE stair tower and the lettering seen on three distinct planes.
   const t=6.205
   g.box(t*.5,H*.5,-d/2+.3,t,H,d+.61,tile,'wall')
   g.block(t*.5,-d/2+.3,t,d+.61,H,'building')
   g.box(t*.5,2.332,.62,t,4.664,.122,0x777678,'stone')
   collegeWord(g,3.13,26.08,.691,25.23,2.68)
   g.at(0,-d,PI,()=>collegeWord(g,-1.795,25.1,.036,27.6,1.414))
   g.at(0,-d,-HALF,()=>{
      g.box(d*.5,H*.5,.064,d+1.19,H,.15,tile,'wall')
      for(let i=0;i<7;i++)pane(g,7.2,13.948+3.63*i,.144,1.825,1.85,glass,iron,2)
      // Narrow glass at the internal stair shaft.
      for(let i=0;i<6;i++)pane(g,16.68,16.519+i*3.671,.147,1.347,3.54,glass,iron,2)
   })
   for(const front of [true,false]){
     g.at(front?0:w,front?0:-d,front?0:PI,()=>{
       const lo=front?t:1.457,hi=front?w-1.118:w-3.03
       g.box(w/2,2.441,.066,w,4.875,.154,0x8f8d88,'stone')
       const core=hi-lo
       g.box((lo+hi)/2,h*.5,.079,core,h-.034,.167,face,'wall')
       for(let j=0;j<8;j++){
          const y=6.915+j*3.74
          for(let i=0;i<5;i++){
             const x=front?10.117+i*8.034:lo+core*(i+.5)/5
             const span=front?[7.18,6.61,6.956,6.874,6.317][i]:core/5-1.212
             pane(g,x,y,.218,span,2.05,glass,0xb4b4aa,8)
             for(let k=0;k<2;k++){
                if(front&&i===0&&!k)continue
                if(front&&i===4&&k&&j>4)continue
                if(j===1&&k===1&&i===2)continue
                const side=k?1:-1
                const u=x+side*(span*.478)
                cooling(g,u,y-1.125,.684)
                if(!((i*2+j+k)%5))cooling(g,u,y-1.705,.684)
             }
          }
          g.box((lo+hi)*.5,y+1.159,.411,core+.682,.131,.492,0xbcb6aa,'stone')
          g.box((lo+hi)*.5,y+1.092,.263,core+.43,.071,.23,0x686866,'solid',0,false)
       }
       g.box((lo+hi)/2,h-.087,.263,core,.18,.604,edge)
       g.at(front?30.33:19.5,.153,0,()=>rooftop(g,'北京联合大学 商务学院',41.3,h,0,'Business College of Beijing Union University'))
       const lowStart=front?14.92:1.27,lowEnd=front?w-.75:w-3.45,div=front?7:9
       const cell=(lowEnd-lowStart)/div
       for(let i=0;i<div;i++){
          pane(g,lowStart+(i+.5)*cell,2.434,.197,cell-1.156,2.332,0x738a8d,0x858a87,4)
       }
     })
   }
   // Main door. 2024-03 and 2026 delegation photos show four risers,
   // suspended canopy, dark stone jambs and paired doors with stripes.
   const x=10.025
   g.box(x,2.377,.475,9.375,4.718,.788,0x373d43,'stone')
   g.block(x,.41,9.342,.858,4.718,'vestibule')
   curtain(g,x,1.925,.916,7.303,2.562,1.192,2.57,.083,0xb1ac9b,0x495c60)
   for(let i=-3;i<3;i++){
      const u=x+(i+.5)*1.219
      g.box(u,1.836,1.02,.35,.498,.042,0x303c4d)
      g.box(u,1.89,1.05,.25,.059,.021,0xf4d6aa)
      g.pole(u+(i%2===0?.48:-.48),1.813,1.108,.032,.689,0xded2c8,'trim')
      g.box(u,.765,1.05,1.17,.147,.061,0x94908c,'trim')
   }
   for(const s of [-1,1]){
     g.box(x+s*4.067,1.94,.95,.782,2.88,.132,0x2f3539,'stone')
     for(let j=0;j<3;j++)g.box(x+s*4.189,1.832+j*.394,1.042,.537,.319,.091,0xc9b994,'trim')
     for(let j=0;j<3;j++)g.box(x-3.3+j*3.296,4.179,1.05+s*.57,.167,.039,.18,0xffe6b8,'light')
   }
   g.box(x,3.697,1.029,7.88,1.001,.254,0x1a2429)
   g.sign('北京联合大学商务学院',x,3.695,1.164,6.6,.751,{bg:'#24191a',font:'ui',color:'#ffbb50',spacing:.192})
   g.box(8.952,4.858,1.613,12.08,1,3.35,0xbbbdb6,'wall')
   g.box(8.952,4.399,1.628,12.33,.184,3.49,0xa6a89f,'trim')
   g.box(8.952,5.39,1.617,12.251,.121,3.476,0x9c9f9d)
   g.sign('商务学院',8.95,4.934,3.297,5.43,.72,{color:'gold',font:'kai',spacing:.625,shadow:true})
   g.block(8.952,1.613,12.233,3.335,5.4,'canopy',0,4.34)
   g.light(x,3.87,2.25,45,7)
   g.mark(x,2,17.4,8.5)
 })
 flight(g,b,{rail:false,color:0x555758,edge:0x383b40,caption:'教学楼 · 305 教室'})
 const door=g.doors.at(-1)
 door.roomNumber='305'
}
function annex(g,b,{pane}){
 const h=b.height
 mass(g,b.ring,0,h,face)
 obstacle(g,b.ring,h)
 for(const e of perimeter(b.ring)){
   if(Math.cos(e.angle-b.angle)<.01&&Math.sin(e.angle-b.angle)>.8)continue
   g.at(e.x,e.z,e.angle,()=>{
      const n=Math.abs(Math.cos(e.angle-b.angle))>.8?3:1
      g.box(0,2.166,.046,e.len,4.33,.096,0x97918c,'stone')
      for(let j=0;j<3;j++)for(let i=0;i<n;i++){
         const x=(i+.5-n/2)*(n===1?1:e.len/3.54)
         pane(g,x,2.49+3.966*j,.109,1.762,1.789,0x8da5a7,0xbec0be,2)
         if(j)cooling(g,x-.128,1.35+3.966*j,.521)
      }
   })
 }
}
function dorm(g,b,{pane,curtain}){
 const h=b.height
 mass(g,b.ring,0,h,0xe0dcd8)
 obstacle(g,b.ring,h)
 for(const e of perimeter(b.ring)){
    g.at(e.x,e.z,e.angle,()=>{
       const south=b.front===e.i,side=e.len<31
       const n=side?2:14,rise=(h-.693)/b.floors
       g.box(0,1.956,.037,e.len,3.903,.123,0xbcb7ae,'stone')
       const dx=(e.len-(side?7.16:3.41))/n
       for(let i=0;i<n;i++){
         const x=(i+.5-n*.5)*dx
         if(i&&i%3===1)g.box(x-dx*.5,h/2,.13,.231,h,.278,0xcdc4b5,'stone')
         for(let j=0;j<b.floors;j++){
            if(!j&&south&&(i===6||i===7))continue
            const y=(j+.54)*rise+.297
            pane(g,x,y,.151,1.825,1.984,0x96aeb7,0xc5c5bb,2)
            if(j&&!side){
              cooling(g,x+.187,y-1.336,.631)
              g.box(x,y-1.736,.479,1.887,.121,.758,0xb6b0a7,'stone')
            }
         }
       }
       g.box(0,h-.359,.16,e.len,.455,.553,0xc5bfb4)
       if(!south)return
       g.box(0,h-.034,.28,e.len-3.62,.421,.572,0xddd4bf)
       curtain(g,0,1.742,1.446,6.02,3.442,1.48,1.75,.142,0xd1652e,0x878f92)
       for(let s of [-1,1])g.at(s*2.945,.761,s*HALF,()=>curtain(g,0,1.742,0,1.478,3.45,.75,1.75,.142,0xc55b2b,glass))
       g.box(0,3.547,.82,6.14,.198,1.74,0xc45927)
       g.block(0,.9,6.1,1.5,3.55,'vestibule')
    })
 }
}

// 2021 snow photograph and 2022 mission-wall photograph. The upper screen
// has 121 folds. The fourth opening has the glazed doors at ground level.
function northWest(g,b,{pane,curtain}){
 const h=b.height
 mass(g,b.ring,0,h,tile,0xa1a6a4)
 obstacle(g,b.ring,h)
 for(const e of perimeter(b.ring)){
   if(b.front!==e.i){
     if(e.len>27)g.at(e.x,e.z,e.angle,()=>{
       const n=Math.round(e.len/4.42)
       for(let i=0;i<n;i++)for(let j=0;j<2;j++)
          pane(g,e.len*((i+.5)/n-.5),2.01+j*3.9,.038,3.11,1.898,glass,0xb4b6b4,3)
     })
     continue
   }
   g.at(e.x,e.z,e.angle,()=>{
     const w=e.len,ht=3.51
     g.box(0,(h+ht)*.5,.245,w,h-ht,.555,0x777c7e,'wall')
     for(let j=0;j<=121;j++){
       const x=w*(j/121-.5)
       g.box(x,(h+ht)*.5,.554,.104,h-ht,.234,0xb2b5b5,'trim',-.184)
       g.box(x,ht-.19,.464,.083,.389,.298,0xd0d1c8,'trim')
     }
     for(const [text,y] of [['践行社会责任  推动应用创新',7.732],['培养商界骨干  服务区域发展',6.737]]){
        g.sign(text,.14,y,.713,16.32,.916,{color:'#163c79',padding:.026,h:173,spacing:.327,shadow:true})
     }
     const copy=['To supply future talent for business administration and to advance applied',
                 'innovation and research in fulfilling our social responsibilities in regional',
                 'social and economic development.']
     for(const [j,line] of copy.entries()){
       const size=j===2?7.38:16.19
       g.sign(line,-8.01+size/2,5.531-j*.529,.704,size,.442,{font:'latin',padding:.01,weight:600,spacing:.021,color:'#18375d',shadow:true})
     }
     const limits=[.015,.234,.507,.772,.954]
     for(const f of limits){
       const x=w*(f-.5)
       g.box(x,1.756,.178,.398,3.52,.51,0xe8dbbc,'wall')
       g.box(x,2.418,.192,.478,.125,.542,0xf3ebcf)
     }
     g.box(0,3.397,.241,w,.269,.55,0xe8dbbf)
     for(let j=0;j<4;j++){
       const a=w*(limits[j]-.5)+.154,sz=w*(limits[j+1]-limits[j])-.309
       const x=a+sz/2
       curtain(g,x,1.679,.088,sz,3.319,sz/3,2.97,.094,0x878c81,0x717b71)
       // The curved reveals are built out of narrow ribs on this face only.
       for(let i=0;i<38;i++){
          const u=(i+.5)/38
          const lo=2.477+.602*4*u*(1-u)
          g.box(a+u*sz,lo+(3.306-lo)*.5,.295,sz/38+.011,3.306-lo,.308,0xe5d9bd,'wall')
       }
       if(j===3){
         curtain(g,x,1.13,.193,1.9,2.26,.927,1.17,.1,0xe7e7db,0x6f787f)
         for(let s of [-1,1])g.box(x+s*.084,1.17,.363,.037,.377,.071,0xccc6b5,'trim')
         g.doors.push({...g.point(x,1.261),floor:.061,kind:'canteen',name:b.name,caption:'食堂 · 就餐体验',yaw:-e.angle,angle:e.angle})
       }else{
         g.box(x,.695,.626,sz,.104,.168,0xeee9d9,'stone')
         for(let j=0;j<sz/.291;j++)g.pole(a+.137+j*.291,.361,.628,.069,.582,0xe4dfce,'solid',.049,false)
         g.block(x,.511,sz,.53,.763,'railing')
       }
     }
   })
 }
 flight(g,b,{kind:null,rail:true,cheeks:true})
 const t=b.stairs
 g.at(t.x,t.z,t.angle,()=>{
   g.box(0,3.92,-.168,t.half*2+1.06,7.82,.214,0xc4c7c3,'stone')
   curtain(g,0,5.076,.039,t.half*1.65,2.511,1,1.25,.112,edge,glass)
   g.block(0,-.137,t.half*2+.38,.326,8.12,'building')
 })
}

export function commerceBuilding(g,b,helpers){
 const fn={w764438348:northWest,w764438347:dorm,w764438346:commerceHall,w764438345:commerceLibrary}
 const run=b.wingOf==='04'?annex:fn[b.sourceKey]
 if(!run)return false
 run(g,b,helpers)
 return true
}

// The inner face is the one photographed from the flagpole on 2024-03-09.
export function northGate(g,a){
 const w=a.w
 g.at(0,0,PI,()=>{
    const granite=0xb3533c
    g.box(0,5.518,0,w+2.26,2.275,1.64,granite,'stone')
    g.box(-w*.5-2.444,3.148,0,4.894,6.296,2.367,granite,'stone')
    g.box(w*.5+.545,2.213,0,1.14,4.422,1.61,0x915950,'stone')
    g.box(-w*.5-2.444,6.493,-.393,4.894,.421,1.56,granite,'stone')
    g.box(-w*.5-2.444,3.08,1.244,4.9,.105,.424,0x9f5948)
    g.block(-w*.5-2.444,0,4.89,2.41,6.69,'gate')
    g.block(w*.5+.545,0,1.14,1.67,6.69,'gate')
    g.block(0,0,w+.5,1.69,6.69,'arch',0,4.37)
    const steel=0xbebfb5
    for(let j=0;j<3;j++){
       const x=-w*.5-3.032+j*.783
       g.box(x,1.817,1.208,.73,1.681,.081,0x837e70,'glass')
       g.box(x,4.19,1.209,.736,.649,.081,0x9c9281,'glass')
       g.box(x,2.07,1.282,.784,.068,.073,steel)
    }
    for(let j=0;j<3;j++)g.box(w*.5-1.291-.48*j,2.17,-.702,.297,4.34,.523,[0x9c2133,0xc1943f,0x154874][j])
    for(let j=0;j<4;j++){
      const x=w*.5-2.648+j*.776
      g.box(x,.503,.241,.212,.956,1.841,0xadaca5,'trim')
      g.box(x,.997,.241,.254,.11,1.855,0x38383c)
      if(j!==3)g.box(x+.423,.634,.295,.692,.578,.04,0xadb5b4,'glass')
    }
    g.block(w*.5-1.54,.12,2.63,1.6,1.13,'gate')
    g.sign('北京联合大学商务学院',-.391,5.76,-.837,w+.794,1.268,{color:'gold',font:'kai',shadow:true},PI)
    g.sign('BUSINESS COLLEGE OF BEIJING UNION UNIVERSITY',-.391,4.946,-.835,w+.32,.459,{font:'latin',color:'#f5ddbd'},PI)
    g.box(.493,4.37,.012,3.45,.076,.333,0xffefe3,'light')
    g.light(.493,4.19,.053,34,9)
 })
}


// Only the three lanes visible along the east boundary are striped.
function straight(g){
   g.tile(0,0,4.239,108.2,0xb73f3c,'rubber',.048)
   for(let j=0;j<4;j++)g.tile((j-1.5)*1.229,0,.061,107.96,0xf1e8d8,'solid',.056)
   for(let j=0;j<3;j++){
      g.tile((j-1)*1.23,43.22,1.218,.082,0xe6decf,'solid',.058)
      g.sign(String(3-j),(j-1)*1.232,.068,42.361,.626,.95,{font:'latin',color:'#f1e8d6',tilt:-HALF},PI)
   }
}
function vine(g){
   // The hexagonal openwork, visible from below in two gallery photos.
   for(let i=0;i<7;i++){
      const x=3.625*(i-3)
      for(const s of [-1,1]){
         g.box(x,1.457,s*1.29,.21,2.91,.211,white,'wall')
         g.box(x,.247,s*1.29,.369,.44,.369,edge,'stone')
         g.block(x,s*1.29,.317,.351,2.99,'column')
         if(i===6)continue
         g.box(x+1.812,2.93,s*1.29,3.748,.154,.147,white)
         g.box(x+.243,2.69,s*1.289,.812,.122,.141,white)
      }
      if(i===6)continue
      for(let j=0;j<6;j++){
         const a=j*PI/3,d=(j+1)*PI/3
         g.beam(x+1.812+1.811*Math.cos(a),2.959,1.49*Math.sin(a),x+1.812+1.811*Math.cos(d),2.959,1.49*Math.sin(d),.073,white)
      }
      g.box(x,2.946,0,.155,.133,2.744,white)
      if(i%3!==0)continue
      for(let k=0;k<2;k++)for(let j=0;j<17;j++){
         const q=k===0?1:-1
         plantedShrub(g,x+j*.169,3.081+.06*Math.sin(j*1.1),q*(1.325+.254*Math.cos(j*.67)),.336,.244,.366,j%2?0x6d8b39:0x8a9734,j*.836)
      }
   }
}
function parkSeat(g){
   for(let j=-1;j<=1;j++)g.box(0,.504,j*.18,1.951,.072,.156,0xad7041,'wall')
   for(let s of [-1,1]){
      for(let f of [-1,1])g.beam(s*.661,.076,0,s*.675,.461,f*.197,.036,0x474039)
      g.box(s*.663,.119,0,.152,.116,.211,0x504c43)
   }
   g.mark(0,0,2.56,1.05)
   g.block(0,0,1.968,.535,.495,'bench')
   g.seats.push({...g.point(0,.017),angle:g.origin.angle,y:.544,kind:'银杏道长椅'})
}
export function businessFeature(g,e){
 if(e.type==='sprintLanes')straight(g)
 if(e.type==='vineWalk')vine(g)
 if(e.type==='parkSeat')parkSeat(g)
 if(e.type==='parkLamp'){
    g.pole(0,1.476,0,.096,2.952,0x363637)
    g.pole(0,2.536,0,.109,.783,0xfff8e2,'light')
    for(let i=0;i<4;i++)g.pole(0,2.421+.182*i,0,.111,.028,0x434140)
    g.pole(0,2.945,0,.123,.093,0x363637)
    g.block(0,0,.229,.229,2.99,'post')
    g.light(0,2.324,0,19,9,0xffe4ad)
 }
 if(e.type==='commercialSign'){
    for(let j=-4;j<=4;j++){
       const x=2.467*j
       g.box(x,1.374,0,2.444,1.266,.093,iron)
       g.box(x,1.374,.059,2.356,1.198,.039,0x3b846d)
       g.box(x,1.293,.096,2.128,.923,.033,0xe6e2cf)
       for(let i=0;i<3;i++)g.box(x-.702+i*.708,1.382,.137,.559,.3,.027,i===1?0x8d9ebc:0xb6c7b6)
       g.pole(x+1.194,1.01,0,.051,2.01,iron)
       g.box(x,2.014,0,2.487,.112,.457,0x717b72,'trim')
    }
    g.block(0,0,22.31,.401,2.112,'display')
 }
}

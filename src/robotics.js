// 工体北路。Four registered elevations, clipped returns and two opposing
// views of the court lane are documented in tools/robot-solve.py.
// Northern ground floor and exterior stairs are in tools/robot-yard.py.
import {PI,HALF,TAU,local} from './math.js'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {cooling} from './facades.js'
import {flight} from './steps.js'
import {shrub} from './shrub.js'

const enamel=0xe8e8e6,ash=0xb7b9ba,beige=0xdacbb9,white=0xeef0ed,
  alu=0xc9cac7,tile=0xd0ced1,iron=0x5d6263,black=0x383e41,ink=0x21659c
function lite(g,x,y,z,w,h,n,tint=0x76939e,rows=2,bars=false){
 g.box(x,y,z+.035,w+.13,h+.13,.116,0x838987,'solid',0,false)
 g.box(x,y,z+.106,w,h,.046,tint,'glass',0,false)
 for(let j=0;j<=n;j++){
    g.box(x+w*(j/n-.5),y,z+.138,.057,h+.073,.058,white,'solid',0,false)
 }
 for(let j=0;j<=rows;j++)g.box(x,y+h*((j===1&&rows===2?.611:j/rows)-.5),z+.143,w+.094,j===0?.087:.054,.071,white,'solid',0,false)
 g.box(x,y-h/2-.088,z+.078,w+.2,.118,.325,0xd7d5d1,'stone',0,false)
 if(bars){
    for(let j=1;j<16;j++)g.box(x+w*(j/16-.5),y,z+.195,.029,h,.039,alu,'trim',0,false)
    g.box(x,y,z+.202,w,.049,.038,alu,'trim',0,false)
 }
}
function door(g,x,y,z,w,h,n){
 const pitch=w/n
 g.box(x,y+h*.5,z,w+.13,h+.088,.185,iron)
 for(let i=0;i<n;i++){
    const cx=x+pitch*(i+.5-n*.5)
    g.box(cx,y+h*.5,z+.097,pitch-.046,h-.066,.079,0x567687,'glass',0,false)
    for(const s of [-1,1]){
       g.box(cx+s*pitch*.46,y+h*.5,z+.176,.062,h,.066,alu,'trim',0,false)
       g.box(cx,y+h*.5+s*(h*.5-.057),z+.158,pitch,.094,.081,alu,'trim',0,false)
    }
    g.box(cx,y+1.067,z+.169,pitch-.055,.072,.036,ink)
    const f=i%2?-1:1
    if(Math.abs(i-(n-1)*.5)<1.4)g.box(cx+f*(pitch*.5-.152),y+1.124,z+.23,.043,.651,.074,white,'trim')
 }
}
function hedge(g,x,z,w,d,h=.96){
 g.box(x,.291,z,w,.478,d,beige,'stone')
 g.box(x,.552,z,w+.041,.057,d+.039,enamel,'stone')
 g.box(x,.583,z,w-.125,.044,d-.13,0x554a34,'stone')
 const n=Math.ceil(w/1.64)
 for(let j=0;j<n;j++)shrub(g,x+w*((j+.5)/n-.5),.489+h*.43,z,w*.636/n,h*.684,d*.539,0x6b8f46)
 g.block(x,z,w,d,h+.63,'hedge')
}
function downpipe(g,x,h,z){
 g.pole(x,h*.5,z,.077,h,alu,'solid',.077,false)
 for(let i=1;i<h;i+=2.15)g.pole(x,i,z,.092,.061,iron,'trim',.092,false)
}
function classFront(g,b){
 const e=perimeter(b.ring)[b.front],H=b.height
 g.at(e.x,e.z,e.angle,()=>{
    g.box(0,H-.154,.373,e.len+.51,.309,1.18,ash,'wall')
    g.box(0,H-.045,.45,e.len+.6,.072,1.076,white,'stone')
    g.box(0,H-1.063,.079,e.len+.073,1.415,.239,tile,'stone')
    for(let k=0;k<=32;k++)g.box((k/32-.5)*e.len,H-1.131,.208,.025,1.421,.028,ash,'solid',0,false)
    // Most bays have two or three casements, with a shorter top transom.
    const unit=3.04341
    for(let i=0;i<21;i++){
       const x=(i-10)*unit+(i===0?-.745:i===20?.745:0)
       for(let r=0;r<5;r++){
          const y=20.616-r*4.45332
          if(r===4&&(Math.abs(x)<8.81||x>10.4))continue
          lite(g,x,y,0,1.916,2.484,r===0||r===1&&i<7?3:2,[0x819d9e,0x7d979e,0x647d82,0x81949c][(i+2*r)%4],r===0?2:3)
          const unitHere=[
           [0,1,2,3,5,6,7,8,9,12,13,14,15,16,17,18,19,20],
           [0,1,2,4,6,9,10,13,14,15,17,19,20],
           [0,1,2,3,5,7,9,11,12,14,16,18,20],
           [2,5,8,11,12,16,18]
          ][r]
          if(unitHere?.includes(i))cooling(g,x+(i%2?.318:-.245),y-1.715,.328)
          if(r===2&&(i===11||i===14||i===16))cooling(g,x-.245,y-1.101,.328)
       }
       if(i<20){
         const u=x+unit*.5+(i===0?.37:i===19?.37:0)
         g.box(u,12.84,.061,.873,18.953,.143,enamel,'wall')
         g.box(u-.433,12.84,.132,.061,18.953,.085,0xb5b6b7,'solid',0,false)
       }
    }
    for(const j of [2,8,13,17])downpipe(g,unit*(j-9.5),22.673,.281)
 })
 for(const i of [8,12]){
    const a=perimeter(b.ring)[i]
    // Both projecting wings have three punched windows beneath a band
    // of top lights. Their façades align with CBMF's two end corners.
    const east=i===8,pt=east?local(a,2.82,0):perimeter(b.ring)[12]
    const u=east?pt.x:(b.ring[13].x+b.ring[12].x)*.5
    const z=east?pt.z:(b.ring[13].z+b.ring[12].z)*.5
    g.at(u,z,.003127,()=>{
      for(let k=-1;k<=1;k++){
         const x=k*3.043
         for(let j=1;j<=4;j++){
            const y=20.616-j*4.45332
            lite(g,x,y,.017,1.904,2.512,2,0x768e96,j%2?2:3,j===4)
            if(j===1||j===2&&k===1)cooling(g,x-.26,y-1.72,.36)
         }
         lite(g,x,19.851,.014,2.61,1.039,3,0x768b94,1)
      }
      g.box(0,19.116,.492,11.94,.36,1.496,ash,'stone')
      g.box(0,19.285,.462,12.034,.116,1.768,enamel,'stone')
      for(const k of [-1,1])g.box(k*5.342,9.37,.154,.577,18.814,.371,tile,'wall')
      downpipe(g,4.719,19.22,.316)
    })
 }
 const t=b.stairs
 flight(g,b,{rail:false,cheeks:true,color:0xd7cdb8,edge:0xb2a898})
 g.at(t.x,t.z,t.angle,()=>{
    g.box(.147,5.122,2.399,14.932,.287,5.11,ash,'stone')
    g.box(.146,5.249,2.55,15.04,.084,5.003,white,'stone')
    for(const f of [-1,1]){
       g.box(f*6.434,2.474,2.361,.974,4.966,1.043,0xb7b7b8,'stone')
       g.block(f*6.434,2.361,.977,1.043,5,'post')
       lite(g,f*4.427,2.607,.113,1.999,2.443,2)
       g.box(f*5.94,.68,3.713,.662,1.26,2.89,0x918f89,'stone')
       g.box(f*5.94,1.299,3.713,.73,.146,2.96,0xc6c0b3,'stone')
       g.block(f*5.94,3.713,.659,2.89,1.43,'planter')
    }
    door(g,0,t.h+.055,.174,5.161,3.379,4)
    g.light(0,4.38,2.942,42,11)
    for(const d of [-1,0,1])g.box(d*4.67,4.956,2.894,.803,.038,.292,0xffebcd,'light',0,false)
 })
 // A low salmon-coloured service room and a longer beige annex obscure
 // most of the ground floor in the September 2024 photograph.
 const o=g.plan.offset
 g.at(o.x,o.z,0,()=>{
    const lean=(l,r,z,h,c)=>{
       const s=(r+l)/2,w=r-l,d=z-8.44
       g.box(s,h*.5,z-d*.5,w,h,d,c,'wall')
       g.box(s,h-.244,z-d*.5,w+.175,.459,d+.218,c,'stone')
       g.box(s,h+.028,z-d*.5,w+.27,.085,d+.294,ash,'stone')
       g.block(s,z-d*.5,w+.086,d,h,'shed')
    }
    lean(-24.77,-11.613,14.45,3.436,0xe58b6b)
    for(let j=0;j<4;j++)lite(g,-23.763+2.971*j,1.544,14.46,1.275,1.17,2)
    door(g,-12.815,.069,14.477,1.032,2.175,1)
    g.sign('北京联合大学',-14.432,2.733,14.658,3.887,.407,{weight:650,color:'#f8eadb'})
    lean(16.226,36.619,16.532,4.378,0xdac9b5)
    for(let i=0;i<6;i++)lite(g,19.29+3.061*i,2.816,16.543,.91,.432,2,0x776e64,1)
    g.box(17.585,1.194,16.64,1.014,2.3,.114,0x824638,'stone')
    g.box(17.585,2.473,16.953,1.63,.114,.955,beige,'stone')
    g.box(17.93,1.01,16.72,.064,.543,.067,white)
    g.box(17.585,1.831,16.715,.878,.427,.031,0x4e4447)
    for(let j=0;j<3;j++)g.box(17.585,1.71+j*.099,16.74,.859,.021,.04,iron)
    g.box(33.243,2.192,17.033,6.23,.113,1.05,0xbba377,'solid')
    for(let j=0;j<4;j++)g.box(33.243,.155+j*.25,16.816,6.092,.142,.223,0x858780,'trim')
    g.block(33.243,16.953,6.147,.429,1.33,'rail')
    for(let j=0;j<3;j++)g.box(30.298+j*2.955,1.095,17.341,.04,2.193,.063,alu,'trim')
    for(const x of [22.674,26.85]){
       g.box(x,.376,17.019,2.07,.654,.819,0xb29a7e,'stone')
       g.box(x,.707,17.016,1.935,.039,.684,0x6a513b,'stone')
       g.block(x,17.01,2.07,.815,.759,'planter')
    }
 })
}

function teachingRear(g,b){
 const t=b.north
 flight(g,{...b,stairs:t},{color:beige,edge:0xa5998c,rail:false,doorDepth:1.234})
 g.at(t.x,t.z,t.angle,()=>{
    g.box(0,b.height*.5,-.497,9.277,b.height,1.193,enamel,'wall')
    g.block(0,-.454,9.277,1.184,b.height,'building')
    g.box(0,4.32,.55,9.66,.18,1.73,ash,'stone')
    for(const s of [-1,1]){
       lite(g,s*2.731,2.385,.116,1.938,2.857,2,0x8ba6b3,3)
       g.box(s*4.228,3.392,.273,.229,.998,.217,0xd8b887,'trim')
       g.pole(s*1.381,2.562,.373,.102,.204,0xfee2ac,'light')
       for(let j of [-1,1])g.pole(s*1.381,2.562+j*.13,.373,.136,.067,black)
       hedge(g,s*5.219,1.122,1.947,1.657,.934)
    }
    for(let j=0;j<4;j++)for(let k=-1;k<=1;k++)lite(g,k*3.046,7.257+4.453*j,.146,2.041,2.437,2,0x738c98,3)
    // Seven bays visible west of the name plaque. Only the visible
    // stretch is given the rhythm of the return elevation.
    for(let i=0;i<7;i++){
       const x=6.849+2.433*i
       for(let j=0;j<5;j++){
          lite(g,x,2.392+j*4.45,-1.061,1.626,2.824,2,0x75929d,3)
          if((j===1||j===3)&&i%2===0)cooling(g,x-.23,5.599,-.77)
       }
       if(i<6)g.box(x+1.214,b.height*.469,-.987,.693,b.height*.936,.319,enamel,'wall')
    }
    // Additional west-facing photograph through the gate. Recover the
    // rows hidden by tree cover in the low shots. The middle pier remains.
    for(const [k,tx] of [-21.46,-17.24,-13.74,-10.51,-7.3,-3.21,.1,3.68,14.82,18.38,21.9].entries()){
       const x=t.x-g.plan.offset.x-tx
       if(x>5.22&&x<22.246)continue
       const rise=tx<-14?1.434:1.096
       for(let j=0;j<5;j++){
          const y=2.428+j*4.393
          lite(g,x,y,-1.054,1.759,2.615,2,0x79949d,3)
          if(j%2&&k%2)cooling(g,x+.281,y-1.378,-.74)
       }
       g.box(x+rise,11.475,-1.012,.73,22.707,.326,enamel,'wall')
    }
    g.box(5.31,23.897,-.574,54.533,.297,1.36,0xc5c2be,'stone')
    for(let j=0;j<3;j++)g.box(14.135,4.218-j*.068,-.772,19.22,.024,.047,iron,'solid',0,false)
    g.box(0,3.534,.316,3.603,1.227,.232,0x483c39,'stone')
    g.sign('北京联合大学',0,3.764,.44,2.311,.4,{weight:700,color:'#ff7f46',spacing:.1,h:72})
    g.sign('机器人学院',0,3.268,.44,1.846,.37,{weight:700,color:'#ff7545',spacing:.1,h:72})
    door(g,0,.33,.183,1.742,2.17,2)
    lite(g,0,2.695,.207,1.539,.332,2,0x74909b,1)
    g.box(1.415,2.197,.26,.702,.447,.102,white)
    g.box(1.415,2.006,.317,.702,.086,.03,ink)
    g.sign('教学楼',1.415,2.236,.32,.565,.175,{color:'#2c3439',h:53})
    g.light(0,3.559,1.068,33,7)
    // Keep the fire cabinet out of the approach to the door.
    g.box(-2.961,1.32,.585,2.596,2.01,.585,0xc95a58,'stone')
    for(let j=0;j<4;j++){
       const x=-2.955+(j-1.5)*.635
       g.box(x,1.276,.901,.581,1.77,.046,0xd76864,'stone')
       g.box(x,1.267,.932,.323,1.355,.038,0x744643,'glass',0,false)
       g.box(x+.22,1.336,.974,.031,.152,.033,white)
    }
    g.sign('消防器材　严禁挪用',-2.955,2.225,.917,2.21,.168,{h:48})
    g.block(-2.961,.62,2.596,.654,2.35,'cabinet')
    g.tile(0,2.354,3.33,.716,0xb7463b,'rubber',.057)
    // Yellow cross hatch at the foot of the steps.
    for(const s of [-1,1]){
      g.tile(s*3.543,6.301,.125,7.192,0xdba844,'solid',.046)
      g.tile(0,6.301+s*3.579,7.206,.129,0xdba844,'solid',.046)
      for(let j=0;j<2;j++)for(let k=0;k<2;k++){
         g.tile((k-.5)*3.543,6.301+(j-.5)*3.579,.099,5.03,0xdaaa52,'solid',.045,s*.783)
      }
    }
 })
}
function office(g,b){
 const t=b.stairs,h=t.h,eave=23.435,height=b.height
 mass(g,b.ring,0,eave,0xd6dce1,0x92979c)
 obstacle(g,b.ring,height)
 const e=perimeter(b.ring)[b.front],D=16.44,W=e.len,C=e.z-t.z
 // The gable and the stair are centred between two equal pairs of bays.
 g.at(t.x,t.z,-HALF,()=>{
    const slope=height-eave
    for(const s of [-1,1])g.at(C+s*W*.25,-D*.5,HALF,()=>g.slopeBox(0,eave+slope*.5+.031,0,D+.17,.139,W*.5+.131,-s*slope,ash,'stone',true))
    for(let j=0;j<104;j++){
       const x=W*((j+.5)/104-.5),f=(1-Math.abs(x)*2/W)*slope
       g.box(C+x,eave+f*.5-.003,-D*.5,W/104+.015,f+.022,D,0xb3b8b9,'wall')
    }
    g.pole(0,height+2.773,-.46,.041,5.574,ash,'trim')
    // Five bands and the pair of windows interrupting the spandrel at
    // each return. The horizontal divisions follow the west gate view.
    for(let j=0;j<5;j++){
       const y=h+1.781+j*3.768
       for(const s of [-1,1]){
          for(const u of [10.973,13.734])lite(g,s*u,y,.222,1.938,1.922,2,0x819597,2)
          g.box(9.564*s,y+.096,.117,1.17,3.804,.406,0xe3e3de,'stone')
       }
       if(j>0){
          g.box(0,y,.068,16.516,2.292,.238,0x687b80,'stone')
          g.box(0,y,.203,16.316,2.11,.08,0x76959b,'glass',0,false)
          for(let k=0;k<=24;k++)g.box(16.316*(k/24-.5),y,.27,.052,2.193,.069,white,'solid',0,false)
          g.box(0,y+.314,.275,16.327,.049,.067,white,'solid',0,false)
          for(const f of [-1,1]){
             const w=f>0?16.572:16.46
             g.box(0,y+f*1.162,.212,w,.114,.451,tile,'stone')
          }
       }else{
          for(const s of [-1,1])for(const x of [4.556,7.194])lite(g,s*x,y,.162,1.955,1.987,2)
       }
       {
          const w=W-.22,x=C
          g.box(x,y+1.888,-.039,w,1.43,.383,0xc6c9c9,'stone')
          for(let l=-2;l<=2;l++)g.box(x,y+1.839+l*.266,.157,w,.014,.042,0x9fa6a6,'solid',0,false)
       }
    }
    for(const s of [-1,1]){
       const u=s*8.992
       downpipe(g,u,23.781,.431)
       for(const k of [10.785,12.284]){
          g.box(s*k,7.891,.525,1.447,1.371,.661,ash,'trim')
          for(let j=1;j<=10;j++)g.box(s*k,7.142+j*.135,.893,1.435,.052,.117,white,'solid',0,false)
       }
       g.box(s*10.558,7.134,.948,10.287,.16,1.934,tile,'stone')
       // The public views show one deck on each side. Both shutter pairs
       // sit under a concrete soffit. The staircase occupies the centre.
       const start=t.half,span=12.288,aw=4.673,x=s*(start+span*.5)
       g.box(x,h-.127,1.034,span,.326,2.152,ash,'stone')
       g.box(x,h+.02,1.06,span,.072,2.224,white,'stone')
       for(let n=0;n<2;n++){
          const u=s*(start+.52+aw*.5+n*(aw+.937))
          door(g,u,.075,.254,aw,2.141,4)
          g.box(u,h-.911,.29,aw+.136,1.281,.278,0x989792,'trim')
          for(let i=0;i<18;i++)g.box(u,h-.371-i*.064,.449,aw+.154,.024,.056,0xd3d0bf,'solid',0,false)
          g.box(u,h-.526,.386,aw+.372,.432,.303,alu,'trim')
          const post=u+s*(aw*.5+.445)
          g.box(post,1.744,.385,.927,3.534,.811,tile,'wall')
          g.block(post,.389,.936,.842,3.62,'pillar')
       }
       for(let j=0;j<=62;j++)g.box(s*(start+span*j/62),h+.497,2.111,.031,1.018,.038,white,'solid',0,false)
       g.box(x,h+1.007,2.114,span,.078,.101,white,'trim')
       g.box(x-s*.541,h+.519,2.167,span-1.516,1.022,.064,0xc72328,'stone')
       g.sign(s===1?'建设有温度的大学　办好人民满意的教育':'建设国际知名、国内一流的高水平应用型大学',x-s*.541,h+.518,2.216,span-1.756,.604,{weight:750,h:109})
    }
    door(g,0,h+.068,.323,5.957,2.786,6)
    g.light(0,h+2.963,1.774,39,12)
    g.box(0,h+3.44,1.053,7.369,.167,2.229,white,'stone')
 })
 officeFlight(g,b)
}
function officeFlight(g,b){
 const t=b.stairs,{h,half,d,lip,n,landing}=t
 const run=(d-lip-landing)/n,mid=n/2
 const end=j=>d-j*run-(j>mid?landing:0)
 g.at(t.x,t.z,t.angle,()=>{
    g.mark(0,d*.5,2.8*half,1.28*d)
    g.box(0,h*.5,lip*.5,half*2,h,lip,0x979a9d,'stone')
    g.box(0,h+.021,lip*.5,half*2,.071,lip,0xd9d6c8,'pave')
    function step(y,a,b){
      g.box(0,y/2,(a+b)*.5,half*2,y,b-a+.005,0xbab7ae,'stone')
      g.box(0,y+.018,(a+b)*.5,half*2+.022,.051,b-a+.017,0xe5e1d8,'stone')
      g.box(0,y-.021,b+.012,half*2,.031,.029,0x93918d)
    }
    step(h*.5,end(mid)-landing,end(mid))
    for(let j=1;j<=n;j++)step(j*h/n,end(j),end(j)+run)
    for(const s of [-1,1]){
       const u=(half+.174)*s
       g.block(u,d*.5,.351,d,h+1.197,'cheek')
       g.box(u,h/2+.024,lip*.5,.36,h+.038,lip,ash,'wall')
       for(const [a,b,lo,hi] of [[0,lip,h,h],[lip,end(mid)-landing,h,h/2],[end(mid)-landing,end(mid),h/2,h/2],[end(mid),d,h/2,0]]){
          g.slopeBox(u,(lo+hi)*.5+.114,(a+b)*.5,.38,.227,b-a,hi-lo,ash)
          for(const q of [.164,.982,1.13])g.beam(u,q+lo,a,u,q+hi,b,q>1?.054:.032,white,'trim')
          let m=Math.ceil((b-a)/.151)
          for(let k=0;k<m;k++){
             const z=a+(b-a)*k/m,y=lo+(hi-lo)*k/m
             if(y>.15)g.box(u,y/2,z,.323,y,.165,0x9fa3a8,'wall')
             g.pole(u,y+.64,z,k%8===0?.037:.021,1.086,white,'solid',.02,false)
          }
          for(let k=0;k+1<m;k+=2){
             const z=a+(b-a)*(k+1)/m,y=1.048+lo+(hi-lo)*(k+1)/m
             const r=.086
             for(let j=0;j<9;j++){
                const w=TAU*j/9,v=w+TAU/9
                g.beam(u,y+Math.sin(w)*r,z+Math.cos(w)*r,u,y+Math.sin(v)*r,z+Math.cos(v)*r,.011,white,'solid',false,false)
             }
          }
       }
    }
    g.block(0,d*.5,half*2,d,1.31,'noDrive')
    g.doors.push({...g.point(0,1.184),floor:h+.061,kind:'library',directory:'robot',name:b.name,caption:'综合楼 · 二层入口',yaw:-t.angle,angle:t.angle})
 })
}

function labWing(g,b){
 const e=perimeter(b.ring)[b.front]
 mass(g,b.ring,0,b.height,0xe1e2db,0x9f6460)
 obstacle(g,b.ring,b.height)
 g.at(e.x,e.z,e.angle,()=>{
    g.box(0,b.height,.032,e.len+.31,.183,.691,0xb86053,'stone')
    // Red roof and the four short rows of the annex on the campus guide.
    for(let j=0;j<4;j++)for(const s of [-1,1]){
        lite(g,s*1.791,2.064+j*3.145,0,3.094,1.739,3,0x7493a3,2)
    }
    for(const s of [-1,1])g.at(s*e.len*.25,-b.d*.5,HALF,()=>{
        g.slopeBox(0,b.height+.726,0,b.d+.055,.114,e.len*.5+.105,-s*1.469,0xa3564c)
    })
 })
}
function laboratory(g,b){
 const e=perimeter(b.ring)[b.front]
 mass(g,b.ring,0,b.height,enamel,0xa6a6a1)
 obstacle(g,b.ring,b.height)
 g.at(e.x,e.z,e.angle,()=>{
    const pitch=e.len/22
    g.box(0,b.height-.147,.145,e.len+.27,.336,.484,tile,'stone')
    for(let i=0;i<22;i++){
       const x=(i-10.5)*pitch
       for(let j=0;j<6;j++){
          if(j===0&&([6,7,15,16].includes(i)))continue
          const y=1.945+j*3.354
          lite(g,x,y,.011,1.832,2.034,2,0x85a0a3,2,j===1||j===2)
          if(j>0&&j<=2&&i%2)cooling(g,x+.496,y-1.389,.328)
       }
    }
    // BUU's campus plan depicts two entrances on the long frontage.
    for(const x of [-4*pitch,5*pitch]){
       g.box(x,3.254,1.405,6.413,.258,3.172,enamel,'wall')
       door(g,x,.063,.227,4.014,2.742,4)
       g.mark(x,1.651,7,5)
       g.light(x,2.835,1.27,24,7)
    }
    hedge(g,1.495,4.729,20.364,2.31,.941)
 })
}
function residence(g,b){
 const h=b.height,e=perimeter(b.ring)[b.front],facade=0xb8a38e
 mass(g,b.ring,0,h,facade,0x9b948a)
 obstacle(g,b.ring,h)
 g.at(e.x,e.z,e.angle,()=>{
    const step=e.len/22
    for(let i=0;i<22;i++){
       const x=(i-10.5)*step,stairs=i===3||i===17
       for(let j=0;j<4;j++){
          const y=12.602-j*3.424-(stairs?.815:0)
          if(y<1.56)continue
          lite(g,x,y,.021,stairs?2.022:1.42,stairs?2.234:1.647,2,0x63818e,2,j===3)
          if(i%2===0&&j%2===1)cooling(g,x+.397,y-1.099,.359)
       }
       if(stairs){
          for(const s of [-1,1])g.box(x+s*1.396,7.367,.12,.471,14.73,.29,0x9d8f80,'stone')
       }
       if(i%4===2)downpipe(g,x+1.136,h-.66,.29)
    }
    g.box(0,h-.736,.361,e.len+.54,.327,.864,0x948a80,'stone')
    g.box(0,h-.024,.143,e.len+.15,.137,.427,ash,'stone')
    g.box(0,6.915,.37,e.len,.072,.074,0xd6a442)
    for(const x of [-21,19])g.box(x,4.349,.372,.064,5.136,.064,0xd6a442)
    for(const [x,w] of [[-21.161,18.694],[10.568,26.61],[28.718,6.62]])hedge(g,x,12.43,w,1.353,1.225)
 })
}
function eastSide(g,b){
 const e=perimeter(b.ring)[b.front]
 const h=b.height,w=e.len
 mass(g,b.ring,0,h,enamel,0xaeafac)
 obstacle(g,b.ring,h)
 g.at(e.x,e.z,e.angle,()=>{
    for(let j=0;j<3;j++){
      const y=h-1.625-j*3.096
      for(let i=0;i<11;i++){
         const x=(i-5)*w/11
         lite(g,x,y,.042,w/11-.147,1.617,2,0x69919a,2,j===2)
         if(j===1&&(i===8||i===2||i===5))cooling(g,x+.692,y-1.064,.433)
      }
      g.box(0,y+1.02,.25,w+.185,.168,.663,ash,'stone')
      g.box(0,y+.913,.25,w+.182,.065,.658,iron,'stone')
    }
    g.box(0,.565,.16,w,1.095,.369,0x777e80,'wall')
    g.box(0,h-.043,0,w+.439,.128,.43,ash)
    // Lower portion of the outside steel stair appears behind the wall
    // along the south lane. No walkable shortcut through the building.
    const u=w/2-2.31
    for(let j=0;j<2;j++){
       const z=1.64-.631*j,y=3.07+j*3.091,f=j?-1:1
       for(let i=0;i<18;i++)g.box(u+f*(1.727-i*.196),y+.167*i,z,.222,.085,1.007,iron,'trim')
       for(const s of [-1,1]){
          g.beam(u+f*1.791,y-.144,z+s*.49,u-f*1.732,y+2.916,z+s*.49,.077,iron,'trim')
          g.beam(u+f*1.791,y+.932,z+s*.49,u-f*1.732,y+4.09,z+s*.49,.037,iron,'trim')
       }
       for(let i=0;i<18;i++)g.pole(u+f*(1.727-i*.196),y+.167*i+.49,z+.49,.022,1.13,iron)
       g.box(u+f*2.244,y-.035,1.27,1.022,.133,1.77,iron,'trim')
    }
    g.block(u,1.24,5.292,2.371,9.403,'stairs',0,2.94)
 })
}
export function robotics(g,b){
 switch(b.sourceKey){
    case 'b35':{
       mass(g,b.ring,0,22.524,enamel,0xb1b1aa)
       mass(g,b.central,22.524,b.height,enamel,0xa2a3a1)
       obstacle(g,b.ring,b.height)
       classFront(g,b)
       teachingRear(g,b)
       break
    }
    case 'b41':office(g,b);break
    case 'b50':labWing(g,b);break
    case 'w347403590':laboratory(g,b);break
    case 'w351854069':residence(g,b);break
    case 'g89':eastSide(g,b);break
    case 'g103':mass(g,b.ring,0,b.height,0xd1ccbc,0xb9b5ad);obstacle(g,b.ring,b.height);break
    default:return false
 }
 return true
}


import {perimeter,section} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {PI,HALF,local} from './math.js'
import {rooftop} from './facades.js'

// Teacher's College, Huangsi Street. Image points and calibration in
// tools/teacher-solve.py. x goes from west to east as in the street photo.
const butter=0xf4df85,red=0xa91f19,white=0xf7f4e6,steel=0xcdcfc7,dark=0x343e42
const spacing=3.30505
const center=i=>1.6435+i*spacing+(i<8?0:i>8?.38252:.19126)
const level=i=>31.542-(9-i)*3.63559
function grille(g,x,y){
 g.box(x,y,.416,3.036,2.616,.326,0x384143)
 for(const d of [-1,1]){
    g.box(x+1.461*d,y,.684,.138,2.627,.123,white)
    g.box(x,y+d*1.225,.682,3.062,.17,.144,white)
    g.beam(x+1.444*d,y-1.237,.659,x-1.444*d,y+1.237,.659,.084,white)
    g.beam(x+.571*d,y-1.198,.675,x+1.402*d,y-.451,.675,.067,white)
    g.beam(x+.571*d,y+1.198,.675,x+1.402*d,y+.451,.675,.067,white)
 }
 g.box(x,y,.728,.132,2.476,.137,white)
 g.box(x,y,.731,2.956,.139,.127,white)
}
function hood(g,x,y){
 // Slatted white AC shields, individual horizontal slats remain visible
 // from the ground. Their absence in a few bays follows the reference.
 g.box(x,y,.648,1.418,.819,.771,0x727a7e,'trim',0,false)
 for(let i=0;i<7;i++){
    const v=y-.355+i*.12
    g.box(x,v,1.066,1.558,.081,.13,white,'solid',0,false)
    for(const s of [-1,1])g.box(x+s*.741,v,.699,.072,.082,.818,steel,'solid',0,false)
 }
 g.box(x,y+.446,.677,1.539,.092,.907,white,'solid',0,false)
}
function bay(g,x,tool){
 const {curtain}=tool
 const half=9.804,r=19.977,arc=Math.asin(half/r)
 const lo=6.826,hi=18.719
 for(let i=0;i<23;i++){
    const a=arc*((i+.5)/23*2-1),d=2.037+r*(Math.cos(a)-Math.cos(arc))
    const w=r*2*arc/23
    g.at(x+r*Math.sin(a),d,a,()=>{
       g.box(0,(hi+lo)*.5,-1.591,w+.026,hi-lo,3.182,butter,'wall')
       for(let j=0;j<3;j++){
          const y=9.115+3.748*j
          curtain(g,0,y,.035,w+.008,2.443,1.42,2.811,.099,0xdddfdf,0x86a1b6)
          for(const s of [-1,1])g.box(0,y+.679*s,.144,w+.018,.053,.056,white,'solid',0,false)
          for(const s of [-1,1])g.box(0,y+1.233*s,.113,w+.025,.127,.14,white)
          if(j===2&&[1,20].includes(i)){
             g.slopeBox(0,y,.285,.72,.065,1.069,1.523,0x668596,'glass')
          }
       }
       g.box(0,hi-.045,-1.393,w+.035,.11,3.229,0xcdbaa2)
       g.box(0,lo+.047,-1.68,w+.043,.129,3.423,0xa48061)
    })
 }
 for(const s of [-1,1]){
    const u=x+s*10.138
    g.box(u,12.47,1.147,.418,11.585,2.317,white,'wall')
    for(let j=0;j<=3;j++)for(const h of [-.204,.243]){
       g.box(x+s*8.989,7.028+3.638*j+h,1.34,2.611,.16,2.419,white)
    }
 }
 g.box(x,6.13,1.491,19.701,1.497,2.976,0x967956,'wall')
 g.box(x,5.41,1.515,14.77,.094,3.071,0x695747)
}

function forecourt(g,x,b){
 // Off-white west return with narrow portals. A small guard kiosk and
 // the granite-name wall flank the open way; no invented arch over it.
 const stone=0xb7a18a
 g.at(x,0,0,()=>{
   for(const s of [-1,1]){
      const u=s*6.95
      g.box(u,2.687,1.49,1.051,5.379,3.13,stone,'stone')
      g.block(u,1.49,1.053,3.133,5.446,'gate')
      for(let k=0;k<16;k++)g.box(u,.082+k*.345,3.069,1.083,.046,.128,0x927962)
   }
   g.box(-6.456,3.747,6.612,1.016,7.562,1.396,stone,'stone')
   g.block(-6.456,6.612,1.019,1.402,7.56,'column')
   for(let k=0;k<20;k++)g.box(-6.456,.19+k*.376,7.321,1.037,.025,.067,0x99836d)
   const right=10.432
   g.box(right,2.338,7.42,7.316,4.684,1.144,0xaf9073,'stone')
   for(let i=0;i<17;i++)g.box(right,.057+i*.282,8.011,7.366,.027,.047,0xd5c5b0)
   g.sign('北京联合大学师范学院',right,3.347,8.152,6.538,.741,{font:'kai',h:190,color:'gold',shadow:true,spacing:.083})
   g.sign('Teachers’ College of Beijing Union University',right,2.739,8.141,6.296,.271,{color:'#736043',font:'latin',h:98,spacing:.033})
   g.block(right,7.43,7.343,1.147,4.734,'gate')
   for(let j=0;j<3;j++){
      const width=[7.974,8.343,6.804][j],z=8.311+j*.51,y=1.619-j*.406
      g.box(10.97,y/2,z,width,y,.477,j===0?0x465d2b:0x5b712e)
      for(let i=0;i<32;i++)g.oval(10.97+(i/31-.5)*width,y,z,.163,.139+(i%3)*.013,.24,i%2?0x5e7838:0x6e8439,'solid',false)
   }
   g.block(10.97,8.9,8.047,1.641,1.522,'hedge')
   // The alley in the view is open for gameplay. A raised boom is parked
   // by the booth rather than crossing the pedestrian route.
   g.box(-8.45,1.467,7.078,2.472,2.935,2.287,0x555450,'wall')
   g.box(-8.45,2.017,7.101,2.493,1.013,2.312,0x506872,'glass')
   g.box(-8.45,3.013,7.11,2.864,.206,2.576,0x44453f)
   g.pole(-8.45,3.347,7.11,1.673,.558,0x43453f,'solid',.71)
   g.block(-8.45,7.061,2.488,2.334,3.422,'gate')
   g.box(-14.663,3.786,6.64,11.104,1.378,1.233,0xb6a692,'stone')
   for(let j=0;j<6;j++){
      const u=-9.823-j*1.908
      g.box(u,1.623,6.64,j%3===0?1.062:.638,3.219,1.214,0xbab0a0,'stone')
   }
   g.block(-14.663,6.64,11.111,1.236,4.484,'wall')
   for(const s of [-1,1])for(let j=0;j<9;j++){
      const u=s*(5.467+j*.103)
      g.box(u,.893,7.425,.067,1.798,.104,0x414749)
      g.box(u,1.733,7.425,.092,.082,.122,steel)
   }
   for(let j=-7;j<=7;j++)g.tile(j*.708,12.494,.407,2.691,0xe8dfc9,'solid',.057)
   for(const u of [4.094,-3.61]){
     g.box(u,2.696,1.68,.631,5.413,.816,0x987657,'stone')
     g.block(u,1.68,.632,.822,5.51,'column')
     for(let j=0;j<16;j++)g.box(u,.27+j*.324,2.086,.631,.045,.069,0x7a6047)
   }
   g.pole(18.613,6.642,9.074,.083,13.139,0xb7bfc4,'trim')
   g.beam(18.613,13.09,9.074,18.723,13.673,10.118,.087,0xced3d4,'trim')
   g.oval(18.723,13.61,10.262,.317,.214,.612,0x5a696f)
   g.block(18.613,9.074,.207,.207,13.121,'post')
   g.light(18.723,13.4,10.287,43,19,0xffeeba)
   g.light(0,5.08,1.343,24,11,0xffdeba)
   g.mark(0,1.143,19.742,5.017)
 })
}

function flowerBox(g,x,z,len){
 const w=.513
 g.box(x,.391,z,w,.676,len,0x69462b,'wall')
 g.box(x,.754,z,w+.034,.076,len,0x714829)
 for(const k of [-1,1]){
    g.box(x,.089,z+k*(len/2-.16),w,.119,.113,0x4f402c)
    for(let j=0;j<len/.108;j++)g.box(x+k*w*.5,.415,z-len*.5+.057+j*.108,.045,.671,.089,0xa36f48,'solid',0,false)
 }
 for(let t=0;t<len/.147;t++){
    const zz=z-len/2+.094+t*.147
    g.oval(x,.86,zz,.261,.204,.181,t%3?0x415d32:0x384d21)
    g.oval(x+.029*Math.cos(t),1.042+.086*Math.sin(t),zz,.092,.083,.085,t%4?0xd34236:0xad2831,'solid',false)
 }
 g.block(x,z,w,len,1.152,'pot')
}
function stonePier(g,u,z,width=.841,depth=.964,h=5.4){
 g.box(u,h*.5,z,width,h,depth,0x937b6b,'stone')
 const n=Math.round(h/.314)
 for(let k=0;k<n;k++)g.box(u,(k+.5)*h/n,z,width+.026,h/n-.019,depth+.021,k%2?0xb59f8b:0xb09987,'stone',0,false)
 g.block(u,z,width+.023,depth+.026,h,'column')
}
function passage(g,b,n){
 // North side seen in the 2026 continuous approach. The functional directory
 // in the passage is a shortcut, the side door opens the same directory.
 const h=b.portal.clearance,depth=20.557
 const door=(u,z,a)=>g.doors.push({...g.point(u,z),name:b.name,kind:'class',directory:'teacher',caption:'2 号楼 · 教室与图书馆',angle:g.origin.angle+a,yaw:-g.origin.angle-a})
 const nx=g.plan.offset.x+b.portal.axis+.651
 const u=(nx-n.x)/Math.cos(n.angle)
 g.at(n.x,n.z,n.angle,()=>g.at(u,0,0,()=>{
   g.tile(0,-9.03,9.76,30.64,0xe4dbcd,'pave',.034)
   for(let i=0;i<6;i++){
      const z=2.158-4.89*i
      g.tile(0,z,8.641,.189,0x625e59,'stone',.038)
   }
   for(let s of [-1,1])g.tile(s*2.737,-10,.069,24.21,0x625e59,'stone',.038)
   g.box(0,h-.051,-depth/2,9.85,.124,depth+.186,0xf2eee3)
   for(let i=-8;i<=8;i++)g.box(i*.59,h-.124,-depth/2,.008,.019,depth,0xaca7a0,'solid',0,false)
   for(let i=0;i<35;i++)g.box(0,h-.124,-.59*i,9.8,.011,.011,0xafa9a4,'solid',0,false)
   g.box(0,h-.335,.109,6.112,.676,.491,0xd3cfc4)
   g.box(0,h-.331,-.148,5.675,.542,.048,0x282429)
   for(const s of [-1,1]){
      for(const z of [-.213,-6.832,-13.568,-20.114]){
         const x=s*3.371+(.625+.038*z)*Number(z<-.4)
         stonePier(g,x,z,.819,1.054)
      }
      for(const z of [-3.509,-16.837]){
         flowerBox(g,s*3.661+.308,z,4.127)
         for(let k=0;k<3;k++)g.box(s*3.624+.308,5.252,z-1.789+1.69*k,.197,.056,.176,0xfff6e7,'light',0,false)
      }
      const x=s*4.92+.652
      g.at(x,-10.226,-s*HALF,()=>{
         g.box(0,h*.5,.035,19.827,h-.113,.089,0xe5dfd3,'wall')
         g.box(0,.462,.093,19.827,.831,.157,0xb19686,'stone')
         g.box(0,1.67,.105,2.141,3.342,.113,0x66655c)
         g.box(0,1.69,.167,1.991,3.21,.069,0x485960,'glass')
         g.box(0,1.69,.226,.05,3.226,.078,white)
         for(const k of [-1,1])g.box(k*.116,1.232,.293,.042,.564,.05,steel,'trim')
         g.box(0,2.659,.224,2.004,.078,.087,steel)
         g.box(0,3.431,.197,.428,.137,.141,0x256648,'light')
         door(0,1.59,0)
      })
   }
   // Door beside the staggered stair windows.
   const dx=3.832+3*3.43375
   g.box(dx,1.64,.221,1.699,2.755,.276,0xccc8b9,'trim')
   g.box(dx,1.656,.369,1.557,2.576,.074,0x384349,'glass')
   g.box(dx,1.463,.424,.061,2.199,.069,white,'trim')
   g.box(dx,2.562,.425,1.602,.067,.072,white)
   for(const x of [-.14,.14])g.box(dx+x,1.351,.474,.039,.523,.08,steel)
   g.box(dx,3.574,.686,2.684,.23,1.471,white)
   for(let i=1;i<=2;i++)g.box(dx,.094*i,.891-.245*i,3.417,.19*i,1.542,0xa09686,'stone')
   door(dx,1.874,0)
   g.box(dx-3.367,4.621,.229,.979,.568,.052,0xc6bcb0)
   g.sign('2号楼',dx-3.367,4.62,.27,.948,.49,{color:'#252932',spacing:.033})
   for(const t of [-9.795,21.178]){
      g.box(t,.389,.782,6.06,.625,1.447,0x257da2)
      g.slopeBox(t,.744,.765,6.138,.084,1.499,-.259,0x577a95,'glass')
      for(let j=0;j<=11;j++)g.slopeBox(t-3.023+j*.551,.804,.771,.042,.062,1.541,-.259,0xbec8c8,'trim')
      g.block(t,.765,6.16,1.561,.969,'wall')
   }
   for(let i=0;i<2;i++){
      const x=6.849+i*3.238
      g.pole(x,10.191,.336,.039,20.283,white,'trim',.039,false)
   }
   g.light(0,h-.467,-8,27,11,0xffe3bd)
 }))
}
function rear(g,b,n,tools){
 const nx=g.plan.offset.x+b.portal.axis+.651,u=(nx-n.x)/Math.cos(n.angle)
 g.at(n.x,n.z,n.angle,()=>{
   const finish=(x,w)=>{
      if(w<.01)return
      g.box(x,2.73,.07,w,5.465,.175,0xf1dba0,'wall')
      g.box(x,.704,.109,w,1.408,.189,0xaa9382,'stone')
      for(let j=0;j<4;j++)g.box(x,.18+.347*j,.21,w,.032,.035,0x847367,'solid',0,false)
      for(let j=1;j<=9;j++){
         const y=6.199+(j-2)*3.659
         g.box(x,y,.152,w,2.017,.098,0x8c261f,'wall')
      }
   }
   const left=u+.65-4.92,right=u+.65+4.92
   finish((left-n.len/2)/2,n.len/2+left)
   finish((right+n.len/2)/2,n.len/2-right)
   for(let j=3;j<=9;j++)g.box((left+right)*.5,6.199+(j-2)*3.659,.152,right-left+.035,2.016,.098,0x8c261f,'wall')
   g.box((left+right)*.5,6.38,.152,right-left+.029,1.707,.098,0x8c261f,'wall')
   for(let i=-17;i<=13;i++){
      const x=u+3.832+i*3.43375
      if(Math.abs(x)>n.len/2-1.039)continue
      for(let row=1;row<=10;row++){
         if(row===10&&(x< -32||i===1)||i===2)continue
         if(row===1&&(x>left-1&&x<right+1||i===3))continue
         const y=6.199+(row-2+(i===1?.5:0))*3.659
         tools.pane(g,x,y,.209,1.679,1.836,0x5b7179,0x625c54,2)
         if(row>1&&row<10&&(i<1||i>=5)&&i%5!==-3&&(row>2||x<left-.96||x>right+.96))hood(g,x-.033,y-1.107)
      }
   }
 })
 passage(g,b,n)
}

export function teachersCollege(g,b,tools){
 const {pane}=tools
 const e=perimeter(b.ring)[b.front],base=b.portal.clearance,h=b.height
 const limits=[0,19.264,76.247,e.len],heights=[38.073,h,34.714]
 const line=i=>i===0?-Infinity:i===3?Infinity:local(e,limits[i]-e.len/2,0).x
 for(let k=0;k<3;k++){
    const side=section(b.ring,'x',line(k),line(k+1))
    mass(g,side,base,heights[k],butter,0xb3b9b6)
 }
 obstacle(g,b.ring,h,'building',base)
 // North wall and through passage were remeasured on the 2026 walk.
 for(const side of perimeter(b.ring))if(side.i!==e.i){
    if(side.len>70){rear(g,b,side,tools);continue}
    g.at(side.x,side.z,side.angle,()=>{
       const n=Math.max(1,Math.round(side.len/spacing))
       for(let j=2;j<=10;j++){
          for(let i=0;i<n;i++){
             const u=side.len*((i+.5)/n-.5)
             if(j===10&&g.point(u,0).x>line(2)-.61)continue
             pane(g,u,level(j),.072,1.926,1.941,0x8f9fa7,steel,3)
          }
       }
    })
 }
 g.at(e.b.x,e.b.z,e.angle,()=>{
    const x=b.doorX+e.len/2,shaft=center(8)
    for(const i of [0,1,2]){
       const w=limits[i+1]-limits[i],u=limits[i]+w/2
       g.box(u,heights[i]-.144,.146,w+.038,.281,.516,butter)
    }
    g.box(e.len/2,34.118,.08,e.len,.308,.237,butter)
    for(let row=2;row<=9;row++){
       const y=level(row)
       const c=Math.max(y-1.014,base)
       g.box(e.len/2,(c+y+1.014)*.5,.142,e.len,y+1.014-c,.235,red,'wall')
       for(let i=0;i<26;i++){
          const u=center(i)
          if(i===8){grille(g,shaft,y);continue}
          if(row<=5&&i>=9&&i<=14)continue
          if(row===2&&i>=9&&i<=14)continue
          pane(g,u,y,.249,1.827,row===2?1.229:1.749,0x698594,0xf1efe0,2)
          if(row>=5||i<8||i>19){
             if((i!==10&&i!==12&&i!==16&&i!==21&&i!==24)||row<7)hood(g,u+.162,y-1.179)
          }
       }
    }
    for(const i of [1,3,5,7,8.5,10,12,14,16,18,20,22]){
       const x=center(i)-spacing*.53
       if(x<19.62){
          pane(g,x,35.916,.133,5.606,1.474,0xa2b1b6,white,3)
          continue
       }
       if(i===8.5)continue
       const w=i===7?3.794:5.303
       const a=i===7?22.293:x
       pane(g,a,35.536,.093,w-.36,1.894,0x8094a0,steel,4)
       for(const s of [-1,1]){
          g.box(a+s*w*.489,35.612,.532,.352,2.414,1.103,white)
          g.box(a,35.597+s*1.141,.527,w+.44,.177,1.174,white)
       }
    }
    pane(g,center(8),35.605,.117,2.192,1.987,0x879da5,white,2)
    for(const i of [4,6,8,14,17,23]){
       const u=center(i)+1.564
       g.box(u,20.061,.613,.062,28.632,.061,0xd7bc78,'solid',0,false)
    }
    bay(g,x,tools)
    forecourt(g,x,b)
    const title='北京联合大学师范学院'
    for(let i=0;i<title.length;i++){
       const u=30.258+(i+.5)*3.575
       g.sign(title[i],u,h+1.33,.165,2.95,2.461,{color:'#a62425',font:'kai',shadow:true,h:184,padding:0,spacing:0})
       for(const side of [-.84,.84]){
          g.box(u+side,h+.686,.009,.052,1.577,.089,0x565a55)
          g.beam(u+side,h+1.218,0,u+side,h,-1.405,.042,0x555b51)
       }
    }
 })
}

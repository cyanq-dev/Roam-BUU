export const collegeNames=['北京联合大学','北京联合大学应用文理学院','北京联合大学师范学院','北京联合大学商务学院','北京联合大学','北京联合大学机器人学院','北京联合大学特殊教育学院','北京联合大学']

export function collegeGate(g,a){
 const i=g.plan.index,half=a.w/2
 if(i===4&&a.name==='南院南门'){
    const x=-half-3.15
    g.box(x,3.01,.97,2.22,6.02,.531,0xa45745,'stone')
    g.box(x,.28,.957,2.42,.56,.88,0x73392b,'stone')
    g.box(x-.99,3.19,1.25,.056,5.21,.05,0xcf9360,'trim')
    g.sign('北京联合大学',x-.46,3.48,1.247,.635,4.6,{vertical:true,font:'kai',color:'gold',h:155})
    g.sign('健康与环境学院',x+.404,3.19,1.25,.739,5.062,{vertical:true,color:'#ffedc6',h:136})
    g.block(x,.93,2.42,.91,6.02,'gate')
    for(let k=0;k<4;k++)g.box(x-.58+k*.38,.51,1.323,.28,.42,.076,0xcda14c)
 }
 if(i===2&&a.name==='南门'){
   const x=-half-5.58
   for(let j=0;j<5;j++)g.box(x,1.21+j*.379,.48,10.7,.357,.052,0xd5cfc1,'stone')
   g.box(x,.26,.98,11.19,.47,.88,0x71855c,'wall')
   for(let j=-13;j<=13;j++)g.oval(x+j*.39,.541,.997,.43,.291,.45,0x4f692c,'solid',false)
 }
 // A short, movable barrier is folded against each post. Gate clearances remain open.
 if(a.w<12)return
 for(const s of [-1,1]){
   const x=(half-1.82)*s
   for(let j=0;j<3;j++){
      g.box(x+s*j*.198,.63,-.46,.072,1.24,.71,0xaab2b7,'trim')
      g.beam(x+s*(j-.8)*.198,.22,-.845,x+s*j*.198,1.19,-.845,.04,0x777e82,'trim')
      g.beam(x+s*(j-.8)*.198,1.19,-.846,x+s*j*.198,.22,-.846,.04,0x777e82,'trim')
   }
   g.box(x-s*.53,.704,-.45,.37,1.36,.76,0x3b505e,'trim')
   g.box(x-s*.53,.97,-.05,.21,.145,.027,0x7cd1d7,'light')
 }
}

// A sculptural globe and the short motto on the snow-green plaza of the Business College.
export function cafe(g,b,h,z,{curtain,entry}){
 const w=b.w,n=7,unit=(w-.59)/n
 g.box(0,h*.48,z+.19,w,h-.25,.44,0x985135,'wall')
 for(let j=-3;j<=3;j++){
   if(!j)continue
   const x=j*unit
   curtain(g,x,1.713,z+.492,unit-.376,2.64,1.524,1.63,.097,0x755448,0xa39f8e)
   for(let k=0;k<7;k++)g.box(x+(k-3)*unit/7,3.11,z+1.27,unit/7+.012,.119,1.443,k%2===0?0x306455:0x486548)
   g.box(x,3.01,z+1.962,unit,.244,.126,0x2d5349)
   g.box(x,1.218,z+.61,unit-.361,.092,.06,0xbb8f58)
   g.box(x,2.91,z+1.45,.411,.077,.145,0xffefae,'light')
 }
 entry(g,{...b,height:3.34},z+.125,unit*.799)
 g.box(0,h-.64,z+.416,w+.12,1.111,.663,0x805338,'wall')
 g.sign('咖啡馆',0,h-.57,z+.84,4.29,.936,{color:'#ffecc0',h:144,spacing:.24})
}

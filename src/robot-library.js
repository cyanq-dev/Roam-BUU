import {HALF,PI,pick} from './math.js'

// wall breakpoints in *image* coordinates in the library's two diagrams
// https://lib.buu.edu.cn/home/ServiceDetail/23119 . Their image axes are
// kept local and not rotated into an unverified compass direction.
// Door widths allow walking. The original diagrams have no scale bar.
const layouts=[
 {
    bounds:[25,29,560,229],
    horizontal:[[155,155,195],[155,220,352],[155,377,430],[155,468,522],[110,403,470],[110,506,560]],
    vertical:[[155,155,229],[220,184,229],[338,155,229],[403,29,229],[482,155,229]],
    doors:[[155,195,220,1,'书 库'],[155,352,377,1,'书 库'],[155,430,468,0,'综 201   图书馆办公室'],[155,522,560,0,'汽车工程系'],[110,470,506,0,'汽车工程系']]
 },{
    bounds:[27,15,576,222],
    horizontal:[[99,27,202],[99,241,362],[99,401,483],[99,522,576],[146,27,94],[146,134,202],[146,241,349],[146,388,498],[146,537,576]],
    vertical:[[295,15,99],[442,15,99],[174,146,222],[295,146,222],[482,146,222]],
    doors:[[99,202,241,1,'综 305   科技阅览室'],[99,362,401,1,'综 303   科技阅览室书库'],[99,483,522,0,'综 301   学生党建办公室'],
           [146,94,134,-1,'综 308   期刊阅览室'],[146,202,241,0,'综 306   教师阅览室'],[146,349,388,-1,'综 304   学术中心'],[146,498,537,0,'洗手间']]
 }
]
const white=0xeeeae3,teal=0x88b5a8,deep=0x264644,dark=0x355257
const palette=[0x6e2e33,0xa85044,0x688c8c,0xe6dcca,0xece2cb,0x295677,0x212f4d,0xd4b673,0x416168,0x574539,0xb5bcc0,0xdc8a69]
export function robotLibrary(g,door,table,chair){
 const level=door.area==='reading3'?3:2,third=level===3
 const b=layouts[level-2],k=third?.06:.0616,h=3.48
 const [l,t,r,u]=b.bounds,w=(r-l)*k,d=(u-t)*k
 const X=v=>(v-(l+r)*.5)*k,Z=v=>(v-(t+u)*.5)*k
 g.plan.bounds={x:0,z:0,w:w-.148,d:d-.148}
 g.tile(0,0,w,d,third?0xa8a9a0:0x9a9b97,'pave',.045)
 g.box(0,h+.141,0,w,.288,d,0xecebe6)
 for(let i=-2;i<=2;i++)g.box(0,h-.04,i*d*.207,w,.08,.103,0xe5e3dc)
 for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){
    const x=i*w/9,z=j*d/3
    for(const s of [-1,1])g.box(x+s*.557,h-.13,z,.012,.26,.012,0x59636c)
    g.box(x,h-.228,z,1.462,.087,.161,0xbcc2c4)
    for(const s of [-1,1])g.box(x,h-.289,z+s*.048,1.393,.051,.036,0xfffce4,'bright')
 }
 function wall(x,z,len,thick,barrier=true){
    g.box(x,h*.5,z,len,h,thick,white,'wall')
    g.box(x,.121,z,len+.025,.148,thick+.025,0x828687)
    if(barrier)g.block(x,z,len,thick,h,'wall')
 }
 const row=(v,a,b)=>wall(X((a+b)*.5),Z(v),k*(b-a),.137)
 for(const s of [-1,1]){
    wall(0,s*d*.5,w+.147,.147,false)
    wall(s*w*.5,0,.147,d,false)
 }
 for(const [a,y,c] of b.vertical)wall(X(a),Z((y+c)*.5),.147,k*(c-y))
 for(const q of b.horizontal)row(...q)
 const note=(label,x,y,z,width,angle=0)=>g.sign(label,x,y,z,width,.312,{bg:'#326158',color:'#fffce4',padding:.134},angle)
 function doorFrame(x,z,len,side,name,closed=false){
    for(const s of [-1,1]){
       g.box(x+(len*.5-.038)*s,1.247,z,.076,2.494,.178,teal)
       g.box(x,2.253+(s+1)*.177,z,len,.071,.178,teal)
    }
    g.box(x,2.426,z,len-.047,.348,.092,0xb6d3d0,'glass')
    g.box(x,(h+2.622)*.5,z,len,h-2.622,.145,white,'wall')
    if(closed){
      g.block(x,z,len,.157,2.59,'wall')
      for(const side of [-1,1]){
        const x0=x+side*len*.249
        g.box(x0,1.128,z,len*.49,2.203,.112,0xa88461)
        g.box(x0,1.626,z,len*.319,.811,.131,0x697874,'glass')
        g.box(x+.163*side,1.076,z,len*.11,.043,.194,dark)
      }
    }
    if(name)note(name,x,2.837,z+.105*side,Math.min(3.12,Math.max(1.12,name.length*.203)),side<0?PI:0)
 }
 for(const [v,a,c,open,name] of b.doors){
    const side=open||((third&&v===146)||(!third&&v===155)?-1:1)
    doorFrame(X((a+c)*.5),Z(v),k*(c-a),side,name,!open)
 }
 // End of the schematic, not a claim about where the building stairs run.
 if(third){
    g.at(X(r)-.115,Z(122.5),-HALF,()=>doorFrame(0,0,2.197,1,'综合楼　3F',true))
 }else{
    doorFrame(X(292),Z(u)-.123,k*37,-1,'综合楼　2F',true)
    note('综 206　 借阅厅',X(282),2.102,Z(155)+.084,2.61)
 }
 function stack(a,p,q,i){
    const x=X(a),z=Z((p+q)*.5),len=k*(q-p),n=Math.round(len/.078)
    const steel=0xe1e1dd
    g.mark(x,z,1.703,len*1.283)
    g.box(x,1.115,z,.072,2.192,len,steel)
    for(const s of [-1,1]){
       const end=z+s*(len*.5-.026)
       g.box(x,1.148,end,.69,2.223,.057,steel)
       g.box(x,2.393,end,.766,.236,.079,0xc872a0)
       g.sign((third?'科技':'借阅')+'　0'+(i+1),x,2.396,end+s*.044,.666,.16,{color:'#613956'},s===1?0:PI)
       g.box(x,1.923,end+s*.034,.478,.213,.014,0xe0a5bd)
       const dir=s===1?0:PI
       g.sign('阅 读',x,1.925,end+s*.046,.357,.152,{color:'#573344'},dir)
       g.stations.push({x,z:end+s*.557,r:1.056,kind:'book',book:i%4,label:'翻阅藏书 · 第 '+(i+1)+' 架'})
       for(let j=0;j<3;j++)g.stations.push({x:x+s*.811,z:z+(j-1)*len*.321,r:.974,kind:'book',book:i%4,label:'翻阅藏书 · 第 '+(i+1)+' 架'})
    }
    for(let j=0;j<=6;j++){
       const y=.125+.351*j
       g.box(x,y,z,.677,.045,len,steel)
       if(j===6)continue
       for(const s of [-1,1])for(let m=1;m<n;m++){
          if((m+j*7+i*3)%29===1)continue
          const bh=g.rand(.176,.315)
          g.box(x+s*.192,y+.023+bh*.5,z+(m/n-.5)*(len-.107),g.rand(.2,.286),bh,len/n*.882,pick(palette,g.rand),'solid',0,false)
       }
    }
    g.block(x,z,.698,len,2.51,'shelf')
 }
 function desk(a,b,num=2,type='座位'){
    const x=X(a),z=Z(b)
    table(g,x,z,1.027*num,1.106,0xd7c8ad)
    g.box(x,1.034,z,1.021*num,.317,.036,0x9ec6bf)
    for(const s of [-1,1])for(let j=0;j<num;j++){
       const v=x+(j-(num-1)*.5)*.9721
       chair(g,v,z+s*.863,s,0x6a6265)
       if(type!=='座位'||j===0){
          g.box(v,.883,z+s*.287,.246,.029,.332,pick(palette,g.rand),'solid',0,false)
          g.box(v,.902,z+s*.276,.207,.013,.128,0xe4e1d9)
       }
    }
 }
 if(third){
    for(const a of [59,116,173,262])desk(a,57)
    for(const a of [61,147])desk(a,185,2,'期刊')
    for(const a of [328,416])desk(a,185)
    for(const [i,a] of [312,344,382,416].entries())stack(a,35,73,i)
    const display=(x,z,len,text)=>{
       g.box(x,1.773,z,len,1.73,.136,0x293742)
       g.box(x,1.773,z+.078,len-.132,1.618,.033,0x245460)
       g.sign(text,x,1.8,z+.109,len*.813,.441,{font:'kai'})
    }
    display(X(142),Z(15)+.137,4.753,'综 305　科技阅览室')
    g.stations.push({x:X(143),z:Z(28),r:1.34,kind:'book',book:3,label:'科技阅览 · 空间阅读'})
    g.sign('综 308　期刊阅览室',X(103),2.056,Z(222)-.093,3.468,.43,{color:'#314d4a'},PI)
    g.stations.push({x:X(110),z:Z(189),r:1.026,kind:'book',book:2,label:'翻阅期刊 · 运动观察'})
    g.sign('综 304　学术中心',X(386),1.916,Z(222)-.093,3.152,.394,{color:'#314d4a'},PI)
    g.stations.push({x:X(371),z:Z(184),r:1.238,kind:'quiz',label:'学术中心 · 知识小测'})
 }else{
    for(const [i,a] of [48,87,126,165,204,243,282,321,360].entries())stack(a,53,123,i)
    for(const a of [56,117])desk(a,183)
    const x=X(199),z=Z(202)
    g.box(x,.489,z,2.452,.947,1.011,0x9fb6ae)
    g.box(x,.986,z,2.555,.078,1.053,0xdedfd7)
    g.block(x,z,2.567,1.064,1.359,'desk')
    g.box(x-.651,1.297,z,.051,.497,.654,deep)
    g.box(x-.651,1.136,z,.154,.215,.053,dark)
    g.box(x-.651,1.037,z,.25,.032,.466,dark)
    note('借书服务台',x,.599,z-.533,1.533,PI)
    note('借书服务台',x+1.247,.629,z,.916,HALF)
    g.stations.push({x,z:z-.986,r:1.487,kind:'book',book:1,label:'服务台 · 借阅校园读本'})
    g.stations.push({x:x+1.983,z,r:1.719,kind:'book',book:1,label:'服务台 · 借阅校园读本'})
    for(const i of [-1,1]){
       const x0=X(328),z0=Z(192)+i*.92
       g.box(x0,.487,z0,.707,.932,1.504,0xd5d5ce)
       g.box(x0,.962,z0,.854,.037,1.62,0xe0d1b8)
       for(let m=0;m<6;m++)g.box(x0,.998,z0+(m-2.5)*.25,.36,.044,.23,pick(palette,g.rand))
       g.block(x0,z0,.863,1.621,1.038,'desk')
       g.stations.push({x:x0-.893,z:z0,r:1.22,kind:'book',book:i===1?0:3,label:'翻开一本校园读本'})
    }
 }
 const spawn=third?{x:X(550),z:Z(122),yaw:-HALF}:{x:X(292),z:Z(213),yaw:-.267}
 const hint=third?'305 科技阅览 · 308 期刊 · 304 小测':'左侧服务台借书 · 从前方门洞进入书库'
 return {spawn,title:'综合楼　'+level+' 层',task:third?'三层阅览室':'二层借阅厅',hint:hint+' · F 换层',welcome:'隔墙与通道按馆方示意图，家具仅为互动陈设。'}
}

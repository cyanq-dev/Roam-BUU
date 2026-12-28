import {PI,pick} from './math.js'

// 知行书屋   https://lib.buu.edu.cn/home/ServiceDetail/23559
// The shelf finish, the two activities and on-site reading are documented.
// Tables and circulation space here are only an interactive arrangement.
const wood=0xd6b186,end=0xb78f5c,teal=0x2b635f
const colors=[0x136a7f,0x316151,0xf0b759,0xc46652,0x525f64,0x98b1ad,0x907492,0xe4e4de,0x59768d]
function flowers(g,x,y,z){
   for(let i=0;i<6;i++){
      const a=PI*i/3
      g.oval(x+Math.cos(a)*.163,y+Math.sin(a)*.163,z,.119,.129,.035,0xffcf52)
   }
   g.pole(x,y,z,.012,.147,0xf6da9a)
   g.oval(x,y,z+.038,.071,.071,.041,0xf6a63c)
}

function bookcase(g,x){
  const H=2.74,W=2.91
  g.box(x,H/2,-8.663,W,H,.175,end)
  for(const i of [-1,0,1])g.box(x+i*(W/2-.053),H/2,-8.371,.098,H,.715,wood)
  for(let j=0;j<=5;j++)g.box(x,.083+j*.524,-8.363,W,.086,.734,wood)
  for(let j=0;j<5;j++)for(let s of [-1,1]){
     const y=.127+j*.524,center=x+s*.707
     if(s===-1&&j===2){
        g.box(center,y+.244,-8.4,1.22,.451,.197,0xc9dfcd)
        g.sign('阅 · 心畅读',center,y+.243,-8.251,1.019,.282,{font:'kai',color:'#194a40'})
        flowers(g,center+.52,y+.325,-8.184)
        continue
     }
     if(s===1&&j===4){
        for(let k=0;k<3;k++)g.box(center+(k-1)*.324,y+.218,-8.272,.289,.402,.081,colors[2+k])
        continue
     }
     const count=j===1||j===3?13:11
     for(let t=0;t<count;t++){
       const w=1.249/count,high=g.rand(.296,.438)
       const u=center+(t+.5-count*.5)*w
       g.box(u,y+high*.5,-8.303,w-.008,high,.342,pick(colors,g.rand),'solid',0,false)
       if(t%3===1)g.box(u,y+high*.71,-8.128,w*.517,.076,.011,0xffecd8,'solid',0,false)
     }
  }
  g.block(x,-8.362,W,.816,H,'books')
}
function lounge(g,x,z,sign){
  g.at(x,z,sign<0?PI/2:-PI/2,()=>{
     for(let i of [-1,1])for(let j of [-1,1])g.pole(i*.483,.116,j*.38,.063,.225,end)
     g.box(0,.323,0,1.273,.346,1.08,teal)
     g.box(0,.677,-.492,1.391,.956,.259,teal)
     g.box(0,.503,.069,1.204,.148,.939,0x668779)
     g.box(0,.902,-.339,1.043,.419,.211,0x688a7b)
     for(let s of [-1,1])g.box(s*.605,.526,.073,.199,.446,.986,teal)
     g.mark(0,0,2.5,1.738)
     g.block(0,0,1.338,1.116,1.08,'chair')
     g.seats.push({...g.point(0,.119),angle:g.origin.angle,y:.571,kind:'阅览椅'})
  })
}

export function readingArea(g,table,chair){
 g.sign('知行书屋',0,3.867,-8.855,5.73,1.046,{font:'kai',color:'#294741',spacing:.151})
 g.sign('阅 · 心畅读　　　　馆内阅览',0,3.013,-8.832,5.31,.35,{color:'#6f6a57',weight:600,spacing:.107})
 for(let i=-2;i<=2;i++){
   bookcase(g,i*2.87)
   g.stations.push({x:i*2.87,z:-7.668,kind:'book',r:2.15,label:'在馆内读一会儿',book:(i+2)%4})
 }
 for(const s of [-1,1]){
    const x=s*3.718
    table(g,x,.186,5.083,1.921,wood)
    // The activity card and the nearby station always have the same name.
    const tile=s===1,label=tile?'校园拼图':'成语接龙'
    const hue=tile?0x34556c:0x266055
    const kind=tile?'tiles':'chain'
    g.box(x,1.106,-.618,2.814,.468,.113,hue)
    g.sign(tile?'选两块 · 换位置':'找出下一个成语',x,1.126,-.54,2.24,.291,{spacing:.093,h:128})
    g.box(x,2.696,-1.598,2.968,.78,.119,hue)
    g.sign(label,x,2.702,-1.532,1.975,.488,{spacing:.18,h:152})
    for(const dx of [-1.174,1.174])g.pole(x+dx,3.9,-1.598,.012,1.934,0x686661)
    for(const k of [-1,1])g.stations.push({kind,x:x+k*1.085,z:1.041,label,r:2.596})
    g.stations.push({kind,x,z:-1.071,label,r:1.967})
    g.box(x,.892,.172,3.78,.049,1.266,hue)
    if(tile){
       for(let i=0;i<6;i++)for(let j=0;j<3;j++){
         if((i*4+j)%7===0)continue
         g.box(x+(i-2.5)*.573,.943,.116+(j-1)*.321,.552,.066,.308,colors[(i+j*2)%colors.length])
       }
    }else{
       for(let i=0;i<4;i++){
         const u=x+(i-1.5)*.814
         g.box(u,.953,.132,.753,.1,.747,0xffecc4)
         g.sign('学以致用'[i],u,1.01,.131,.634,.634,{color:'#1b5547',font:'kai',tilt:-PI/2})
       }
    }
    table(g,x,-4.323,4.961,1.358,wood)
    for(const xx of [-1,1])for(const front of [-1,1])chair(g,x+xx*1.25,-4.323+front*.95,front,teal)
    for(let i=-1;i<2;i++){
       g.box(x+i*1.213,.932,-4.311,.317,.093,.397,colors[i+4],'solid',.193)
    }
    for(const z of [-5.366,-2.416,1.1,4.28,7.244])lounge(g,s*8.658,z,s)
    for(let j=-3;j<=3;j++){
       const z=5.9+j*.239
       g.box(x,.06,z,5.658,.021,.241,j%2?0xb2b692:0xa1b69a)
    }
    for(const k of [-1,1])lounge(g,x+k*1.455,5.914,k)
    table(g,x,5.911,1.011,.867,wood)
    g.box(x,.903,5.914,.346,.088,.441,colors[s+2],'solid',.308)
 }
 return {spawn:{x:0,z:7.41,yaw:-.167},title:'知行书屋',task:'阅 · 心畅读',
    hint:'室内布置示意 · 走近活动桌按 E，靠窗可坐下阅读',welcome:'左边是成语接龙，右边是拼图，书架上的读本可在馆内阅读。'}
}


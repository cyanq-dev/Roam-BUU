import {MeshBasicMaterial} from 'three'
import {PI,HALF} from './math.js'
import {Brush} from './geometry.js'
import {student,pose} from './people.js'
import {booster,showcase} from './booster.js'
import {pitch,panel,print,plaster,curtain,ceiling,mural,diagnostics} from './robot-decor.js'
import {installMatch} from './robot-view.js'

// The 14 x 9 m playing surface is the fixed reference. Wall offsets and the
// furniture footprint are estimates from two views, not surveyed dimensions.
const W=18.2,H=3.54,D=13.3,back=-6.03,front=back+D,C=(back+front)/2
const dark=0x242731,chrome=0x92969a,cream=0xe0d9ca
function building(g){
 const wall=print(g,2048,404,plaster),drape=print(g,768,432,curtain)
 // A cutaway has a dark surround behind its outside edges at wide aspect ratios.
 const surround=g.own(new MeshBasicMaterial({color:0x0e1b25,toneMapped:false,fog:false}))
 panel(g,surround,0,-.12,0,120,90).rotation.x=-HALF
 g.box(0,H-.021,back-.056,W+.12,.05,.173,0x685f5b)
 const wallArt=print(g,1600,480,mural,true)
 panel(g,wall,0,H/2,back,W,H)
 panel(g,wallArt,0,1.956,back+.034,5.76,1.728)
 g.box(0,.108,back+.034,W,.17,.059,0x654635)
 g.box(0,H-.084,back+.136,W,.167,.26,cream)
 for(const s of [-1,1]){
    const x=s*3.724
    g.box(x,1.289,back+.048,1.496,2.54,.071,0x482925)
    g.box(x,1.25,back+.094,1.336,2.42,.059,s===1?0x211923:0x5a2b27)
    if(s===-1){
       g.box(x+.466,1.119,back+.154,.035,.298,.022,chrome)
       g.box(x+.406,1.137,back+.19,.164,.033,.057,chrome)
       g.box(x+.058,2.229,back+.157,.154,.056,.029,0xc0ab83)
    }else{
       g.box(x,1.314,back+.126,1.276,2.215,.016,0x252b37)
       g.box(x-.126,.223,back+.137,1.043,.336,.013,0x4c4242)
       g.box(x-.556,1.28,back+.158,.164,2.427,.11,0x3f2527)
    }
    g.box(x,2.709,back+.081,.5,.226,.113,0x262630)
    g.sign('安全出口',x,2.717,back+.142,.424,.144,{bg:'#055639',color:'#7dffba'})
    g.box(x+.91,1.12,back+.047,.112,.144,.056,0xfff6e7)
    const X=s*(W/2-.031)
    g.box(X+.04*s,H-.026,C,.182,.066,D,0x6c6661)
    panel(g,wall,X,H/2,C,D,H,-s*HALF)
    g.box(X-s*.048,.11,C,.078,.152,D,0x614436)
    for(const z of [-3.23,3.23]){
       panel(g,drape,X-.15*s,2.143,z,5.94,2.315,-s*HALF)
       g.box(X-s*.089,.946,z,.206,.074,5.97,0x7b6e58)
       g.box(X-s*.122,.582,z,.139,.616,1.42,0x787b75)
       for(let i=0;i<12;i++)g.box(X-s*.219,.278+i*.051,z,.092,.025,1.422,0xc4c1b7)
    }
    for(const z of [0,6.497]){
       g.box(X-.18*s,H/2,z,.43,H,.724,0xaf9c8b)
       for(let i=1;i<=5;i++)g.box(X-.401*s,i*.619,z,.014,.012,.725,0x786b5d)
       g.block(X-.2*s,z,.419,.744,H,'column')
    }
    for(const z of [-5.343,4.41]){
       const ax=s*8.388
       g.box(ax,1.175,z,.43,2.247,.684,0xd6d7cf)
       for(let i=0;i<7;i++)g.box(ax-s*.219,1.928+i*.042,z,.027,.019,.573,0x5e6466)
       g.box(ax-s*.22,1.692,z-.115,.015,.115,.091,0x989d9b)
       g.box(ax-s*.231,.135,z,.027,.078,.656,0x606061)
       g.block(ax,z,.43,.68,2.31,'ac')
       g.pole(ax,.337,z+.59,.104,.552,0xb62316)
       g.pole(ax,.651,z+.59,.037,.128,dark)
       g.box(ax,.703,z+.619,.043,.021,.174,dark)
       g.mark(ax,z,.991,1.61)
    }
 }
 // Frosted-glass panel and recessed fire cabinet either side of the doors.
 g.box(-6.192,1.54,back+.062,2.179,1.914,.108,0x473633)
 g.box(-6.192,1.538,back+.121,2.056,1.798,.014,0x6892b0)
 g.box(-6.192,1.944,back+.154,2.113,.068,.053,0x364152)
 g.box(-6.192,.587,back+.12,2.26,.074,.258,cream)
 g.box(5.772,1.307,back+.063,.838,1.374,.106,0xd9d7d9)
 g.box(5.772,1.309,back+.123,.687,1.209,.017,0x62555a)
 g.sign('消火栓',5.772,1.312,back+.136,.532,.154,{color:'#edc78e',bg:'#913523'})
 // The front wall, grid, bulkheads and projector move out of the broadcast
 // camera's way as one group. They still enclose the walkable interior.
 const shell=g.own(new Brush(g.stage,g.plan))
 g.group.add(shell.group)
 panel(shell,wall,0,H/2,front,W,H,PI)
 shell.box(0,.124,front-.042,W,.153,.07,0x58443a)
 const roof=panel(shell,print(g,1792,1344,ceiling),0,H,C,W+.05,D+.05)
 roof.rotation.x=HALF
 for(let j=-1;j<=1;j++)shell.box(j*5.68,H-.081,C,.877,.164,D,0xd6cfb8)
 for(let j=-1;j<=1;j++)shell.box(0,H-.085,C+j*5.69,W,.174,.744,0xd6cfb8)
 shell.pole(.54,H-.16,-.638,.036,.311,chrome)
 shell.box(.54,H-.31,-.638,.613,.177,.447,0xf1ece3)
 shell.box(.61,H-.311,-.407,.158,.09,.025,dark)
 shell.oval(.61,H-.31,-.375,.039,.039,.036,0x244058)
 shell.flush()
 return shell.group
}

function bench(g,x,z,seed,monitor){
 const light=0xd5a371,black=0x212229
 g.box(x,.854,z,2.359,.064,.672,light)
 g.box(x,.557,z-.233,2.127,.47,.054,dark)
 for(const s of [-1,1]){
    g.box(x+s*.98,.462,z,.062,.761,.079,black)
    g.box(x+s*.98,.102,z,.085,.082,.634,dark)
    g.beam(x+s*.98,.733,z,x+s*.98,.733,z-.313,.014,chrome)
 }
 g.block(x,z,2.345,.672,.9,'workbench')
 g.mark(x,z,3.461,1.453,0,0x18120f,.072)
 for(const s of [-1,1])g.mark(x+s*.98,z,.44,1.12,0,0x13100f,.074)
 for(const offset of [-.67,.48]){
    const a=x+offset
    g.box(a,.901,z,.448,.031,.286,black)
    for(let j=0;j<5;j++)g.box(a,.918,z-.088+j*.029,.382,.004,.022,0x484a4f)
    g.box(a,.92,z+.094,.113,.007,.061,0x6a6d76)
    g.box(a,1.061,z-.141,.464,.288,.019,0x131721)
    panel(g,monitor,a,1.066,z-.129,.434,.246)
    g.oval(a+.304,.91,z+.038,.042,.022,.068,black)
    g.box(a+.297,.891,z,.183,.008,.23,0x274052)
    g.beam(a+.203,.913,z-.108,a+.268,.942,z-.21,.006,dark)
    g.beam(a+.268,.942,z-.21,a+.291,.924,z-.043,.006,dark)
 }
 const w=x+.002
 g.box(w,.912,z-.21,.229,.043,.116,0x49505e)
 for(let j=0;j<4;j++)g.box(w-.076+.046*j,.917,z-.149,.017,.012,.008,j%2?0x8ed585:0xfaba45,'bright')
 for(const dir of [-1,1]){
    let last=[w+.091*dir,.923,z-.199]
    for(const p of [[w+.29*dir,.928,z-.341],[w+.344*dir,.663,z-.366],[w+.44*dir,.171,z-.379],[w+.519*dir,.068,z-.476],[w+.874*dir,.068,z-.591],[w+1.132*dir,.068,z-.43],[w+1.128*dir,.068,z-.1]]){
       g.beam(...last,...p,.009,0x252932);last=p
    }
 }
 const a=student({seed}),side=seed===33?-.67:.48
 a.root.position.set(x+side,.061,z+.547)
 a.root.scale.setScalar(.991)
 g.group.add(a.root)
 a.root.traverse(o=>{if(o.geometry)g.own(o.geometry)})
 g.block(x+side,z+.547,.52,.441,1.67,'technician')
 g.mark(x+side,z+.547,1.12,.834)
 g.tickers.push((dt,t)=>{
    const v=t+seed,k=Math.max(0,Math.sin(v*.75))**5
    pose(a,0,0,v)
    a.chest.rotation.x=-.417+.22*k
    a.chest.rotation.y=.273*k
    a.head.rotation.x=-.15+.19*k
    a.head.rotation.y=-.423*k
    for(const {arm,fore,s} of a.limbs){
       arm.rotation.x=.629-.216*k
       arm.rotation.z=-s*.177
       fore.rotation.x=.878+Math.cos(12*v+s*2.133)*.053-.14*k
       fore.rotation.y=-s*.194
    }
 })
}
function displays(g){
 const monitor=print(g,512,288,diagnostics)
 bench(g,-4.376,5.846,33,monitor)
 bench(g,6.064,5.987,60,monitor)
 const robots=[]
 for(let i=0;i<2;i++){
    const type=i?'T2':'K1',x=i?3.379:1.545,z=5.456
    const robot=booster(g,type)
    robot.root.position.set(x,.065,z);robot.root.rotation.y=PI-.42
    g.group.add(robot.root)
    g.block(x,z,.579,.549,robot.height+.09,'booster')
    const plate=i?0x774425:0x124557
    g.box(x,.14,z-.401,.548,.158,.037,plate)
    g.sign('BOOSTER   '+type,x,.149,z-.423,.474,.107,{color:'#fff6e6'},PI)
    g.sign('BOOSTER   '+type,x,.149,z-.377,.474,.107,{color:'#fff6e6'})
    g.stations.push({x:x-.197,z:z-.349,r:1.328,kind:'robotDemo',label:type+' · 运行关节演示',index:i})
    robots.push(robot)
 }
 g.demonstrators=robots
 g.tickers.push((dt,t)=>{
    for(const [i,r] of robots.entries()){
       const seconds=r.demoAt===undefined?(t+i*4.2)%9:t-r.demoAt
       showcase(r,seconds)
       if(seconds>7&&r.demoAt!==undefined)r.demoAt=undefined
    }
 })
}

export function robotHall(g){
 g.plan.bounds={x:0,z:C,w:W-.224,d:D-.159}
 g.plan.indoorTop=H
 pitch(g)
 const cover=building(g)
 displays(g)
 installMatch(g,cover)
 g.stations.push({x:0,z:0,r:4.44,kind:'robotKick',label:'机器人足球 · 选择机型和赛制'})
 g.stations.push({x:-1.057,z:5.14,r:2.434,kind:'robotKick',label:'机器人足球 · 3 对 3 / 5 对 5'})
 g.stations.push({x:-3.645,z:5.174,r:1.44,kind:'robotKick',label:'调试台 · 进入机器人足球'})
 return {title:'综合楼 · 六层机器人足球场',spawn:{x:-1.21,z:6.428,yaw:.145},task:'机器人足球',
    hint:'场边或中圈 E 开赛 · 靠近机体看演示 · F 换层',welcome:'14 × 9 米中型场 · E 选择机型和赛制'}
}

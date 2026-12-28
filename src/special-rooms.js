import {PI,HALF} from './math.js'
import {brailleFor} from './braille.js'
import {installBoard} from './blackboard.js'

// Room numbers refer to actual destinations. The desk and exercises are
// game objects, not a claim about the equipment used at the branch.
export function touchStation(g,table){
 table(g,0,4.69,3.92,1.17,0xd8b487)
 g.box(0,1.446,4.342,2.156,1.122,.132,0x193537)
 g.box(0,1.441,4.405,2.082,1.058,.011,0x215352)
 g.sign('六点练习',0,1.781,4.428,1.527,.25,{color:'#fff4d7',spacing:.14})
 let i=0
 for(const ch of 'buu'){
   const x=(i++-1)*.558
   for(let n=0;n<6;n++){
      const up=brailleFor(ch).includes(String(n+1))
      g.oval(x+(n>2?.096:-.096),1.536-n%3*.162,4.426,.059,.059,up?.056:.007,up?0xf7d276:0x132928,up?'bright':'solid')
   }
 }
 g.box(0,.904,4.884,1.956,.092,.402,0x153536)
 for(let j=0;j<6;j++){
    const x=(j-2.5)*.292
    g.box(x,.962,4.909,.23,.067,.276,0xfce7b1)
    g.sign(String(j+1),x,1.003,4.912,.135,.142,{color:'#104342',tilt:-HALF,font:'latin'})
 }
 for(let j=0;j<3;j++)g.box(1.485,.91+.074*j,4.675,.636,.076,.457,j===0?0xc2854d:j===1?0xdfcfb3:0x72948b,'solid',-.116+j*.059)
 g.block(0,4.368,2.177,.202,2.146,'station')
 g.stations.push({kind:'dots',x:0,z:5.362,r:1.592,label:'六点练习 · 英语盲文字母'})
}
export function campusMeals(g,table){
 // Puhuangyu cafeteria, 2026-09 welcome and December solstice.
 const bronze=0x795139,soot=0x26252a,pale=0xf4dfad
 for(const s of [-1,1]){
   for(let i=0;i<5;i++){
      const z=-2.86+2.588*i
      g.box(s*9.318,2.018,z,.097,4.021,2.51,0x9cabb4,'glass')
      g.box(s*9.318,2.016,z-1.255,.142,4.139,.087,bronze,'trim')
      g.box(s*9.25,3.822,z,.071,.478,2.581,0x795537)
      g.box(s*9.235,.882,z,.116,.129,2.583,0xa85e4c)
      for(let j=0;j<5;j++){
         const u=z+(j-2)*.471
         for(const a of [-1,1]){
            g.box(s*9.205,3.822+a*.131,u,.05,.031,.431,pale)
            g.box(s*9.205,3.822+a*.056,u+a*.175,.046,.168,.031,pale)
            g.box(s*9.205,3.82+a*.018,u+a*.099,.047,.037,.179,pale)
         }
      }
   }
   g.block(s*9.44,1.926,.365,13.511,4.1,'wall')
   for(const z of [-3.982,1.076,6.323]){
      g.box(s*9.298,2.242,z,.64,4.483,.636,0xede6cf,'wall')
      for(const y of [.371,3.736,4.24])g.box(s*9.301,y,z,.671,.076,.667,bronze,'trim')
   }
 }
 for(let i=-31;i<=31;i++)g.box(0,4.449,i*.21+1.864,19.576,.111,.101,i%2?0x6e4131:0x683327)
 for(let j=0;j<4;j++)for(let a=0;a<4;a++){
   const z=-2.885+3.18*j,x=(a-1.5)*4.612
   g.box(x,4.221,z,2.689,.193,.415,soot)
   g.box(x,4.114,z,2.556,.026,.291,0xfff7d9,'bright')
 }
 for(const x of [-6.672,-2.323,2.323,6.672])for(const z of [-.918,2.269,5.49]){
    table(g,x,z,2.934,1.019,0xf2d8a2)
    for(const s of [-1,1]){
       g.box(x,.335,z+s*.808,1.816,.204,.22,0x666460,'trim')
       for(const d of [-1,1]){
          const u=x+d*.701,k=z+s*.802
          g.box(u,.263,k,.172,.433,.194,0x92928f,'trim')
          g.box(u,.474,k,1.118,.099,.558,pale)
          g.box(u,.744,k+s*.296,1.126,.601,.091,pale)
          g.seats.push({x:u,z:k,angle:s>0?PI:0,y:.525,kind:'餐椅'})
          g.block(u,k,1.127,.688,1.03,'seat')
       }
    }
 }
}
// The white projection screen, sliding blackboards, rear shades, wall
// monitors, partial glass openings and pale seat backs follow the photos
// labelled 210. The paired aisles and exact number of seats are illustrative.
export function steppedClass(g,door,table){
 const oak=0xa36446,rail=0x65564b,back=0xc0c5c1
 const wash=0x4a5a5b
 g.plan.terraces=[]
 for(let j=0;j<7;j++){
    const z=-3.862+j*1.46,d=j*.11
    g.plan.terraces.push({x:0,z:z-.66,half:9.91,h:d,d:j===6?4.61:1.46,angle:0,kind:'podium'})
    if(j>0){
       const dep=j===6?4.61:1.46
       g.box(0,d*.5+.037,z-.66+dep*.5,19.666,d,dep,0xd8cfbf,'stone')
       g.box(0,d+.039,z-.617,19.645,.022,.072,rail)
    }
    for(const s of [-1,1]){
       const left=s*5.239
       g.box(left,d+.858,z-.319,7.347,.083,.411,0xe9d4ae)
       g.box(left,d+.529,z-.492,7.336,.605,.073,j===0?0xc9b08a:back)
       g.block(left,z-.346,7.426,.488,d+.883,'desk')
       for(let i=0;i<8;i++){
          const x=left+(i-3.5)*.91
          g.box(x,d+.893,z+.602,.811,.698,.083,back)
          g.box(x,d+.517,z+.281,.747,.083,.585,0x7a8888)
          for(const a of [-1,1])g.box(x+a*.38,d+.658,z+.564,.044,1.138,.067,0x827d72)
          g.block(x,z+.296,.783,.714,d+1.193,'chair')
          g.seats.push({x,z:z+.281,angle:PI,y:d+.56,kind:'210 教室'})
       }
    }
 }
 // Keep an operable central aisle.
 for(let i=-8;i<=8;i++){
    const x=i*1.178
    g.box(x,2.594,8.649,1.178,4.694,.139,oak,'wall')
    g.box(x,2.98,8.54,.852,3.568,.086,0x292623)
    g.box(x,2.98,8.455,.749,3.447,.093,0xdbe5e6,'bright')
    g.box(x,3.557,8.384,.994,2.367,.096,0xb8b6b2,'wall')
 }
 g.box(0,2.816,8.214,2.293,1.297,.119,0x202328)
 for(const x of [-4.41,4.41])g.box(x,2.879,8.195,.57,.351,.484,0x27334d)
 g.box(0,2.044,-8.819,19.89,4,.223,0x954e33,'wall')
 g.box(0,2.451,-8.652,16.507,2.548,.121,wash)
 for(const s of [-1,1]){
    const x=5.417*s
    g.box(x,2.445,-8.564,5.316,2.399,.083,0x385644)
    g.box(x,2.432,-8.49,5.318,.038,.041,0xc2bfb8)
    g.box(x,3.854,-8.371,4.842,.094,.163,0xc2bfb8)
    g.box(x,2.674,-8.404,4.739,2.321,.072,0xe6e3d8)
 }
 g.sign('210　·　课堂练习',5.412,2.714,-8.32,3.771,.3,{color:'#423b39'})
 g.sign('随堂小测',-5.422,2.7,-8.329,2.442,.411,{color:'#305548'})
 installBoard(g,g.campusName+' · 210',0,2.469,-8.494,5.296,2.362,{x:1.639,z:-7.815,r:2.439})
 table(g,-2.555,-6.326,3.132,.861,0xd5b892)
 g.box(-2.555,.571,-5.861,3.138,.852,.125,0xccac7d)
 g.stations.push({x:-2.171,z:-5.376,r:1.769,kind:'quiz',label:'参加随堂小测'})
 return {spawn:{x:0,z:7.614,yaw:0},title:'2 层 · '+door.title,task:'课堂练习',hint:'室内示意 · 正中黑板写字，左侧讲台答题 · F 换层',welcome:'沿中央通道前往讲台，按 E 写板书或答题'}
}


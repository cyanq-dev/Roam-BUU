import * as T from 'three'
import {labelTexture,planeGeo} from './geometry.js'
import {PI,HALF} from './math.js'
import {diningSeats,diningStudents} from './by-dining.js'

// Only the counter and exit details are visible in the walk. The room,
// table layout, serving combinations and interactions are an interpretation.
const service={
 name:'第十五食堂',
 stalls:[
   ['煎饼与面食',['煎饼','米线','水饺']],
   ['盖饭窗口',['梅菜扣肉饭','黑椒烤肉饭','香菇鸡肉饭']],
   ['自选菜',['烤鸡腿','小炒时蔬','鸡米花']]
 ],
 sides:['玉米','青菜','炒饭']
}
const white=0xfaf9ec,steel=0xbfc0bb,grey=0x888a86,stone=0xd9cec0,dark=0x31373d
const sauces=[0xba7635,0x7d9a34,0xebe389,0xd8ad4b,0x9e5029,0x629139,0xc77431,0xeee098]
function counter(g,x,i,glass){
 const width=3.204,metal=0xc6c8c4
 g.at(x,-3.769,0,()=>{
   g.box(0,.539,.147,width,.971,1.237,steel,'trim')
   g.box(0,.134,.766,width,.042,.068,grey)
   g.box(0,.781,.807,width,.511,.036,metal,'trim')
   g.box(0,.977,.847,width,.094,.213,grey)
   g.box(0,1.002,.194,width,.063,1.557,0xdad7d4,'trim')
   g.box(0,1.37,.784,width,.065,.12,metal,'trim')
   g.box(0,1.354,.474,width,.027,.693,0xb6d9d2,glass)
   g.box(0,1.183,.762,width,.312,.021,0xe2f7e7,glass)
   for(const k of [-1,1]){
      g.pole(k*(width/2-.038),1.984,.137,.042,2.061,steel,'trim')
      g.pole(k*(width/2-.038),1.162,.756,.023,.414,metal,'trim')
   }
   g.box(0,2.31,.137,width,1.238,.026,0xdaece8,glass)
   g.box(0,1.657,.134,width,.047,.048,metal,'trim')
   g.box(0,2.927,.134,width,.043,.046,metal,'trim')
   for(const x of [-1.257,1.183]){
      g.box(x,1.52,.056,.327,.247,.139,dark)
      g.box(x-.044,1.553,.132,.175,.086,.016,0x697fbb,'bright')
      g.box(x+.087,1.484,.132,.067,.066,.016,0xdcded7)
      g.box(x,1.373,.021,.081,.116,.063,grey)
   }
   // The left end displays bowls and wrapped condiments. The other spans
   // have two rows of inset rectangular metal pans and ladles.
   if(!i){
      for(let k=-1;k<=2;k++){
         const x=(k-.231)*.49,z=.274
         g.pole(x,1.113,z,.189,.133,k%2?white:0xbd7342)
         g.pole(x,1.197,z,.223,.041,white)
         g.pole(x,1.229,z,.188,.022,sauces[k+2])
         for(let m=0;m<5;m++)g.oval(x+g.rand(-.13,.13),1.249,z+g.rand(-.095,.097),.046,.021,.049,sauces[(k+m+4)%7])
      }
      g.box(-1.19,1.094,.283,.472,.141,.47,0xd7d4c8)
      for(let k=0;k<12;k++){
         g.box(-1.34+k%4*.102,1.21+.014*(k%3),.156+.104*Math.floor(k/4),.079,.21,.072,k%3===0?0x41646f:0xc33831)
      }
      for(const [k,word] of ['煎饼','米线','面条','水饺'].entries()){
         g.sign(word,(k-1.5)*.517,2.221,.173,.364,.691,{vertical:true,font:'kai',color:'#b8291c'})
      }
      for(const [k,num] of ['12','11'].entries())g.sign('◯ '+num,(k-.5)*1.602,2.747,.174,.342,.181,{font:'latin',color:'#be231b'})
      g.sign('现煮方便面',-1.19,1.994,.188,.64,.346,{bg:'#eab4a7',color:'#4e2823',font:'kai',padding:.097})
   }else{
      for(let j=0;j<6;j++)for(let n=0;n<2;n++){
         const x=(j-2.5)*.506,z=n*.471-.101,c=sauces[(5*i+j+n*4)%8]
         g.box(x,1.048,z,.487,.03,.451,0x93968f,'trim')
         g.box(x,1.072,z,.426,.029,.406,c)
         for(let k=0;k<24;k++){
            g.oval(x+g.rand(-.168,.168),1.087+g.rand(0,.043),z+g.rand(-.167,.167),.053,.027,.043,k%5?c:sauces[(j+k*3)%8])
         }
         if(j%3===1&&n===0){
            g.oval(x,1.143,z,.083,.031,.064,steel,'trim')
            g.beam(x+.071,1.141,z,x+.181,1.276,z-.282,.011,steel,'trim')
         }
      }
      for(let k=0;k<3;k++){
         const x=(k-1)*.657,y=2.031+.074*(k%2)
         g.box(x,y+.411,.165,.087,.039,.054,dark)
         g.sign(service.stalls[i][1][k],x,y,.171,.201,.713,{vertical:true,bg:'#f59fa6',color:'#452223',font:'kai'})
      }
      if(i===1)g.sign('盖 饭',0,2.696,.167,.859,.35,{font:'kai',color:'#a12523'})
   }
   const title=['米线、卤肉饭、煎饼、面条','盖饭窗口','自选菜'][i]
   g.box(0,3.221,.139,width,.566,.168,i===2?0x416883:0x9c2529)
   g.sign(title,0,3.243,.237,2.062,.283,{weight:700,spacing:.079,h:118})
   for(const k of [-1,1]){
      g.box(1.312*k,3.221,.237,.501,.526,.026,0xf6e4d2)
      g.shape(g.ventGeo,1.312*k,3.221,.259,.215,.207,1,0xfbfbeb)
      for(let j=0;j<9;j++){
         g.oval(1.312*k+.084*Math.sin(2.4*j),3.224+.111*Math.cos(2.4*j),.279,.061,.052,.018,sauces[(i*3+j)%8])
      }
   }
   g.stations.push({...g.point(0,1.438),kind:'tray',slot:i,r:1.824,service,label:service.stalls[i][0]+' · 选餐'})
 })
}

export function teacherDining(g){
 const W=11.182,D=12.271,H=3.727
 g.ventGeo=g.own(new T.CircleGeometry(1,23))
 const glass=g.own(new T.MeshPhongMaterial({transparent:true,opacity:.192,depthWrite:false,shininess:74}))
 g.plan.bounds={x:0,z:0,w:W-.149,d:D-.215}
 g.tile(0,0,W,D,stone,'pave',.041)
 g.box(0,H+.062,0,W,.123,D,white)
 for(let s of [-1,1]){
    g.box(0,H*.5,s*D*.5,W,H,.108,white,'wall')
    g.box(s*W*.5,H*.5,0,.11,H,D,white,'wall')
    g.box(s*(W*.5-.071),.564,0,.032,1.127,D,0xe9cf73)
    g.box(s*(W*.5-.088),.12,0,.039,.143,D,grey)
    g.box(s*5.175,H/2,-3.637,.74,H,.831,white)
    g.box(s*5.162,.655,-3.619,.762,1.309,.854,0xebd472)
    g.block(s*5.176,-3.537,.803,.915,H,'wall')
    for(let j=0;j<3;j++){
       g.at(s*W*.5,-.973+j*2.582,-s*HALF,()=>{
          g.box(0,2.169,.097,1.987,1.952,.053,grey)
          g.box(0,2.169,.137,1.924,1.831,.048,0xd8ebe4,'bright')
          g.box(0,2.169,.194,.04,1.878,.043,steel)
          g.box(0,2.591,.192,1.97,.037,.041,steel)
       })
    }
 }
 for(let i=-9;i<=9;i++){
    g.box(0,H-.015,i*.629,W,.02,.019,steel)
    g.box(i*.639,H-.012,0,.017,.013,D,steel)
    g.tile(i*.612,0,.008,D,0xaca795,'solid',.051)
    g.tile(0,i*.616,W,.008,0xaca795,'solid',.05)
 }
 for(let i=-1;i<=1;i++)for(let k=-2;k<=2;k++){
    g.box(i*3.201,H-.054,k*2.534,1.289,.086,.208,steel,'trim')
    g.box(i*3.201,H-.099,k*2.534,1.206,.07,.155,0xffffff,'bright')
 }
 g.at(0,D*.5,PI,()=>{
    g.box(0,1.68,.097,3.816,3.343,.16,steel)
    for(let i=0;i<4;i++){
       const x=(i-1.5)*.914
       g.box(x,1.257,.2,.882,2.381,.077,0xe7d8cc,'bright')
       g.box(x,2.906,.2,.882,.769,.077,0xffead9,'bright')
       g.box(x,1.336,.274,.066,.777,.072,grey,'trim')
    }
    // The walk looks outward through the back of the glazed title.
    const gold=g.own(labelTexture('第十五食堂',{font:'kai',color:'gold',shadow:true}))
    gold.repeat.x=-1;gold.offset.x=1
    g.shape(planeGeo,0,2.949,.274,2.144,.417,1,0xffffff,g.own(new T.MeshBasicMaterial({map:gold,transparent:true,depthWrite:false})),0,false)
    g.sign('安全出口',0,3.412,.288,.66,.238,{bg:'#25543b',color:'#80fb8e'})
    g.block(0,0,3.814,.526,3.352,'wall')
 })
 g.box(0,.602,-5.665,10.432,1.071,.756,steel,'trim')
 for(let i=-4;i<=4;i++){
    g.box(i*1.136,.57,-5.269,1.101,.968,.054,grey,'trim')
    g.box(i*1.136,.923,-5.2,.345,.047,.079,dark)
    g.box(i*1.136,1.21,-5.669,1.019,.137,.623,white)
 }
 for(let i=0;i<3;i++)counter(g,(i-1)*3.204,i,glass)
 g.block(0,-4.466,W,3.028,H,'counter')
 for(const x of [-3.754,-1.639,1.639,3.754])for(const z of [1.196,3.901])diningSeats(g,x,z)
 const tick=diningStudents(g,[0,10,22,23,26],[[-3.18,-4.641],[0,-4.652],[2.77,-4.631],[3.65,-4.722]])
 // A serving utensil at the chosen window dips and lifts a portion on pickup.
 const spoon=g.simple(g.own(new T.SphereGeometry(1,12,8)),g.own(new T.MeshLambertMaterial({color:0xd8ddde})),0,1.186,-3.56)
 spoon.scale.set(.097,.028,.1)
 const stem=g.simple(g.own(new T.CylinderGeometry(.014,.01,.451)),spoon.material,0,1.3,-3.713)
 stem.rotation.x=-1.056
 let elapsed=1.1
 spoon.visible=stem.visible=false
 function onServe(slot,food){
    stem.visible=spoon.visible=true
    elapsed=0
    spoon.position.x=stem.position.x=(slot-1)*3.204+(food-1)*.493
 }
 function lunch(t){
    tick(t)
    if(!spoon.visible)return
    if(!elapsed)elapsed=t||.0001
    const f=Math.min(1,(t-elapsed)/1.487),s=Math.sin(PI*f)
    spoon.position.y=1.146+s*.341
    spoon.position.z=-3.961+.847*s
    stem.position.y=spoon.position.y+.106
    stem.position.z=spoon.position.z-.185
    if(f>=1)spoon.visible=stem.visible=false
 }
 return {lunch,onServe,spawn:{x:0,z:4.778,yaw:0},title:'第十五食堂',task:'尝尝窗口的饭菜',hint:'室内示意 · 窗口点餐、入座用餐',welcome:'前往煎饼、盖饭或自选菜窗口，按 E 选餐。'}
}

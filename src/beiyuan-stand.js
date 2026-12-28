import {PI,HALF} from './math.js'
import {bleacher as S,standStep} from './levels.js'
const blue=0x3381c7,azure=0x61a5d8,steel=0xdadeda,concrete=0xb6b6b4,white=0xeeeae2

function guard(g,x,z,w,angle,y,h=S.top,closely=false){
 g.at(x,z,angle,()=>{
    for(const v of closely?[.024,.988]:[.318,.613,.987])g.box(0,y+v*.993,0,w,.039,.036,steel,'trim',0,false)
    const n=Math.ceil(w/(closely?.166:.957))
    for(let j=0;j<=n;j++)g.pole((j/n-.5)*w,y+.497,0,closely?.014:.025,1.009,steel,'trim',closely?.014:.025,false)
    g.block(0,0,w,.061,h+.989,'rail')
 })
}
function lantern(g,x){
 g.pole(x,3.221,-.4,.071,2.393,steel,'trim')
 g.box(x,4.195,-.4,.389,1.094,.426,0xe2dbca,'trim')
 g.box(x,4.212,-.178,.297,.908,.039,0xfaeed5,'light')
 for(let k=-1;k<=1;k++)g.box(x+.077*k,4.212,-.142,.019,.936,.042,0xa09d91,'solid',0,false)
 g.box(x,4.785,-.402,.471,.094,.482,0xc6c5be)
 g.light(x,4.243,.16,27,8.4,0xffe0b7)
}
function hall(g){
 const {portal,platform,back}=S
 const wide=portal*2
 g.box(0,platform*.5,-back*.5,wide,platform,back,white,'wall')
 g.box(0,platform*.5,.014,wide,platform,.036,azure,'wall')
 g.sign('SPORTS',0,platform*.5+.033,.062,6.146,1.492,{font:'latin',spacing:.178,color:'#ebb316',padding:.028,weight:800})
 guard(g,0,.025,wide,0,platform,platform)
 g.block(0,-.069,wide,.179,platform,'wall')
 g.box(0,4.53,-3.889,6.783,3.571,1.526,white,'wall')
 g.block(0,-3.889,6.783,1.526,6.84,'wall')
 g.box(0,5.926,-3.077,6.169,.766,.146,0x736b61)
 g.box(0,5.944,-2.989,6.072,.682,.047,0x241e1f)
 for(const s of [-1,1]){
   g.box(s*3.739,4.513,-2.938,.416,3.568,.351,white,'wall')
   g.block(s*3.739,-2.938,.416,.351,6.45,'post')
   g.box(s*3.74,5.792,-2.704,.299,.19,.144,0x414445)
   g.box(s*3.74,5.792,-2.627,.26,.15,.026,0xffecc6,'light')
   g.light(s*3.719,5.7,-2.29,28,7,0xffdb9d)
   guard(g,s*portal,-1.058,2.102,HALF,platform,platform)
   g.block(s*portal,-2.445,.063,.758,platform-.049,'wall')
 }
 g.box(0,6.5673,-1.81,9.394,.5564,4.261,0x737c84,'trim')
 g.box(0,6.276,-1.817,9.198,.035,4.036,white,'wall')
 g.block(0,-1.81,9.39,4.261,6.845,'canopy',0,6.259)
 for(let i=-3;i<=3;i++)g.box(i*1.247,6.252,-1.822,.014,.017,4.021,0x726c61,'solid',0,false)
 for(let i=0;i<5;i++)g.box(0,6.252,-.521-i*.72,9.18,.016,.014,0x726c61,'solid',0,false)
 for(let u of [-2.638,-.86,.86,2.638])g.pole(u,6.231,-1.639,.069,.033,0xf7efd9,'light')
 g.mark(0,-.729,10.382,5.952)
}
// Line athletes on the face of the banks, independent of the temporary
// red event banners in the school photographs.
function sportDraw(g,x,i){
 const c=0xe2efee
 const a=[-.714,-.28,.265,.508,.796][i%5]
 g.oval(x+.099,1.588,.068,.118,.131,.023,c,'solid',false)
 const line=(p,q,f,h)=>g.beam(x+p,q,.066,x+f,h,.066,.037,c,'solid',false,false)
 line(.076,1.352,-.073,.971)
 line(-.073,.971,-.23+a*.14,.696)
 line(-.23+a*.14,.696,-.532+a*.16,.582+a*.212)
 line(-.073,.971,.24-.133*a,.695+a*.214)
 line(.24-.133*a,.695+a*.214,.301+a*.36,.382+a*.084)
 line(.08,1.291,-.17,1.36+a*.175)
 line(-.17,1.36+a*.175,-.446,1.435+a*.366)
 line(.08,1.291,.285,1.12-a*.268)
 line(.285,1.12-a*.268,.511,1.399-a*.322)
 if(i===2||i===4)g.oval(x+.668,1.534-a*.322,.068,.112,.112,.016,c,'solid',false)
}
function bank(g,s){
 const {portal,bank,col,platform,walkway,top,landing,turn,lip,back,end,rows,aisle,last,centre}=S
 const z=(bank+portal)*.5,w=bank-portal,run=landing/12
 // The three surfaces meet at the same level. The intermediate landing
 // admits spectators to the blue bank without crossing the rostrum.
 for(let i=1;i<=12;i++){
    const h=standStep(z,run*(i-.5),true)
    g.box(s*z,h*.5,-run*(i-.5),w-.007,h,run,concrete,'stone')
 }
 for(let i=0;i<=5;i++){
    const a=i===0?landing:turn+(i-1)*(lip-turn)/4,b=i===5?back:i===0?turn:turn+i*(lip-turn)/4
    const h=standStep(z,(a+b)/2,true)
    g.box(s*z,h*.5,-(a+b)*.5,w,h,b-a,concrete,'stone')
 }
 g.block(s*z,-.79,w,2.013,2.336,'noDrive')
 g.box(s*(bank+col)*.5,walkway*.5,-(back+aisle)*.5,col-bank-.004,walkway,back-aisle,white,'wall')
 for(let h of [.355,.917]){
    g.beam(s*bank,.065+h,0,s*bank,h+walkway,-landing,.026,steel,'trim')
 }
 g.block(s*bank,-landing*.5,.076,landing-.143,walkway+.995,'rail')
 for(let j=0;j<=4;j++)g.pole(s*bank,.518+.06+(walkway-.06)*j/4,-landing*j/4,.018,.981,steel,'trim')
 const mid=(end+bank)/2
 g.box(s*mid,walkway*.5,-aisle/2,end-bank-.004,walkway,aisle,0xabaeaa,'stone')
 g.box(s*mid,walkway*.5,.021,end-bank,walkway,.055,azure,'wall')
 g.block(s*mid,.04,end-bank,.133,walkway+.989,'wall')
 guard(g,s*mid,.051,end-bank,0,walkway,walkway)
 guard(g,s*mid,-back,end-bank,0,top,top,true)
 guard(g,s*end,-back*.5,back,HALF,walkway,top)
 g.block(s*end,-back*.5,.071,back,top+.96,'wall')
 for(let j=0;j<6;j++)sportDraw(g,s*(bank+1.588+j*3.055),j)
 for(let j=0;j<2;j++)lantern(g,s*(7.986+j*14.25))
 const label=s>0?'知行合一':'学以致用'
 for(let j=0;j<4;j++){
    const x=s*(8.186+4.108*(s>0?j:3-j))
    g.box(x,top+.48,-back+.059,1.082,.925,.062,0x8f4652)
    g.sign(label[j],x,top+.486,-back+.107,.91,.928,{padding:.047,font:'kai'})
 }
 for(const [a,b,n] of [[col,centre-.655,rows],[centre-.655,centre+.655,rows*2],[centre+.655,last,rows],[last,end,rows*2]]){
    const run=(back-aisle)/n,u=(a+b)*.5,seat=n===rows
    for(let j=0;j<n;j++){
       const d=aisle+(j+.5)*run,v=standStep(u,d,true)
       g.box(s*u,v/2,-d,b-a,v,run+.001,seat?(j%2?0x2475bb:blue):concrete,seat?'solid':'stone')
       if(!seat)continue
       g.box(s*u,v-.021,-d+run/2,b-a,.043,.033,0x539ed8,'solid',0,false)
       const count=Math.max(1,Math.floor((b-a)/.858))
       for(let k=0;k<count;k++){
          const x=s*(a+(b-a)*(k+.5)/count)
          g.seats.push({...g.point(x,-d+.082),angle:g.origin.angle,y:v+.024,kind:'西看台 · 第 '+(j+1)+' 排'})
       }
    }
 }
}
export function grandstand(g){
 const a=g.plan.byStand
 g.at(a.x,a.z,a.angle,()=>{
    hall(g)
    for(const s of [-1,1])bank(g,s)
    g.block(0,-S.back,S.end*2,.097,S.top+1.216,'wall')
 })
}

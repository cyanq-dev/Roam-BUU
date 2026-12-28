import * as T from 'three'
import {HALF,PI} from './math.js'
import {keycap as K} from './icons.js'

// From the visitor's route (20–42 s): cold chest, a narrow bread aisle,
// bottles at right angles and a counter shared with the street shop.
// Only the connections and equipment types are known. The aisles and
// shelves below are interactive scenery, not a survey of the retail unit.
const steel=0x939b9e,white=0xe2dfd8,green=0x23795e,ink=0x313a3e
const labels=[0xc33321,0x418150,0xf1be4e,0xd0d99a,0xb5632e,0x5b94a8]
function bottles(g,x,z,a,frame,seed){
 g.at(x,z,a,()=>{
    g.box(0,1.222,0,1.203,2.327,.818,frame)
    g.box(0,1.286,.417,1.078,1.828,.132,0x677071)
    g.box(0,1.304,.512,1.038,1.728,.082,0x494f55)
    for(const s of [-1,1]){
       g.box(s*.552,1.292,.594,.061,1.833,.37,frame)
       g.box(s*.504,1.295,.701,.021,1.811,.025,0xe6ffff,'bright')
    }
    for(let i=0;i<6;i++){
       const y=.419+i*.291
       g.box(0,y,.644,1.112,.026,.294,white)
       const tone=labels[(i+seed)%6]
       for(let j=-4;j<=4;j++){
          const x=j*.111
          g.pole(x,y+.104,.658,.043,.182,i%2===0?0x7f959b:0x613f32)
          g.pole(x,y+.121,.658,.045,.092,tone)
          g.pole(x,y+.211,.658,.031,.042,0xb2b5aa)
          g.pole(x,y+.236,.658,.026,.018,j%3?white:tone)
       }
    }
    g.box(0,1.286,.779,1.019,1.782,.016,0xb7dae6,g.materials.coolerGlass,0,false)
    g.box(.428,1.227,.811,.034,.384,.081,ink,'trim')
    for(let i=-4;i<5;i++)g.box(i*.109,.214,.432,.064,.121,.047,0x4e4f4b)
    g.sign(seed%2?'冰饮':'果茶',0,2.279,.419,.538,.182,{spacing:.27})
    g.block(0,.23,1.225,1.286,2.386,'shelf')
 })
}
function bread(g,x,z,a){
 g.at(x,z,a,()=>{
    g.box(0,.917,0,2.478,1.723,.118,white)
    g.box(0,.165,.151,2.491,.177,.53,white)
    for(let i=0;i<5;i++){
       const y=.266+.31*i
       g.box(0,y,.184,2.49,.042,.534,0xebeae8)
       g.box(0,y+.014,.444,2.497,.063,.023,steel)
       for(let j=-4;j<=4;j++){
          const u=.266*j
          g.box(u,y+.018,.462,.142,.043,.023,0xfef2bb)
          if((i*11+j)%5===0)continue
          if(i%2===1){
             g.oval(u,y+.098,.216,.108,.084,.181,i===3?0x994527:0xc98045)
             for(let k=-1;k<=1;k++)g.box(u,y+.172,.216+k*.043,.072,.008,.021,0xe6c79a,'solid',.27)
          }else{
             g.box(u,y+.119,.231,.168,.18,.057,labels[(i+7+j)%6])
             g.box(u,y+.133,.261,.129,.068,.013,0xf6efde)
          }
       }
    }
    g.block(0,.151,2.516,.629,1.813,'shelf')
    g.mark(0,.178,3.323,1.935)
 })
}
function freezers(g){
 g.at(-3.776,2.36,HALF,()=>{
   const len=2.337
   g.box(0,.471,0,len,.808,.778,0xe5e6e1)
   for(let i=0;i<3;i++){
      const x=(i-1)*.748
      g.box(x,.886,0,.735,.117,.73,0x636968)
      for(let j=0;j<8;j++){
         const u=x+(j%4-1.5)*.156,d=(j<4?-.15:.15)
         g.box(u,.984,d,.152,.084,.25,labels[(i*3+j)%6],'solid',g.rand(-.07,.07))
         g.box(u,1.025,d,.114,.01,.063,white)
      }
      g.box(x,1.034,0,.736,.023,.76,0xc9dcec,g.materials.coolerGlass,0,false)
      for(let s of [-1,1]){
         g.box(x+s*.354,.951,0,.032,.2,.768,steel)
         g.box(x,.951,s*.377,.732,.198,.044,steel)
      }
    }
    g.sign('冷 饮',0,.54,.398,.62,.22,{color:'#477862'})
    g.block(0,0,len,.824,1.107,'shelf')
    g.stations.push({...g.point(0,.914),kind:'drink',r:1.255,name:'冰镇酸梅汤',label:'从冰柜取酸梅汤',toGo:true})
 })
}
function service(g){
 const x=0,z=-1.476
 g.box(x,.553,z,2.812,.997,.628,green)
 g.box(x,1.087,z,2.973,.091,.824,0xf9eee0,'stone')
 g.box(x,.92,z+.326,2.813,.049,.014,0xd1f9ed,'light')
 g.box(x,.674,z+.324,2.782,.395,.018,0x348668)
 for(let j=0;j<53;j++)g.box((j-26)*.052,.283,z+.318,.024,.414,.036,0x58aa93)
 g.sign('校内取茶',x,.682,z+.34,1.082,.257,{weight:700,spacing:.24})
 for(let i=0;i<2;i++){
    g.box(i?2.82:-2.82,1.59,z,2.818,3.162,.246,0xd3cdbf,'wall')
    g.box(i?1.384:-1.384,1.68,z+.137,.123,2.773,.092,0xc2c4bd,'trim')
    const cx=(i?1:-1)*1.057
    g.box(cx,.582,z-1.452,.769,1.08,1.846,steel,'trim')
    g.box(cx,1.637,z-1.67,.64,1.015,.679,0x7c7e78,'trim')
    g.box(cx,1.781,z-1.312,.561,.28,.093,ink)
    g.pole(cx,1.4,z-1.224,.026,.208,ink)
    for(let j=-2;j<=2;j++){
       const a=cx+j*.117
       g.pole(a,1.219,z-.851,.051,.164,white)
       g.pole(a,1.231,z-.851,.053,.092,green)
    }
    for(let k=0;k<3;k++)g.box(cx,2.237+k*.102,z-1.297,.444,.066,.46,0x56665a)
 }
 g.box(0,2.922,z,2.87,.486,.29,0x277858)
 g.sign('茶饮窗口',0,2.929,z+.153,1.482,.318,{spacing:.204,weight:600})
 g.box(0,2.036,-4.424,2.918,2.38,.061,0xb8d3d4,'bright')
 for(let j=-2;j<=2;j++)g.box(j*.714,2.026,-4.38,.063,2.387,.062,green)
 g.box(0,.583,-3.917,2.786,1.077,.726,0x946951,'wall')
 g.box(0,1.161,-3.911,2.791,.109,.872,white)
 g.box(0,2.483,-3.947,1.624,.541,.166,green)
 g.sign('奶茶   鲜果茶   咖啡',0,2.486,-3.857,1.471,.163,{spacing:.066})
 g.box(1.048,1.307,z,.377,.354,.176,ink)
 g.slopeBox(1.049,1.334,z+.093,.319,.164,.043,.052,0x8db5aa)
 g.block(x,z-1.489,8.506,3.786,3.178,'counter')
 g.stations.push({x,z:z+.923,r:1.622,kind:'milkTea',label:'窗口点单 · 调配一杯饮料'})
}

export function marketSpace(g){
 g.materials.coolerGlass=g.own(new T.MeshPhongMaterial({transparent:true,opacity:.19,depthWrite:false,shininess:81}))
 const w=8.412,d=9.041,h=3.177
 g.plan.bounds={x:0,z:0,w:w-.15,d:d-.15}
 g.tile(0,0,w,d,0xb49280,'pave',.042)
 g.box(0,h,0,w,.1,d,0xfaf7f3)
 for(let s of [-1,1]){
   g.box(0,h*.5,s*d*.5,w,h,.126,white,'wall')
   g.box(s*w*.5,h*.5,0,.12,h,d,white,'wall')
   g.box(s*w*.5,.112,0,.145,.19,d,steel)
 }
 for(let i=-5;i<=5;i++){
    g.box(i*.788,h-.064,0,.011,.008,d,0xb4b4b4)
    g.box(0,h-.064,i*.823,w,.008,.01,0xb4b4b4)
 }
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    g.pole(i*1.577,h-.082,j*1.645,.093,.031,0xe3e1cf)
    g.pole(i*1.577,h-.106,j*1.645,.079,.02,0xfff8da,'bright')
 }
 g.box(0,1.427,4.421,1.884,2.738,.071,0xa4a59b)
 for(let s of [-1,1]){
    g.box(s*.461,1.534,4.368,.834,2.28,.067,0xbacac8,'bright')
    g.box(s*.117,1.286,4.264,.041,.429,.074,steel)
 }
 g.sign('出口',0,2.915,4.375,.677,.233,{bg:'#177e66'},PI)
 service(g)
 freezers(g)
 bread(g,1.525,1.906,-HALF)
 bread(g,-1.561,1.931,HALF)
 bottles(g,2.232,-.994,0,0x9e222a,1)
 bottles(g,3.471,-.994,0,0x226355,3)
 bottles(g,3.733,.619,-HALF,0xa12c2b,2)
 bottles(g,3.727,1.87,-HALF,0x276c55,4)
 bottles(g,-2.248,-.994,0,0x31754b,5)
 bottles(g,-3.492,-.994,0,0x235a43,1)
 for(let j=0;j<3;j++)for(const i of [0,1]){
    const y=j*.301+.216
    g.box(-3.761,y,.543+i*.424,.653,.291,.411,0x2d875c)
    g.box(-3.429,y+.026,.543+i*.424,.021,.103,.418,0xeceae2)
 }
 g.block(-3.73,.745,.738,.838,.978,'shelf')
 g.stations.push({x:1.943,z:.339,kind:'drink',name:'柠檬水',toGo:true,r:1.302,label:'饮料柜 · 拿一瓶柠檬水'})
 return {spawn:{x:0,z:3.793,yaw:0},title:'小卖部与茶饮窗口',task:'点单',hint:'陈设示意 · 正前方点单，左右两侧取冷饮',welcome:'直走到绿色窗口点单，也可以走到两边的冰柜挑饮料。'}
}

const list=[['茉莉奶茶','鲜奶 · 茉莉绿茶','#e7ae69'],['西柚果茶','红柚 · 青柠','#e4754d'],['冷萃咖啡','咖啡 · 冰水','#996249']]
const sugar=['不加糖','少糖','标准糖'],cold=['去冰','少冰','正常冰']
function menu(ui){
 const {base,sweet,ice}=ui.order
 const opts=(name,val,idx,sel)=>`<button data-do="mix:${name+idx}" aria-pressed="${idx===sel}" class="${idx===sel?'selected':''}">${val}</button>`
 ui.panel.innerHTML=`<section class="marketMenu">
  <header><span>北苑　/　校内窗口</span><button data-do="close">关闭 ${K('Esc')}</button></header>
  <div class="teaIntro"><div><h2>今天喝什么？</h2><p>按 1–3 选饮料，S 调糖量，I 调冰量。</p></div>
    <svg width="81" height="100" viewBox="0 0 76 96" aria-hidden="true"><path d="M43 46L54 4" stroke="#28403b" stroke-width="6" stroke-linecap="round"/><path d="M10 22L17 86Q36 94 59 86L65 22Z" fill="${list[base][2]}"/><path d="M15 45L17 68H60L63 45Z" fill="#186047"/><path d="M40 65Q50 35 27 54Q20 64 40 65" fill="#eff1ce"/><rect x="6" y="18" width="63" height="8" rx="3" fill="#294439"/></svg>
  </div>
  <div class="teaOptions">${list.map(([title,desc],i)=>opts(0,`<b>${i+1}　${title}</b><small>${desc}</small>`,i,base)).join('')}</div>
  <h3>糖量　${K('S')}</h3><div class="teaOptions">${sugar.map((s,i)=>opts(3,s,i,sweet)).join('')}</div>
  <h3>冰量　${K('I')}</h3><div class="teaOptions">${cold.map((s,i)=>opts(6,s,i,ice)).join('')}</div>
  <button class="orderTea" data-do="mix:9">取杯　${K('Enter')}</button>
  <p>游戏菜单 · 饮品可带到室外按 Y 品尝</p>
 </section>`
}
export function getTea(ui){
 ui.order={base:0,sweet:1,ice:1}
 ui.pause('lesson')
 menu(ui)
}
export function mix(ui,n){
 const g=ui.G,s=ui.order
 if(!s||g.room?.door.kind!=='market')return
 if(n===9){
    const name=list[s.base][0]+' · '+sugar[s.sweet]+cold[s.ice]
    ui.close()
    g.life.tray={name,kind:'drink',toGo:true,recipe:s.base}
    g.audio.success()
    g.note('已取'+name,'按 Y 品尝，或按退格键带到室外','check')
    return
 }
 if(n<3)s.base=n
 else if(n<6)s.sweet=n-3
 else s.ice=n-6
 menu(ui)
 ui.panel.querySelector('[data-do="mix:'+n+'"]')?.focus({preventScroll:true})
}
export function chooseTea(ui,code){
 if(code==='Escape')ui.close()
 else if(/^Digit[1-3]$/.test(code))mix(ui,Number(code.slice(-1))-1)
 else if(code==='KeyS')mix(ui,3+(ui.order.sweet+1)%3)
 else if(code==='KeyI')mix(ui,6+(ui.order.ice+1)%3)
 else if(code==='KeyE'||code==='Enter')mix(ui,9)
}

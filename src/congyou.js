import * as T from 'three'
import {canvasTexture,planeGeo} from './geometry.js'
import {PI,HALF,random} from './math.js'
import {diningStudents} from './by-dining.js'
import {tastingTable} from './cupping.js'

// From the 2023 TC alumni meeting, 2026 cup tasting and the B1 walkthrough.
// Photographs establish the fixtures, adjacency of the screen, inner door
// and frosted panels, and which way the counter faces. Paths, table count
// and clearances are designed for play, not a surveyed basement plan.
const ivory=0xeee9dc,ash=0xa18261,wood=0x8a4627,espresso=0x46271c,black=0x28242a,metal=0xb8b2a5
const w=11.42,d=12.64,h=3.381,x0=-1.3,z0=.564

function varnish(g){
 const rng=random(21977)
 const map=g.own(canvasTexture(1536,768,(c,W,H)=>{
   for(let j=0;j<6;j++){
     const y=j*128
     c.fillStyle=['#9f542c','#a25631','#a85c32','#97502d','#a15630','#a85d32'][j]
     c.fillRect(0,y,W,128)
     c.save();c.beginPath();c.rect(0,y,W,128);c.clip()
     const cx=rng(270,1274),cy=y+rng(24,104)
     for(let i=0;i<620;i++){
        const x=rng(-775,1525),end=x+rng(52,827)
        const r=y+rng(-9,134),bend=rng(-3,3)
        c.beginPath()
        for(let k=0;k<=30;k++){
           const u=x+(end-x)*k/30,off=r-cy
           c.lineTo(u,r+bend*Math.sin(u*.013)+rng(-.78,.78)+Math.sign(off)*Math.exp(-(((u-cx)/174)**2+(off/32)**2))*17)
        }
        c.lineWidth=rng(.32,1.85)
        c.strokeStyle=rng()<.49?'#ffcf8315':'#360e0027';c.stroke()
     }
     for(let i=0;i<8;i++){
       c.strokeStyle='#3615002c';c.lineWidth=rng(.46,2.1)
       c.beginPath();c.ellipse(cx,cy,9+i*5,2+i*.918,0,0,PI*2);c.stroke()
     }
     c.restore()
     c.fillStyle='#411705';c.fillRect(0,y,W,1.5)
     c.fillStyle='#f3c585';c.fillRect(0,y+1.5,W,.7)
   }
 }))
 return g.own(new T.MeshStandardMaterial({map,roughness:.366,metalness:.051}))
}
function floorAndWalls(g){
 g.plan.bounds={x:0,z:0,w:w-.1,d:d-.1}
 g.box(0,-.013,0,w+.04,.1,d+.04,0x847b6c)
 for(let i=-7;i<=7;i++)for(let j=-8;j<=8;j++){
    g.tile(i*w/15,j*d/17,w/15-.004,d/17-.004,Math.abs(i)===6||[3,7].includes(j)?0xbdb8aa:0xeadfcb,'trim',.038)
 }
 g.box(0,h+.12,0,w+.32,.195,d+.21,0x81786a)
 for(let i=-38;i<=38;i++)g.box(i*.15,h-.042,0,.012,.095,d+.128,0xe1d5bc,'solid',0,false)
 for(let i=-42;i<=42;i++)g.box(0,h-.042,i*.15,w+.1,.094,.012,0xead9b7,'solid',0,false)
 for(let i=-2;i<=2;i++){
    g.box(i*2.25,h-.126,0,.047,.043,d-.38,metal)
    for(let k=-2;k<=2;k++){
      const x=i*2.25,z=k*2.437+.27
      g.pole(x,h-.233,z,.044,.176,0xebe4d9)
      g.pole(x,h-.324,z,.038,.008,0xffe6a6,'bright')
    }
 }
 for(const x of [-3.38,2.74])for(let k of [-2,1.8,4.19]){
   g.box(x,h-.101,k,.762,.039,.606,metal)
   for(let j=0;j<9;j++)g.box(x,h-.128,k-.228+j*.057,.613,.023,.031,0x675f55)
 }
 for(const s of [-1,1]){
    g.box(s*(w/2+.079),h/2,0,.139,h,d+.35,ivory)
    g.box(0,h/2,s*(d/2+.079),w+.211,h,.139,s<0?black:ivory)
    g.box(s*(w/2-.019),.12,0,.092,.167,d,ash)
    g.box(0,.12,s*(d/2-.019),w,.167,.092,s<0?black:ash)
 }
 // Frosted double door beside the display wall.
 g.at(w/2,-3.181,-HALF,()=>{
    g.box(0,1.25,0,2.09,2.509,.097,metal,'trim')
    for(let s of [-1,1]){
       g.box(s*.518,1.269,.061,.847,2.22,.042,0xe6e8d5,'bright')
       g.box(s*.118,1.13,.107,.033,.456,.063,black)
       for(let i=0;i<7;i++)g.pole(s*(1.161+.079*i),1.678,.124,.071,3.196,(i%2?0x675348:0x887266))
    }
 })
 g.box(3.47,h/2,-5.88,2.033,h,.906,ivory)
 g.box(3.456,1.14,-5.402,1.196,2.289,.115,0x43332f)
 g.box(3.934,1.08,-5.298,.158,.024,.04,metal)
 g.box(4.873,1.085,-5.32,.737,2.094,.408,0xdfd5c2)
 for(let k=0;k<6;k++)g.box(4.873,2.025-k*.039,-5.108,.635,.027,.036,black)
 for(let j=-5;j<=5;j++)g.box(4.873,.629+j*.053,-5.104,.567,.016,.047,0xb1a58f,'trim',0,false)
 g.block(3.917,-5.957,3.025,1.263,h,'wall')
 g.at(-w/2,2.198,HALF,()=>{
    g.box(0,1.301,0,2.169,2.614,.11,espresso)
    for(let s of [-1,1]){
       g.box(s*.498,1.318,.071,.883,2.357,.062,0xc8cbc1)
       g.box(s*.122,1.034,.161,.046,.433,.06,metal)
    }
    g.sign('安全出口   EXIT',0,2.843,.093,1.192,.272,{bg:'#105343'})
 })
}
function projection(g,names){
 const cx=-1.724,cy=1.951,z=-6.217
 g.box(cx,cy,z-.061,5.572,2.115,.091,0x17191d)
 const map=g.own(canvasTexture(1440,540,(c,W,H)=>{
    c.fillStyle='#e8e0cb';c.fillRect(0,0,W,H)
    c.save();c.translate(240,0);W=960
    c.fillStyle='#f6f0dc';c.fillRect(0,0,W,H)
    c.fillStyle='#336559';c.fillRect(0,0,16,H)
    for(let i=0;i<4;i++){
       c.beginPath();c.arc(750,265,132+i*12,.71,PI*1.91)
       c.strokeStyle=['#ca844e','#d3a45d','#677442','#346c5c'][i]
       c.lineWidth=9;c.stroke()
    }
    c.fillStyle='#723e20';c.beginPath();c.ellipse(744,265,49,81,.451,0,2*PI);c.fill()
    c.strokeStyle='#f7e3bd';c.lineWidth=5;c.beginPath();c.moveTo(779,191);c.bezierCurveTo(708,248,786,269,711,338);c.stroke()
    c.fillStyle='#184537';c.font='bold 52px "Microsoft YaHei"'
    c.fillText('校园咖啡文化节',69,238)
    c.font='33px "Microsoft YaHei"';c.fillText('风 味 品 鉴    /    从 游',73,317)
    c.font='22px "Microsoft YaHei"';c.fillText('体验活动     ·     北京联合大学',74,408);c.restore()
 }))
 g.studio={screen:{x:cx,z},slides:{i:-1,map,names,photos:window.PLACES.map(src=>{const img=new Image();img.src=src;return img})}}
 const material=g.own(new T.MeshBasicMaterial({map,toneMapped:false}))
 g.simple(planeGeo,material,cx,cy,z,0,false).scale.set(5.5,2.062,1)
 for(let i of [-1,1])g.box(cx+i*.918,cy,z+.005,.013,2.064,.012,black)
 g.box(cx,cy,z+.005,5.51,.013,.011,black)
 g.box(cx,3.162,-2.04,.066,.231,.08,0x505061)
 g.box(cx,3.02,-2.04,.403,.139,.314,0xc6c5c2,'trim')
 g.box(cx-.112,3.016,-2.213,.092,.092,.039,0xd9f7ff,'bright')
 // The game remote lies on the front table, in sight of the whole screen.
 g.box(-1.996,.877,-2.591,.136,.071,.273,0x3b3836)
 for(let j=-2;j<=2;j++)g.box(-1.996,.917,-2.591+j*.04,.083,.011,.023,j===-2?0xd77055:ivory)
 g.stations.push({kind:'slides',label:'投影遥控器 · 播放校园影像',x:-1.179,z:-2.387,r:1.235})
}
function seat(g,x,z,s){
 const y=.495
 g.box(x,y-.026,z,.407,.052,.399,ash)
 for(let a of [-1,1]){
    const side=x+a*.186
    for(let b of [-1,1])g.beam(x+a*.21,.041,z+b*.226,side,y,z+b*.17,.021,ash)
    g.beam(side,y,z+s*.17,x+a*.212,.925,z+s*.243,.021,ash)
    g.beam(side,.546,z+s*.15,x-a*.205,.91,z+s*.232,.014,ash)
 }
 g.box(x,.926,z+s*.242,.483,.088,.053,ash)
 g.block(x,z,.427,.443,.97,'chair')
 g.seats.push({...g.point(x,z),y,angle:s>0?PI:0,kind:'木椅'})
}
function table(g,x,z,material,samples=false){
 const W=2.569,D=1.178
 g.at(x,z,0,()=>{
    g.box(0,.788,0,W,.098,D,wood,'trim')
    g.tile(0,0,W-.009,D-.008,0xffffff,material,.838)
    g.block(0,0,W,D,.838,'desk')
    g.mark(0,0,4.33,2.95)
    for(const s of [-1,1]){
       g.box(s*.96,.092,0,.147,.096,1.019,black)
       for(let k of [-1,1]){
          const z=.422*k
          g.beam(s*.965,.135,z,s*.92,.782,z*.649,.057,black)
       }
       for(let a of [-1,0,1])if(!samples||s<0)seat(g,.821*a,s*.86,s)
    }
    if(!samples){
       for(let k of [-1,1]){
          const dx=k*.599
          g.tile(dx,.23*k,.257,.317,ivory,'solid',.841,k*.158)
          g.box(dx-.083,.849,.241*k,.009,.011,.182,espresso,'solid',.055)
          g.pole(dx+.209,.905,.195*k,.048,.128,0xc69262)
          g.pole(dx+.209,.977,.195*k,.056,.018,ivory)
          g.pole(dx+.209,.992,.195*k,.046,.012,ivory)
       }
    }
 })
}
function cashDesk(g){
 // The column is next to the open end of the bar.
 const x=-2.694,z=3.04
 g.at(x,z,HALF,()=>{
    g.box(0,h/2,0,.947,h,.891,ivory)
    g.block(0,0,.95,.894,h,'column')
    g.box(0,.11,0,.98,.154,.96,metal)
    g.box(0,1.574,.458,.512,.618,.024,0xfff9e7)
    for(let i=0;i<5;i++)for(let s of [-1,1])g.box(.112*s,1.783-.103*i,.476,.168,.019,.014,0x634333)
    g.box(.003,.547,.807,.803,1.039,.586,espresso)
    g.box(0,1.09,.807,.851,.063,.621,wood)
    g.block(0,.794,.863,.621,1.128,'cabinet')
    g.box(0,1.341,.852,.465,.429,.089,0xe7b245)
    g.sign('今日推荐',0,1.428,.901,.385,.089,{color:'#543419'})
    g.sign('卤肉饭',0,1.262,.901,.28,.087,{color:'#543419'})
    // Original in-game cup emblem.
    g.at(-.485,0,-HALF,()=>{
       g.oval(0,2.402,0,.31,.31,.046,0x367461)
       g.oval(0,2.402,.031,.265,.265,.039,ivory)
       g.oval(0,2.402,.056,.251,.251,.032,0x367461)
       g.sign('从游',0,2.416,.101,.39,.188,{font:'kai',spacing:.052})
    })
 })
 const green=0x719045
 g.pole(-1.396,.295,3.434,.246,.499,ivory)
 g.pole(-1.396,.553,3.434,.202,.017,espresso)
 g.pole(-1.396,1.064,3.434,.033,1.15,espresso)
 g.block(-1.394,3.43,.523,.523,1.791,'tree')
 for(let j=0;j<3;j++){
    const x=-1.392+.175*(j===0?-1:j===1?1:0),y=1.12+.288*j
    g.beam(-1.396,.78,3.434,x,y,3.434,.012,espresso)
    g.oval(x,y,3.434,.211,.203,.211,green)
    for(let k=0;k<39;k++){
       const a=k*2.398,v=1-2*k/39,r=.189*Math.sqrt(1-v*v)
       g.oval(x+r*Math.cos(a),y+.189*v,3.434+r*Math.sin(a),.051,.047,.051,[green,0x87a456,0x678444,0x557332][k%4])
    }
 }
}
function bar(g,mat){
 const v=4.461,center=1.539
 g.at(center,v,PI,()=>{
    g.box(0,.521,0,6.031,.973,.777,espresso)
    for(let i=0;i<41;i++)g.box(.147*(i-20),.521,.399,.137,.922,.049,0x804423)
    g.box(0,1.043,0,6.127,.095,.903,wood)
    g.tile(0,0,6.118,.897,0xffffff,mat,1.092)
    g.block(0,0,6.136,.93,1.095,'counter')
    g.block(0,-1.151,6.134,1.378,2.684,'counter')
    const choices=[['拿铁',0xa76547,'drink'],['卤肉饭',0xb78441,'meal'],['鲜橙汁',0xffb233,'drink']]
    for(let i=0;i<3;i++){
       const a=(1-i)*1.804,[name,c,kind]=choices[i]
       g.box(a,1.277,.318,.827,.372,.076,black)
       g.sign(name,a,1.304,.371,.586,.183,{font:'kai',color:'#ffeac2'})
       if(i===1){
          g.pole(a+.646,1.149,.138,.192,.098,ivory)
          g.oval(a+.646,1.204,.138,.166,.051,.164,0xfff1c8)
          for(let k=0;k<12;k++)g.oval(a+.65+.109*Math.cos(k*2.395),1.239,.158+Math.sin(k*2.395)*.093,.043,.027,.04,k%4===1?0x849847:c)
       }else{
          g.pole(a+.604,1.229,.14,.096,.253,c)
          g.pole(a+.604,1.354,.14,.093,.014,i===0?0xf1dfbf:0xffcc55)
          if(!i)g.oval(a+.698,1.217,.147,.053,.063,.021,ivory)
          else g.beam(a+.589,1.333,.137,a+.541,1.489,.147,.006,ivory)
       }
       g.stations.push({...g.point(a,.905),kind,name,toGo:kind==='drink',carry:kind==='meal',r:1.326,label:'取一份'+name})
    }
    g.box(0,1.564,-1.801,6.162,3.12,.137,0x4e2e20)
    for(let j=-4;j<=4;j++)g.box(.757*j,1.561,-1.581,.061,3.15,.369,wood)
    const colors=[0x22453f,0x945326,0x491d17,0x393235,0x725547,0x866343]
    for(let j=0;j<5;j++){
       const y=1.059+.465*j
       g.box(0,y,-1.565,6.132,.056,.38,0x935633)
       if(j===4)continue
       for(let i=0;i<8;i++)for(let k=0;k<4;k++){
          const x=(i-3.5)*.757+(k-1.5)*.147
          if(i===6||i===7||g.rand()<.202)continue
          const c=colors[(k+i*13+j*31)%6],bh=g.rand(.132,.229)
          g.pole(x,y+.031+bh*.5,-1.535,.051,bh,c,'trim')
          g.pole(x,y+bh+.08,-1.535,.02,.132,c,'trim')
          g.pole(x,y+bh+.15,-1.535,.023,.029,0xb69454)
          g.pole(x,y+.12,-1.535,.054,.067,ivory)
       }
    }
    g.box(.783,1.354,-1.324,.942,.583,.457,0x595957,'trim')
    g.box(.783,1.418,-1.061,.803,.093,.13,metal)
    g.box(.783,1.123,-1.083,.938,.11,.231,black)
    for(let s of [-1,1]){
       g.box(.783+s*.201,1.344,-.977,.056,.13,.061,black)
       g.box(.783+s*.201,1.531,-1.087,.061,.043,.081,0xffd254,'bright')
    }
    g.box(2.269,2.187,-1.331,1.474,1.573,.083,black)
    g.sign('MENU',2.269,2.728,-1.278,.869,.227,{font:'latin',spacing:.078,color:'#f1dbad'})
    for(const [i,[name]] of choices.entries())g.sign(name,2.269,2.378-.328*i,-1.276,.678,.206,{font:'kai',color:'#eee8d2'})
 })
}
export function congyou(g,names){
 floorAndWalls(g)
 projection(g,names)
 const mat=varnish(g)
 cashDesk(g)
 bar(g,mat)
 table(g,x0,z0,mat,true)
 table(g,-3.124,-2.865,mat)
 table(g,1.359,-2.865,mat)
 table(g,2.795,.589,mat)
 tastingTable(g,x0,z0)
 const lunch=diningStudents(g,[3,6,10,14,18],[[.213,5.314],[3.424,5.295]],true)
 return {spawn:{x:-4.59,z:2.27,yaw:1.025},title:'B1 · 从游咖啡厅',task:'风味配对',hint:'室内示意 · 长桌试饮，吧台取餐，屏幕换片',welcome:'白瓷杯前按 E 挑战风味配对。到右手边的吧台取餐，Y 品尝。'}
}

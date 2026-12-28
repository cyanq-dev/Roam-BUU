import * as T from 'three'
import {canvasTexture} from './geometry.js'
import {perimeter} from './outlines.js'

// The two walls actually face each other. Ray/plane intersection locates
// A's signs in the B lobby glass. This is camera dependent, not a decal.
const textRows=[[['富强','民主'],['自由','平等'],['爱国','敬业']],[['文明','和谐'],['公正','法治'],['诚信','友善']]]
function reflectedWall(g){
 if(!g.stage.shared.phase)return 'glass'
 const A=g.plan.buildings.find(v=>v.passageSide==='A')
 const e=perimeter(A.ring)[A.passageIndex],cx=Math.cos(e.angle),cz=-Math.sin(e.angle)
 const plane=new T.Vector4(e.x-cz*.328,e.z+cx*.328,cx,cz)
 const map=g.own(canvasTexture(1350,1176,(c,W,H)=>{
    c.fillStyle='#98948e';c.fillRect(0,0,W,H)
    c.translate(W/2,H)
    c.scale(W/13.948,H/(A.height*3/11))
    c.fillStyle='#465261';c.fillRect(-1.624,-13,3.248,13)
    c.fillStyle='#3e4249'
    for(let y=0;y<13;y+=.76)c.fillRect(-7,-y,14,.014)
    for(let s of [-1,1]){
       for(let y of [3.47,6.84,10.21]){
          c.fillStyle='#b9b6ae'
          c.fillRect(s<0?-7:1.62,-y-.127,5.38,.254)
       }
       c.fillStyle='#7b2021'
       c.font='bold 0.736px "Microsoft YaHei",sans-serif'
       c.textBaseline='middle';c.textAlign='center'
       textRows[s<0?0:1].forEach((words,i)=>words.forEach((v,j)=>{
         c.fillText(v,4.299*s+(j-.5)*1.984,-7.66+i*1.577)
       }))
    }
 }))
 const m=g.own(g.materials.clearGlass.clone())
 m.onBeforeCompile=sh=>{
    g.materials.clearGlass.onBeforeCompile(sh)
    sh.uniforms.acrossFace={value:plane}
    sh.uniforms.entryMap={value:map}
    sh.fragmentShader='uniform vec4 acrossFace;uniform sampler2D entryMap;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 axis=acrossFace.zw;
        vec2 front=vec2(-axis.y,axis.x);
        float along=dot(acrossFace.xy-vP.xz,front)/min(-.005,dot(R.xz,front));
        vec3 hit=vP+along*R;
        vec2 card=vec2(.5+dot(hit.xz-acrossFace.xy,axis)/13.948,hit.y/12.191);
        vec3 colourA=texture2D(entryMap,clamp(card,vec2(.0),vec2(1.))).rgb;
        if(along>0.&&along<48.&&card.x>0.&&card.x<1.&&card.y>0.&&card.y<1.){
          float red=max(0.,colourA.r-colourA.g);
          outgoingLight=mix(outgoingLight,colourA*.445,(.43+1.65*red)*(1.-.88*night));
        }
        #include <opaque_fragment>
    `)
 }
 m.customProgramCacheKey=()=>'A-in-B'
 return g.materials.passageGlass=m
}
import {HALF} from './math.js'

// The two doors are on the returns of the A/B passage. The A inscription and
// its reflection in B are both visible on p.11 of BUU's 2027 examination notice.
// Wall ratios, tile count, width of the opening and railings are photo-based.
const frame=0xd8d6d1,steel=0xb9bbc1,ink=0x23304a,blue=0x516a7b
function handrail(g,x,z,span,y0,y1){
 const left=x-span*.5
 for(const h of [.59,.902])g.beam(left,y0+h,z,left+span,y1+h,z,.023,steel,'trim')
 const count=Math.ceil(span/1.34)
 for(let i=0;i<=count;i++){
   const y=y0+(y1-y0)*i/count
   g.pole(left+span*i/count,y+.455,z,.027,.91,steel,'trim')
   g.pole(left+span*i/count,y+.022,z,.056,.044,steel,'trim')
 }
 g.block(x,z,span,.081,1.092,'rail')
}
function portal(g,side,width,top){
 const A=side==='A'
 const paneW=(width-.44)/(A?3:4)
 const outer=.29,H=2.317
 g.box(0,top*.5,.289,width,top,.286,0x48515d,g.passagePane,0,false)
 for(const sign of [-1,1])g.box(sign*(width-.224)/2,top/2,.55,.225,top,.635,frame,'wall')
 g.box(0,top-.118,.566,width+.01,.24,.651,frame,'wall')
 g.box(0,outer+H+.049,.542,width-.411,.104,.242,0x454b50,'trim')
 const n=A?3:4
 for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*paneW
    g.box(x,outer+H/2,.526,paneW,H,.117,0x62666a,'trim')
    g.box(x,outer+H/2,.601,paneW-.09,H-.115,.052,0x687b8a,g.passagePane,0,false)
    const u=x+(i%2?-1:1)*(paneW*.5-.128)
    g.pole(u,outer+1.092,.71,.021,.83,steel,'trim')
    for(const h of [.718,1.45])g.box(u,outer+h,.664,.034,.034,.098,steel,'trim')
    g.box(x,outer+1.061,.636,paneW-.064,.084,.012,0x175a92)
 }
 g.box(0,top-.556,.472,.52,.339,.037,0xf2efeb)
 g.box(0,top-.757,.474,.52,.07,.041,0x174e80)
 g.sign('知行楼',0,top-.557,.507,.436,.164,{color:'#20252e',spacing:.043,h:98})
 // The small accessibility ramp stays outside the solid facade.
 const length=A?4.06:4.84
 g.box(0,.148,1.593,width+.36,.285,2.056,0xb6aea3,'stone')
 const r=width*.5+.18+length/2
 g.at(r,1.59,HALF,()=>g.incline(0,0,2.036,length,.292,.041,0xb0aaa1))
 handrail(g,r,2.595,length,.288,.052)
 handrail(g,r,1.012,length,.288,.052)
 if(A){
    g.at(-r,1.59,-HALF,()=>g.incline(0,0,2.036,length,.292,.041,0xb0aaa1))
    handrail(g,-r,2.595,length,.288,.052)
    handrail(g,-r,1.012,length,.288,.052)
 }
 g.light(0,3.72,1.38,26,9,0xffebcf)
 g.mark(0,1.7,width*1.75,4.73)
}
// Lower fin modules on either side of the bridge, then its glazed belt.
function fins(g,lo,hi,y0,y1,n,excludeFirst=false){
 const d=hi-lo,center=(hi+lo)/2,h=(y1-y0)/n
 if(d<.07)return
 const nb=Math.max(1,Math.round(d/1.42))
 for(let j=0;j<n;j++){
    if(excludeFirst&&j===0)continue
    const y=y0+j*h
    g.box(center,y+h*.5,.091,d,h,.157,blue,g.passagePane,0,false)
    for(let k=1;k<=2;k++)g.box(center,y+h*(k/3),.203,d,.04,.06,0x34475b,'solid',0,false)
    g.box(center,y+h-.103,.267,d,.199,.358,frame,'wall')
    // Recessed header. The triangular highlights in the exam photo come from
    // each short projection above the glass and its vertical return.
    g.incline(center,.415,d,.56,y+h-.28,y+h-.022,0xd8d9d9)
    for(let k=0;k<=nb;k++){
       const x=lo+d*k/nb
       g.box(x,y+.5*h,.349,.195,h,.477,0xcccbcd,'wall')
       g.box(x,y+.5*h,.61,.153,h,.059,0xe5e4de)
    }
 }
}
function values(g,w,h){
 const mid=1.624,d=w*.5
 for(const s of [-1,1]){
    const center=s*(d+mid)*.5
    g.box(center,h*.5,.136,d-mid,h,.309,0xb3afaa,'stone')
    const gap=(d-mid)/9
    for(let i=0;i<=9;i++)g.box(s*(mid+i*gap),h*.5,.294,.011,h,.008,0x6b6968,'solid',0,false)
    for(let i=1;i<=16;i++)g.box(center,h*i/16,.293,d-mid,.011,.011,0x7f7874,'solid',0,false)
    for(const y of [3.47,6.84,10.21])g.box(center,y,.294,d-mid,.254,.024,0xccc9c3,'stone')
    const lines=textRows[s<0?0:1]
    lines.forEach((words,i)=>words.forEach((text,j)=>{
       const x=center+(j-.5)*1.984,y=7.66-i*1.577
       const opts={color:'#87211d',h:165,shadow:true,padding:.018,spacing:.246}
       g.sign(text,x+.017,y-.027,.344,1.44,.737,{...opts,color:'#531e22'})
       g.sign(text,x,y,.37,1.44,.737,{...opts,color:'#ab2630'})
    }))
 }
 for(const u of [-5.44,-3.75])for(let i=-4;i<=4;i++)g.box(u,2.01+i*.074,.352,.588,.048,.122,0x625e57)
 g.box(-5.95,3.942,.366,.654,.633,.102,0xbecad6)
 g.sign('A 座',-5.95,3.94,.427,.543,.396,{padding:.047})
 g.box(-5.95,3.572,.364,.654,.107,.09,0x1e5385)
 g.sign('管理学院',-2.385,1.695,.357,1.192,.327,{color:'#182c48',h:142,shadow:true})
 g.sign('Management College',-2.385,1.452,.357,1.23,.093,{color:'#152841',font:'latin'})
 g.box(0,(h+2.7)/2,.127,2*mid,h-2.7,.257,0x718391,g.passagePane,0,false)
 for(let i=-1;i<=1;i++)g.box(i*mid/2,(h+2.7)/2,.287,.027,h-2.7,.027,ink,'solid',0,false)
 for(let j=0;j<=6;j++)g.box(0,2.96+j*(h-2.96)/6,.288,2*mid,.033,.036,ink,'solid',0,false)
}
export function passageDoor(g,side,w,u){
 g.passagePane=side==='B'?reflectedWall(g):'clearGlass'
 const h=u*3,t=w*.5,A=side==='A',half=A?6.974:2.306
 const span=2*half
 g.box(0,.183,.09,w,.365,.378,0x949597,'stone')
 for(let s of [-1,1])fins(g,s<0?-t:half,s<0?-half:t,.237,h,3)
 if(A)values(g,span,h)
 else fins(g,-half,half,.237,h,3,true)
 fins(g,-t,t,h,u*4,1)
 g.block(0,.186,w,.825,h,'facade')
 portal(g,side,A?3.322:span,A?3.428:u+.177)
}


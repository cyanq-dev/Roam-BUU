import {PI,HALF} from './math.js'
import {perimeter,section} from './outlines.js'
import {mass,obstacle} from './surface.js'

// 7A · BUU gallery 2609021618313255139, 2609021618300885384 and
// the 2027 graduate exam site guide, pp. 3, 4, 7. Dimensions inside
// a bay, metalwork and seasonal curtains are illustrative detailing.
const frame=0x4b555c,seal=0x363c41,glass=0x829394,panel=0xf5f6f7,limestone=0xbcae98
const dark=0x3d4549,metal=0xa2a8a8
const textures=[0x8b9d9c,0x9aa9a7,0x728889,0x92a2a3,0x6a7c7e,0xb3b7ae,0x75858a]
function doorstep(g,w,n,depth,lip,color){
 for(let j=0;j<n;j++){
    const L=depth*(n-j)/n
    g.box(0,.034+(j+.5)*lip,depth*.5-(depth-L)*.5,w,lip,L,color,'stone')
    g.box(0,.027+(j+1)*lip,L,w,.023,.046,0x8d8c85,'trim',0,false)
 }
}
// Doors have narrow grey handles and a transom. No exam signage or
// temporary security partitions from the photograph are kept in the game.
function leaf(g,x,z,base,w,h,n,name){
 g.at(x,z,0,()=>{
    const span=w/n,c=h*.205
    g.box(0,base+h/2,0,w+.193,h+.074,.148,dark)
    g.box(0,base+h-c*.5,.082,w,c-.08,.073,0x485457,'glass')
    for(let i=0;i<n;i++){
       const dx=(i+.5-n/2)*span,h1=h-c-.063
       g.box(dx,base+h1*.5,.117,span-.065,h1,.077,glass,'glass',0,false)
       g.box(dx,base+.48*h1,.188,span-.049,.296,.039,0x184877)
       g.box(dx,base+.056,.175,span-.056,.121,.074,metal,'trim')
       g.box(dx,base+h1- .039,.177,span-.056,.068,.072,metal,'trim')
       const hand=dx+(i%2?-.35:.35)*span
       g.box(hand,base+h1*.445,.249,.039,.597,.052,0xc2bab0,'trim')
       for(const y of [-.231,.231])g.box(hand,base+h1*.445+y,.206,.036,.035,.101,metal)
    }
    for(let i=0;i<=n;i++)g.box((i-n*.5)*span,base+h*.5,.165,.084,h,.115,metal,'trim')
    g.box(0,base+h-c,.174,w+.11,.075,.116,metal)
    g.sign(name,0,base+h-.267,.237,.787,.242,{bg:'#f0f2ee',color:'#274063'})
 })
}
function register(g,b,side,d){
 g.doors.push({...g.point(0,d),kind:b.indoors,name:b.name,yaw:-g.origin.angle,angle:g.origin.angle,
    roomPlan:'07A',span:b.unit*2*10.576,depth:b.d,side,caption:'教学楼 7A 座'+({north:'北门',south:'南门',east:'东门'})[side]})
}
function south(g,b,bay){
 const arch=bay*.811,w=bay*1.916,h=bay*.99
 g.box(0,h/2,.202,w,h,.349,0x706860,'wall')
 g.box(0,h/2,.39,arch,h,.064,0x443f3e)
 for(const s of [-1,1]){
    const panelW=(w-arch)/2,x=(arch*.5+panelW*.5)*s
    g.box(x,h*.5,1.024,panelW,h,1.40,0xe2dfd6,'wall')
    g.box(x,.906,1.104,panelW,1.782,1.365,limestone,'stone')
    g.box(x,2.752,1.75,1.239,1.867,.11,frame)
    g.box(x,2.756,1.813,1.089,1.735,.037,glass,'glass')
    g.box(x,2.751,1.856,.058,1.783,.082,frame)
    g.box(x,3.118,1.855,1.169,.077,.067,frame)
    const col=s*(arch*.5+.161)
    g.box(col,h*.5,1.264,.562,h,2.039,limestone,'stone')
    g.box(col,2.28,2.296,.452,.413,.043,0xe8e8e0)
    g.box(col,2.116,2.323,.455,.076,.033,0x225486)
    g.block(x,1.05,panelW,2.32,h,'column')
 }
 g.box(0,h-.074,1.318,w+.289,.39,2.376,0xebe9e2,'wall')
 for(let i=-1;i<=1;i++)g.pole(i*1.06,h-.301,1.467,.142,.068,0xf4e6c7,'light')
 g.sign('教学楼　南门',0,h-.064,2.516,1.07,.24,{color:'#40516a',bg:'#f1f2ee'})
 doorstep(g,arch-.082,3,2.183,.184,0xa8897e)
 leaf(g,0,.565,.586,arch-.255,3.011,4,'教学楼')
 g.block(0,.464,arch,.97,4.21,'entry')
 register(g,b,'south',2.81)
}
function north(g,b,bay){
 const w=bay*2.28,h=bay*.915
 g.box(0,h*.469,1.577,w-.115,h*.942,2.649,0x525b5e,'glass')
 for(const s of [-1,1]){
    g.at(s*w/2,1.951,HALF*s,()=>{
        g.box(0,h*.467,0,3.733,h*.951,.113,frame)
        g.box(0,h*.466,.077,3.595,h*.908,.063,glass,'glass')
        for(let k=-1;k<=1;k++)g.box(k*1.097,h*.468,.121,.068,h*.927,.053,metal)
        g.box(0,h*.711,.121,3.68,.059,.067,metal)
    })
 }
 g.box(0,h+.523,2.072,w+.425,1.476,4.473,0xd0cec3,'stone')
 g.box(0,h+1.297,2.112,w+.632,.147,4.629,0xdedcca)
 for(let i=-4;i<=4;i++)g.box(w*i/9,h+.483,4.317,.019,1.47,.012,0x888d8b)
 g.box(0,h-.218,2.22,w+.401,.102,4.003,0x8b918d)
 doorstep(g,w+1.31,1,4.533,.139,0xa9aaa2)
 leaf(g,0,3.617,.196,w-.138,h-.49,8,'教学楼')
 g.block(0,1.824,w,3.707,4.879,'entry')
 g.sign('7A',w*.445,h*2.05,.386,.967,.904,{color:'#e9eff1',bg:'#668296',font:'latin'})
 register(g,b,'north',5.115)
}
function east(g,b,bay,level){
 const w=bay*.917
 g.box(0,b.height/2,.051,w+.52,b.height,.077,panel,'wall')
 g.box(0,level*.522,.187,3.935,level*1.077,.31,0xd1cdc6,'wall')
 leaf(g,0,.421,.576,1.833,3.034,2,'东门')
 for(const s of [-1,1]){
    g.box(s*1.127,level*.5,.523,.323,level,.895,limestone,'stone')
    g.box(s*1.859,2.28,.423,.573,.449,.072,0xedeee8)
    g.box(s*1.859,2.075,.462,.574,.105,.047,0x1e496b)
 }
 doorstep(g,3.751,3,2.341,.183,0xbdb3a9)
 const ramp=bay*1.62
 for(let i=0;i<26;i++){
    const h=.532*(26-i)/26
    g.box(1.874+(i+.5)*ramp/26,h/2+.041,1.135,ramp/26+.001,h,1.667,0xb4ada7,'stone')
 }
 for(const z of [.335,1.919]){
    for(let i=0;i<=4;i++)g.pole(1.872+i*ramp/4,1.012-i*.134,z,.036,.975,metal,'trim')
    for(const h of [1.59,1.213,.838])g.beam(1.852,h,z,ramp+1.927,h-.53,z,.037,metal,'trim')
 }
 g.block(1.86+ramp/2,1.173,ramp,1.663,1.196,'railing')
 g.box(0,level+.402,.426,w+.305,.371,.857,limestone,'stone')
 for(let i=1;i<7;i++){
   const y=(i+.5)*level+.404
   g.box(0,y,.348,w,level,.831,frame)
   g.box(0,y,.788,w-.107,level-.169,.089,0x8e9da5,'glass')
   for(let j=-1;j<=1;j++)g.box(j*.25*w,y,.887,.078,level,.133,frame)
   g.box(0,y-.211,.877,w,.069,.142,frame)
   g.box(0,y+level*.465,.877,w,.129,.152,frame)
   if(i%2){
      for(const s of [-1,1]){
         g.box(s*w*.125,y+.486,.917,w*.24,1.41,.152,seal)
         g.box(s*w*.125,y+.486,1.019,w*.201,1.238,.031,0x787e75,'glass')
      }
   }
 }
 g.block(0,.42,w,.815,b.height,'column')
 register(g,b,'east',2.93)
}
// Gallery 0 and the eye-level view show narrow ribbed facing panels and
// blue-green pleated curtains. Retain the shared campus reflection and sky.
function lectureFinishes(g){
 const {wall,glass}=g.materials
 if(!g.stage.shared.frost){g.materials.lecturePane=glass;return wall}
 const face=g.own(wall.clone())
 face.customProgramCacheKey=()=>'7a-panels-1'
 face.onBeforeCompile=sh=>{
    wall.onBeforeCompile(sh)
    sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 at=plane/vec2(1.95826,.35834);
      vec2 gap=abs(fract(at+.5)-.5);
      vec2 pix=max(fwidth(at),vec2(.0001));
      vec2 groove=(1.-smoothstep(vec2(0.),pix+vec2(.005,.012),gap))*min(vec2(1.),vec2(.016,.033)/pix);
      float rib=cos(plane.y*133.0)*.053*(1.-smoothstep(.013,.026,fwidth(plane.y)));
      float pat=yardHash(floor(at));
      diffuseColor.rgb*=(1.017+rib+.044*pat-.249*max(groove.x,groove.y));
      #include <roughnessmap_fragment>`)
 }
 const pane=g.materials.lecturePane=g.own(glass.clone())
 pane.customProgramCacheKey=()=>'7a-glazing-1'
 pane.onBeforeCompile=sh=>{
    glass.onBeforeCompile(sh)
    sh.fragmentShader='#define BUU_LECTURE\n'+sh.fragmentShader
 }
 return face
}

function sash(g,x,y,z,w,h,tint,i,j){
 const mullion=0x747f83
 g.box(x,y,z,w+.064,h+.094,.084,seal,'solid',0,false)
 g.box(x,y,z+.061,w,h,.048,tint,'lecturePane',0,false)
 const bar=h*.218,count=w>5?12:w<2.5?4:6,part=w/count
 g.box(x,y+bar,z+.121,w,.064,.071,mullion,'solid',0,false)
 g.box(x,y-h*.505,z+.122,w+.043,.055,.119,0x838c8a,'solid',0,false)
 for(let k=0;k<=count;k++){
    const short=k%2!==0
    g.box(x+(k/count-.5)*w,y-(short?h*.14:0),z+.112,
          short?.046:.062,h*(short?.722:1)+.048,.086,mullion,'solid',0,false)
 }
 // Individual top-hinged leaves, with light catching the tilted glass.
 // Opening states are illustrative, not a permanent condition of the building.
 if(j>0&&(i*11+j*3)%5<2){
    const open=h*.677
    const k=(i+3*j)%(count-1)
    const qty=(j+i)%4===0?2:1
    for(let p=k;p<k+qty;p++){
       const xx=x+part*(p+.5-count/2)
       const hinge=y+bar-.037,reach=.236+.037*((i+j)%3)
       g.box(xx,hinge-.52*open,z+.133,part-.038,open,.028,0x29373a,'solid',0,false)
       g.slopeBox(xx,hinge-open*.5,z+.176+reach*.5,part-.052,.042,reach,-open,0x95a9b7,'clearGlass',false)
       for(const s of [-1,1])g.slopeBox(xx+s*(part-.044)*.5,hinge-open*.5,z+.18+reach*.5,
             .039,.058,reach,-open,mullion,'solid',false)
       g.box(xx,hinge-open,z+.182+reach,part-.019,.055,.079,metal,'trim',0,false)
    }
 }
}
// Visible west return of 7A from BUU panorama 2609021610432483733.
// Register in facade coordinates: north corner u=274, vertical stair
// glazing u=385. The panorama is blocked by 05 on the southern side.
// The transverse bar in the exam plan extends beyond the OSM rectangle.
// Keep the mapped foundation and street; don't infer any unseen bays.
export function lectureWest(g,w,h){
 const X=u=>(u-385)*w/222
 const simple=0xbac2c0,strip=0x626e6d
 const pane=(x,y,width,height,z,columns,rows)=>{
    g.box(x,y,z,width+.064,height+.074,.073,strip,'solid',0,false)
    g.box(x,y,z+.048,width,height,.039,0x819596,'glass',0,false)
    for(let j=0;j<=columns;j++)g.box(x+width*(j/columns-.5),y,z+.08,.047,height+.052,.053,panel,'solid',0,false)
    for(let j=0;j<=rows;j++)g.box(x,y+height*(j/rows-.5),z+.081,width+.045,.052,.057,panel,'solid',0,false)
 }
 // Six pairs are visible north of the stair and the first one to its south.
 // Long lower recesses and separately boxed top-floor windows.
 for(const [i,u] of [291,304,317,330,342,355,414].entries()){
    const x=X(u),v=(i%6)/5
    const lo=h*(.331-.057*v),hi=h*.727
    const d=w*.023
    g.box(x,(lo+hi)/2,.072,d+.17,hi-lo+.214,.097,simple,'solid',0,false)
    pane(x,(lo+hi)/2,d,hi-lo,.141,1,6)
    const step=w*.026
    const finX=x+d*.5+step*.5+.039
    for(const [a,b] of [[lo-.081,hi+.17],[h*.786,h*.911]]){
       const ht=b-a
       g.box(finX,(a+b)*.5,.241,step,ht,.426,0xd8dfdc,'wall')
       g.box(x,b-.024,.227,d+.072,.063,.395,0xf1f1ee,'wall')
       g.box(x,a+.011,.23,d+.089,.065,.417,0xabb8b9)
       g.box(x-d*.5-.052,(a+b)*.5,.187,.064,ht,.332,0xe5e6df)
    }
    pane(x,h*.848,d+.035,h*.108,.149,2,1)
    g.box(x,h*.858,.234,d+.039,.055,.06,panel,'solid',0,false)
 }
 // Glazed stair strip with narrow metal framing; the short southern
 // section beyond the visible return remains plain.
 for(const s of [-1,1]){
    g.box(s*w*.041,h*.5,.146,w*.009,h,.218,panel,'wall')
    g.box(s*w*.039,h*.5,.256,.054,h,.045,metal,'trim',0,false)
 }
 pane(0,h*.5,w*.057,h*.963,.208,3,11)
 for(const y of [.212,.386,.556,.732,.9])g.box(0,y*h,.281,w*.057,.119,.077,simple)
 for(const y of [.216,.761])g.box(0,h*y,.047,w,.085,.077,0x949f9b,'solid',0,false)
 // Only the two ground-floor openings visible in the photograph.
 for(const u of [315,339])pane(X(u),h*.149,w*.069,h*.069,.124,4,2)
 for(const u of [300,325,350]){
    g.box(X(u),h*.107,.186,w*.018,h*.216,.244,0xe1e1d9)
 }
}

export function lectureExterior(g,b){
 const h=b.height,unit=b.unit,level=h*(.914926975/7.02148184)
 const sill=.35*unit
 const left=b.upperLeft+g.plan.offset.x
 const core=section(b.ring,'x',left,Infinity)
 const west=section(b.ring,'x',-Infinity,left)
 const cladding=lectureFinishes(g)
 mass(g,core,0,h,panel,0xb6b2a7,cladding)
 mass(g,west,0,b.lowerRoof,panel,0xb6b2a7,cladding)
 obstacle(g,core,h);obstacle(g,west,b.lowerRoof)
 for(const e of perimeter(b.ring))g.at(e.x,e.z,e.angle,()=>{
    const w=e.len
    const front=Math.cos(e.angle)>.82,back=Math.cos(e.angle)<-.82
    const side=front?1:-1
    const center=(b.axis7+g.plan.offset.x-e.x)*side
    g.box(0,sill*.5,.056,w,sill,.146,limestone,'stone')
    g.box(0,sill+.01,.115,w,.058,.104,0xd7cfc6)
    if(!front&&!back){
       if(Math.sin(e.angle)>.87)east(g,b,unit,level)
       if(Math.sin(e.angle)<-.87)lectureWest(g,w,b.lowerRoof)
       const dy=Math.sin(e.angle)>0?h:b.lowerRoof
       for(let j=1;j<57;j++)g.box(0,sill+j*(dy-sill)/57,.042,w,.012,.038,0xbebdb8,'solid',0,false)
       return
    }
    const start=-8.5*unit
    for(let j=0;j<7;j++){
       const y=unit*(.588+j*.914927),wh=unit*(j===6?.431:.458)
       for(let i=0;i<17;i++){
          const x=center+side*(start+i*unit)
          if(!j&&Math.abs(x-center)<unit*1.8)continue
          const split=back&&Math.abs(x-center)<unit*.57
          if(split&&i===8)continue
          const span=(i===0?.555:.823)*unit
          const tint=textures[(i*5+j*3)%textures.length]
          sash(g,split?center:x,y,.079,split?unit*1.825:span,wh,tint,i,j)
       }
       const upper=(e.x-left)/Math.abs(Math.cos(e.angle))+w*.5
       const band=j>=5?upper:w,at=side*(w-band)*.5
       g.box(at,y-wh/2-.071,.081,band,.082,.152,0xdcdcd5,'wall',0,false)
       for(let k=0;k<5;k++){
         const yi=y+wh*.5+.12+k*level*.095
         if(yi<h-.103)g.box(at,yi,.014,band,.017,.044,0xb1b2ae,'solid',0,false)
       }
    }
    // Drainpipe axes correspond to the rhythm of the white panels in the
    // spring gallery. They are fitted independently of the window tint.
    for(const k of [-8.98,-5.896,-1.931,4.012,7.897]){
       const x=center+side*unit*k
       g.pole(x,h/2,.248,.074,h,0xe2e0d9,'solid',.074,false)
       for(let j=0;j<7;j++)g.pole(x,j*level+1.768,.248,.086,.087,0x817f75,'trim',.086,false)
    }
    const edge=side*(w/2-unit*.482),radius=unit*.51
    for(let i=-5;i<=5;i++){
       const a=i*PI/11,dx=edge+Math.sin(a)*radius,z=.08+radius*Math.cos(a)
       g.at(dx,z,a,()=>{
          const dw=radius*2*Math.tan(PI/22)
          g.box(0,h*.5,-.356,dw+.12,h,.947,panel,'wall')
          for(let j=0;j<7;j++){
             const y=unit*(.588+j*.914927)
             g.box(0,y,.147,dw,unit*.602,.061,0x778890,'glass',0,false)
             g.box(dw*.483,y,.186,.044,unit*.607,.076,0xb0b3ad,'trim',0,false)
             g.box(0,y+unit*.077,.19,dw,.052,.077,0xb4bcba,'trim',0,false)
             g.box(0,y-unit*.145,.195,dw,.044,.055,0x9facae,'trim',0,false)
          }
       })
    }
    g.block(edge,radius*.5,radius*2.03,radius+.39,h,'column')
    g.at(center,0,0,()=>front?south(g,b,unit):north(g,b,unit))
 })
 return {core,west}
}


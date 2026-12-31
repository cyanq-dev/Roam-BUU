import {DistantCrowd} from './distant-crowd.js'
import {faceRows,details,hairdo,headwear} from './portrait.js'
import {styleOf,paints,darks,shoes,hairs,faces,shade} from './style-book.js'
import * as T from 'three'
import {PI,HALF,TAU,clamp,lerp,damp,pick,random,wrap,dist,aim} from './math.js'
import {v3,radialTexture,decalMat,labelTexture} from './geometry.js'
import {waveNPC,props} from './poses.js'
import {Sculpt,bodyMaterial,group} from './sculpt.js'
import {hand,watch} from './hands.js'
import {advanceImpact,impactPose} from './impact.js'
import {defencePose} from './crowd.js'
import {runningLane,walkAgent,trackMetrics} from './mobility.js'

export const jackets=[0x1653a6,0xbd4830,0x215c55,0x3a3648,0x966c37,0x61759e]
const sneakers=0xf1eee3,cord=0xd5d7ce,leather=0x31373b,pack=0x27343f,zip=0xb89452,sole=0xc2bbaa
const hairColors=[0x201d1b,0x272426,0x311f18,0x33251e,0x211f1f]
const skins=[0xe5ae8b,0xdfa783,0xf1c0a0,0xc7885d]
const jeans=[0x263041,0x455364,0x454638,0x34333a,0x535b6a]
const shirts=[0xb8583e,0xcbb990,0x446483,0x33413c,0x448688,0xbb706a,0x565255,0xd2d9d8,0x8b966d,0x424664,0xb4a0aa,0x995c52]
function badge(parent,text,x,y,z,w,h,color,font='latin'){
 const tex=labelTexture(text,{color,font,padding:.012,spacing:.04})
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,alphaTest:.16,transparent:true}))
 m.position.set(x,y,z);parent.add(m)
}
function face(head,mat,skin,hair,female,hero,r,style,photo){
 const b=new Sculpt(hero?2:0)
 // Coordinates use the centre of the jaw joint, with -Z looking forward.
 b.loft(faceRows(style),skin,{n:hero?34:12})
 const lids=hero?group(head,0,.105,-.109,'eyelids'):null
 if(hero){
    const eyes=new Sculpt(2)
    details(head,b,eyes,style,skin,hair,photo)
    if(!photo)eyes.finish(lids,mat,false)
    hairdo(b,style,hair)
    headwear(head,style,mat,paints[style.shirt])
 }else{
    b.orb(0,.089,-.12,.011,.025,.013,skin)
    b.orb(0,.078,-.131,.013,.009,.01,skin)
    for(const s of [-1,1]){
       b.orb(s*.092,.087,.002,.014,.03,.023,skin)
       b.orb(s*.036,.106,-.109,.011,.007,.005,0x302222)
    }
    b.orb(0,.041,-.12,.019,.0029,.0031,0x8c483d)
 }
 // Leave the eyes and eyebrows visible, including at high portrait angles.
 if(style?.cut!==2)b.loft([[.022,.066,.045,.062],[.042,.087,.071,.052],[.087,.098,.075,.048],[.128,.102,.083,.025],[.161,.106,.122,.004],[.186,.107,.131,.003],[.226,.093,.106,.007],[.25,.066,.076,.01],[.262,.019,.026,.016]],hair,{fold:.019})
 if(hero&&style.cut!==2){
   for(let k=0;k<56;k++){
     const a=k*TAU/56,dip=Math.cos(a),h=r(.032,.067)
     const margin=dip<-.52?.15+.019*Math.sin(2*a+.58):.058-dip*.042
     const y=margin+h*.86+r(.0,.013)
     const px=Math.sin(a)*.091,pz=dip*.104+.014
     b.orb(px,Math.min(y,.194),pz,.015,Math.min(h,.245-Math.min(y,.194)),.022,k%5?hair:shade(hair,.79),[dip<0?.28:-.14,a,Math.sin(a*3)*.11+.16],1)
   }
   for(let i=0;i<19;i++){
     const dx=(i-9)/9,drop=.023*Math.abs(dx)
     b.orb(dx*.084,.205-drop*.44+.006*Math.sin(i*1.4),-.09+dx*dx*.042,.021,.046+.007*Math.cos(i*.76),.024,i%3?hair:shade(hair,.86),[-.387,-dx*.53,.464+.21*Math.sin(dx*1.96-.84)],1)
   }
   for(let i=0;i<11;i++){
     const dx=r(-.055,.056)
     b.orb(dx,.222,r(-.049,.028),.036,r(.026,.04),.071,hair,[.22,-.46,.171],1)
   }
 }
 if(hero?style.cut===1:female){
    b.orb(0,.153,.116,.062,.068,.059,hair)
    b.orb(0,.062,.144,.052,.14,.049,hair,[-.34,0,0])
    b.orb(0,.128,.143,.047,.017,.044,0xb27535)
 }
 b.finish(head,mat)
 return lids
}
function body(chest,hero,mat,c,sleeve,skin,bag,r,f){
 const a=new Sculpt(hero?2:0)
 a.loft([[-.029,.154,.112,.006,0,.65],[.049,.163,.123,.007,0,.91],[.084,.187,.128,.006,0,.88],[.115,.178,.12,0,0,.79,.014],[.153,.184,.133,.006],[.212,.172,.129,.004],[.33,.196,.139,-.004],[.411,.214,.132,.001],[.465,.231,.105,.004],[.5,.161,.091],[.541,.077,.077]],c,{fold:hero?.039:0})
 if(!hero)a.rod(0,.474,0,0,.618,-.021,.064,skin,.059)
 else chest.neck=new Sculpt(2).rod(0,.474,0,0,.618,-.021,.064,skin,.059).finish(chest,mat)
 a.loft([[.478,.13,.112],[.524,.106,.101],[.558,.102,.088]],c)
 a.loft([[.529,.109,.101],[.542,.108,.098]],cord)
 a.loft([[.003,.166,.121],[.018,.169,.121]],sleeve)
 a.loft([[.032,.169,.123],[.043,.169,.123]],sleeve)
 if(f?.top===1){
   a.orb(0,.473,.108,.178,.119,.106,shade(c,.85),[-.21,0,0])
   a.orb(0,.508,.112,.128,.079,.064,shade(c,.58))
   for(const s of [-1,1]){
      a.rod(s*.072,.497,-.109,s*.05,.293,-.154,.005,cord)
      a.rod(s*.05,.293,-.154,s*.05,.268,-.154,.007,zip)
      a.rod(s*.10,.201,-.116,s*.153,.12,-.087,.013,sleeve)
   }
   a.box(0,.153,-.125,.211,.104,.029,shade(c,.9),.014)
 }else if(f?.top===2){
   for(const s of [-1,1])a.rod(s*.051,.468,-.126,s*.175,.435,-.064,.011,sleeve)
   a.box(0,.314,-.146,.16,.041,.011,sleeve,.005)
   a.box(.021,.28,-.144,.11,.011,.013,sleeve,.005)
 }else if(f?.top===3){
   for(const s of [-1,1]){
     a.rod(s*.164,.422,-.093,0,.337,-.149,.022,sleeve)
     a.rod(s*.162,.367,-.107,0,.285,-.151,.008,cord)
     a.rod(s*.156,.378,.093,0,.291,.148,.025,sleeve)
     a.rod(s*.167,.323,.081,0,.243,.151,.009,cord)
   }
   a.rod(0,.057,-.13,0,.46,-.149,.006,0x1c293a)
 }else if(hero){
   a.rod(0,.066,-.122,0,.366,-.145,.01,0x1c293a)
   a.rod(0,.366,-.145,0,.485,-.11,.009,0x1c293a)
   for(let i=0;i<5;i++)a.orb(.002,.116+i*.084,-.139-Math.sin(i*.74)*.012,.006,.006,.005,silver)
   for(const s of [-1,1])a.rod(.15*s,.148,-.081,s*.089,.079,-.117,.01,cord)
   a.orb(-.077,.359,-.137,.03,.031,.006,0xe4d6bc,[0,.23,0])
   a.orb(-.077,.359,-.142,.023,.024,.005,c,[0,.23,0])
   a.orb(-.077,.359,-.146,.012,.013,.004,cord,[0,.23,0])
 }
 let backpack=null
 if(bag){
   backpack=hero?group(chest,0,0,0):null
   const acc=hero?new Sculpt(2):a
   if(f?.bag===2){
      const strap=[[.145,.469,-.08],[.107,.414,-.132],[.048,.337,-.166],[-.022,.237,-.161],[-.073,.162,-.157],[-.112,.093,-.122],[-.154,.094,-.076],[-.193,.113,.014],[-.176,.143,.14]]
      for(let i=1;i<strap.length;i++)acc.rod(...strap[i-1],...strap[i],.019,pack)
      acc.box(.07,.365,-.171,.039,.019,.009,silver,.003,[0,0,-.606])
      acc.rod(.145,.469,.086,.063,.39,.158,.021,pack)
      acc.rod(.063,.39,.158,-.157,.149,.13,.021,pack)
      acc.box(-.126,.155,.164,.25,.152,.109,pack,.027,[.06,.17,.16])
      acc.box(-.138,.18,.22,.167,.063,.019,shade(c,.8),.009,[0,.17,.16])
      acc.rod(.146,.47,-.085,.146,.47,.091,.021,pack)
      acc.finish(backpack,mat)
      a.finish(chest,mat);return backpack
   }
   for(const s of [-1,1]){
     acc.rod(.097*s,.106,.132,.172*s,.403,.069,.029,pack,.024)
     acc.rod(.141*s,.469,.097,.136*s,.489,-.071,.034,pack)
     acc.rod(.136*s,.489,-.071,.119*s,.303,-.124,.03,pack)
     acc.rod(.119*s,.303,-.124,.174*s,.19,.045,.023,pack)
     if(hero)acc.rod(.114*s,.322,-.146,.14*s,.448,-.118,.007,leather)
   }
   acc.box(0,.285,.18,.35,.442,.206,pack,hero?.077:.056)
   acc.box(0,.287,.201,.329,.412,.184,0x314155,hero?.064:.046)
   acc.box(0,.21,.289,.309,.197,.071,0x28334a,hero?.032:.019)
   if(hero){
     acc.box(0,.089,.221,.333,.073,.148,0x18232c,.027)
     acc.box(0,.456,.18,.257,.052,.14,leather,.022)
     acc.box(0,.439,.238,.293,.073,.081,0x253648,.028)
     acc.box(0,.352,.294,.172,.067,.009,0x182939,.006)
     acc.box(0,.35,.299,.18,.006,.004,zip)
     acc.box(0,.251,.326,.252,.011,.008,leather)
     acc.box(0,.137,.32,.225,.014,.008,0xced9d5)
     for(const s of [-1,1]){
       acc.box(s*.134,.299,.292,.022,.296,.015,0x1d2934,.005)
       acc.box(s*.13,.31,.308,.033,.046,.014,silver,.005)
       acc.box(s*.139,.241,.327,.018,.029,.03,0x192a34,.003)
       acc.rod(s*.107,.253,.339,s*.103,.212,.349,.007,zip)
       acc.box(s*.167,.207,.206,.056,.164,.135,0x162837,.022)
     }
     acc.rod(.048,.436,.273,.068,.409,.287,.009,zip)
     acc.box(-.105,.204,.339,.039,.08,.012,0xfcac30,.004,[0,0,.11])
     acc.rod(-.012,.225,.334,.073,.225,.334,.006,leather)
     acc.rod(-.18,.31,.189,-.18,.362,.189,.049,0xaecbd5)
     acc.rod(-.18,.36,.189,-.18,.38,.189,.034,silver)
     acc.finish(backpack,mat)
     badge(backpack,'BUU',0,.369,.302,.131,.047,'#f1eee0')
   }
 }
 a.finish(chest,mat)
 return backpack
}
const silver=0xbabdc2
function limb(core,s,hero,mat,shirt,sleeve,denim,skin,f){
 const tee=f?.top===2,short=f?.pants===2,shoe=f?shoes[f.shoe]:sneakers
 const q=hero?2:0
 const arm=group(core.chest,s*.214,.423,0),fore=group(arm,0,-.295,0)
 let a=new Sculpt(q)
 a.loft([[-.332,.058,.059,0,0,.78],[-.288,.068,.073],[-.254,.066,.068,.006],[-.222,.07,.075],[-.125,.074,.083],[-.046,.079,.087],[.004,.078,.083],[.043,.061,.071],[.067,.033,.041]],tee?skin:sleeve,{fold:.06})
 if(tee)a.loft([[-.17,.081,.09],[-.15,.082,.09],[-.03,.088,.093],[.022,.08,.088],[.067,.048,.051]],shirt,{fold:.025})
 if(hero){
   for(let j=0;j<2;j++)a.loft([[-.16+j*.031,.077,.084],[-.144+j*.031,.078,.084]],shirt)
   a.orb(s*.073,-.057,-.002,.012,.045,.044,shirt)
   a.orb(s*.085,-.057,-.002,.005,.033,.032,0xe4d3b8)
 }
 a.finish(arm,mat)
 a=new Sculpt(q)
 a.loft([[-.276,.041,.048],[-.246,.058,.061,0,0,.8],[-.21,.066,.062],[-.172,.058,.063,.002,0,.88,-.012],[-.161,.065,.065],[-.074,.072,.07],[-.017,.067,.071],[.034,.059,.059]],tee?skin:sleeve,{fold:.055})
 if(!tee)a.loft([[-.284,.043,.045],[-.236,.056,.059]],shirt)
 const wrist=hero?hand(fore,s,skin,mat):null
 if(hero){
    if(!tee)a.loft([[-.26,.051,.057],[-.251,.053,.058]],cord)
    if(s<0)watch(a)
 }else{
    a.orb(0,-.338,-.008,.039,.074,.048,skin,[-.18,0,s*.04])
    a.orb(-s*.032,-.315,-.042,.017,.038,.019,skin)
 }
 a.finish(fore,mat)
 const thigh=group(core.hips,.106*s,0,0),shin=group(thigh,0,-.427,-.01),foot=group(shin,0,-.424,.005)
 a=new Sculpt(q)
 a.loft([[-.455,.071,.075,-.004],[-.398,.082,.09,-.012],[-.34,.077,.088,-.004,0,.86,.011],[-.32,.086,.093,.003],[-.193,.095,.105],[-.082,.102,.121,.011],[.043,.101,.113,.007],[.092,.081,.085,.007]],denim,{fold:.061})
 if(short)a.loft([[-.447,.086,.092,-.009],[-.436,.087,.095,-.01],[-.406,.09,.099,-.011],[-.381,.087,.098,-.009]],shade(denim,1.15))
 if(f?.pants===1)a.rod(s*.088,-.42,.014,s*.106,.049,.014,.009,sleeve)
 else if(hero&&!short){
   a.box(s*.085,-.236,.005,.024,.128,.126,shade(denim,.86),.01)
   a.box(s*.1,-.191,.005,.011,.039,.13,shade(denim,.73),.005)
   a.rod(s*.08,-.36,.03,s*.095,-.028,.024,.006,shade(denim,.88))
 }
 a.finish(thigh,mat)
 a=new Sculpt(q)
 a.loft([[-.415,.064,.068],[-.374,.075,.082],[-.345,.067,.07,-.003,0,.79,.015],[-.328,.073,.08,.003],[-.263,.071,.074,.005],[-.14,.083,.085,.012],[-.074,.073,.071,.006,0,.89,.015],[-.053,.077,.084],[.017,.076,.081],[.057,.065,.066]],short?skin:denim,{fold:.063})
 if(short)a.loft([[-.374,.079,.082],[-.267,.081,.078],[-.239,.081,.079]],cord)
 if(f?.pants===1)a.rod(s*.065,-.357,.015,s*.082,.005,.015,.009,sleeve)
 a.rod(0,-.465,0,0,-.354,0,.054,cord)
 a.finish(shin,mat)
 a=new Sculpt(q)
 a.box(0,-.072,-.063,.145,.062,.287,shoe,hero?.029:.022)
 a.orb(0,-.034,-.07,.07,.063,.139,shoe,[-.104,0,0])
 a.loft([[-.073,.076,.093,-.016],[-.032,.073,.091,-.017],[.014,.066,.071,0]],shoe)
 if(hero){
   a.box(0,-.105,-.064,.143,.014,.281,sole,.006)
   a.box(0,-.028,.071,.093,.032,.013,shirt,.005)
   a.rod(s*.064,-.049,-.111,s*.067,-.018,-.041,.011,shirt)
   for(let i=0;i<4;i++)a.rod(-.038,-.01+i*.009,-.138+i*.021,.038,-.01+i*.009,-.138+i*.021,.005,0x9aacab)
 }
 a.finish(foot,mat)
 return {s,arm,fore,thigh,shin,foot,wrist}
}
export function student({hero=false,seed=17,look=0,runner=false,staff=false,seated=false,style=null,photo=''}={}){
 const r=random(seed)
 const root=new T.Group(),hips=group(root,0,.967,0),chest=group(hips,0,.005,0),head=group(chest,0,.567,-.024)
 const f=hero?styleOf(style,look):null
 const female=hero?f.frame===1:r()<.46,mat=hero?bodyMaterial():undefined
 const skin=hero?faces[f.skin]:pick(skins,r),shirt=staff?0xf0f0ea:hero?paints[f.shirt]:runner?pick([0xee613e,0x16527f,0x07a48e,0xecaf24,0xbd2941],r):pick(shirts,r)
 const sleeve=staff?0xeee9df:hero?paints[f.sleeve]:(r()<.67?shirt:0xdbd8c6),denim=hero?darks[f.denim]:pick(jeans,r)
 const bag=hero||!runner&&!staff&&!seated&&r()<.56
 const parts={root,hips,chest,head,female,hero,bag}
 const hair=hero?hairs[f.hair]:pick(hairColors,r)
 parts.palette={hair,skin,shirt,sleeve,denim}
 parts.lids=face(head,mat,skin,hair,female,hero,r,f,hero?photo:'')
 parts.backpack=body(chest,hero,mat,shirt,sleeve,skin,bag,r,f)
 if(f?.bag===2)parts.sling=true
 if(f?.bag===1){parts.noPack=true;parts.backpack.visible=false}
 new Sculpt(hero?2:0).orb(0,.001,0,.181,.112,.122,denim).finish(hips,mat)
 parts.limbs=[-1,1].map(s=>limb(parts,s,hero,mat,shirt,sleeve,denim,skin,f))
 root.scale.setScalar(hero?1:r(.87,1.05))
 if(staff){
    new Sculpt(1).orb(0,.218,.007,.129,.084,.149,0xfbf8ed)
      .orb(0,.165,-.055,.113,.024,.129,0xf3f3ea)
      .orb(0,.061,-.107,.087,.059,.051,0xbadbd6).finish(head)
    new Sculpt(1).box(0,.19,-.132,.302,.36,.031,0x528d82,.017).finish(chest)
 }
 if(hero||seated)props(parts)
 if(hero){
   // The face is outside the eye camera, but sunlight still sees the head.
   const depthOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
   parts.shadowHead=new Sculpt(0).orb(0,.68,-.035,.11,.14,.123,0xffffff).finish(chest,depthOnly)
   parts.shadowHead.visible=false
 }
 if(female)chest.scale.x=.939
 return parts
}
export function pose(a,phase,speed,elapsed,mode='walk',steer=0){
 if(a.lids)a.lids.scale.y=clamp(Math.abs((elapsed+.77)%4.38-2.19)*14,.064,1)
 const step=Math.abs(speed),w=clamp(step/1.65,0,1),run=clamp((step-2.5)/3.6,0,1)
 const air=mode==='jump',ride=mode==='ride',idle=Math.sin(elapsed*2.02)
 const f=Math.sin(phase),bob=Math.sin(phase*2-HALF)
 a.hips.position.y=ride?.842:air?.913:.958+(bob*.025-.006)*w+run*.017+idle*.002
 a.hips.rotation.x=a.hips.rotation.z=0
 a.hips.rotation.y=ride?0:.1*Math.cos(phase)*w
 a.chest.rotation.x=ride?-.15:air?-.19:-.034-.164*run+.012*idle
 a.chest.rotation.y=ride?steer*.17:-.243*Math.cos(phase)*w+.034*idle
 a.chest.rotation.z=ride?0:Math.sin(phase)*.037*w
 a.head.rotation.z=0
 a.head.rotation.x=-a.chest.rotation.x*.68+Math.sin(elapsed*1.28)*.012
 a.head.rotation.y=ride?-steer*.7:.068*Math.sin(elapsed*1.34)-a.chest.rotation.y*.41
 for(const {s,arm,fore,thigh,shin,foot,wrist} of a.limbs){
    if(wrist){
       wrist.rotation.set(0,0,0);wrist.fist.visible=false;wrist.relaxed.visible=true
       thigh.rotation.y=shin.rotation.y=shin.rotation.z=0
    }
    const cycle=Math.sin(phase)*s,cos=Math.cos(phase)*s,recover=Math.max(0,cos)
    arm.rotation.y=fore.rotation.y=fore.rotation.z=foot.rotation.z=0
    arm.rotation.z=s*(.147+.052*w+idle*.02)
    arm.rotation.x=(-.112-cycle*(.56+run*.31)*w)
    fore.rotation.x=.245+w*.255+run*.83-.089*cos*w
    thigh.rotation.z=s*(.04-.034*w)
    foot.rotation.y=-s*.083
    thigh.rotation.x=(cycle*(.492+run*.37)+.128+run*.216)*w+ .074+s*.05*(1-w)
    shin.rotation.x=-.053-(recover*(.92+run*.55)+.114)*w
    foot.rotation.x=-.57*(thigh.rotation.x+shin.rotation.x)-.106*cos*w
    if(air){
      thigh.rotation.x=s>0?1.04:.02;shin.rotation.x=s>0?-.99:-.91
      arm.rotation.x=-s*.93;arm.rotation.z=s*.31;fore.rotation.x=.78;foot.rotation.x=-.1
    }else if(ride){
      thigh.rotation.x=1.03;thigh.rotation.z=s*.16;shin.rotation.x=-1.26;foot.rotation.x=.22
      arm.rotation.x=.98-s*steer*.21;arm.rotation.z=s*.106;fore.rotation.x=.81+s*steer*.34
    }
 }
}


export function shadowShape(width,depth,opacity=.65){
 const mat=decalMat(radialTexture(.86),{color:0x161421,opacity,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const shadow=new T.Mesh(new T.PlaneGeometry(width,depth),mat)
 shadow.rotation.x=-HALF;shadow.renderOrder=2
 return shadow
}
// Give the opening door and both players room without moving passers-by
// through the vehicle. Once the seat changes, resume the same walking route.
export function yieldAtDoor(l,scene,space,dt){
 const b=scene?.guard
 if(!b||Math.abs(l.x-b.x)>3.8||Math.abs(l.z-b.z)>3.8)return false
 const {c,s}=b,side=scene.side
 const x=((l.x-b.x)*c-(l.z-b.z)*s)*side,z=(l.x-b.x)*s+(l.z-b.z)*c
 if(x< -b.hw||x>b.hw+.7||Math.abs(z)>b.hd+.61)return false
 const away=b.hw+.39-x,end=b.hd+.39-Math.abs(z)
 let vx=0,vz=0
 if(away>0&&end>0){
    const step=Math.min(2.6*dt,away,end)
    if(end<away){vx=s*Math.sign(z)*step;vz=c*Math.sign(z)*step}
    else{vx=c*side*step;vz=-s*side*step}
 }
 const lastX=l.x,lastZ=l.z
 if(vx||vz)space.move(l,vx,vz,.28)
 const moved=Math.hypot(l.x-lastX,l.z-lastZ)
 l.energy=dt>0?moved/dt:0;l.phase+=moved*4.41
 l.yaw+=wrap(aim(l,b)-l.yaw)*(1-Math.exp(-dt*7))
 return true
}

export function pedestrians(plan,space,nav,world){
 const r=random(5543+plan.index),list=[],parent=group(world)
 const source=shadowShape(1.24,.79)
 function create(pt,yaw=0,route=null,runner=false){
    const a=student({seed:Math.floor(r(15,864345)),runner})
    const l={...pt,yaw,a,phase:r(0,TAU),route,speed:route?r(1.16,1.67):0,time:r(0,15),shadow:source.clone()}
    a.root.position.set(pt.x,space.floor(pt.x,pt.z),pt.z)
    a.root.rotation.y=-yaw
    parent.add(a.root,l.shadow)
    list.push(l)
    return l
 }
 for(const path of plan.loops){
   const safe=path.map(s=>space.place(s,.49))
   const pts=[]
   for(let i=0;i<safe.length;i++){
     const pt=safe[i],next=safe[(i+1)%safe.length]
     if(dist(pt,next)<.66)continue
     if(space.probe(pt,next,.44,true)===1)pts.push(pt)
     else pts.push(...nav.route(pt,next).slice(0,-1))
   }
   if(pts.length<2)continue
   const len=pts.map((q,i)=>dist(q,pts[(i+1)%pts.length]))
   const total=len.reduce((a,b)=>a+b)
   const count=clamp(Math.round(total/43),4,9)
   for(let k=0;k<count;k++){
      let x=total*((k+.5)/count),i=0
      while(i<len.length-1&&x>len[i])x-=len[i++]
      const a=pts[i],b=pts[(i+1)%pts.length],f=x/(len[i]||1)
      const pt={x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f)}
      const dir=r()<.5?-1:1
      const npc=create(pt,aim(pt,dir===1?b:a),pts)
      npc.dir=dir;npc.next=dir===1?(i+1)%pts.length:i
   }
 }
 const hosts=plan.errands.map((job,i)=>{
    const s=plan.stops[job.from]
    let pt={x:s.x+Math.cos(s.yaw)*2.8,z:s.z+Math.sin(s.yaw)*2.8}
    if(plan.index===0&&i===0)pt={x:s.x+3.7,z:s.z+6.8}
    const npc=create(space.place(pt,.61),aim(pt,s))
    npc.host=i;npc.name=job.npc
    npc.home={x:npc.x,z:npc.z}
    npc.speed=1.43;npc.dir=1;npc.next=0
    return npc
 })
 for(const field of plan.sports.filter(s=>s.kind==='track')){
    const {n}=trackMetrics(Math.min(field.w,field.d),Math.max(field.w,field.d),field)
    for(let j=0;j<n;j++){
      const route=runningLane(field,j)
      const at=(19*j+1)%route.length,next=(at+1)%route.length
      const npc=create(route[at],aim(route[at],route[next]),route,true)
      Object.assign(npc,{runner:true,dir:1,speed:r(2.93,4.81),next})
    }
 }
 for(let i=0;i<list.length;i++)list[i].checkAt=(i*.063)%.65
 const distant=new DistantCrowd(parent,list,source)
 return {list,parent,hosts,distant,tick(dt,time,cam,focus,fast,scene=null,game=null){
   for(let i=0;i<list.length;i++){
     const l=list[i]
     const d=dist(l,cam.position)
     const old=dist(l,focus)
     if(l.grace>0)l.grace-=dt
     if(l.impact){
        advanceImpact(l,space,dt,game?.honors)
        if(!l.impact&&l.home)l.parking=null
     }
     if(l.home&&!l.impact){
        // Wait beside a parked vehicle that covers the meeting spot.
        // Reconsider it on the next boarding/parking event, without warping.
        if(l.parking!==space.vehicles){
           l.parking=space.vehicles
           const pt=space.free(l.home,.34)?l.home:space.place(l.home,.41)
           l.route=[pt];l.next=0;l.detour=null;l.checkAt=0
        }
        if(l.route&&dist(l,l.route[0])<.235){l.route=null;l.energy=0;l.detour=null}
     }
     if(l.reaction&&time-l.reaction.start>2.5)l.reaction=null
     if(l.impact)l.energy=0
     else if(l.reaction){
       l.yaw+=wrap(l.reaction.yaw-l.yaw)*(1-Math.exp(-dt*13))
       l.energy=0
     }else if(scene&&yieldAtDoor(l,scene,space,dt)){
       // Keep the opening door clear before choosing a new movement.
     }else if(game?.world.crowd.step(l,game,dt)){
       // A defensive step or a scheduled stop takes priority over walking.
     }else if(l.route){
       walkAgent(l,list,focus,space,nav,dt,time)
     }
     else if(old<10)l.yaw+=wrap(aim(l,focus)-l.yaw)*(1-Math.exp(-dt*4))
     const visible=d<(fast?74:120)
     l.a.root.visible=visible;l.shadow.visible=visible
     if(!visible)continue
     const h=l.impact,y=h?h.floor:space.floor(l.x,l.z)
     l.a.root.position.set(l.x,h?h.y:y,l.z);l.a.root.rotation.y=-l.yaw
     l.shadow.position.set(l.x,y+.018,l.z)
     l.shadow.scale.setScalar(h?1+Math.min(.58,(h.y-y)*.238):1)
     if(h||l.grace>0||d<47||Math.floor(time*37+i)%3===0)pose(l.a,l.phase,l.energy||0,time+l.time)
     if(h)impactPose(l.a,h)
     else if(l.reaction)waveNPC(l.a,time-l.reaction.start,l.reaction.kind)
     else if(l.react||l.evade>0)defencePose(l)
     else if(l.host!=null){
       l.a.limbs[1].arm.rotation.z=.18+.08*Math.sin(time*2+l.time)
       if(old>2.45&&old<8&&Math.sin(time*1.34)>.38){
          l.a.limbs[1].arm.rotation.z=2.43+.12*Math.cos(time*11)
          l.a.limbs[1].fore.rotation.x=.49
       }
     }
   }
 }}
}

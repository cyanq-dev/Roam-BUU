import {Vector3,Quaternion} from 'three'
import {PI,TAU,lerp,smooth} from './math.js'
import {reach} from './poses.js'

// The walk cycle has already restored the neutral rotations. Use the
// current chest frame for the fist goals so a shoulder leads each punch.
const inv=new Quaternion(),v=new Vector3()
function handTo(a,l,x,y,z,f,spread=.65){
 v.set(x,y,-z)
 inv.copy(a.hips.quaternion).multiply(a.chest.quaternion).invert()
 v.applyQuaternion(inv)
 reach(l,v.x/a.chest.scale.x,v.y,v.z,f,spread,.355)
}
const wave=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t))
function leg(l,thigh,knee,ankle,out,f,turn=0,roll=0){
 l.thigh.rotation.x=lerp(l.thigh.rotation.x,thigh,f)
 l.thigh.rotation.z=lerp(l.thigh.rotation.z,out,f)
 l.shin.rotation.x=lerp(l.shin.rotation.x,knee,f)
 l.foot.rotation.x=lerp(l.foot.rotation.x,ankle,f)
 l.foot.rotation.y=lerp(l.foot.rotation.y,turn,f)
 l.foot.rotation.z=lerp(l.foot.rotation.z,roll,f)
}

// Anchor the lowest point on the supporting shoe. During a roll the
// supporting contact travels from soles to arms, shoulders, pack and back.
function anchor(a,f,roll){
 a.root.updateWorldMatrix(true,true)
 let low=Infinity
 function bound(b,y,z,rx,ry=rx,rz=rx){
    const m=b.matrixWorld.elements
    low=Math.min(low,m[13]+m[5]*y+m[9]*z-Math.hypot(m[1]*rx,m[5]*ry,m[9]*rz))
 }
 for(const l of a.limbs){
    bound(l.foot,-.069,-.151,.068,.043,.057)
    bound(l.foot,-.069,.035,.066,.043,.039)
    bound(l.shin,0,0,.083)
    if(roll){
       bound(l.fore,0,0,.079)
       bound(l.wrist,-.054,0,.061)
    }
 }
 if(roll){
    bound(a.head,.105,-.017,.118,.155,.131)
    bound(a.hips,0,0,.178,.123,.126)
    bound(a.chest,.308,0,.224,.201,.149)
    if(a.backpack?.visible)bound(a.chest,.257,.209,.164,.22,.133)
 }
 a.hips.position.y+=f*(a.root.position.y-low)
}

export function skillPose(g,a){
 const h=g.hero,{id}=a.m,t=a.phase,s=a.side
 const [left,right]=h.limbs,spin=id==='spin',sweep=id==='sweep',roll=id==='roll'
 const kick=id==='kick',fly=id==='fly',knee=id==='knee'
 const punch=id==='punch',elbow=id==='elbow',upper=id==='upper'
 const f=wave(t,0,punch?.178:.159,.775,1)
 const ext=wave(t,punch?.186:.225,.428,.521,.733)
 const prep=wave(t,.01,.168,.211,.38)
 const lift=wave(t,.072,.343,.564,.852)
 const tuck=wave(t,.042,.245,.719,.95)
 const reachOut=wave(t,.191,.399,.635,.843)
 const turn=-TAU*smooth(.046,.826,t)
 const dip=wave(t,0,.225,.314,.634)
 h.root.rotation.y=-a.yaw
 h.root.position.y+=a.lift
 const {hips,chest,head}=h
 hips.rotation.set(0,0,0)
 chest.rotation.x=lerp(chest.rotation.x,-.093,f)
 chest.rotation.y*=1-f;chest.rotation.z*=1-f
 head.rotation.x=lerp(head.rotation.x,-.073,f)
 head.rotation.y*=1-f;head.rotation.z*=1-f
 for(const l of h.limbs){
    if(f>.23){l.wrist.relaxed.visible=false;l.wrist.fist.visible=true}
    // Staggered feet and flexed knees for recovery.
    leg(l,.216-l.s*.185,-.424,.208+l.s*.185,l.s*.136,f,-l.s*.132,-l.s*.113)
 }
 if(punch||upper||elbow){
    const wind=upper?.248:.16
    hips.rotation.y=s*(ext*(elbow?.433:.22)-wind*prep)
    chest.rotation.y+=s*((elbow?.715:.322)*ext-.233*prep)
    chest.rotation.x+=upper?-.195*dip+.137*ext:-.107*ext
    chest.rotation.z+=s*(.064*ext-(upper?.165:.043)*prep)
    head.rotation.y-=s*(elbow?.78:.454)*ext
    head.rotation.x+=.092*ext
    for(const l of h.limbs){
       const fall=upper?dip*.548:elbow?dip*.269:dip*.079
       l.thigh.rotation.x+=fall
       l.shin.rotation.x-=2*fall
       l.foot.rotation.x+=fall
       if(l.s===s)l.foot.rotation.y-=s*ext*.39
    }
 }else if(kick||fly||knee){
    const out=knee?0:wave(t,fly?.281:.251,fly?.405:.416,fly?.56:.492,fly?.718:.669)
    const chamber=wave(t,.043,.293,.624,.842)
    const load=wave(t,0,.132,.15,.258)+wave(t,.681,.816,.84,.982)
    const lean=(knee?-.217:fly?.338:.223)*chamber
    chest.rotation.x+=lean
    chest.rotation.y-=chamber*.423
    head.rotation.x-=lean*.67
    head.rotation.y+=chamber*.29
    hips.rotation.y=.207*chamber
    leg(right,.168+chamber*(knee?2.158:1.96)-out*(fly?.563:.09),
        -.292-chamber*1.624+out*1.718,.067+chamber*.488-out*1.574,
        .084+chamber*.085,f,-.13)
    if(fly||knee){
       leg(left,.207+load*.432+chamber*(fly?.377:-.242),-.336-load*.88-1.463*chamber,
           .129+load*.45+.534*chamber,-.153-chamber*.197,f,.118)
    }else leg(left,.264-.107*chamber,-.397+.126*chamber,.133-.019*chamber,-.123+.06*chamber,f,.387,.074)
 }else if(spin||sweep){
    // A full pivot. Keep the camera heading independent from the hips.
    hips.rotation.y=turn
    const arc=wave(t,.142,.381,.662,.837)
    const down=sweep?tuck:0
    chest.rotation.x-=.086*lift+.59*down
    chest.rotation.y-=.397*Math.sin(PI*t*2)*f
    chest.rotation.z+=(sweep?.517:.409)*arc
    head.rotation.z-=.325*arc
    head.rotation.y+=.594*arc
    head.rotation.x+=.326*down
    leg(left,.237+1.009*down,-.458-2.041*down,.221+1.032*down,-.112+.113*tuck,f,.28+.402*arc)
    const wind=wave(t,.074,.26,.272,.453)+wave(t,.63,.741,.765,.882)
    leg(right,.208+.821*wind-.172*arc,-.377-1.096*wind+.209*arc,.17+.364*wind-.386*arc,
        .116+(sweep?1.106:1.827)*arc+.227*wind,f,-.137-1.037*arc)
 }else if(roll){
    hips.rotation.x=-TAU*smooth(.135,.933,t)
    chest.rotation.x-=.684*tuck
    head.rotation.x-=.77*tuck
    for(const l of h.limbs){
       leg(l,.17+tuck*(1.978+.13*l.s),-.32-2.194*tuck,.136+.194*tuck,l.s*(.123+.145*tuck),f)
    }
 }

 for(const l of h.limbs){
    const side=l.s,working=side===s
    let x=.163*side,y=.514,z=.327,spread=.533
    // Guarding hand stays clear of the eyes and the striking arm.
    if(working&&punch){
       x+=s*(prep*.091-ext*.131);y-=.095*prep+.027*ext;z+=.557*ext-.111*prep
       l.wrist.rotation.y+=s*.936*ext
    }else if(working&&upper){
       x+=.113*prep-.113*ext
       y+=.321*ext-.296*dip;z+=.167*ext-.061*dip;spread=.297
       l.wrist.rotation.x+=.19*ext
    }else if(working&&elbow){
       // The bent forearm trails the elbow across the body.
       l.arm.rotation.set(lerp(l.arm.rotation.x,1.607,f),-.21*ext,lerp(l.arm.rotation.z,1.181,f),'XYZ')
       l.fore.rotation.set(lerp(l.fore.rotation.x,2.258,f),0,-1.067*f)
       continue
    }else if(kick||fly||knee){
       x+=side*lift*(knee?.08:.232);y-=(working?.402:.066)*lift
       z+=(working?-.494:.043)*lift
    }else if(spin||sweep){
       x+=side*(sweep?.412:.436)*reachOut
       y-=reachOut*(working?.479:sweep?.92:.14)
       z-=reachOut*(working?.562:.019);spread=1.07
    }else if(roll){
       x=.243*side;y=.184;z=.458
    }else if(!working){
       x+=side*.015*ext;y+=.045*ext;z-=.066*ext
    }
    if(spin||sweep||roll)reach(l,x,y,-z,f,spread,.353)
    else handTo(h,l,x,y,z,f,spread)
 }
 const airborne=a.lift>0
 if(airborne){
    const free=smooth(0,.096,a.lift)
    hips.position.y=lerp(hips.position.y,.914,free)
    anchor(h,f*(1-free),false)
 }else anchor(h,f,roll)
}


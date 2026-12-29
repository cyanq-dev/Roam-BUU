import * as T from 'three'
import {wheelHand} from './fitness.js'
import {group,Sculpt} from './sculpt.js'
import {PI,HALF,TAU,clamp,lerp} from './math.js'

// All goals below are expressed relative to the same chest-local skeleton as
// walking and riding. Never scale a hand or forearm to reach a partner.
const V=T.Vector3,Q=T.Quaternion
const down=new V(0,-1,0),upArm=.295,foreArm=.338
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const v=new V(),u=new V(),elbow=new V(),want=new V(),pole=new V(),q=new Q(),r=new Q()
export function reach(limb,x,y,z,f,spread=1,length=foreArm){
 const {s,arm,fore}=limb
 v.set(x,y,z).sub(arm.position)
 const d=clamp(v.length(),.061,upArm+length-.0001)
 v.normalize()
 const along=(d*d+upArm*upArm-length*length)/(2*d)
 pole.set(s*spread,-.91,.77)
 pole.addScaledVector(v,-pole.dot(v)).normalize()
 elbow.copy(v).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upArm*upArm-along*along)))
 want.copy(v).multiplyScalar(d).sub(elbow).normalize()
 q.setFromUnitVectors(down,elbow.normalize())
 u.copy(want).applyQuaternion(r.copy(q).invert())
 r.setFromUnitVectors(down,u)
 arm.quaternion.slerp(q,f)
 fore.quaternion.slerp(r,f)
}

const palm=[-1,1].map(s=>new Q().setFromEuler(new T.Euler(HALF-.088,s*HALF,0)))
// Handlebar contact is at the wrist instead of the centre of the palm.
// Solve the elbow first, then rotate the hand to wrap over the bar.
export function riderHands(a,width,height,z,sweep,turn){
 const c=Math.cos(turn),sn=Math.sin(turn)
 // Transform each handle target into the current leaning torso frame.
 for(const limb of a.limbs){
    const x=width*limb.s
    const p=want.set(c*x+sn*sweep,height-a.hips.position.y-a.chest.position.y,z+c*sweep-sn*x)
    p.applyQuaternion(r.copy(a.chest.quaternion).invert())
    reach(limb,p.x/a.chest.scale.x,p.y,p.z,1,.547,.269)
    q.copy(a.chest.quaternion).multiply(limb.arm.quaternion).multiply(limb.fore.quaternion)
    limb.wrist?.quaternion.copy(q.invert()).multiply(palm[limb.s>0?1:0])
 }
}

// Rigid accessories have a common local reference, so they stay with the
// model in photos, even at oblique camera angles.
export function props(a){
 const book=group(a.chest),leaf=group(book),cup=group(a.chest),meal=group(a.chest),spoon=group(a.chest)
 const paper=0xfff7db,ink=0x244858
 const rigid=new Sculpt(1)
 for(const s of [-1,1]){
   rigid.box(s*.093,-.016,0,.187,.032,.242,0x255773,.005,[0,0,s*.123])
   rigid.box(s*.09,.005,0,.173,.03,.232,paper,.004,[0,0,s*.123])
   rigid.box(s*.087,.031,-.082,.097,.002,.008,0x865045)
   for(let row=0;row<12;row++){
      const z=-.058+row*.0125
      for(let j=0;j<3;j++){
        const x=.043+j*.051
        rigid.box(s*x,.0208+x*.124,z,.037+.008*Math.cos(row*7+j),.002,.002,ink,0,[0,0,s*.123])
      }
   }
 }
 rigid.rod(0,-.028,-.124,0,-.028,.124,.013,0xe6ac40).finish(book)
 const page=new Sculpt(0)
 page.box(.083,.003,0,.164,.002,.224,paper)
 for(let i=0;i<10;i++)page.box(.084,.0048,-.077+i*.015,.131,.001,.003,ink)
 page.finish(leaf)
 leaf.position.y=.041
 const drink=new Sculpt(2)
 drink.rod(0,-.057,0,0,.056,0,.038,0xf7eedf,.05)
 drink.rod(0,-.022,0,0,.033,0,.043,0x1e766a,.049)
 drink.rod(0,.056,0,0,.065,0,.052,0x2c2927,.051)
 drink.rod(0,.065,0,0,.071,0,.047,0x45372f)
 drink.orb(0,.004,-.048,.018,.018,.003,0xf3dec0)
 drink.finish(cup)
 const bowl=new Sculpt(2)
 bowl.rod(0,-.045,0,0,.016,0,.058,0x487589,.106)
 bowl.rod(0,.016,0,0,.029,0,.106,0xf5ece1)
 bowl.rod(0,.028,0,0,.032,0,.097,0xd79544)
 for(let j=0;j<24;j++){
   const angle=2.4*j,radius=.013*Math.sqrt(j)
   bowl.orb(Math.cos(angle)*radius,.033,Math.sin(angle)*radius,.018,.005,.014,[0xe3b555,0xf0d274,0xdf5034,0x598348][j%4])
 }
 bowl.finish(meal)
 new Sculpt(1).rod(.014,0,0,-.087,0,.042,.006,0xc4c8ca)
   .orb(-.103,.002,.047,.026,.008,.018,0xdcdde0).finish(spoon)
 a.items={book,leaf,cup,meal,spoon}
 for(const prop of [book,cup,meal,spoon])prop.visible=false
}
function seatPose(a,f){
 a.hips.position.y=lerp(a.hips.position.y,.616,f)
 a.chest.rotation.x=lerp(a.chest.rotation.x,-.092,f)
 for(const l of a.limbs){
   const {s,arm,fore,thigh,shin,foot}=l
   thigh.rotation.x=lerp(thigh.rotation.x,1.471,f)
   thigh.rotation.z=lerp(thigh.rotation.z,s*.119,f)
   shin.rotation.x=lerp(shin.rotation.x,-1.55,f)
   foot.rotation.x=lerp(foot.rotation.x,.081,f)
   reach(l,s*.149,.14,-.331,f,.5)
 }
}
function salute(a,t,f,side=1){
 const l=a.limbs[side===1?1:0]
 const x=.318+.123*Math.sin(t*10.2)
 reach(l,x*side,.829+.029*Math.cos(t*10.2),-.199,f,1.99)
 a.head.rotation.z=.048*f*side
 a.chest.rotation.y-=f*.11*side
}
export function waveNPC(a,t,style='wave'){
 const f=smooth(t/.22)*smooth((2.44-t)/.41)
 if(style==='bump'){
   const ext=smooth((t-.19)/.66)*smooth((1.42-t)/.41)
   reach(a.limbs[0],-.216,.451+ext*.143,-.28-.306*ext,f,.61)
   a.head.rotation.x-=f*.123
 }else salute(a,t,f,-1)
}
function lowering(a,t,f,speed,phase){
 const delta=Math.sin(phase)*clamp(speed*.38,0,.14)
 a.hips.position.y-=f*(.414-.035*Math.sin(phase*2)*Math.min(1,speed))
 a.chest.rotation.x=lerp(a.chest.rotation.x,-.39,f)
 a.head.rotation.x+=f*.21
 for(const l of a.limbs){
   const {s,thigh,shin,foot}=l
   thigh.rotation.x=lerp(thigh.rotation.x,1.078+delta*s,f)
   shin.rotation.x=lerp(shin.rotation.x,-2.066-delta*s*.37,f)
   foot.rotation.x=lerp(foot.rotation.x,.991-delta*s*.63,f)
   reach(l,s*.238,.22,-.486,f,.47)
 }
}
function jack(a,t,f){
 // Side jumps alternate the landing stance on each beat. Elevation follows
 // gravity during flight and is zero while the knees absorb the landing.
 const phase=t/.475,cycle=phase%1
 const flight=clamp((cycle-.08)/.77,0,1)
 const open=(Math.floor(phase)%2?1-smooth(flight):smooth(flight))*f
 const elevation=4.905*.366**2*flight*(1-flight)
 a.hips.position.y+=f*(elevation-.082*(1-Math.sin(PI*flight))**4)-.103*open
 for(const {arm,fore,s,shin,thigh,foot} of a.limbs){
   const flex=.51*f*(1-Math.sin(PI*flight))
   thigh.rotation.z=lerp(thigh.rotation.z,s*.043,f)+s*.448*open
   thigh.rotation.x=lerp(thigh.rotation.x,.023+flex,f)
   shin.rotation.x=lerp(shin.rotation.x,-1.73*flex,f)
   arm.rotation.x*=1-f
   arm.rotation.z=lerp(arm.rotation.z,.19*s,f)+s*2.85*open
   fore.rotation.x=lerp(fore.rotation.x,.117,f)
   foot.rotation.x=lerp(foot.rotation.x,.71*flex,f)
   foot.rotation.z=-s*.45*open
 }
}
function leisure(a,kind,t,f){
 const left=a.limbs[0],right=a.limbs[1],items=a.items
 const sway=Math.sin(t*2.39)*.007
 if(kind==='read'){
   const cycle=t%4,turn=smooth((cycle-2.98)/.86)
   const page=turn*PI
   items.book.visible=true
   items.book.scale.setScalar(smooth(f))
   items.book.position.set(0,.313+sway,-.419)
   items.book.rotation.set(.656,.005,.009*Math.cos(t))
   items.leaf.rotation.z=page
   const flip=Math.sin(page)
   reach(left,-.15,.301+sway,-.375,f)
   reach(right,.149-.223*flip,.294+.18*flip+sway,-.382+.052*flip,f)
   a.head.rotation.x=lerp(a.head.rotation.x,-.432,f)
   a.head.rotation.y=lerp(a.head.rotation.y,.117*Math.cos(t*1.83),f)
 }else if(kind==='drink'||kind==='meal'){
   const lift=smooth((t-.65)/.74)*smooth((3.07-t)/.8)
   if(kind==='drink'){
     const x=.164-.16*lift,y=.344+.267*lift,z=-.37+.168*lift
     items.cup.visible=true
     items.cup.position.set(x,y,z)
     items.cup.rotation.x=-.21*lift
     items.cup.scale.setScalar(smooth(f))
     reach(right,x+.054,y,z,f,.6)
     a.head.rotation.x+=f*(lift*.118-.102)
   }else {
     items.meal.visible=items.spoon.visible=true
     items.meal.scale.setScalar(smooth(f));items.spoon.scale.setScalar(smooth(f))
     items.meal.rotation.set(0,0,0)
      items.meal.position.set(-.054,.266+sway,-.37)
     items.spoon.position.set(.154-.047*lift,.324+.298*lift,-.386+.171*lift)
     reach(left,-.139,.242+sway,-.37,f)
     reach(right,items.spoon.position.x,items.spoon.position.y,items.spoon.position.z,f,.33)
     a.head.rotation.x-=f*(.274-.184*lift)
   }
 }
}
// Base locomotion is posed first. Temporary gestures are layered over it.
// Exact handle contacts in avatar space, including the walk cycle.
export function pushHandles(a){
 a.chest.rotation.set(-.132,0,0)
 a.hips.rotation.y=0
 a.hips.position.y=.947+.009*(a.hips.position.y-.95)
 a.head.rotation.x=.018
 for(const l of a.limbs){
    const y=1.019-a.hips.position.y-a.chest.position.y
    const z=-.469
    const c=Math.cos(a.chest.rotation.x),s=Math.sin(a.chest.rotation.x)
    reach(l,.139*l.s/a.chest.scale.x,c*y+s*z,c*z-s*y,1,.629)
 }
}
export function perform(a,kind,t,duration,seated=null,player=null,stored=false,carrying=false){
 if(a.backpack){
    const bag=a.backpack
    bag.visible=!stored
    bag.position.set(0,0,0)
    bag.scale.setScalar(1)
    bag.rotation.set(0,0,0)
    if(kind==='locker'){
       const k=stored?t:duration-t
       const swing=smooth((k-.145)/.948),extend=smooth((k-.921)/.519)
       const put=smooth((k-1.203)/.383)
       bag.visible=put<.99
       bag.position.set(Math.sin(swing*PI)*.423,.016*extend+.051*Math.sin(swing*PI),-swing*.585-extend*.367)
       bag.rotation.y=Math.sin(swing*PI)*.581
       bag.scale.setScalar(1-put*.88)
    }
 }
 a.head.rotation.z=0
 for(const l of a.limbs)l.foot.rotation.z=0
 if(a.items)for(const obj of [a.items.book,a.items.cup,a.items.meal,a.items.spoon])obj.visible=false
 if(seated)seatPose(a,smooth(seated.elapsed/.32))
 if(!kind){
    if(carrying==='meal'&&a.items){
      const m=a.items.meal,y=.23+.014*Math.cos(player.phase*2)
      m.visible=true;m.scale.setScalar(1)
      m.position.set(0,y,-.39)
      m.rotation.set(-a.chest.rotation.x,0,-a.chest.rotation.z)
      for(const l of a.limbs)reach(l,.128*l.s,y-.026,-.398,1,.75)
    }else if(carrying&&a.items){
      const cup=a.items.cup
      const wave=.014*Math.sin(player.phase)
      cup.visible=true
      cup.position.set(.211,.206+wave,-.357)
      cup.rotation.set(-a.chest.rotation.x,0,-a.chest.rotation.z)
      cup.scale.setScalar(1)
      reach(a.limbs[1],.263,.206+wave,-.357,1,.61)
    }
    return
 }
 const f=smooth(t/.23)*smooth((duration-t)/.32)
 if(kind==='wave'||kind==='selfie')salute(a,t,f)
 if(kind==='wave')a.head.rotation.x-=.104*f*Math.sin(t*4.31)
 if(kind==='bump'){
   const ext=smooth((t-.19)/.66)*smooth((1.42-t)/.41)
   reach(a.limbs[1],.216,.451+ext*.143,-.28-.306*ext,f,.61)
   a.head.rotation.x-=.123*f
 }else if(kind==='rinse'){
   a.chest.rotation.x-=.271*f
   a.head.rotation.x-=.218*f
   for(const l of a.limbs){
      const s=l.s
      reach(l,s*.05+.029*Math.sin(8.32*t),.219+.041*s*Math.sin(8.36*t),-.522+.072*s*Math.cos(8.36*t),f,.51)
   }
 }else if(kind==='wheels'){
   a.hips.position.y=lerp(a.hips.position.y,.958,f)
   a.chest.rotation.x*=1-f
   a.chest.rotation.y*=1-f
   a.head.rotation.x-=.138*f
   for(const limb of a.limbs){
      const [x,y,z]=wheelHand(limb.s,t)
      reach(limb,x/a.chest.scale.x,y-.963,z,f,.73)
   }
 }else if(kind==='wish'){
   const lift=smooth((t-.31)/1.011),lower=smooth((t-1.842)/.56)
   const s=lift*(1-lower)
   reach(a.limbs[1],.152,.319+.364*s,-.344-.174*s,f,.62)
   reach(a.limbs[0],-.068+.114*s,.13+.29*s,-.334-.154*s,f,.85)
   a.head.rotation.x+=(.196-.315*s)*f
   a.head.rotation.y-=.136*f
 }else if(kind==='locker'){
   const k=stored?t:duration-t
   const swing=smooth((k-.145)/.948),ext=smooth((k-.984)/.434)
   reach(a.limbs[1],.202+.288*Math.sin(swing*PI),.354,.181-swing*.57-ext*.2,f,.35)
   reach(a.limbs[0],-.235+.107*swing,.183+.077*ext,-.196-.204*swing-.182*ext,f,.33)
   a.head.rotation.x-=.295*f
   a.chest.rotation.y-=.162*Math.sin(swing*PI)*f
 }else if(kind==='bow'){
   const bow=smooth((t-.392)/.846)*smooth((duration-t-.387)/.879)
   a.chest.rotation.x-=.841*bow
   a.head.rotation.x-=.216*bow
   a.hips.position.y-=.029*bow
   reach(a.limbs[1],-.151,.382,-.172,f,.42)
   reach(a.limbs[0],-.327,-.116-.028*bow,-.122-.287*bow,f,.27)
 }else if(kind==='point'){
   reach(a.limbs[1],.186,.483+.086*Math.cos(t),-.607,f,.35)
   a.head.rotation.y+=.088*f
 }else if(kind==='cheer'){
   for(const l of a.limbs){
     const k=Math.sin(7*t+l.s*.333)
     reach(l,l.s*(.408-.06*k),.951+.081*k,-.105,f,2.1)
   }
   a.chest.rotation.z+=Math.sin(6*t)*.098*f
   a.head.rotation.x+=.12*f
 }else if(kind==='clap'){
   const open=.122*(1+Math.cos(14*t))
   for(const l of a.limbs)reach(l,l.s*(.039+open),.424,.044*open-.425,f,.7)
 }else if(kind==='squat')lowering(a,t,f,player?.speed||0,player?.phase||0)
 else if(kind==='jacks')jack(a,t,f)
 else if(kind==='stretch'){
   const v=Math.sin(t*TAU/3.2)
   a.chest.rotation.z+=v*f*.288
   a.head.rotation.z=-v*f*.103
   for(const l of a.limbs)reach(l,l.s*.071,1.002,-.048,f,1.3)
 }else if(a.items)leisure(a,kind,t,f)
}


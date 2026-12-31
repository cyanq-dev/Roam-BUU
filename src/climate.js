import * as T from 'three'
import {clamp,lerp,smooth,damp} from './math.js'
import {skies} from './stage.js'

export const climates=['自动','晴朗','阴天','小雨','飘雪']
export const presetMinutes=[750,980,1120,1210,450]
const timeline=[[0,3],[310,3],[450,4],[750,0],[980,1],[1120,2],[1210,3],[1440,3]]
const cycle=[1,2,3,2,1,4,2,1]
const two=n=>String(n).padStart(2,'0')
const wrap=(v,max)=>((v%max)+max)%max
export function atmosphere(minute,season,elapsed){
 const t=wrap(minute,1440)
 const k=timeline.findIndex(q=>q[0]>t)
 const [lo,i]=timeline[k-1],[hi,j]=timeline[k]
 const mode=season||cycle[Math.floor(wrap(elapsed,cycle.length*105)/105)]
 return {time:two(Math.floor(t/60))+':'+two(Math.floor(t%60)),i,j,f:smooth(lo,hi,t),
         rain:+(mode===3),snow:+(mode===4),cloud:[0,0,.66,1,.8][mode],mode}
}
const startTone=new T.Color(),endTone=new T.Color()
const cloudTone=new T.Color()
function tone(a,b,f,cloud,tint){
 return startTone.set(a).lerp(endTone.set(b),f).lerp(cloudTone.set(tint),cloud).getHex()
}
function target(stage,sample,cover,snow,rain){
 const {i,j,f}=sample,A=skies[i],B=skies[j]
 const at=k=>lerp(A[k],B[k],f),night=at('night')
 const fade=cover*(1-night*.79)
 // Keep the horizon and the reflected sky in glass under the same lighting.
 const sky=stage.liveSky??={}
 stage.to=sky
 sky.time=sample.time;sky.label=(f<.5?A:B).label
 sky.night=night;sky.warm=at('warm')*(1-.78*cover)
 sky.strength=at('strength')*(1-.72*fade)
 sky.fill=at('fill')*(1+.18*fade)
 sky.density=at('density')+.00175*cover+.0016*rain+.0031*snow
 sky.sun=tone(A.sun,B.sun,f,fade,0xe0e8f7)
 sky.sky=tone(A.sky,B.sky,f,fade,0xc7d5e1)
 sky.haze=tone(A.haze,B.haze,f,fade,snow>.5?0xdbe2e8:0x99aebe)
 sky.bottom=tone(A.bottom,B.bottom,f,fade,0xb5bcc3)
 stage.toDir.set(lerp(A.dir[0],B.dir[0],f),lerp(A.dir[1],B.dir[1],f),lerp(A.dir[2],B.dir[2],f)).normalize()
 stage.shared.cover.value=cover
}

// One draw call per type. Drops are anchored in world space, follow the
// camera in a wrapping volume and are clipped by scene depth and roof height.
function precipitation(stage,snow){
 const count=snow?2100:3400
 const data=new Float32Array(count*(snow?3:6))
 let seed=snow?4325:9937
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<data.length;i+=snow?3:6){
    data[i]=rnd()*34;data[i+1]=rnd()*17;data[i+2]=rnd()*34
    if(!snow){
      data[i+3]=data[i];data[i+4]=data[i+1];data[i+5]=data[i+2]
    }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(data,3))
 const tail=new Float32Array(data.length/3)
 if(!snow)for(let i=1;i<tail.length;i+=2)tail[i]=1
 geo.setAttribute('tail',new T.BufferAttribute(tail,1))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
   uniforms:{...stage.shared,strength:{value:0},zoom:{value:1}},
   defines:snow?{FLAKES:1}:{},
   vertexShader:`
     #include <common>
     #include <logdepthbuf_pars_vertex>
     uniform float phase,zoom;
     uniform sampler2D nearby;
     uniform vec4 localBounds;
     attribute float tail;
     varying float alpha;
     void main(){
        vec3 p=position;
        #ifdef FLAKES
          p+=vec3(sin(phase*.87+p.z)+phase*.62,-phase*1.46,cos(phase*1.45+p.x)*.47);
        #else
          p+=vec3(2.5,-14.8,.8)*phase;
        #endif
        vec3 span=vec3(34.,17.,34.);
        vec3 center=cameraPosition+vec3(0.,3.,0.);
        vec3 shift=mod(p-center+span*.5,span)-span*.5;
        p=shift+center;
        p+=tail*vec3(-.057,.34,-.017);
        float roof=texture2D(nearby,(p.xz+localBounds.xy)*localBounds.zw).r*127.5;
        float d=length(shift);
        alpha=(1.-smoothstep(12.,16.4,d))*smoothstep(.0,.47,p.y-max(.075,roof));
        alpha*=smoothstep(.9,3.2,distance(cameraPosition,p));
        #ifndef FLAKES
          alpha*=(1.-tail*.73)*smoothstep(-8.49,-7.78,shift.y)*(1.-smoothstep(7.78,8.49,shift.y));
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(zoom/max(1.,gl_Position.w),1.5,5.5);
        #include <logdepthbuf_vertex>
     }`,
   fragmentShader:`
     #include <common>
     #include <logdepthbuf_pars_fragment>
     uniform float strength,night;
     varying float alpha;
     void main(){
       #include <logdepthbuf_fragment>
       #ifdef FLAKES
          float dotAlpha=1.-smoothstep(.24,.5,length(gl_PointCoord-.5));
          gl_FragColor=vec4(.94,.98,1.,dotAlpha*alpha*strength*.87);
       #else
          gl_FragColor=vec4(.72,.83,.93,alpha*strength*(.4-.12*night));
       #endif
     }`})
 const object=snow?new T.Points(geo,mat):new T.LineSegments(geo,mat)
 object.frustumCulled=false;object.renderOrder=2050
 object.visible=false
 stage.scene.add(object)
 return (amount)=>{
   object.visible=amount>.012
   if(!object.visible)return
   const canvas=stage.renderer.domElement
   const q=stage.budget.reduced?.26:stage.level===0?.47:stage.level===1?.76:1
   geo.setDrawRange(0,Math.floor(q*count)*(snow?1:2))
   mat.uniforms.strength.value=amount
   mat.uniforms.zoom.value=Math.max(14,canvas.height*.029)
 }
}

export class Climate{
 constructor(g){
   this.g=g
   this.minute=g.settings.fixedMinute??presetMinutes[g.settings.light]
   this.age=0
   this.cycling=g.settings.cycle!==false
   this.mode=g.settings.climate||0
   this.remote=null
   this.rain=this.snow=this.cover=0
   this.effects=[]
   this.sample(true)
 }
 get guest(){return !!this.g.duo?.connected&&!this.g.duo.host}
 get grip(){return 1-this.rain*.23-this.snow*.34}
 get preset(){return presetMinutes.findIndex(t=>t===Math.floor(this.clock.minute))}
 get label(){return climates[this.state.mode]}
 get time(){return this.state.time}
 get clock(){return this.remote||this}
 sample(immediate=false,dt=0){
   const c=this.clock
   const s=this.state=atmosphere(c.minute,this.g.snowRange?4:c.mode,c.age)
   for(const key of ['rain','snow'])this[key]=immediate?s[key]:damp(this[key],s[key],.7,dt)
   this.cover=immediate?s.cloud:damp(this.cover,s.cloud,.58,dt)
   const stage=this.g.stage
   target(stage,s,this.cover,this.snow,this.rain)
   if(immediate){stage.transition(1);stage.renderer.shadowMap.needsUpdate=true}
 }
 change(key,value){
   const g=this.g
   if(this.guest){g.note('时段和天气跟随房主','离开房间后恢复个人设置','sun');return false}
   if(key==='light'){
     g.settings.light=value
     this.minute=presetMinutes[value]
     g.settings.fixedMinute=this.minute
     this.cycling=g.settings.cycle=false
     g.stage.weather(value)
   }else if(key==='climate'){
     this.mode=g.settings.climate=value
     this.age=0
   }else if(key==='cycle'){
     this.cycling=g.settings.cycle=!!value
     if(!this.cycling)g.settings.fixedMinute=Math.floor(this.minute)
     else delete g.settings.fixedMinute
   }
   this.sample(true);g.book.save();g.panelDirty=true
   this.share()
   return true
 }
 share(){
   const d=this.g.duo
   if(d?.connected&&d.host&&d.send({t:'climate',m:Math.floor(this.minute*100)/100,a:Math.floor(this.age*100)/100,c:this.cycling,w:this.mode}))d.sharedAt=performance.now()
 }
 receive(p){
   if(!this.guest||!Number.isFinite(p.m)||p.m<0||p.m>=1440||!Number.isFinite(p.a)||p.a<0||p.a>=840||
     !Number.isInteger(p.w)||p.w<0||p.w>=climates.length||typeof p.c!=='boolean')return
   const snap=!this.remote||this.remote.mode!==p.w||Math.abs(this.remote.minute-p.m)>6
   this.remote={minute:p.m,age:p.a,cycling:p.c,mode:p.w}
   this.sample(snap)
   this.g.panelDirty=true
 }
 leave(){
   if(this.remote){this.remote=null;this.sample(true);this.g.panelDirty=true}
 }
 tick(dt){
   if(this.g.snowRange)return
   const c=this.clock
   if(c.cycling)c.minute=(c.minute+dt)%1440
   c.age=(c.age+dt)%840
   this.sample(false,dt)
 }
 render(outside=!this.g.room){
   const {stage}=this.g
   stage.shared.wet.value=outside?this.rain:0
   stage.shared.frost.value=outside?this.snow:0
   const amount=[this.rain,this.snow]
   for(let j=0;j<2;j++){
     if(outside&&amount[j]>.012&&!this.effects[j])this.effects[j]=precipitation(stage,!!j)
     this.effects[j]?.(outside?amount[j]:0)
   }
 }
}

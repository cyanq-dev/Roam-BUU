import * as T from 'three'
import {usePosition,naturalTones,groundShaders,reflectionBody,reflectionHeader} from './shading.js'
import {FrameBudget} from './frame-budget.js'
import {screenBox} from './viewport.js'
import {ContactLight} from './lighting.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {PI,TAU,smooth,lerp,clamp,damp} from './math.js'

const V=T.Vector3,C=T.Color
export const skies=[
 {label:'晴午',time:'12:30',dir:[-.26,1,.35],strength:3.05,fill:1.65,sky:0xdceeff,bottom:0xffead7,sun:0xfff4e0,haze:0xbad4eb,density:.00183,night:0,warm:0},
 {label:'午后',time:'16:20',dir:[-.97,.95,.021],strength:3.65,fill:1.76,sky:0xcce2ff,bottom:0xffe6cf,sun:0xffecce,haze:0xc4d7e9,density:.00163,night:0,warm:.037},
 {label:'日落',time:'18:40',dir:[-1,.26,-.17],strength:3.45,fill:1.37,sky:0xb4c8ff,bottom:0xe2b9a6,sun:0xffa76b,haze:0xffc6a1,density:.00395,night:.18,warm:.93},
 {label:'夜色',time:'20:10',dir:[.3,.76,-.72],strength:1.16,fill:1.32,sky:0x85a6dd,bottom:0x997767,sun:0x879dd6,haze:0x233758,density:.0047,night:1,warm:.04},
 {label:'清晨',time:'07:30',dir:[1,.48,.42],strength:2.95,fill:1.68,sky:0xbddaef,bottom:0xffe5e0,sun:0xffdfb9,haze:0xf5d8be,density:.00438,night:.02,warm:.44}
]

// Keep the same nine source files and UVs in the single-file build. A phone
// uploads quarter-size surfaces. Do not average the bit patterns of half floats.
function smallSky(img){
 const w=img.width>>1,h=img.height>>1
 const data=new img.data.constructor(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const from=8*(y*img.width+x),to=4*(y*w+x)
    for(let i=0;i<4;i++)data[to+i]=img.data[from+i]
 }
 return {data,width:w,height:h,type:img.type}
}
function smallSurface(t){
 const img=t.image
 if(!img||Math.max(img.width,img.height)<=512)return
 const c=document.createElement('canvas')
 c.width=img.width>>1;c.height=img.height>>1
 const ctx=c.getContext('2d',{alpha:false})
 if(!ctx)return
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,0,0,c.width,c.height)
 t.image=c
 t.needsUpdate=true
}
function decoded(data){
 return Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
}
const mapName=name=>name.replace(/_1k\.jpg|_2k\.hdr/,'').replace(/_diff$/,'')
function fullSky(buffer){
 const source=new HDRLoader().parse(buffer)
 return screenBox.touch?smallSky(source):source
}
export async function loadMaps(progress,entry) {
 const data=window.EMBEDDED
 // UI portraits and challenge cards are kept by their menus only.
 for(const name of Object.keys(data))if(/^(lineup|action)-/.test(name))delete data[name]
 const maps={}
 let n=0
 await Promise.all(Object.entries(data).map(async ([name,url])=>{
   const base=mapName(name)
   let t
   if(name.endsWith('.hdr')){
     const img=entry?{width:256,height:128,type:T.HalfFloatType,data:new Uint16Array(decoded(entry.sky).buffer)}:
        fullSky(decoded(url.split(',')[1]).buffer)
     t=new T.DataTexture(img.data,img.width,img.height,T.RGBAFormat,img.type)
     t.minFilter=t.magFilter=T.LinearFilter
     t.wrapS=T.RepeatWrapping
     t.needsUpdate=true
   }else{
     t=await new T.TextureLoader().loadAsync(url)
     if(screenBox.touch)smallSurface(t)
     t.wrapS=t.wrapT=T.RepeatWrapping
     t.anisotropy=screenBox.touch?2:8
     if(!name.includes('_nor_gl'))t.colorSpace=T.SRGBColorSpace
   }
   maps[base]=t
   progress?.(++n/Object.keys(data).length)
 }))
 window.EMBEDDED=null
 if(entry)entry.sky=null
 return maps
}

// The invitation build can enter a room with all nine low-resolution maps.
// Swap in the original assets one at a time. A failed high-resolution fetch
// leaves the existing texture usable and cannot close the room.
export async function enhanceMaps(maps,assets){
 const queue=Object.entries(assets)
 const idle=()=>new Promise(done=>window.requestIdleCallback?
   window.requestIdleCallback(()=>done(),{timeout:1100}):setTimeout(done,65))
 const work=async()=>{
   while(queue.length){
     const [name,{size,hash}]=queue.shift()
     const t=maps[mapName(name)]
     if(!t)continue
     await idle()
     const request=new AbortController()
     const timeout=setTimeout(()=>request.abort(),30000)
     try{
       const response=await fetch('./assets/'+name+'?v='+hash.slice(0,16),{
          credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:request.signal})
       if(!response.ok)continue
       const data=await response.arrayBuffer()
       if(data.byteLength!==size)continue
       const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
       if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==hash)continue
       await idle()
       let image
       if(name.endsWith('.hdr')){
          const sky=fullSky(data)
          image={width:sky.width,height:sky.height,data:sky.data}
       }else{
          const url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}))
          try{
             const tex=await new T.TextureLoader().loadAsync(url)
             if(screenBox.touch)smallSurface(tex)
             image=tex.image
          }finally{URL.revokeObjectURL(url)}
       }
       // Three.js caches the dimensions on first upload. Dispose the
       // existing GPU allocation while preserving every material reference.
       t.dispose()
       t.image=image
       t.needsUpdate=true
     }catch{}finally{clearTimeout(timeout)}
   }
 }
 await Promise.all([work(),work()])
}

const domeFunctions=`
  uniform sampler2D atlas;
  uniform vec3 sol;
  uniform vec3 haze;
  uniform float night;
  uniform float cover;
  uniform float warm;
  uniform float phase;
  float skyHash(vec2 co) {return fract(52.982*fract(dot(co,vec2(0.06711,0.00584))));}
  vec3 skyRay(vec3 ray){
    float up=clamp(ray.y,-.99,.999);
    float a=atan(ray.z,ray.x);
    float u=(a-atan(sol.z,sol.x))/6.2831853+0.6001;
    float b=asin(up)/3.14159;
    float so=asin(clamp(sol.y,0.,.999))/3.14159;
    float h=mix(b,b*.23925/max(.065,so),1.-smoothstep(.12,.5,abs(b-so)));
    vec3 hdr=texture2D(atlas,vec2(u,clamp(.5-h,.002,.995))).rgb;
    vec3 base=hdr*vec3(.54,1.24,2.10);
    float cloud=smoothstep(.14,.54,hdr.r);
    base=mix(base,vec3(dot(base,vec3(.29,.59,.12)))*vec3(1.,1.,1.02),cloud);
    base=mix(base,vec3(.045,.27,.86)*(.8+up*.2)+vec3(.83,.79,.72)*cloud,.18);
    float along=max(0.,dot(ray,sol));
    vec3 sunset=mix(vec3(1.65,.55,.16),vec3(.095,.19,.49),smoothstep(-.01,.59,up));
    sunset+=vec3(.67,.27,.15)*cloud+pow(along,9.)*vec3(1.9,.49,.09);
    base=mix(base,sunset,warm);
    base=mix(haze*1.05,base,smoothstep(-.05,.115,up));
    vec3 dusk=mix(vec3(.049,.083,.173),vec3(.003,.009,.034),smoothstep(0.,.55,up));
    vec2 star=vec2(a*346.,b*1010.);
    float stars=step(.9983,skyHash(floor(star)))*(1.-smoothstep(.02,.44,distance(fract(star),vec2(.5))))*smoothstep(.16,.4,up);
    dusk+=vec3(stars+cloud*.018)+vec3(.7,.82,1.)*(.11*pow(along,45.)+2.*smoothstep(.99989,.99996,along));
    base=mix(base,dusk,night);
    base+=(1.-night)*vec3(1.,.82,.56)*(.46*pow(along,16.)+2.*pow(along,300.)+20.*pow(along,4500.));
    float gray=dot(base,vec3(.2126,.7152,.0722));
    vec3 overcast=mix(vec3(.263,.325,.412),vec3(.54,.613,.674),cloud)*(.81+.2*smoothstep(.18,.9,gray));
    return mix(base,mix(overcast,dusk*.83,night),cover*.94);
  }
`
function patch(m,cachekey,fn){
 m.onBeforeCompile=fn
 m.customProgramCacheKey=()=>cachekey
 return m
}
export class Stage{
 constructor(canvas,maps,level=2){
   this.maps=maps
   this.budget=new FrameBudget(screenBox.touch)
   const renderer=this.renderer=new T.WebGLRenderer({canvas,logarithmicDepthBuffer:true,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
   renderer.outputColorSpace=T.SRGBColorSpace
   renderer.toneMapping=T.ACESFilmicToneMapping
   renderer.toneMappingExposure=1.09
   renderer.shadowMap.enabled=true
   renderer.shadowMap.type=T.PCFSoftShadowMap
   const scene=this.scene=new T.Scene()
   this.camera=new T.PerspectiveCamera(56,1,.065,1400)
   this.fill=new T.HemisphereLight(0xd8eaff,0xffe9d9,1.6)
   const sun=this.sun=new T.DirectionalLight(0xffe8c4,3)
   sun.castShadow=true
   sun.shadow.bias=-.00016
   sun.shadow.normalBias=.044
   sun.shadow.radius=2.2
   this.edge=new T.DirectionalLight(0xc5e0ff,.48)
   this.edge.position.set(6,3,-4)
   scene.fog=new T.FogExp2(0xc8daeb,.00265)
   scene.add(this.fill,sun,sun.target,this.edge)
   this.headlamp=new T.SpotLight(0xeaf2ff,0,35,.538,.74,1.82)
   scene.add(this.headlamp,this.headlamp.target)
   this.localLights=Array.from({length:2},()=>{
     const lamp=new T.PointLight(0xffcd92,0,16,2)
     scene.add(lamp)
     return lamp
   })
   this.shared={
     atlas:{value:maps.sunflowers_puresky},sol:{value:new V()},haze:{value:scene.fog.color},phase:{value:0},
     night:{value:0},warm:{value:0},cover:{value:0},wet:{value:0},frost:{value:0},nearby:{value:null},localBounds:{value:new T.Vector4()},detail:{value:level}
   }
   this.dome=new T.Mesh(new T.SphereGeometry(1050,48,24),new T.ShaderMaterial({
     side:T.BackSide,depthWrite:false,uniforms:this.shared,
     vertexShader:`varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
     fragmentShader:domeFunctions+`
       varying vec3 vRay;
       void main(){
         gl_FragColor=vec4(skyRay(normalize(vRay)),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }
     `
   }))
   this.dome.frustumCulled=false
   this.dome.renderOrder=2000
   scene.add(this.dome)
   this.nightMats=[]
   this.makeMats()
   this.contactLight=new ContactLight(renderer)
   this.setQuality(level)
   this.weather(1,true)
 }
 setQuality(option){
   this.budget.reset(option)
   this.applyQuality()
 }
 frameSample(elapsed,allow){
   if(this.budget.sample(elapsed,allow))this.applyQuality()
 }
 applyQuality(){
   const q=this.level=this.budget.level
   document.documentElement.classList.toggle('efficient',q<2)
   this.renderer.shadowMap.autoUpdate=q===2
   this.renderer.shadowMap.needsUpdate=true
   this.shadowDelay=0
   const side=(screenBox.touch?[768,1024,2048]:[1024,2048,4096])[q]
   const s=this.sun.shadow
   if(s.map){s.map.dispose();s.map=null}
   s.mapSize.set(side,side)
   const l=this.nearExtent=[44,69,95][q]
   Object.assign(s.camera,{left:-l,right:l,top:l,bottom:-l,near:.5,far:510})
   s.camera.updateProjectionMatrix()
   this.resize()
 }
 resize(){
   const w=screenBox.width||innerWidth,h=screenBox.height||innerHeight
   this.camera.aspect=w/h
   this.camera.updateProjectionMatrix()
   this.renderer.setDrawingBufferSize(w,h,this.budget.pixels(w,h,devicePixelRatio))
   this.contactLight.resize(this.level)
 }
 makeMats(){
   const M=this.materials={}
   M.solid=new T.MeshLambertMaterial()
   M.court=patch(new T.MeshLambertMaterial(),'winter-hardcourt',sh=>{
     usePosition(sh)
     sh.uniforms.frost=this.shared.frost
     sh.fragmentShader='uniform float frost;\n'+naturalTones+sh.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(frost>.01){
          float grains=yardNoise(vP.xz*4.2);
          float patchIce=yardNoise(vP.xz*.47)+.16*grains;
          vec3 snowTint=vec3(.69,.763,.859)*(.87+.14*grains);
          diffuseColor.rgb=mix(diffuseColor.rgb,snowTint,frost*(.23+.64*smoothstep(.18,.94,patchIce)));
        }
     `)
   })
   M.trim=new T.MeshStandardMaterial({roughness:.53,metalness:.17})
   M.bright=new T.MeshBasicMaterial({toneMapped:false})
   M.light=new T.MeshStandardMaterial({emissive:0xffdda0,emissiveIntensity:0})
   this.nightMats.push(M.light)
   const maps=this.maps
   // Ground materials keep the same world-space texel density across differently sized surfaces.
   const tiling=(key,tex,repeat,gain,norm,rough=.88)=>{
     const n=maps[tex+'_nor_gl']
     M[key]=patch(new T.MeshStandardMaterial({map:maps[tex],normalMap:n||null,normalScale:new T.Vector2(norm,norm),roughness:rough}),'tile'+key,sh=>{
       usePosition(sh)
       sh.vertexShader=sh.vertexShader.replace('#include <worldpos_vertex>',`
         #include <worldpos_vertex>
         vec2 co=vP.xz;
         if(abs(vN.y)<.7)co=vec2(abs(vN.x)>.7?vP.z:vP.x,vP.y);
         vMapUv=co/`+repeat.toFixed(3)+`;
         #ifdef USE_NORMALMAP
           vNormalMapUv=vMapUv;
         #endif
       `)
       sh.fragmentShader=naturalTones+sh.fragmentShader.replace('#include <map_fragment>',`
         vec3 tintBeforeTex=diffuseColor.rgb;
         #include <map_fragment>
         diffuseColor.rgb*=vec3(`+gain+`);
       `+(groundShaders[key]||''))
       if(['road','pave','base','grass','rubber','stone'].includes(key)){
         sh.uniforms.wet=this.shared.wet
         sh.uniforms.frost=this.shared.frost
         sh.fragmentShader='uniform float wet,frost;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
           #include <roughnessmap_fragment>
           if((wet+frost)>.01 && vN.y>.78){
             float pattern=yardNoise(vP.xz*.74);
             float dampness=wet*(.48+.51*smoothstep(.29,.61,pattern));
             diffuseColor.rgb*=1.-dampness*.42;
             roughnessFactor=mix(roughnessFactor,.18,dampness);
             float flakes=`+(key==='grass'?'.68+.30*pattern':key==='road'?'.18+.48*pattern':key==='rubber'?'.22+.43*pattern':'.33+.57*pattern')+`;
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.77,.85),frost*flakes);
             roughnessFactor=mix(roughnessFactor,`+(key==='road'?'.41':'.86')+`,frost*flakes);
           }`)
       }
     })
   }
   tiling('pave','grey_tiles',4.35,'2.47,2.82,3.5',.34,.77)
   tiling('grass','grass_ground',5.1,'.52,1.56,.53',.54)
   tiling('base','concrete_floor_02',7.2,'1.38,1.53,1.63',0)
   tiling('rubber','asphalt_02',3.2,'1.48,1.48,1.48',.32,.81)
   tiling('road','asphalt_02',10,'1.22,1.29,1.4',.24)
   tiling('ceramic','concrete_wall_004',3.45,'4.12,4.15,5.12',0,.74)
   tiling('wall','concrete_wall_004',4.25,'4.12,4.15,5.12',0)
   tiling('stone','concrete_floor_02',3.1,'3.2,3.48,4.24',0)
   const shared=this.shared
   M.glass=patch(new T.MeshPhongMaterial({color:0x6988a6,specular:0xb5d6ee,shininess:94}),'campusGlass',sh=>{
     Object.assign(sh.uniforms,shared)
     usePosition(sh)
     sh.vertexShader='varying vec3 windowAnchor;varying vec2 windowUV;\n'+sh.vertexShader.replace('#include <worldpos_vertex>',`
       #include <worldpos_vertex>
       windowAnchor=modelMatrix[3].xyz;
       #ifdef USE_INSTANCING
         windowAnchor=(modelMatrix*instanceMatrix[3]).xyz;
       #endif
       windowUV=uv;
     `)
     sh.fragmentShader=domeFunctions+reflectionHeader+sh.fragmentShader.replace('#include <opaque_fragment>',reflectionBody)
   })
   M.clearGlass=patch(M.glass.clone(),'clearGlass',sh=>{
      M.glass.onBeforeCompile(sh)
      sh.fragmentShader='#define BUU_CLEAR\n'+sh.fragmentShader
   })
 }
 weather(idx,immediate=false){
   this.weatherIndex=idx
   const cfg=skies[idx]
   if(!cfg)return
   this.to=cfg
   this.toDir=new V(...cfg.dir).normalize()
   if(immediate)this.transition(1)
 }
 transition(f){
   const k=this.to,s=this.shared
   s.sol.value.lerp(this.toDir,f).normalize()
   s.warm.value=lerp(s.warm.value,k.warm,f)
   s.night.value=lerp(s.night.value,k.night,f)
   this.sun.color.lerp(new C(k.sun),f)
   this.sun.intensity=lerp(this.sun.intensity,k.strength,f)
   this.fill.color.lerp(new C(k.sky),f)
   this.fill.groundColor.lerp(new C(k.bottom),f)
   this.fill.intensity=lerp(this.fill.intensity,k.fill,f)
   this.edge.intensity=.34+s.night.value*.16
   this.scene.fog.color.lerp(new C(k.haze),f)
   this.groundDensity=lerp(this.groundDensity??k.density,k.density,f)
   this.scene.fog.density=this.groundDensity
   const light=this.currentLight??={}
   light.time=k.time;light.label=k.label;light.density=this.groundDensity
   this.nightMats.forEach(m=>m.emissiveIntensity=.025+s.night.value*2.7)
 }
 beam(v){
   const lamp=this.headlamp,t=this.shared.night.value
   lamp.intensity=0
   if(!v||t<=.05)return
   const car=v.type==='car',x=Math.sin(v.yaw),z=-Math.cos(v.yaw),front=car?2.14:.84
   lamp.position.set(v.x+x*front,car?.851:1.03,v.z+z*front)
   lamp.target.position.set(v.x+x*13,.065,v.z+z*13)
   lamp.intensity=t*(car?284:132)
 }
 lightArea(sources,dt){
   const night=this.shared.night.value
   if(night<.015){
     for(const light of this.localLights){light.intensity=0;light.userData.source=null}
     return
   }
   // Keep two local lamps active. Hysteresis and a short fade prevent jumps at the boundary.
   const eye=this.camera.position
   const candidates=[]
   for(const source of sources){
      const d=Math.hypot(source.x-eye.x,source.z-eye.z,source.h-eye.y)
      const radius=source.radius||18
      if(d>radius+9)continue
      const active=this.localLights.some(o=>o.userData.source===source)
      const score=(source.power||55)*(active?1.15:1)/(9+d*d)
      candidates.push({source,score})
   }
   candidates.sort((a,b)=>b.score-a.score)
   const top=candidates.slice(0,2).map(v=>v.source)
   for(const lamp of this.localLights){
      const old=lamp.userData.source
      if(!top.includes(old)){
         lamp.intensity=damp(lamp.intensity,0,18,dt)
         if(lamp.intensity>1&&dt)continue
         const s=top.find(v=>!this.localLights.some(m=>m.userData.source===v))
         lamp.userData.source=s||null
         if(!s){lamp.intensity=0;continue}
         lamp.color.set(s.color||0xffce8e)
         lamp.distance=s.radius||18
         lamp.position.set(s.x,s.h,s.z)
      }
      const src=lamp.userData.source
      if(src){
        const value=night*(src.power||55)
        lamp.intensity=dt?damp(lamp.intensity,value,12,dt):value
      }
   }
 }
 draw(dt,origin){
   this.shared.phase.value+=dt
   this.transition(1-Math.exp(-dt*3.2))
   const sun=this.sun, cam=this.camera
   this.dome.position.copy(cam.position)
   const u=this.shared.sol.value
   const f=cam.getWorldDirection(new V())
   // On a high oblique shot the visible pavement can be hundreds of metres
   // ahead of the camera. Centre the light on the sightline's ground hit.
   const high=Math.max(0,cam.position.y-17),aerial=smooth(0,56,high)
   const down=smooth(.062,.562,-f.y),view=aerial*down
   this.scene.fog.density=this.groundDensity*(1-.386*view)
   const b=this.nearExtent, radius=b+Math.round(Math.min(338,high*(1.09+.51*down))*aerial)
   const lightDist=254+Math.max(0,radius-b),frustum=sun.shadow.camera
   if(frustum.right!==radius){
      Object.assign(frustum,{left:-radius,right:radius,top:radius,bottom:-radius,far:2*lightDist+2})
      frustum.updateProjectionMatrix()
      this.renderer.shadowMap.needsUpdate=true
   }
   const offset=lerp(b*.36,cam.position.y/Math.max(.58,-f.y),aerial)
   const x=lerp(origin.x,cam.position.x,aerial)+f.x*offset,z=lerp(origin.z,cam.position.z,aerial)+f.z*offset
   sun.target.position.set(x,0,z)
   sun.position.copy(sun.target.position).addScaledVector(u,lightDist)
   if(this.level<2){
     this.shadowDelay-=dt
     if(this.shadowDelay<=0||!dt||this.previousOrigin!==origin){
        this.renderer.shadowMap.needsUpdate=true
        this.shadowDelay=this.level?.030:this.budget.reduced?.177:.092
        this.previousOrigin=origin
     }
   }
   this.contactLight.draw(this.scene,cam)
 }
}

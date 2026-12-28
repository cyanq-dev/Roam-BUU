import * as T from 'three'

// One geometry pass supplies the colour and logarithmic depth. Two short
// full-screen passes add static contact shading with no duplicate scene,
// history buffer, game state, camera jitter or temporal lag.
const vertex=`
 varying vec2 pixel;
 void main(){
    pixel=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
 }
`
const depth=`
 varying vec2 pixel;
 uniform vec2 texel;
 uniform vec2 tanXY;
 uniform float farLog;
 uniform highp sampler2D depths;
 float readZ(vec2 uv){
    return exp2(texture2D(depths,uv).x*farLog)-1.;
 }
 vec3 positionAt(vec2 uv){
    // Half-resolution samples can land directly between four full-res
    // depth taps. Project from the selected texel centre to stay coplanar.
    vec2 p=(floor(uv/texel+vec2(.001))+.5)*texel;
    return vec3((p*2.-1.)*tanXY,-1.)*readZ(p);
 }
`
const contact=depth+`
 vec3 stepDir(vec2 off,vec3 p){
   vec3 a=positionAt(pixel+off)-p;
   vec3 b=p-positionAt(pixel-off);
   return abs(a.z)<abs(b.z)?a:b;
 }
 void main(){
    vec3 p=positionAt(pixel);
    float z=-p.z;
    if(z>167.||z<.074){gl_FragColor=vec4(0.,z,0.,1.);return;}
    vec3 dx=stepDir(vec2(texel.x,0.),p),dy=stepDir(vec2(0.,texel.y),p);
    vec3 face=cross(dx,dy);
    vec3 normal=face*inversesqrt(max(dot(face,face),1e-19));
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float phi=seed*6.283185;
    vec2 stepRay=vec2(cos(phi),sin(phi));
    mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
    float radius=clamp(.32+z*.091,.48,4.7);
    float diameter=clamp(radius/(2.*z*tanXY.y*texel.y),3.4,89.);
    float result=0.;
    float bias=.001+z*.00048;
    float weight=0.;
    for(int i=0;i<16;++i){
       float side=(float(i)+.68+.28*seed)*.0625;
       vec2 uv=pixel+stepRay*(1.56+side*side*diameter)*texel;
       vec3 v=positionAt(uv)-p;
       float d2=dot(v,v);
       float a=max(0.,(dot(normal,v)-bias)*inversesqrt(d2+.000013)-.058);
       float nearWeight=1.14-.33*side;
       float k=max(0.,1.-d2/(radius*radius));
       result+=a*k*k*nearWeight;
       weight+=nearWeight;
       stepRay=turn*stepRay;
    }
    float shadow=clamp(2.83*result/weight,0.,.645);
    shadow*=1.-smoothstep(87.,164.,z);
    gl_FragColor=vec4(shadow,z,0.,1.);
 }
`
const composite=depth+`
 uniform highp sampler2D colour;
 uniform highp sampler2D ao;
 uniform vec2 smallTexel;
 uniform float power;
 float obscurance(float z){
    if(z>166.)return 0.;
    vec2 f=fract(pixel/smallTexel-.5)-.5;
    vec2 origin=pixel-(f+.5)*smallTexel;
    float total=0.,mask=0.;
    for(int j=-1;j<=2;j++){
       for(int i=-1;i<=2;i++){
          vec2 offset=vec2(float(i),float(j));
          vec2 u=origin+offset*smallTexel;
          vec2 d=offset-.5-f;
          vec2 info=texture2D(ao,u).rg;
          float dz=(info.y-z)/(.013+z*.012);
          float weight=max(0.,1.-.203*dot(d,d))/(1.+dz*dz);
          total+=weight;
          mask+=weight*info.x;
       }
    }
    return mask/(total+.035);
 }
 void main(){
   vec3 rgb=texture2D(colour,pixel).rgb;
   float z=readZ(pixel);
   float occ=obscurance(z);
   float lum=dot(rgb,vec3(.2126,.7152,.0722));
   float dark=1.-power*occ*(1.-smoothstep(.59,2.3,lum));
   rgb*=max(.313,dark);
   // Subtle contrast without crushing shaded entrances or tinting whites.
   float r2=dot(pixel-.5,pixel-.5);
   rgb=mix(vec3(lum*dark),rgb,.947);
   rgb*=1.025-.224*r2*r2;
   gl_FragColor=vec4(rgb,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`
export class ContactLight {
 constructor(renderer){
   this.r=renderer
   this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
   this.geometry=new T.BufferGeometry()
   this.geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
   this.uniforms={
      texel:{value:new T.Vector2()},smallTexel:{value:new T.Vector2()},
      tanXY:{value:new T.Vector2()},farLog:{value:1},
      depths:{value:null},colour:{value:null},ao:{value:null},power:{value:1},soften:{value:0}
   }
   const gl=renderer.getContext()
   this.ok=!!gl.getExtension('EXT_color_buffer_float')&&gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=4
   if(!this.ok)return
   const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[]
   const zSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES)||[]
   this.samples=[4,2].find(v=>samples.includes(v)&&zSamples.includes(v))||0
   this.balanced=samples.includes(2)?2:0
   const mesh=(fragmentShader,toneMapped)=>{
      const material=new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:vertex,fragmentShader,toneMapped,depthTest:false,depthWrite:false})
      const q=new T.Mesh(this.geometry,material)
      q.frustumCulled=false
      return q
   }
   this.shade=mesh(contact,false)
   this.compose=mesh(composite,true)
   // Use the same linear render target for all quality modes on supported GPUs.
   // Switching to a display target directly recompiles every scene material for
   // the output colour space. Only this single pass needs to differ.
   this.present=mesh(`
     varying vec2 pixel;
     uniform highp sampler2D colour;
     uniform vec2 texel;
     uniform float soften;
     float luminanceAt(vec3 c){return dot(c,vec3(.213,.715,.072));}
     void main(){
       vec3 value=texture2D(colour,pixel).rgb;
       // When a driver offers 4x MSAA but no 2x target, soften stair
       // steps in this existing pass. Do not blur flat walls or the HUD.
       if(soften>.5){
          vec3 a=texture2D(colour,pixel+vec2(texel.x,0.)).rgb;
          vec3 b=texture2D(colour,pixel-vec2(texel.x,0.)).rgb;
          vec3 c=texture2D(colour,pixel+vec2(0.,texel.y)).rgb;
          vec3 d=texture2D(colour,pixel-vec2(0.,texel.y)).rgb;
          float dx=abs(luminanceAt(a-b)),dy=abs(luminanceAt(c-d));
          float contrast=smoothstep(.09,.43,(dx+dy)/(.19+luminanceAt(value)));
          float corner=min(dx,dy)/(.007+max(dx,dy));
          vec3 avg=.25*(a+b+c+d);
          value=mix(value,min(avg,value*1.4+.14),contrast*(.092+.33*corner));
       }
       gl_FragColor=vec4(value,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }
   `,true)
   this.size=new T.Vector2()
 }
 resize(level){
    this.active=this.ok
    this.occlusion=level===2
    if(!this.active){
       if(this.full){
          this.full.dispose();this.small?.dispose()
          this.full=null;this.small=null
          const u=this.uniforms
          u.depths.value=u.ao.value=u.colour.value=null
       }
       return
    }
    const {x:w,y:h}=this.r.getDrawingBufferSize(this.size)
    const count=level===2?this.samples:level===1?this.balanced:0
    this.uniforms.soften.value=level===1&&!count?1:0
    if(this.full&&this.full.width===w&&this.full.height===h&&this.full.samples===count&&!!this.small===this.occlusion)return
    if(this.full){this.full.dispose();this.small?.dispose()}
    const u=this.uniforms
    const sw=Math.ceil(w/2),sh=Math.ceil(h/2)
    const options={type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false}
    this.full=new T.WebGLRenderTarget(w,h,{...options,samples:count,depthTexture:this.occlusion?new T.DepthTexture(w,h,T.UnsignedIntType):null})
    this.small=this.occlusion?new T.WebGLRenderTarget(sw,sh,{...options,depthBuffer:false,format:T.RGFormat}):null
    u.texel.value.set(1/w,1/h);u.smallTexel.value.set(1/sw,1/sh)
    u.colour.value=this.full.texture;u.depths.value=this.full.depthTexture;u.ao.value=this.small?.texture||null
 }
 draw(scene,camera){
    const r=this.r
    if(!this.active){r.render(scene,camera);return}
    const u=this.uniforms,e=camera.projectionMatrix.elements
    u.tanXY.value.set(1/e[0],1/e[5])
    u.farLog.value=Math.log2(camera.far+1)
    const reset=r.info.autoReset
    r.info.autoReset=false
    r.info.reset()
    r.setRenderTarget(this.full)
    r.render(scene,camera)
    if(this.occlusion){
       r.setRenderTarget(this.small)
       r.render(this.shade,this.camera)
    }
    r.setRenderTarget(null)
    r.render(this.occlusion?this.compose:this.present,this.camera)
    r.info.autoReset=reset
 }
}

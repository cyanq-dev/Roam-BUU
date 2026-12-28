// The small sculpture by the north gate of Business College.
// Sculpture axis, base, height and ball centre from tools/commerce-solve.py.
import * as T from 'three'
import {PI} from './math.js'
import {canvasTexture} from './geometry.js'
import {reflectionBody} from './shading.js'
import coast from './continents.js'

// Use the same campus and sky reflection as the facades. The smooth
// enamel and the exposed metal share one normal field on a real sphere.
function sphere(g){
 const tex=g.own(canvasTexture(2048,1024,(c,w,h)=>{
   c.fillStyle='#000';c.fillRect(0,0,w,h)
   c.fillStyle='#fff'
   for(const ring of coast){
     c.beginPath()
     for(let i=0;i<ring.length;i+=2)c.lineTo(w*(.5+ring[i]/3600),h*(.5-ring[i+1]/1800))
     c.closePath();c.fill()
   }
 },false))
 tex.wrapS=T.RepeatWrapping
 const geo=g.own(new T.SphereGeometry(1,80,48))
 const mat=g.own(g.materials.glass.clone())
 mat.color.set(0xb9c5cc)
 mat.customProgramCacheKey=()=> 'buuGlobe'
 mat.onBeforeCompile=sh=>{
    g.materials.glass.onBeforeCompile(sh)
    sh.uniforms.continents={value:tex}
    sh.fragmentShader='uniform sampler2D continents;\n'+sh.fragmentShader.replace(reflectionBody,`
      vec3 N=normalize(vN),eye=normalize(vP-cameraPosition);
      float land=texture2D(continents,windowUV).r;
      float outline=texture2D(continents,windowUV+vec2(.00093,.00188)).r;
      vec3 R=reflect(eye,N);
      vec3 horizon=skyRay(R);
      vec4 facade=surroundings(vP,R,N);
      vec3 park=mix(vec3(.118,.183,.048),vec3(.16,.152,.128),smoothstep(.1,.61,-R.y));
      vec3 mir=mix(horizon,park,smoothstep(-.04,.102,-R.y));
      mir=mix(mir,facade.rgb,facade.a);
      float rim=pow(max(.0,1.-abs(dot(eye,N))),4.);
      vec3 blue=mir*vec3(.119,.339,.813)+outgoingLight*vec3(.031,.098,.166);
      vec3 metal=mir*vec3(1.11,1.04,.94)+outgoingLight*.205;
      vec3 skin=mix(blue,metal,land)+vec3(.23,.18,.1)*(land-outline);
      outgoingLight=mix(skin,mir+.01,rim*.73)*(1.-night*.52);
      #include <opaque_fragment>
    `)
 }
 return {geo,mat}
}
export function earth(g){
 const navy=0x132958
 const x=-3.834,z=.001
 g.mark(0,0,9.87,2.67)
 g.box(0,.185,0,7.668,.331,.986,0xc72425,'stone')
 g.box(1.697,.831,-.015,4.093,.964,.441,navy,'trim')
 g.sign('国际商务人才的摇篮',1.721,.876,.237,3.898,.624,{color:'#fff6dc',font:'kai',h:125,spacing:.094,shadow:true})
 for(const off of [-.034,.044])g.sign('UU',-1.057,.716,off+.21,1.285,.82,{font:'latin',padding:.006,h:156,color:off<0?'#426aa3':'#142653'})
 g.box(-1.057,.433,0,1.246,.152,.398,navy,'trim')
 const bar=(x,y,u,v,wd=.256)=>{
    const mesh=g.simple(g.letterCube??=g.own(new T.BoxGeometry(1,1,1)),g.busLetter??=g.own(new T.MeshPhongMaterial({color:navy,shininess:60})),(x+u)/2,(y+v)/2,0)
    mesh.rotateZ(Math.atan2(v-y,u-x))
    mesh.scale.set(Math.hypot(v-y,u-x)+.015,wd,.394)
 }
 bar(-3.62,.399,-4.08,2.542,.461)
 bar(-4.1,2.397,-2.51,2.653,.294)
 bar(-3.776,1.42,-3.042,1.493,.199)
 bar(-3.717,.471,-2.043,.606,.247)
 const {geo,mat}=sphere(g)
 const globe=g.simple(geo,mat,x+1.488,1.611,.31,-PI*1.02)
 globe.scale.setScalar(.869)
 const strap=g.own(new T.TorusGeometry(.889,.051,8,44,PI*1.036))
 const support=g.simple(strap,g.busLetter,x+1.488,1.611,.31)
 support.rotateZ(PI*.86);support.rotateY(.445)
 g.block(0,0,7.75,1.058,1.343,'monument')
 g.block(-2.837,.137,2.882,1.868,2.698,'monument')
}


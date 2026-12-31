import {canvasTexture} from './geometry.js'
import {random,TAU} from './math.js'

// The winter masks share the original 3D tree transforms, visibility tiers,
// mobile instance buffers, shadow rendering and fallen-tree animation.
function bareMap(kind){
 const willow=kind==='willow',fruit=kind==='fruit',gold=kind==='ginkgo'
 const r=random(willow?501:fruit?911:gold?137:287)
 return canvasTexture(willow?256:512,512,(c,w,h)=>{
    c.lineCap='round'
    const stroke=(width,color)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke()}
    const leaf=(x,y,a)=>{
       c.save();c.translate(x,y);c.rotate(a)
       if(fruit){
          c.fillStyle='#743522';c.fillRect(-.83,0,1.7,9)
          c.fillStyle=r()<.5?'#c34119':'#e0672c'
          c.beginPath();c.ellipse(0,12,5.5,5.1,.2,0,TAU);c.fill()
          c.fillStyle='#f5f7f9'
          c.beginPath();c.ellipse(-.6,8.8,5,2.1,-.17,0,TAU);c.fill()
       }else{
          c.fillStyle=gold?'#c98c36':r()<.5?'#965b29':'#b57841'
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-4,8,-5,11,0,18)
          c.bezierCurveTo(3,15,6,8,0,0);c.fill()
          stroke(.85,'#6d482b')
       }
       c.restore()
    }
    function twig(x,y,a,n,k){
       const dx=n*Math.sin(a),dy=-n*Math.cos(a)
       const width=Math.max(1.65,k*1.92)
       const cx=x+.48*dx+r(-n*.13,n*.13),cy=y+.48*dy+r(-3,3)
       const arch=(dy0=0)=>{
           c.beginPath();c.moveTo(x,y+dy0)
           c.quadraticCurveTo(cx,cy+dy0,x+dx,y+dy+dy0)
       }
       arch()
       stroke(width+.68,k>1?'#604638':'#705344')
       if(k>0||r()<.54){
          arch(-width*.42)
          stroke(Math.max(1,width*r(.28,.66)),k===0?'#c8cfda':'#e6edf3')
       }
       if(k>0){
          for(const side of [-1,0,1]){
             const t=side?r(.45,.91):1,f=1-t
             twig(x*f*f+2*f*t*cx+(x+dx)*t*t,y*f*f+2*f*t*cy+(y+dy)*t*t,
               a+(side?side*r(.39,1.02):r(-.29,.29)),n*r(.57,.77),k-1)
          }
       }else if(r()<(fruit?.13:gold?.21:.092)){
          leaf(x+dx,y+dy,fruit?r(-.32,.32):r(-1.2,1.2))
       }
    }
    if(willow){
       for(let i=0;i<21;i++){
          const x=18+i*10.9,y=r(0,24),len=r(295,487),sway=r(-35,35)
          c.beginPath();c.moveTo(x,y)
          c.bezierCurveTo(x+r(-34,34),y+79,x+sway,y+len*.7,x+sway,y+len)
          stroke(r(1.44,3.6),i%4?'#826447':'#a4794b')
          for(let j=0;j<5;j++){
             const t=r(.2,.9),a=x+sway*t*t*(3-2*t)
             c.beginPath();c.moveTo(a,y+len*t)
             c.quadraticCurveTo(a-9,y+len*t+24,a+3,y+len*t+51)
             stroke(1.45,'#ab835c')
          }
       }
    }else{
       twig(255,479,.04,142,4)
       twig(253,456,-.64,110,3)
       twig(257,438,.65,123,3)
    }
    c.globalCompositeOperation='destination-in'
    const fade=c.createLinearGradient(0,0,0,h)
    fade.addColorStop(0,willow?'#fff':'#fff0');fade.addColorStop(.08,'#fff')
    fade.addColorStop(.91,'#fff');fade.addColorStop(1,'#fff0')
    c.fillStyle=fade;c.fillRect(0,0,w,h)
 })
}

export function seasonLeaves(g,m,kind){
 const pine=kind==='pine',summer=m.map,pool=g.stage.canopies
 const winterKind=kind==='willow'||kind==='ginkgo'?kind:
    g.plan.id==='bsh'&&(kind==='pink'||kind==='bloom')?'fruit':'bare'
 const frost=g.stage.shared.frost
 const bough={value:summer}
 if(!pine){
    // Cache once per species. Avoid generating unused winter maps at boot.
    g.tickers.push(()=>{
       const amount=frost.value
       if(amount>.015&&bough.value===summer){
          if(!pool.has(winterKind+'-dormant'))pool.set(winterKind+'-dormant',bareMap(winterKind))
          bough.value=pool.get(winterKind+'-dormant')
       }
       // Three's depth pass reads the material's actual alpha mask.
       const map=amount>.25?bough.value:summer
       if(m.map!==map){
          m.map=map
          g.stage.renderer.shadowMap.needsUpdate=true
       }
    })
 }
 const work=m.onBeforeCompile
 m.onBeforeCompile=sh=>{
    work.call(m,sh)
    sh.uniforms.frost=frost
    if(pine){
       sh.fragmentShader='uniform float frost;\n'+sh.fragmentShader.replace('#include <color_fragment>',LAYER_PINE)
    }else{
       sh.uniforms.dormantMap=bough;sh.uniforms.summerMap={value:summer}
       sh.fragmentShader='uniform float frost;uniform sampler2D dormantMap,summerMap;\n'+sh.fragmentShader
          .replace('#include <map_fragment>','').replace('#include <color_fragment>',LAYER_BRANCH)
    }
 }
 m.customProgramCacheKey=()=>pine?'frost-needles':'frost-twigs'
}
const LAYER_BRANCH=`
 #include <color_fragment>
 float season=smoothstep(.015,.48,frost);
 if(season<1.)diffuseColor*=texture2D(summerMap,vMapUv);
 if(season>0.){
    vec4 sprig=texture2D(dormantMap,vMapUv);
    diffuseColor=mix(diffuseColor,sprig,season);
 }
`
const LAYER_PINE=`
 #include <color_fragment>
 if(frost>.01){
   float caps=smoothstep(.32,.86,vMapUv.y+.12*sin(vMapUv.x*29.))*smoothstep(.035,.22,diffuseColor.g);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.78,.86),caps*.76*frost);
 }
`
// Clipped boxwood: keep the silhouette and frost the upward-facing tips.
export function winterShrub(g,m){
 m.onBeforeCompile=sh=>{
    sh.uniforms.frost=g.stage.shared.frost
    sh.vertexShader='varying float leafTop;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      leafTop=position.y+normal.y*.29;
    `)
    sh.fragmentShader='uniform float frost; varying float leafTop;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(frost>.01){
         float leafLight=dot(diffuseColor.rgb,vec3(.23,.67,.1));
         vec3 brush=mix(vec3(.119,.075,.041),vec3(.77,.84,.91),smoothstep(.11,1.01,leafTop));
         diffuseColor.rgb=mix(diffuseColor.rgb,brush*(.72+min(.42,leafLight*1.38)),smoothstep(.01,.5,frost));
      }
    `)
 }
 m.customProgramCacheKey=()=> 'winter-shrub'
 return m
}

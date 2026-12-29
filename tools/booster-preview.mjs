// Render transparent lineup portraits from the same rigs as the field.
// Run through tools/booster-preview.py after regenerating assets/booster.json.
import * as T from 'three'
import {booster,animateBooster} from '../src/booster.js'
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(464,528)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.11
const scene=new T.Scene()
scene.add(new T.HemisphereLight(0xd8e6ff,0x8b9298,1.54))
function light(x,y,z,c,power){
 const s=new T.DirectionalLight(c,power)
 s.position.set(x,y,z);scene.add(s)
}
light(2,2,1,0xfff6e6,2.45)
light(-1,1,-1,0xb9edff,3.9)
light(.7,.5,-1,0x82aeee,.91)
const brush={own:o=>o}
window.renderTeam=(type,kit)=>{
 const r=booster(brush,type,kit),h=r.height
 scene.add(r.root)
 animateBooster(r,.1,{gait:'idle',keeper:false,wind:.1,follow:.058})
 const c=new T.PerspectiveCamera(24,464/528,.01,8)
 c.position.set(h*1.249,h*.86,h*(kit===1?-.822:.822))
 c.lookAt(0,h*.733,0)
 renderer.render(scene,c)
 scene.remove(r.root)
 return renderer.domElement.toDataURL('image/webp',.969)
}

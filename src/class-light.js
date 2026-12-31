import * as T from 'three'
import {usePosition} from './shading.js'

// Classroom +x points away from the window, +z along the window wall.
// Transform the campus sun to this frame. A north-facing class must not
// receive the same sun patch as the class across the corridor.
export function roomSun(frame,direction,out=new T.Vector3()){
 if(!frame)return out.set(0,1,0)
 const s=Math.sin(frame.angle),c=Math.cos(frame.angle)
 return out.set(-s*direction.x-c*direction.z,direction.y,c*direction.x-s*direction.z)
}

// One shared opaque pass for fixtures, desks and walls. Keep the campus
// lighting out of the ceiling and use the actual window plane for daylight.
// No per-seat lights, extra render targets or screen-space filters.
export function classLight(g,x,z,frame){
 const a=g.stage.shared
 if(!a?.sol)return
 const sun=new T.Vector3()
 const curtain=g.drapeLight={value:1}
 const m=g.own(new T.MeshLambertMaterial())
 const size=new T.Vector2(x,z)
 roomSun(frame,a.sol.value,sun)
 g.tickers.push(()=>roomSun(frame,a.sol.value,sun))
 m.customProgramCacheKey=()=>'7a-room-light-1'
 m.onBeforeCompile=shader=>{
    usePosition(shader)
    Object.assign(shader.uniforms,{extent7:{value:size},sun7:{value:sun},sky7:a.cover,dusk7:a.night,open7:curtain})
    shader.fragmentShader=`
       uniform vec2 extent7;
       uniform vec3 sun7;
       uniform float sky7,dusk7,open7;
       float pane7(float q,float inner,float outer,float b){
          return smoothstep(inner-b,inner+b,q)*(1.-smoothstep(outer-b,outer+b,q));
       }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=normalize(vN);
      float x=extent7.x,z=extent7.y;
      float run=max(.0,vP.x+x-.12);
      float day=(1.-dusk7)*(.98-.39*sky7);
      float ambient=.18+.14*dusk7;
      vec3 edge=vec3(x-.106-abs(vP.x),min(vP.y-.046,3.246-vP.y),z-.106-abs(vP.z))+abs(n)*1.45;
      float ao=mix(.57,1.,smoothstep(-.01,.49,min(min(edge.x,edge.z),edge.y)));
      float top=max(0.,n.y),under=max(0.,-n.y);
      float windowDepth=1./(1.+.26*run);
      float reveal=smoothstep(.0,.44,run);
      float side=max(0.,-n.x);
      float sky=day*(.24+.76*open7)*windowDepth;
      float light=sky*(.06+.53*side+.26*top+.12*reveal);
      // Diffuse spill from four ceiling fittings. Daylight falls away
      // behind the reveal, leaving the back of the sill in silhouette.
      vec2 panel7=max(vec2(.0),abs(abs(vP.xz)-extent7*vec2(.53,.503))-vec2(.64,.165));
      float tile=1./(1.+dot(panel7,panel7)*3.);
      float ceiling=under*tile*smoothstep(2.42,3.2,vP.y);
      vec3 bounced=vec3(1.,.91,.81)*(ambient+.075*top-.037*under+.25*ceiling);
      bounced+=vec3(.75,.874,1.)*light;
      float across=max(.0,-sun7.x);
      // Project the mullions and the upper transom crossbar. The west
      // wing has no measured normal and therefore uses diffuse light.
      if(across>.018&&run>.08&&open7>.005&&sun7.y>.05){
         float t=run/across;
         vec2 q=vP.yz+t*sun7.yz;
         float pen=min(.149,.016+.012*t);
         float b=z*.824;
         float dx=abs(abs(q.y)-z*.5);
         float rail=abs(fract(dx*(q.x<2.396?6.:3.)/b+.5)-.5)*b/6.;
         float opening=pane7(q.x,.985,2.76,pen)*pane7(dx,-.22,b*.5-.028,pen);
         opening*=smoothstep(.03-pen,.03+pen,abs(q.x-2.396))*smoothstep(.031-pen,.031+pen,rail);
         opening*=1.-smoothstep(open7*z-.18,open7*z-.025,abs(q.y));
         bounced+=vec3(1.15,.99,.77)*day*(1.-sky7)*opening*max(0.,dot(n,sun7));
      }
      // A narrow, varnished leading edge on the pale writing surface.
      float desk7=top*(1.-step(.006,abs(vP.y-.868)));
      float sheen7=pow(1.-abs(normalize(cameraPosition-vP).y),4.);
      vec3 reflected7=vec3(.91,.94,1.)*sky*desk7*(.052+.19*sheen7);
      float grain=sin(vP.z*166.+sin(vP.x*3.6))*.016*desk7;
      outgoingLight=diffuseColor.rgb*(bounced+grain)*ao+outgoingLight*.076+reflected7;
      #include <opaque_fragment>
    `)
 }
 g.materials.solid=g.materials.wall=g.materials.pave=m
}

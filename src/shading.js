import * as T from 'three'

export function usePosition(sh){
 sh.vertexShader='varying vec3 vP;\nvarying vec3 vN;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 ap=vec4(transformed,1.);
   vec3 an=normal;
   #ifdef USE_INSTANCING
     ap=instanceMatrix*ap;
     an=normalize(mat3(instanceMatrix)*an);
   #endif
   vP=(modelMatrix*ap).xyz;
   vN=normalize(mat3(modelMatrix)*an);
 `)
 sh.fragmentShader='varying vec3 vP;\nvarying vec3 vN;\n'+sh.fragmentShader
}

// A low-resolution elevation field, rasterised from this campus and its
// context. A reflected ray can only hit a feature present in this scene.
// The texture is a derived rendering buffer and changes with the campus.
export function buildHeightField(g){
 const p=g.plan,pad=87
 const canvas=document.createElement('canvas')
 const w=Math.ceil(p.w+pad*2),d=Math.ceil(p.d+pad*2)
 const density=g.stage.budget?.mobile?1:2
 canvas.width=w*density;canvas.height=d*density
 const c=canvas.getContext('2d')
 c.scale(density,density);c.translate(pad,pad)
 c.fillStyle='#000';c.fillRect(-pad,-pad,w,d)
 for(const b of [...p.outside,...p.buildings].filter(b=>b.height&&!b.flat).sort((a,b)=>a.height-b.height)){
   const color=b.style==='brick'||b.style==='red'?106:b.style==='zhixing'||b.style==='library'?62:83
   c.fillStyle='rgb('+Math.min(255,Math.round(2*b.height))+','+Math.round((b.rise||0)*2)+','+color+')'
   c.beginPath()
   for(const [i,q] of b.ring.entries())if(i)c.lineTo(q.x,q.z);else c.moveTo(q.x,q.z)
   c.closePath();c.fill()
 }
 for(const t of p.planted){
   const s=t.actual||{height:6.8,radius:2.64}
   const typ=t.kind==='bloom'||t.kind==='pink'?233:191
   c.fillStyle='rgb('+Math.round(2*s.height)+','+Math.round(.68*s.height)+','+typ+')'
   c.beginPath();c.arc(t.x,t.z,s.radius*.806,0,2*Math.PI);c.fill()
 }
 const map=g.own(new T.CanvasTexture(canvas))
 map.minFilter=map.magFilter=T.NearestFilter;map.flipY=false;map.generateMipmaps=false
 g.environment={map,bounds:new T.Vector4(pad,pad,1/w,1/d)}
}
export function useHeightField(stage,g){
 const q=g.environment
 stage.shared.nearby.value=q?.map||null
 stage.shared.localBounds.value.copy(q?.bounds||empty)
 stage.shared.detail.value=stage.level
}
const empty=new T.Vector4()
export const naturalTones=`
float yardHash(vec2 p) {
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float yardNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 float a=yardHash(i);
 float b=yardHash(i+vec2(1,0));
 float c=yardHash(i+vec2(0,1));
 float d=yardHash(i+vec2(1,1));
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
}
`
export const groundShaders={
 grass:`
   vec2 block=vP.xz;
   float big=yardNoise(block*.087);
   float little=yardNoise(block*.359);
   vec2 turn=mat2(.774,.633,-.633,.774)*(vMapUv*1.843)+vec2(.32,.053);
   vec3 b=texture2D(map,turn).rgb;
   vec3 c=texture2D(map,vMapUv*.36+vec2(.429,.173)).rgb;
   float body=dot(diffuseColor.rgb,vec3(.26,.615,.125));
   float lawnSpeck=mix(.24+body*.75,dot(b,vec3(.553,1.318,.27)),.42+little*.19);
   float tiny=dot(c,vec3(.3,.5,.2))-.123;
   vec3 turf=mix(vec3(.023,.088,.018),vec3(.155,.285,.047),big*.47+little*.35);
   float grain=yardNoise(block*8.37)+.55*yardNoise(block*19.62);
   turf*=.343+lawnSpeck*1.381+tiny*1.23+grain*.29;
   turf=mix(turf,vec3(.256,.17,.067)*(.34+lawnSpeck*1.44),.245*smoothstep(.55,1.03,little*.47+big*.438+tiny));
   diffuseColor.rgb=turf*tintBeforeTex;
 `,
 rubber:`
   float speckle=dot(diffuseColor.rgb*vec3(1.)/(tintBeforeTex+.01),vec3(.23,.57,.2));
   float wear=yardNoise(vP.xz*.177);
   diffuseColor.rgb=tintBeforeTex*(.644+.51*clamp(speckle,.15,1.85))*(.925+.11*wear);
 `,
 ceramic:`
   // World-scale upright ceramic strips. Filter the grout coverage with
   // derivatives, so long oblique elevations stay clean in the distance.
   vec2 brickPlane=vec2(abs(vN.x)>.7?vP.z:vP.x,vP.y);
   vec2 cell=brickPlane/vec2(.094,.247);
   vec2 fw=max(fwidth(cell),vec2(.001));
   vec2 st=abs(fract(cell+.5)-.5);
   vec2 line=1.-smoothstep(vec2(.041,.022)-fw*.47,vec2(.041,.022)+fw*.47,st);
   vec2 grout=mix(line,vec2(.083,.044),smoothstep(.09,.72,fw));
   float speck=(yardHash(floor(cell))-.5)*(1.-smoothstep(.31,1.16,max(fw.x,fw.y)));
   diffuseColor.rgb=mix(diffuseColor.rgb,tintBeforeTex,.8)
       *(.931+.126*yardNoise(brickPlane*vec2(.57,.073))+.112*speck)
       *(1.-.51*max(grout.x,grout.y))*(.78+.22*smoothstep(.0,2.,vP.y));
 `,
 wall:`
   vec3 alt=texture2D(map,vec2(.624,.329)+vMapUv*.264).rgb*vec3(4.11,4.12,5.07);
   vec2 plane=vec2(abs(vN.x)>.7?vP.z:vP.x,vP.y);
   float patina=yardNoise(plane*vec2(.58,.086));
   vec3 textured=mix(diffuseColor.rgb,tintBeforeTex*alt,.41);
   diffuseColor.rgb=mix(textured,tintBeforeTex,.685);
   diffuseColor.rgb*=(.872+.154*patina)*(.675+.325*smoothstep(-.49,2.93,vP.y));
   diffuseColor.rgb*=1.-.134*exp(-.92*max(.0,vP.y))*yardNoise(plane*vec2(3.8,.48));
 `,
 stone:`
   diffuseColor.rgb=mix(diffuseColor.rgb,tintBeforeTex,.633);
   diffuseColor.rgb*=.947+.081*yardNoise(vP.xz*.49+vec2(0,vP.y*.483));
 `,
 pave:`
   vec2 slab=floor(vP.xz*vec2(1.49,2.98));
   float stains=yardNoise(vP.xz*.264)*.68+yardNoise(vP.xz*.057)*.32;
   float nearT=smoothstep(10.,66.,distance(cameraPosition,vP));
   vec3 cleanTile=tintBeforeTex*vec3(.557,.583,.597);
   vec3 worn=mix(diffuseColor.rgb,cleanTile,.266+.318*nearT);
   diffuseColor.rgb=mix(worn,cleanTile*vec3(.97,.93,.897),stains*.166);
   diffuseColor.rgb*=.858+.189*stains+.058*yardHash(slab);
 `,
 road:`
   vec3 alt=texture2D(map,mat2(.625,-.78,.78,.625)*vMapUv*.376).rgb*vec3(1.39,1.46,1.57);
   float wear=yardNoise(vP.xz*.34);
   diffuseColor.rgb=mix(diffuseColor.rgb,alt*tintBeforeTex,.37)*(.944+.1*wear);
 `,
 base:`
   vec3 p=texture2D(map,vMapUv*.293+vec2(.41,.32)).rgb;
   float hue=yardNoise(vP.xz*.087);
   diffuseColor.rgb=mix(tintBeforeTex*.262,diffuseColor.rgb*.64+p*.92,.59)*(.891+.174*hue);
 ` 
}
export const reflectionHeader=naturalTones+`
   uniform sampler2D nearby;
   uniform vec4 localBounds;
   uniform float detail;
   varying vec3 windowAnchor;
   varying vec2 windowUV;
   // A height field gives parallax to objects reflected in a pane. Surface
   // colour within a silhouette remains an impression, not a source photo.
   vec4 surroundings(vec3 point,vec3 ray,vec3 N){
      vec4 result=vec4(0.);
      if(localBounds.z==0.||detail<.5)return result;
      float d=.68;
      float offset=yardHash(floor(point.xz*1.3))*.22;
      for(int i=0;i<20;++i){
         if(detail<1.5&&i>=13)break;
         d=d*(detail>1.5?1.189:1.31)+.59;
         vec3 h=point+ray*d+N*.61;
         if(h.y>99.||h.y<.0)break;
         vec2 uv=(h.xz+localBounds.xy)*localBounds.zw;
         if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;
         vec3 obstacle=texture2D(nearby,uv).rgb;
         float high=obstacle.r*127.5,low=obstacle.g*127.5;
         if(high>h.y&&low<h.y){
            vec3 colour;
            if(obstacle.b>.63){
               float brush=yardNoise(h.xz*2.26+vec2(h.y*.49,h.y*1.9));
               if(brush<.23)continue;
               colour=mix(vec3(.017,.038,.033),obstacle.b>.844?vec3(.365,.218,.203):vec3(.102,.135,.053),brush);
            }else{
               vec2 frame=vec2(dot(h.xz,vec2(.93,.61)),h.y);
               vec2 edge=abs(fract(frame*vec2(.33,.301))-.5);
               float backing=smoothstep(.24,.37,max(edge.x,edge.y));
               colour=mix(vec3(.044,.064,.073),vec3(.153,.158,.149),backing);
               colour*=vec3(.85+.42*obstacle.b,1.,1.09-.196*obstacle.b)*(.95+.26*ray.y);
            }
            result.rgb=colour;
            result.a=(1.-smoothstep(31.,142.,d))*.915;
            break;
         }
      }
      return result;
   }
`
export const reflectionBody=`
   vec3 eye=normalize(vP-cameraPosition),N=normalize(vN);
   vec3 R=reflect(eye,N);
   float fres=pow(1.-abs(dot(eye,N)),3.);
   float across=abs(N.x)>.6?vP.z:vP.x;
   float origin=abs(N.x)>.6?windowAnchor.z:windowAnchor.x;
   vec2 roomSeed=vec2(origin+windowAnchor.x*.73+floor((across-origin)/4.8)*2.036,windowAnchor.y+windowAnchor.z*.21+floor(vP.y/3.98)*3.794);
   float tint=yardHash(floor(roomSeed*11.3));
   float row=yardHash(floor(roomSeed*5.71));
   float pane=yardHash(vec2(floor((across-origin)*1.14+.5),floor(vP.y*.183)));
   R.y+=(pane-.5)*.016;
   vec3 sky=skyRay(R);
   float luma=dot(sky,vec3(.27,.607,.123));
   vec3 flint=mix(sky,vec3(luma)*vec3(.89,.97,1.03),.69);
   flint*=vec3(.835,.908,.937);
   vec3 ground=vec3(.113,.128,.122)*(.8+.29*pane);
   vec3 reflection=mix(flint,ground,smoothstep(-.035,.17,-R.y));
   vec4 world=surroundings(vP,R,N);
   reflection=mix(reflection,world.rgb,world.a);
   float m=abs(N.x)>.6?eye.z:eye.x;
   float parallax=m/max(.15,abs(dot(eye,N)));
   float wave=sin(across*18.3+parallax*6.+tint*21.)*.48+.173*sin(31.3*across+.76*parallax);
   float binds=smoothstep(.6,.71,tint)*smoothstep(.47,.55,fract(vP.y*13.7+eye.y*3.4));
   float curtain=step(.46,row)*(.76+.36*wave+.27*binds)*(.67+.36*pane);
   #ifdef BUU_CLEAR
      curtain=0.;
   #endif
   vec3 curtainColor=mix(vec3(.077,.131,.143),vec3(.176,.227,.227),tint);
   #ifdef BUU_LECTURE
      float u=windowUV.x+parallax*.054;
      float lane=floor(u*6.);
      float gather=yardHash(vec2(lane+floor(windowAnchor.x),windowAnchor.y));
      float drape=step(.22+.11*step(21.,vP.y),row*.53+gather*.47);
      float folds=.69+.23*cos(96.*u+.63*sin(6.28*windowUV.y+lane))+.095*cos(177.*u+.46);
      float fabricDye=yardHash(floor(vec2(21.*u,windowUV.y*4.5)+windowAnchor.xy));
      curtainColor=mix(vec3(.046,.18,.211),vec3(.14,.372,.396),fabricDye)*folds;
      curtain=drape*(1.-.46*smoothstep(.69,.75,windowUV.y));
   #endif
   vec3 interior=mix(vec3(.04,.054,.065)*(.59+pane*.397),curtainColor,curtain);
   float rim=1.-smoothstep(.0,.105,min(min(windowUV.x,1.-windowUV.x),min(windowUV.y,1.-windowUV.y)));
   interior=mix(interior,vec3(.028,.039,.041),.43*rim);
   vec3 whiteLight=mix(vec3(1.03,.716,.455),vec3(.69,.763,.804),step(.51,row));
   float lit=step(.612,tint)*(.366+pane*.247+.206*wave);
   float lamp=.25*smoothstep(.77,.818,windowUV.y)*(1.-smoothstep(.849,.877,windowUV.y));
   vec3 warmInterior=whiteLight*(lit+lamp*step(.64,row))*(1.-.324*rim);
   vec3 base=interior*(.65+outgoingLight*.48+diffuseColor.rgb*1.55);
   float brightness=.173+fres*.384+pane*.032;
   #ifdef BUU_LECTURE
      brightness*=.79;
   #endif
   #ifdef BUU_CLEAR
      brightness*=1.265;
   #endif
   vec3 result=base*(.977-.363*fres)+reflection*brightness+outgoingLight*.072;
   outgoingLight=mix(result,result*.193+warmInterior,night);
   #include <opaque_fragment>
`


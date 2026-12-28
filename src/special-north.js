import * as T from 'three'
import {perimeter} from './outlines.js'
import {mass,obstacle} from './surface.js'
import {cooling} from './facades.js'
import {HALF,local} from './math.js'
import {reflectionBody} from './shading.js'

const ink=0x353b3f,cream=0xf5e2ae,ivory=0xf4efe8,silver=0x8d9193
// Higher windows run almost down to the floor in the December view.
// Alternate casements have different divisions. The long, continuous
// white reveal and the curved drain hose are visible against the render.
function casement(g,x,y,w,h,n=2,z=0,light=false,open=false){
 const c=light?0xcdd2cf:ink
 g.box(x,y,z+.023,w+(light?.263:.123),h+.157,.059,light?ivory:0xc6b59e,'wall',0,false)
 g.box(x,y,z+.068,w,h,.062,c,'solid',0,false)
 g.box(x,y,z+.111,w-.083,h-.092,.025,open?0x2e434e:0x667e8c,'glass',0,false)
 for(let j=1;j<n;j++)g.box(x+(j/n-.5)*w,y-(light&&h>1.87?.3:0),z+.137,.041,h-(light&&h>1.87?.59:0),.057,c,'solid',0,false)
 if(light&&h>1.87){
   g.box(x,y+h*.193,z+.14,w,.057,.061,c,'solid',0,false)
   if(open)g.box(x+.265,y+h*.357,z+.14,.52,h*.239,.037,0x252528,'solid',0,false)
 }
 g.box(x,y-h*.5-.036,z+.091,w+.086,.056,.25,light?ivory:0xa89e91,'solid',0,false)
}
function acUnit(g,x,y,s){
 cooling(g,x,y,.372)
 const u=x+s*1.3
 g.beam(x+.318*s,y-.116,.25,u-.36*s,y-.087,.231,.028,0x574939)
 g.beam(u-.36*s,y-.087,.231,u-.132*s,y+.065,.236,.028,0x574939)
 g.beam(u-.132*s,y+.065,.236,u-.03*s,y+.478,.24,.028,0x574939)
 g.beam(u-.03*s,y+.478,.24,u,y+1.979,.25,.027,0x574939)
}
function stairTower(g,x,h){
 const top=h+1.635,w=3.352
 g.box(x,top/2,.561,w,top,1.121,0x263640)
 g.box(x,top+.019,.483,w+.143,.116,1.462,silver,'trim')
 g.block(x,.555,w,1.122,top,'stair')
 for(const s of [-1,1]){
    g.box(x+s*(w/2+.017),top/2,.575,.084,top,1.064,0x40566a,'glass')
    g.box(x+s*w/2,top/2,1.123,.053,top,.065,ink)
 }
 for(let i=0;i<10;i++){
    const y=3.786+(i+.5)*(top-3.786)/10
    g.box(x,y,1.147,w-.08,(top-3.786)/10-.041,.035,0x425c70,'glass')
 }
 g.box(x,3.514,1.398,w+.382,.378,1.972,0xb7a687,'stone')
 g.box(x,1.535,1.147,w-.271,2.998,.088,0x3a4a4f,'glass')
 for(const dx of [-1.35,-.75,0,.75,1.35])g.box(x+dx,1.485,1.211,.068,2.94,.073,ivory)
 g.box(x,2.431,1.214,w-.17,.072,.084,ivory)
 for(const s of [-1,1])g.box(x+s*.137,1.136,1.271,.033,.815,.04,silver,'trim')
}
function eave(g,w,h,rail=true){
 g.box(0,.341,.028,w,.497,.106,0xa4947e,'stone')
 g.box(0,h-.011,.023,w+.151,.206,.429,0xbaa782,'wall')
 if(!rail)return
 g.box(0,h+1.007,-.154,w,.046,.04,ink)
 const n=Math.round(w/.242)
 for(let k=0;k<=n;k++)g.box((k/n-.5)*w,h+.498,-.154,.022,1.009,.022,silver,'solid',0,false)
}
export function northPair(g,b){
 const edges=perimeter(b.ring),left=b.code==='06',h=b.height
 mass(g,b.ring,0,h,cream,0xbbb7ac)
 obstacle(g,b.ring,h)
 for(const e of edges){
   g.at(e.x,e.z,e.angle,()=>{
     const w=e.len
     eave(g,w,h,e.i===b.front||Math.abs(Math.sin(e.angle))>.93)
     if(e.i!==b.front){
       // End walls either side of the gap.
       if((left&&e.i===0)||(!left&&e.i===6)){
          for(let j=0;j<3;j++)casement(g,left?-2.021:2.033,h-1.813-3.74*j,.736,1.586,1,0,true)
       }
       return
     }
     const edge=left?w/2:-w/2,tower=left?-17.495:36.845
     g.at(edge,0,0,()=>{
       stairTower(g,tower,h)
       const xs=left?Array.from({length:5},(_,i)=>-2.52-i*3.088):[2.566,...Array.from({length:9},(_,i)=>10.132+i*2.81536)]
       if(!left){
          g.box(6.676,h/2,.141,2.625,h-.265,.305,0xeed8a9,'wall')
          for(let i=0;i<4;i++)casement(g,6.676,h-1.203-i*3.22,1.377,i===0?.82:1.121,2,.326,true)
          g.box(6.676,1.223,.345,3.109,2.386,.141,0x615652)
          g.box(6.676,1.213,.444,2.436,2.217,.084,0x445550,'glass')
          for(const i of [-1,0,1])g.box(6.676+i*.918,1.196,.507,.055,2.256,.098,ivory)
          g.box(6.676,2.517,.637,3.614,.156,1.251,0xb2a184,'trim')
          g.block(6.676,.605,3.614,1.238,2.592,'canopy',0,2.428)
       }
       for(let j=0;j<4;j++){
          const y=h-1.7573-j*3.7396
          for(const [i,x] of xs.entries()){
             casement(g,x,y,left?1.363:1.387,2.086,j===0&&i===2?3:2,0,true,(j===1&&i===2)||(j===0&&i===0))
             if(j!==3&&(!left||i%2===0&&i>0||j===2&&i===1)){
               acUnit(g,x-.117,y-1.319,left?1:-1)
             }
          }
          // 2024-11-08: the three bays behind the firs and the western window line.
          if(left)for(let i=0;i<8;i++)casement(g,-20.593-i*3.098,y,1.346,2.084,2,0,true)
          // Short tail visible past the darker stair screen on the east.
          if(!left)for(let i=0;i<4;i++)casement(g,40.267+i*3.176,y,1.41,2.081,2,0,true)
       }
       for(const x of (left?[-1.061,-11.477]:[.817,11.626,25.718,39.051])){
          g.pole(x,h*.487,.204,.056,h*.949,ivory)
          g.box(x,h-.293,.17,.185,.228,.289,ivory)
       }
     })
   })
 }
}

// D: real balcony recesses cut out of the north wall. The end stair
// screens sit outside the plane of the masonry. No fake balconies on
// the unobserved return wing.
export function dormNorth(g,b){
 const e=perimeter(b.ring)[b.front],t={...e.b,angle:e.angle},h=b.height
 const w=e.len,step=3.3591,X=17.658,pitch=3.49035
 const L=X-step/2,R=X+step*6.5,deep=1.245
 const ring=[...b.ring,local(t,R,0),local(t,R,-deep),local(t,L,-deep),local(t,L,0)]
 mass(g,ring,0,h,0xe2d4c5,0xb9b2a6)
 obstacle(g,b.ring,h)
 g.at(t.x,t.z,t.angle,()=>{
   for(const u of [1.997,w-1.997]){
      const top=h-1.066,bay=2.465
      g.box(u,top*.5,.146,bay+.264,top,.281,ink)
      for(let i=0;i<16;i++){
         const v=top*(1-(i+.5)/16),solid=i%2===0&&i<15
         g.box(u,v,.308,bay,top/16-.051,.066,solid?0xbccbd2:0x485f70,solid?'solid':'glass',0,false)
         if(!solid)g.box(u,v,.375,bay,.069,.072,ink,'solid',0,false)
      }
      for(const dx of [-.44,.44])g.box(u+dx,top/2,.365,.056,top,.08,ink,'solid',0,false)
   }
   g.box(w/2,.285,.028,w,.479,.119,0x827668,'stone')
   for(const [y,base] of [[4.04,.022],[h,h-2.043]]){
      g.box((L+R)/2,(y+base)/2,-deep/2,R-L,y-base,deep,0xe2d4c5,'wall')
   }
   for(let j=0;j<8;j++){
      const y=h-3.14243-j*pitch
      for(let k=0;k<3;k++){
         const x=8.249+3.223*k
         casement(g,x,y,1.806,1.303,3)
         if(j<7&&k>0)g.pole(x+.737,y+1.142,.058,.084,.141,0x746862)
      }
      for(let i=0;i<7;i++){
         const u=X+i*step
         if(j===7){casement(g,u,y,1.89,1.457,3);continue}
         const lower=y-1.264
         g.box(u,lower,-deep*.5+.09,step+.003,.387,deep+.352,0xc8b6a9,'wall')
         g.box(u,lower+.195,-deep*.5+.06,step,.039,deep+.246,0xd0c6b8,'stone')
         casement(g,u,y-.198,2.035,1.985,3,-deep)
         g.box(u-.935,y-.448,-deep+.162,.03,.574,.07,silver,'trim')
         for(const offset of [.332,1.133])g.box(u,lower+offset,.012,step,.047,.062,ink,'trim',0,false)
         for(let k=1;k<21;k++)g.box(u+(k/21-.5)*step,lower+.727,.013,.022,.81,.029,ink,'solid',0,false)
         if(i===1||i===3||i===5){
            g.box(u-step/2,y+.435,.241,1.196,pitch,.177,0xf0f0e9,'wall')
            for(let k=-7;k<8;k++)g.box(u-step/2,y+.435+k*.228,.332,1.172,.015,.016,0xc6c4bd,'solid',0,false)
         }
      }
   }
   for(let i=0;i<=7;i++){
      const x=L+i*step
      g.box(x,h/2+1.82,-deep*.5+.075,i%2&&i<7?.774:.187,h-4.1,deep+.298,0xece5dc,'wall')
   }
   g.box(w*.5,h-.052,.011,w,.103,.107,0xc8c4b9)
 })
 // Two blocks of paired windows are visible on the west return.
 const edge=perimeter(b.ring)[4]
 g.at(edge.x,edge.z,edge.angle,()=>{
    for(const s of [1,-1])for(let j=0;j<8;j++)casement(g,s*2.431,h-3.143-j*pitch,1.629,1.46)
 })
}

// Each row specifies one contour of a separate sheet in the steel knot.
// Front contours are digitised in the December view, with the lower seam
// checked against the June telephoto. The depth and unseen backs of the
// folds are an interpretation. Preserve cut ends and a real central void.
function brushedSteel(g){
 const m=g.own(g.materials.glass.clone())
 m.side=T.DoubleSide
 m.color.set(0xc1c4c6)
 m.customProgramCacheKey=()=>'stainlessSculpture'
 m.onBeforeCompile=sh=>{
   g.materials.glass.onBeforeCompile(sh)
   sh.fragmentShader=sh.fragmentShader.replace(reflectionBody,`
     vec3 N=normalize(vN);
     vec3 ray=reflect(normalize(vP-cameraPosition),N);
     vec3 light=skyRay(ray);
     vec4 surround=surroundings(vP,ray,N);
     vec3 yard=mix(vec3(.25,.218,.18),vec3(.07,.076,.059),smoothstep(.24,.866,ray.y));
     vec3 sky=mix(yard,light,smoothstep(.025,.28,ray.y));
     vec3 refl=mix(sky,surround.rgb,.59*surround.a);
     float groove=fract(357.73*sin(floor(windowUV.x*1260.)*.12+17.));
     vec3 white=mix(refl,vec3(dot(refl,vec3(.3,.5,.2))),.66);
     float beam=pow(max(0.,dot(ray,normalize(vec3(-.16,.99,.42)))),29.);
     float buff=.51+.475*abs(dot(N,normalize(vec3(-.73,.54,.19))));
     outgoingLight=outgoingLight*.109+(.892+.154*groove)*(.773*white*buff+.93*beam+.023)*(1.-night*.807);
     #include <opaque_fragment>
   `)
 }
 return m
}
function knot(g,r,h){
 const pos=[],uv=[],idx=[]
 const samples=45
 const rail=coords=>new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)),false,'centripetal')
 function loft(...parts){
    const s=parts.map(rail)
    const vertex=(p,u,v)=>{pos.push(...p.toArray());uv.push(u,v)}
    for(let j=0;j<s.length;j++){
       const f=s[j],b=s[(j+1)%s.length]
       for(let i=0;i<=samples;i++){
          const u=i/samples,k=pos.length/3
          vertex(f.getPoint(u),u,0)
          vertex(b.getPoint(u),u,1)
          if(i<samples)idx.push(k,k+1,k+2,k+2,k+1,k+3)
       }
    }
    for(const t of [0,1]){
       const k=pos.length/3
       for(const [i,c] of s.entries())vertex(c.getPoint(t),t,i/s.length)
       for(let i=1;i<s.length-1;i++)idx.push(k,k+i,k+i+1)
    }
 }
 // high cap above the left seam
 loft([[-1,-.062,.029],[-.9,.385,.171],[-.58,.78,.19],[-.068,.991,.037],[.35,.93,-.162]],
      [[-.695,-.019,.192],[-.55,.323,.319],[-.347,.529,.395],[-.024,.64,.268],[.113,.642,.151]],
      [[-.625,-.14,-.16],[-.532,.262,-.217],[-.364,.531,-.179],[-.066,.641,-.153],[.349,.748,-.315]],
      [[-.951,-.129,-.297],[-.91,.304,-.252],[-.543,.655,-.362],[.001,.93,-.339],[.33,.898,-.348]])
 // upper right hooked end, visible in front of the second steel fold
 loft([[.35,.904,-.16],[.682,.675,.194],[.818,.3,.289],[.677,-.049,.546],[.39,-.296,.59]],
      [[.318,.818,-.072],[.488,.643,.258],[.54,.346,.431],[.411,.042,.568],[.206,-.116,.673]],
      [[.469,.642,-.443],[.656,.356,-.418],[.623,-.135,-.308],[.503,-.41,-.166],[.326,-.647,.224]],
      [[.582,.818,-.253],[.882,.516,-.134],[.995,.057,-.088],[.918,-.391,.037],[.571,-.809,.069]])
 loft([[.439,.523,.276],[.521,.346,.422],[.459,.083,.543],[.325,-.022,.573]],
      [[.608,.421,.471],[.569,.163,.548],[.497,.049,.596],[.418,.039,.59]],
      [[.493,.291,.184],[.492,.083,.276],[.431,.014,.318],[.326,-.028,.528]])
 // lower crescent
 loft([[-1,-.077,.033],[-.79,-.494,.247],[-.496,-.745,.345],[.013,-.931,.235],[.45,-.848,-.14]],
      [[-.677,-.018,.254],[-.52,-.376,.444],[-.204,-.577,.51],[.18,-.659,.477],[.493,-.622,.167]],
      [[-.692,-.143,-.244],[-.551,-.463,-.121],[-.217,-.689,.136],[.164,-.711,.051],[.514,-.574,-.187]],
      [[-.963,-.076,-.231],[-.78,-.544,-.076],[-.467,-.861,.038],[.047,-.998,-.139],[.56,-.837,-.166]])
 // inner returns
 loft([[-.861,-.112,-.232],[-.63,.172,-.507],[-.429,.374,-.581],[-.123,.541,-.518]],
      [[-.642,-.106,-.35],[-.421,.194,-.57],[-.272,.291,-.485],[-.023,.389,-.412]],
      [[-.656,-.125,-.538],[-.45,.107,-.703],[-.332,.231,-.725],[-.166,.466,-.687]])
 loft([[-.557,-.771,-.17],[-.417,-.539,-.371],[-.209,-.251,-.357]],
      [[-.27,-.724,-.009],[-.174,-.547,-.187],[.001,-.362,-.075]],
      [[-.072,-.689,-.235],[.018,-.589,-.36],[.157,-.493,-.396]],
      [[-.317,-.749,-.437],[-.181,-.593,-.573],[-.05,-.426,-.531]])
 const geo=g.own(new T.BufferGeometry())
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 const mesh=g.simple(geo,brushedSteel(g),0,h,0)
 mesh.scale.setScalar(r)
}

function tactile(g,x,z,len,angle){
 g.at(x,z,angle,()=>{
    g.tile(0,0,.57,len,0xdeab59,'pave',.059)
    for(let j=-3;j<=3;j++)g.tile(.079*j,0,.025,len,0xedc776,'solid',.062)
    for(let i=0;i<len/.47;i++)g.tile(0,i*.47-len/2,.573,.014,0x997c55,'solid',.063)
 })
}
function fieldLight(g,x,z){
 g.at(x,z,0,()=>{
    g.pole(0,4.317,0,.085,8.601,0xbac0bd,'trim')
    g.box(0,8.59,-.11,.761,.111,.575,0x455052)
    g.box(0,8.508,-.111,.665,.046,.441,0xedede7,'light')
    g.block(0,0,.179,.179,8.65,'post')
    g.light(0,8.091,0,48,15,0xffebd7)
 })
}
export function northCourt(g,sportsMesh){
 const {x,z,radius,h}=g.plan.hoopGarden
 g.at(x,z,.031,()=>{
    g.box(0,.096,0,12.31,.129,12.36,0xb2ac9d,'stone')
    g.tile(0,0,12.011,12.073,0x97b26a,'grass',.167)
    g.mark(0,.037,7.33,5.25,0,0x352d2a,.183)
    g.box(0,.342,0,3.149,.331,2.211,0x3c3a36,'stone')
    g.box(0,.688,0,2.91,.429,1.97,0x332e2c,'stone')
    g.block(0,0,3.16,2.227,.914,'stone')
    g.block(0,0,4.947,2.29,5.792,'monument',0,.884)
    knot(g,radius,h)
 })
 g.at(g.plan.offset.x,g.plan.offset.z,0,()=>{
   // Track perimeter, with 2 breaks across the two mapped walks.
   const edge=(x,z,u,v)=>[(x+u)/2,(z+v)/2,Math.hypot(x-u,z-v),Math.atan2(z-v,u-x)]
   sportsMesh(g,0,0,[
      edge(12.35,-87.04,12.81,-75.17),edge(12.91,-71.39,13.45,-53.46),
      edge(13.52,-49.47,14.51,12.771),edge(14.51,12.771,65.84,12.278),
      edge(65.84,12.278,63.721,-87.28),edge(63.721,-87.28,12.35,-87.04)
   ],5.448)
   for(const a of [[12.45,-87.78],[13.251,-68.78],[13.783,-38.04],[14.363,-9.821]])fieldLight(g,...a)
   const bb=g.plan.sports[1],a=bb.angle
   const face={x:bb.x-g.plan.offset.x,z:bb.z-g.plan.offset.z,angle:a}
   const e=bb.w/2+.071
   g.at(face.x,face.z,a,()=>{
      sportsMesh(g,0,0,[[e,-1,bb.d-2.16,HALF],[e,bb.d+1.04,bb.d-2.384,HALF],
       [-e,bb.d*.5,bb.d*2,HALF],[0,-bb.d/2,e*2,0],[0,bb.d*1.5,e*2,0]],4.339)
      tactile(g,e+2.743,bb.d/2,bb.d*1.94,0)
   })
   tactile(g,6.91,-72.854,66.104,.021)
   for(const [u,v] of [[-73.105,8.339],[-51.62,8.775]]){
      tactile(g,(v+11.6)*.5,u,14.415-v,HALF)
      g.tile(v-1.378,u,.574,.573,0xf2c966,'pave',.065)
   }
   // Continue paths across the garden fill. Road surfaces ordinarily lie
   // lower than a lawn, which would make these tracks disappear.
   for(const {a,b,w,type,sourceKey} of g.plan.roads){
      if(type!=='pave'||!sourceKey?.startsWith('w673534')||a.z-g.plan.offset.z>17.36)continue
      const [x,z,d,ang]=edge(a.x,a.z,b.x,b.z)
      g.tile(x-g.plan.offset.x,z-g.plan.offset.z,d+w*.73,w,0xddd8d0,'pave',.039,ang)
      g.shape(g.diskGeo,a.x-g.plan.offset.x,.0394,a.z-g.plan.offset.z,w/2,1,w/2,0xddd8d0,'pave',0,false)
   }
 })
}


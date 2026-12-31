import {cap} from './surface.js'
import * as T from 'three'
import {TAU,random} from './math.js'
import {canvasTexture} from './geometry.js'

// The photograph is looking east along OSM 1294957980. Derive both
// kerb and footway from that line and the northern edge of 1294957999.
// No through route, collision, lawn corner or flower stand is displaced.
export function northWalkProfile(p){
 const X=p.offset.x,Z=p.offset.z
 const spans=p.roads.filter(e=>e.sourceKey==='w1294957980'&&e.b.x-e.a.x>1).map(e=>{
    const start=e.a.x-X,end=e.b.x-X
    const slope=(e.b.z-e.a.z)/(end-start)
    const centre=x=>e.a.z-Z+(x-start)*slope
    return {start,end,centre,slope,half:e.w/2*Math.hypot(1,slope)}
 })
 const [ne,,,nw]=p.lawn.ring
 const left=nw.x-X,right=ne.x-X
 const {slope,half,centre}=spans.find(s=>s.start<=left&&s.end>=right)
 const kerb=x=>centre(x)+half
 const lawn=x=>nw.z-Z+(x-left)*(ne.z-nw.z)/(right-left)
 const band=x=>lawn(x)-.565*(lawn(x)-kerb(x))
 return {left,right,centre,kerb,lawn,band,slope,half,spans}
}

// Keep textured concrete, snow accumulation and wet roughness. Add fine
// anti-aliased joints in metres, independent of the underlying texture size.
function pavers(g){
 const original=g.materials.pave
 if(!g.stage.shared.frost)return original
 const m=g.own(original.clone())
 m.customProgramCacheKey=()=>'north-paving-1'
 m.onBeforeCompile=sh=>{
    original.onBeforeCompile(sh)
    sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
       bool garden=vP.x<240.;
       vec2 delta=garden?vP.xz-vec2(94.,303.):vP.xz-vec2(311.5,333.8);
       delta.y-=delta.x*(garden?.00257:.01003);
       vec2 pitch=garden?vec2(.54,.27):vec2(.603,.45);
       vec2 grid=delta/pitch;
       vec2 edge=abs(fract(grid+.5)-.5)*pitch;
       vec2 pixel=max(fwidth(delta),vec2(.001));
       vec2 grout=(1.-smoothstep(vec2(.001),pixel+.0035,edge))*min(vec2(1.),.01/pixel);
       float seam=max(grout.x,grout.y);
       float nearSeam=1.-smoothstep(14.,39.,distance(vP,cameraPosition));
       float tileTone=yardHash(floor(grid)*.771);
       diffuseColor.rgb*=1.+nearSeam*(.067*(tileTone-.5)-.32*seam);
       #include <roughnessmap_fragment>`)
 }
 return m
}

function strip(g,mat,x1,x2,f1,f2,tint,y){
 const {x:X,z:Z}=g.plan.offset
 const point=(x,f)=>({x:X+x,z:Z+f(x)})
 cap(g,[point(x1,f1),point(x2,f1),point(x2,f2),point(x1,f2)],y,tint,mat,true,false)
}

function drain(g,x,z,angle=0){
 const w=.81,d=.435,n=13
 g.at(x,z,angle,()=>{
   g.tile(0,0,w+.088,d+.075,0x81776b,'stone',.054)
   g.tile(0,0,w,d,0x303134,'solid',.055)
   for(let i=0;i<=n;i++)g.tile((i/n-.5)*(w-.023),0,.029,d,0x545154,'solid',.056)
   for(const k of [-1,0,1])g.tile(0,k*(d-.028)*.5,w,.029,0x615e5a,'solid',.057)
 })
}

// Only the outline and colour of the low lawn plaques can be read.
// Use a leaf motif rather than guessing a school inscription.
function lawnMarker(g,x,z,angle){
 g.at(x,z,angle,()=>{
    g.pole(0,.187,0,.019,.30,0x286746)
    g.oval(0,.409,0,.223,.195,.019,0x146841)
    for(const s of [-1,1])g.at(0,0,s===1?0:Math.PI,()=>{
       g.beam(0,.349,.022,0,.445,.022,.008,0xd4da86,'solid',false,false)
       g.oval(-.045,.452,.021,.058,.024,.008,0xf3f1b3,'solid',false)
       g.oval(.045,.426,.021,.053,.021,.008,0xf3f1b3,'solid',false)
    })
 })
}

function gardenEdge(g,mat){
 const {left,right,kerb,lawn,band,slope,spans}=northWalkProfile(g.plan)
 const a=-Math.atan(slope)
 const side=(f,d)=>x=>f(x)+d
 // Dark pavers, grey slab carriageway, pale stone kerb, two storm drains.
 // Carry the same slab colour to the two junctions. In the gallery
 // the drive continues past the flower stands towards the low wing.
 for(const {start,end,centre,half} of spans){
    strip(g,mat,start,end,side(centre,-half),side(centre,half),0x878d97,.047)
 }
 strip(g,mat,left,right,kerb,lawn,0x596069,.052)
 strip(g,'stone',left,right,side(kerb,-.26),kerb,0x807e7c,.048)
 const crossings=g.plan.lawn.paving.filter(p=>p.d>60).map(p=>p.x-g.plan.offset.x)
 const gaps=crossings.map(x=>[x-1.96,x+1.96])
 const edge=[left,...gaps.flat(),right]
 for(let i=0;i<edge.length-1;i++){
    const x0=edge[i],x1=edge[i+1]
    if(i%2){
       strip(g,mat,x0,x1,kerb,lawn,0xd7c6a5,.053)
       continue
    }
    const count=Math.ceil((x1-x0)/1.25),w=(x1-x0)/count
    for(let j=0;j<count;j++){
       const x=x0+(j+.5)*w
       g.box(x,.058,kerb(x)+.075,w-.01,.032,.158,j%3?0xbab5ac:0xb5aea3,'stone',a,false)
    }
    strip(g,'stone',x0,x1,side(lawn,-.08),lawn,0xb4ae99,.056)
 }
 // The ribbed path follows the narrowing apron, with a dotted warning
 // panel and a short return visible alongside the nearer drain.
 strip(g,'pave',left,right,side(band,-.30),side(band,.30),0xe3a654,.057)
 for(let i=-3;i<=3;i++)strip(g,'pave',left,right,side(band,i*.082-.019),side(band,i*.082+.019),0xf9bf64,.061)
 const turn=-223.22
 const z=band(turn)
 g.tile(turn,z+.44,.572,.875,0xe5a956,'pave',.0615)
 for(let i=-3;i<=3;i++)g.tile(turn+i*.078,z+.52,.038,.721,0xf9bf64,'pave',.064)
 for(const x of [...crossings,turn]){
    const centre=band(x)
    g.tile(x,centre,.602,.637,0xe5a956,'pave',.063)
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)g.tile(x+i*.115,centre+j*.115,.06,.059,0xfcce80,'pave',.066)
 }
 for(const x of [-223.26,-204.46])drain(g,x,kerb(x)-.31,a)
 lawnMarker(g,-212.79,85.57,-2.12)
 lawnMarker(g,-244.63,137.57,-2.09)
}

// Gallery 0 shows warm grey slabs, lighter pavement bands and the
// stone edging of the narrow bed in front of the classroom windows.
function blossomApron(g,mat){
 const facade=z=>x=>z+.010032*(x-3.16)
 const left=-32.53,right=-4.29
 const border=x=>109.56-(x+35.08)*1.65/30.79+.010032*(x-3.16)
 strip(g,mat,left,right,border,facade(122.91),0xb3aca3,.041)
 strip(g,'stone',left,right,border,x=>border(x)+.157,0xc6b392,.048)
 strip(g,mat,-30.2,-7.97,facade(115.21),facade(115.59),0xe5dcc9,.044)
 if(g.stage.shared.frost){
    const r=random(707)
    // A shallow layer of fallen petals concentrated under the end trees.
    // One masked surface, hidden during snowfall. No background imagery.
    const tex=g.own(canvasTexture(1024,512,(c,w,h)=>{
       for(let i=0;i<1850;i++){
          const a=r(0,TAU),rr=Math.sqrt(r())*.51
          const x=w*(.56+Math.sin(a)*rr),y=h*(.51+Math.cos(a)*rr)
          c.fillStyle=i%7?'#fff5eb':'#dbbe9f'
          c.beginPath();c.ellipse(x,y,r(1.27,3.28),r(.89,1.89),a,0,TAU);c.fill()
       }
    }))
    const petals=g.own(new T.MeshLambertMaterial({map:tex,alphaTest:.187,alphaToCoverage:true}))
    g.tile(-12.58,103.12,16.19,9.37,0xffffff,petals,.039,-.01)
    g.tickers.push(()=>{petals.visible=g.stage.shared.frost.value<=.015})
 }
 // The pale band meets the darker stone path below the south steps.
 strip(g,mat,-39.1,left,facade(99.03),facade(115.78),0xcac7c2,.044)
 strip(g,mat,left-.382,left,facade(100.26),facade(115.76),0xc4b7a4,.048)
 // The short dark inset can be seen past the westernmost raised bed.
 g.tile(-35.44,facade(111.27)(-35.44),.355,1.203,0x56504b,'stone',.05)
 for(let k=-5;k<=5;k++)g.tile(-35.44,facade(111.27)(-35.44)+k*.099,.33,.035,0x817870,'stone',.054)
}

export function northWalk(g){
 const p=g.plan
 if(p.id!=='bsh')return
 const mat=pavers(g)
 g.at(p.offset.x,p.offset.z,0,()=>{
    gardenEdge(g,mat)
    blossomApron(g,mat)
 })
}

// Broad, straight flights. The same top, depth and sill are used by
// movement, the entrance hotspot and the visual treads in every campus.
export function flight(g,b,{color=0xb7b7b1,edge=0x96948f,rail=true,cheeks=false,kind=b.indoors,caption=b.name,doorDepth}={}){
 const t=b.stairs
 const {h,d,lip,n,half,angle}=t
 g.at(t.x,t.z,angle,()=>{
    const rise=h/n,run=(d-lip)/n,w=half*2
    g.box(0,h*.5,lip*.5,w,h,lip,color,'stone')
    g.box(0,h+.022,lip*.5,w+.035,.046,lip+.045,0xdad9d2,'pave')
    g.mark(0,d*.47,w*1.29,d*1.49)
    for(let j=0;j<n;j++){
       const y=(j+1)*rise,back=d-(j+1)*run
       g.box(0,y*.5,back+run*.5,w,y,run+.006,j%2?color:0xbebfbb,'stone')
       g.box(0,y+.021,back+run*.5+.014,w+.035,.046,run+.029,0xe0ddd3,'stone')
       g.box(0,y-.019,back+run+.018,w-.021,.032,.02,edge)
    }
    for(const s of [-1,1]){
       const x=s*(half+.154),turn=s===t.topTurn,clear=turn?lip:0
       g.block(x,(d+clear)*.5,.307,d-clear,Math.max(1.09,h+(rail?1.14:.18)),'cheek')
       if(cheeks){
          if(!turn)g.box(x,h*.5+.117,lip*.5,.307,h+.232,lip,edge,'stone')
          g.slopeBox(x,h*.5+.147,lip+run*n*.5,.31,.242,run*n,-h,edge)
          for(let j=0;j<n;j++)g.box(x,(j+1)*rise*.5,d-(j+.5)*run,.308,(j+1)*rise,run+.012,edge,'stone')
       }
       if(rail){
          const p=s*(half-.084)
          for(let j=0;j<=n;j++){
            if(j%3===0||j===n)g.pole(p,j*rise+.59,d-j*run,.042,1.124,0xb3b6b8,'trim')
          }
          for(const f of [.245,.65,1.126]){
            g.beam(p,f,d,p,f+h,lip,f>1?.052:.025,0xb9c3c3,'trim')
            if(!turn)g.box(p,h+f,lip*.5,.06,f>1?.085:.042,lip,0xbbc2c6,'trim')
          }
          if(!turn)g.pole(p,h+.594,.23,.046,1.084,0xb3b4b4)
       }
    }
    if(t.topTurn){
       g.block(0,-.043,w,.186,h+1.144,'cheek')
       g.box(0,h+1.123,0,w+.114,.087,.087,edge)
       for(let i=0;i<=8;i++)g.pole(w*(i/8-.5),h+.583,0,.033,1.11,edge,'trim')
    }
    g.block(0,d*.5,w,d,1.31,'noDrive')
    if(kind)g.doors.push({...g.point(0,doorDepth??lip*.684),floor:h+.061,kind,name:b.name,caption,yaw:-angle,angle})
 })
}

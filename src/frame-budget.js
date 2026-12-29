// Measure delivered frames, including the GPU/compositor wait. One expensive
// upload, a breakpoint or a tab switch must not change the entire session.
export class FrameBudget{
 constructor(mobile=false){this.mobile=mobile;this.manual=1;this.fps=0;this.reset(1)}
 reset(preference){
    this.manual=preference
    this.level=preference===3?(this.mobile?0:1):preference
    this.reduced=false
    this.cooldown=1.3;this.good=this.bad=0
    this.resetSamples()
 }
 resetSamples(){this.frames=0;this.sum=0;this.slow=0;this.worst=0}
 sample(dt,adaptive=true){
    if(!(dt>0)||dt>.75){
       if(dt>.75)this.resetSamples()
       return false
    }
    this.cooldown=Math.max(0,this.cooldown-dt)
    this.sum+=dt;this.frames++
    if(dt>1/37)this.slow++
    this.worst=Math.max(this.worst,dt)
    if(this.sum<1.18||this.frames<5)return false
    const fps=this.fps=Math.round(this.frames/this.sum)
    const choppy=this.slow>=Math.max(4,.185*this.frames)
    const smooth=fps>=57&&this.slow<=1
    this.resetSamples()
    if(this.manual!==3||!adaptive||this.cooldown>0)return false
    const weak=fps<45||choppy
    this.bad=weak?this.bad+1:0
    this.good=smooth?this.good+1:0
    if(this.bad>=(fps<29?1:2)){
       if(this.level>0)this.level--
       else if(!this.reduced)this.reduced=true
       else return false
       this.cooldown=3
    }else if(this.good>=9&&this.level===0){
       // Recover cautiously. Auto mode favours steady motion on high-DPI
       // screens. Expensive contact lighting is an explicit HD option.
       if(this.reduced)this.reduced=false
       else this.level=1
       this.cooldown=5
    }else return false
    this.bad=this.good=0
    return true
 }
 pixels(w,h,ratio){
    if(this.mobile){
       const cap=this.reduced?248000:[470000,750000,1280000][this.level]
       return Math.min(ratio,this.reduced?.83:[1.15,1.5,1.95][this.level],Math.sqrt(cap/(w*h)))
    }
    const budget=this.reduced?500000:
      this.manual===3?[860000,1560000][this.level]:
      [920000,2120000,4350000][this.level]
    return Math.min(ratio,[.88,1.22,1.8][this.level],Math.sqrt(budget/w/h))
 }
}

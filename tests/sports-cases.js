async index=>{
  const {game:g,ui,stage}=dev
  const demand=(value,why)=>{if(!value)throw Error(g.plan.id+': '+why)}
  const click=code=>{
     const b=document.querySelector('#panels [data-do="'+code+'"]')
     demand(b,code+' is missing')
     b.click()
  }
  dev.freeze=true
  if(g.plan.index!==index)await g.visit(index)
  demand(!g.busy&&g.plan.index===index,'switch failed')
  const {courses,courts}=g.world.sports
  const results={id:g.plan.id,classes:[],singles:[],kicks:[],overlaps:0}
  const vec=(q,t,d)=>({x:q.x+Math.sin(t)*d,z:q.z-Math.cos(t)*d})
  const clean=a=>{
    demand(!g.sport&&!a.root.parent,'match object leaked')
    demand(g.panel==='dialog','result dialog')
    demand(!g.keys.size,'keys not released')
  }
  const show=()=>{g.syncPlayer(0);g.updateCamera(0);g.draw(0);ui.tick()}
  for(const course of courses){
    for(const mode of ['foot','scooter','car','bicycle']){
      g.key('KeyO')
      demand(g.panel==='sports','hub did not open')
      if(courses.length>1)click('sportvenue:'+course.index)
      click('sportmode:'+mode)
      if(mode==='bicycle'||mode==='scooter')click('sportdifficulty:classic')
      click('startSport')
      const a=g.sport
      demand(a.course===course,'course selection')
      const s=a.sim,r=g.player.ride,p=g.player
      demand((r?.type||'foot')===mode,'vehicle selection')
      const n=g.world.cars.length
      if(r){
        g.key('KeyR')
        demand(g.player.ride===r&&g.world.cars.length===n,'changed current vehicle on restart')
        demand(!a.root.parent,'rival meshes leaked')
      }
      const event=g.sport,sim=event.sim
      g.keys.add('KeyW');g.keys.add('ShiftLeft')
      for(let f=0;f<4000&&g.sport;f++){
         const pad=sim.pads[sim.split]
         const d=pad?pad.side-sim.side:0
         g.keys.delete('KeyD');g.keys.delete('KeyA')
         if(Math.abs(d)>.12)g.keys.add(d>0?'KeyD':'KeyA')
         g.update(.025)
         if(!g.sport)break
         if(!(f%65)){
            demand(![p.x,p.z,p.y,p.yaw,...stage.camera.matrixWorld.elements].some(x=>!Number.isFinite(x)),'bad camera or player')
            const rad=mode==='car'?.90:.29
            const tests=mode==='car'?[-1.12,0,1.12]:r?[-.45,0,.45]:[0]
            for(const d of tests){
              const pt=vec(p,p.yaw,d)
              if(!g.space.free(pt,rad,true))results.overlaps++
            }
         }
         if(f===65||f===158||!event.after&&sim.finished)show()
      }
      clean(event)
      demand(g.catalog.records[event.keyName]===sim.elapsed,'missing '+event.keyName)
      demand(sim.finished&&sim.hits===sim.pads.length,'missed boost '+event.keyName+' '+sim.hits+'/'+sim.pads.length)
      demand(g.player.ride===r,'vehicle not retained')
      ui.close()
      demand(!document.querySelector('#inGame.withSport'),'race HUD left active')
      results.classes.push(course.index+'-'+mode+' '+sim.elapsed.toFixed(1))
    }
  }
  for(const {ball} of g.world.pitches){
    g.key('KeyO');click('sportTab:shootout');click('startSport')
    const a=g.sport,v=a.series
    demand(a.ball===ball&&!g.player.ride,'wrong pitch')
    for(let i=0;i<5;i++){
      const target=[-.4,0,.55,.25,-.5][i]
      v.aim(ball.goalW*target,ball.gh*[.43,.51,1.1,.56,.57][i])
      g.key('Space')
      for(let j=0;j<27;j++)g.update(.025)
      show()
      g.keyUp('Space')
      for(let j=0;j<180&&g.sport&&v.phase!=='aim';j++)g.update(.025)
      demand(v.history.length===i+1,'a shot counted more than once')
    }
    clean(a)
    results.kicks.push(...v.history)
    demand(v.points>0&&v.points<5&&g.catalog.records[g.plan.id+':shootout']===v.points,'shootout record')
    demand(!ball.penalty&&!ball.release,'free ball not restored')
    ui.close()
  }
  for(const c of courts){
    g.key('KeyO');click('sportTab:badminton')
    if(courts.length>1)click('sportvenue:'+c.index)
    click('startSport')
    const a=g.sport,m=a.match
    demand(a.frame===c,'court selection')
    if(!c.index)g.setLook((index+1)%6)
    show()
    let swings=0,contacts=0
    for(let i=0;i<6400&&g.sport;i++){
       if(m.server===1&&m.phase==='serve')g.key('Space')
       else if(m.canHit)g.key(['KeyQ','KeyE','Space'][swings++%3])
       g.update(.025)
       if(m.phase==='play'&&m.age===0&&m.rally<=3){
          const V=a.shuttle.position.constructor
          const center=a.rackets[m.flight.side>0?0:1].localToWorld(new V(0,.509,0))
          const error=center.distanceTo(a.shuttle.getWorldPosition(new V()))
          demand(error<.12,'racket contact missed by '+error)
          contacts++
       }
       if(g.sport&&i%470===87)show()
    }
    clean(a)
    demand(!a.rackets[0].parent,'racket leaked')
    demand(m.you===5&&swings>0&&contacts>=3,'match did not progress')
    demand(g.catalog.records[g.plan.id+':rally']>=m.best,'rally record')
    results.singles.push(m.you+'-'+m.them+' ('+m.best+')')
    ui.close()
  }
  demand(g.catalog.records[g.plan.id+':shuttleWins']===courts.length,'win total')
  g.key('KeyO')
  click('sportTab:track')
  if(courses.length>1)click('sportvenue:0')
  click('toField')
  demand(!g.sport&&g.context()?.kind==='track','track field prompt')
  g.key('KeyE');click('sportmode:car');click('startSport')
  const car=g.player.ride
  g.key('Escape')
  demand(g.context()?.key==='Enter'&&g.player.ride===car,'driver prompt')
  g.key('Enter');click('startSport')
  demand(g.sport.sim.mode.id==='car'&&g.player.ride===car,'current car was replaced')
  g.key('Escape')
  g.key('KeyO');click('sportTab:badminton')
  if(courts.length>1)click('sportvenue:0')
  click('toField')
  demand(g.context()?.kind==='badminton','badminton field prompt')
  g.key('KeyE');click('startSport')
  g.key('KeyH')
  const time=g.sport.match.t
  g.update(.5)
  demand(g.sport.match.t===time,'game advanced during settings')
  ui.close();g.key('Escape')
  if(g.world.pitches.length){
     g.key('KeyO');click('sportTab:shootout');click('toField')
     demand(g.context()?.kind==='shootout','shootout field prompt')
  }
  demand(!g.sport&&!g.panel&&!g.world.moving.children.some(o=>o.name.startsWith('sports-')),'temporary scene not cleaned')
  show()
  return results
}

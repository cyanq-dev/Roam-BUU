function inspect(dev) {
 const {p,game:g,space,routes,stage}=dev
 const warnings=[],races=[]
 const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const label=(s)=>s.name||(s.x.toFixed(1)+','+s.z.toFixed(1))
 const warn=(why,who)=>warnings.push(why+' '+(typeof who==='object'?label(who):who))
 const targets=[...p.stops,...dev.g.doors,...g.world.people.hosts,...p.gates,...p.races.flatMap(r=>r.points)]
 for(const s of targets){
   if(!space.free(s,.33))warn('blocked',s)
   if(!routes.route(p.spawn,s).length)warn('no route',s)
 }
 for(const s of p.stops){
   g.teleport(s)
   g.photo()
   if(g.photoSpot()?.id!==s.id)warn('stamp unavailable',s)
   const eye=g.postcard?.pos
   if(!eye||space.probe(eye,eye,.08,false,true)<1)warn('photo lens obstructed',s)
   g.stopPhoto()
 }
 for(const door of dev.g.doors){
   g.teleport(door)
   if(g.context()?.door!==door)warn('door unusable',door)
 }
 for(let i=0;i<p.errands.length;i++){
   g.guideHost(i,true)
   const q=g.context()
   if(q?.type!=='talk'||q.index!==i)warn('host unreachable',i)
   g.action()
   if(g.panel==='dialog')g.ui.done()
   if(g.job?.index!==i||!g.guide||!g.line.length){
     warn('errand',i)
     g.cancelActivity()
     continue
   }
   g.teleport(g.guide)
   g.action()
   if(g.panel!=='dialog'||!g.jobDone(i))warn('drop off',i)
   g.ui.close()
 }
 for(const v of g.world.cars){
   const chosen=g.parkingSpot(v)
   if(!space.free(chosen,.33)||!routes.route(p.spawn,chosen).length)warn('vehicle access',chosen)
   g.teleport(chosen)
   if(g.nearVehicle()!==v||space.probe(chosen,v,.05)<.97)warn('cannot board parked vehicle',v)
   for(const sign of [-1,0,1]){
     const length=(v.type==='car'?1.17:.586)*sign
     const check={x:v.x+Math.sin(v.yaw)*length,z:v.z-Math.cos(v.yaw)*length}
     if(!space.free(check,v.type==='car'?.93:.33,false)){warn('vehicle intersects',v);break}
   }
 }
 const courts=p.sports.filter(c=>c.kind==='basket')
 for(const court of courts){
   g.teleport(court)
   if(g.context()?.type!=='basket')warn('court prompt',court)
   g.startHoops(court)
   for(let i=0;i<5;i++){
     const m=g.hoops
     if(!m){warn('hoops ended early',i);break}
     if(!space.free(m.setup.pt,.32))warn('player blocked',m.setup.pt)
     if(space.probe(stage.camera.position,m.setup.rim,.1,false,true)<.98)warn('basketball camera',m.setup.pt)
     m.hold();m.update(m.setup.goal/m.setup.rate);m.release()
     for(let j=0;j<220&&g.hoops&&g.hoops.attempt===i+1;j++)g.playHoops(1/60)
   }
   if(g.hoops||g.catalog.records[g.hoopKey]!==5)warn('hoop score',court)
   g.cancelActivity();g.ui.close()
 }
 for(const {track,ball} of g.world.pitches){
    ball.reset(true)
    g.teleport(ball.spawn)
    if(!space.free(ball.spawn,.45)||g.context()?.type!=='kick')warn('penalty spot',track)
    g.key('KeyE')
    if(ball.release||g.panel)warn('free kick triggered by interaction',track)
    g.key('Space')
    if(!ball.release||!g.player.grounded)warn('Space did not shoot cleanly',track)
    let scored=false
    for(let k=0;k<168;k++)if(ball.step(1/60)?.goal)scored=true
    if(!scored)warn('penalty failed',track)
 }
 for(let i=0;i<p.races.length;i++){
   // Exercise the real walking controls, acceleration, collision and race checkpoints at 60 Hz.
   // Use aim assist only. Do not move the player or skip checkpoints.
   g.startRace(i)
   g.keys.add('ShiftLeft')
   g.keys.add('KeyW')
   const dt=1/60
   let point=-1,steps=[],remaining=(p.races[i].time*2+5)*60
   while(g.race&&remaining-->0){
     const target=g.activeStop
     if(point!==g.race.point){
       point=g.race.point
       steps=routes.route(g.player,target,12).slice(1)
     }
     while(steps.length>1&&d(steps[0],g.player)<.9)steps.shift()
     const q=steps[0]||target
     g.cam.yaw=Math.atan2(q.x-g.player.x,g.player.z-q.z)
     g.movement(dt)
     g.raceUpdate(dt)
   }
   if(g.race){
     warn('race stalled',p.races[i].name+' #'+point+' at '+label(g.player)+' via '+label(steps[0]||g.activeStop))
     g.cancelActivity()
   }else{
     const t=+g.catalog.records[p.id+':race:'+i].toFixed(2)
     if(t>p.races[i].time)warn('target too fast',p.races[i].name)
     races.push(t)
   }
   g.ui.close()
 }
 g.reset()
 return {campus:p.name,buildings:p.buildings.length,targets:targets.length,stops:p.stops.length,rooms:dev.g.doors.length,courts:courts.length,vehicles:g.world.cars.length,errands:p.errands.length,races,warnings,render:{...stage.renderer.info.render},memory:{...stage.renderer.info.memory}}
}

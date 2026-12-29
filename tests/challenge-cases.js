async ({index,rides})=>{
 const {game:g,ui,stage}=dev
 const demand=(ok,why)=>{if(!ok)throw Error(g.plan.id+' '+why)}
 dev.freeze=true
 if(g.plan.index!==index)await g.visit(index)
 demand(!g.busy&&g.plan.index===index,'campus switch')
 const w=g.world,records=g.catalog.records
 const result={campus:g.plan.id,shards:0,stars:0,rides:0,wins:0,rivalClips:0,heroClips:0}
 const show=()=>{g.syncPlayer(0);g.updateCamera(0);g.draw(.017);ui.tick()}
 const pressed=(code,yes)=>{
    if(yes&&!g.keys.has(code)){g.keys.add(code);g.key(code)}
    if(!yes&&g.keys.has(code)){g.keys.delete(code);g.keyUp(code)}
 }
 const tap=c=>{pressed(c,true);pressed(c,false)}
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
 const clean=s=>{
    demand(!s.root.parent&&!g.sport,'scene leaked')
    demand(g.panel==='dialog'&&!g.keys.size,'scoreboard or key state')
    ui.close()
    g.update(1/60);show()
    demand(document.querySelector('#sportHUD').hidden,'scoreboard survived close')
    demand(!document.querySelector('#inGame').classList.contains('challengePlaying'),'stale controls')
    demand(!g.activeStop,'stale destination')
 }
 ui.challenges();ui.handle('findShard')
 demand(!g.panel&&g.guide?.type==='shard'&&g.line.length>=2,'shard navigation')
 g.nav(null)
 for(const {q} of w.street.shards){
    demand(w.space.free(q,.4)&&w.routes.route(g.plan.spawn,q).length>1,'cannot reach shard '+q.index)
    g.teleport(q)
    g.update(1/60)
    demand(records[q.key]===1,'collection did not save')
    result.shards++
 }
 const dt=1/30
 for(const spot of w.street.spots){
    const kind=spot.kind
    demand(w.routes.route(g.plan.spawn,spot).length>1,'path to '+kind)
    g.teleport(spot)
    g.update(dt)
    demand(g.context()?.kind===kind,'wrong field prompt '+kind)
    tap('KeyE')
    demand(g.panel==='challenges'&&ui.kindPicked===kind,'selection '+kind)
    ui.handle('beginAction')
    const s=g.sport
    demand(s?.kind===kind,'event '+kind)
    if(s.freeMotion){
       demand(s.length>120,'short route')
       pressed('KeyW',true);pressed('ShiftLeft',true)
    }
    if(s.items)demand(s.items.every(i=>g.space.free(i.q,.34)),'blocked token')
    if(s.air){
       const a=s.air
       for(let m=0;m<a.length;m+=1)for(const side of [-8.4,0,8.4]){
          const u=a.at(m,side,-6),v=a.at(m+1,side,-6)
          demand(g.space.probe(u,v,1.12)>.999,'low air route')
       }
    }
    for(let i=0;i<2150&&g.sport===s;i++){
       if(s.air){
          const a=s.air,dx=a.next.side-a.side,h=a.next.height-a.height
          pressed('KeyW',a.gap>5||a.error<2)
          pressed('KeyA',dx<-.38);pressed('KeyD',dx>.38)
          pressed('KeyE',h<-.29);pressed('Space',h>.29)
       }else if(s.match){
          const m=s.match,a=m.players[0]
          pressed('KeyD',m.gap>1.08)
          if(!a.queue&&!a.action&&!a.stun&&!a.cool&&m.gap<1.57){
             tap(!a.repeat||a.last===1?(a.energy>=32?'Digit3':'Digit2'):'Digit1')
          }
       }else if(s.items){
          if(s.clock>=0&&!s.next&&dist(g.player,s.target)<4.32)tap('Space')
       }else{
          if(!s.owner&&s.warn&&!s.next)tap('Space')
          if(s.owner&&!s.grace&&!s.swipe&&dist(g.player,s.holder)<2.07)tap('KeyE')
       }
       g.update(dt)
       if(i===82){
          show()
          const before=s.clock
          g.key('KeyH');demand(g.panel==='settings','pause during '+kind)
          g.update(.1)
          demand(before===s.clock,'clock moved while paused')
          ui.close()
          if(s.freeMotion){pressed('KeyW',true);pressed('ShiftLeft',true)}
       }
       if(g.sport===s&&s.freeMotion)demand(g.space.free(g.player,.3),'runner crossed a solid object')
    }
    const key=g.plan.id+':action:'+kind
    demand(records[key+':best']>0&&records[key+':stars']===3,'could not earn three stars in '+kind)
    if(s.air)demand(s.air.centres>=6&&s.air.passed===10,'rings')
    if(s.match)demand(s.match.players[0].points===12,'points')
    if(s.items)demand(s.best>=8&&s.perfect>=2,'chain')
    if(s.runners)demand(s.stolen>0&&s.scores[0]>=15,'possession')
    result.stars+=records[key+':stars']
    clean(s)
 }
 if(rides)for(const c of w.sports.courses)for(const type of ['scooter','bicycle'])for(const difficulty of ['duel','expert']){
    g.startSport({kind:'track',venue:c.index,mode:type,difficulty})
    const event=g.sport,v=g.player.ride
    tap('KeyR')
    const race=g.sport,sim=race.sim
    demand(!event.root.parent&&sim.difficulty===difficulty&&g.player.ride===v,'bike restart')
    pressed('KeyW',true);pressed('ShiftLeft',true)
    for(let n=0;n<180*60&&g.sport===race;n++){
       const pad=sim.pads[sim.split],d=pad?pad.side-sim.side:0,alarm=sim.battle.alert
       pressed('KeyD',d>.106);pressed('KeyA',d<-.106)
       if(alarm&&alarm.ratio<.72)tap(alarm.side===1?'KeyE':'KeyQ')
       g.update(1/60)
       if(n===259)show()
       for(const o of race.opponents){
          if(!o.v?.root.visible)continue
          if(![-.586,0,.586].every(d=>w.space.free({x:o.here.x+Math.sin(o.here.yaw)*d,
             z:o.here.z-Math.cos(o.here.yaw)*d},.312,false)))result.rivalClips++
       }
       if(!w.space.free(g.player,.315,false))result.heroClips++
    }
    demand(sim.finished&&records[race.keyName]>0,'no time')
    if(sim.rank===1)result.wins++
    clean(race);result.rides++
 }
 const data=JSON.parse(g.book.backup()).records
 demand(w.street.shards.every(s=>data[s.q.key]===1),'missing shard in backup')
 demand(w.street.spots.every(s=>data[g.plan.id+':action:'+s.kind+':stars']===3),'missing stars in backup')
 demand(stage.scene.fog.density===g.light.density,'fog left active')
 return result
}

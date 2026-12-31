// Write only the geometry needed by the canopy filter. No browser profile,
// save, screenshot or network request is used here.
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {layout} from '../tests/layout.mjs'
import {sportsFor} from '../src/sports-plan.js'
import {landmarks,cityShards} from '../src/challenge-plan.js'
import {frameFor,elevationFor} from '../src/cameras.js'
import survey from '../src/survey-osm.js'
if(!process.argv[2])throw new Error('Usage: node tools/canopy-inputs.mjs <work-directory>')
const dest=resolve(process.argv[2])
mkdirSync(dest,{recursive:true})
const plans=[],world=[],frames=[]
const point=({x,z})=>({x,z})
for(let i=0;i<survey.length;i++){
   const w=layout(i,{originalTrees:true})
   const {p,g}=w
   w.sports=sportsFor(p)
   const spots=landmarks(w)
   world.push({
      id:p.id,trees:p.planted.map(point),doors:g.doors.map(point),seats:g.seats.map(point),
      blocks:g.blocks.filter(b=>!['tree','building','urban'].includes(b.tag))
                    .map(({x,z,w,d,angle,bottom,tag})=>({x,z,w,d,angle,bottom,tag})),
      targets:[...spots,...cityShards(w,spots)].map(point)
   })
   frames.push([...p.stops.map(frameFor),...p.buildings.map(b=>elevationFor(p,b))]
      .filter(Boolean).map(({pos,yaw,fov,stop})=>[pos.x,pos.z,yaw,fov,!!stop]))
   const keys=['id','offset','yards','buildings','sports','areas','roads','loops','lanes','races',
      'stops','vehicles','extras','spawn','wishTree','gates']
   plans.push(Object.fromEntries(keys.map(k=>[k,p[k]])))
}
for(const [k,v] of Object.entries({plans,world,frames}))
   writeFileSync(join(dest,k+'.json'),JSON.stringify(v))
console.log('Campuses',world.length,'prior trees',world.flatMap(w=>w.trees).length,'views',frames.flat().length)

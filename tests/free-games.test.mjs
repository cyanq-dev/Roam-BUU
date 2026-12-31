import test from 'node:test'
import assert from 'node:assert/strict'
import {layout} from './layout.mjs'
import {Collision} from '../src/physics.js'
import {dist} from '../src/math.js'
import {carBody,firstContact,footprintOverlap} from '../src/car-body.js'
import {landmarks} from '../src/challenge-plan.js'
import {sportsFor} from '../src/sports-plan.js'
import {huntSite,legalSite,hideProps,inReach,HIDE_RADIUS,PREP} from '../src/hunt-plan.js'
import {HuntLink} from '../src/hunt-link.js'
import {DerbyLink} from '../src/derby-link.js'
import {arenaFor,arenaSpace,driverState,gridSpot,activateShield,driveRound,bumpCars,edgeLimit,
        safeRadius,classify,aiControls,controls,RECHARGE} from '../src/derby-physics.js'
import {freeMode} from '../src/free-modes.js'

const vehicle=(x,z,yaw,speed,idx)=>({type:'car',...driverState(),x,z,yaw,speed,idx})
const open=(...list)=>new Collision({bounds:{x:0,z:0,w:500,d:500}},list)

test('all campuses have valid approach lanes, prop ground, and four separated full-size cars',t=>{
 for(let i=0;i<8;i++){
    const w=layout(i),space=w.space
    w.sports=sportsFor(w.p)
    const ls=landmarks(w)
    w.street={spot:kind=>ls.find(q=>q.kind===kind)}
    const g={plan:w.p,world:w,space}
    const site=huntSite(g)
    assert.ok(legalSite(g,site))
    assert.ok(dist(site.start,site.away)>6)
    assert.equal(space.probe(site.start,site.away,.37,true),1)
    const props=hideProps(g,site.start)
    assert.ok(props.length>10)
    for(const q of props){
       assert.ok(space.free(q,.43)&&dist(q,site.start)<HIDE_RADIUS)
    }
    const center=arenaFor(g),w2=arenaSpace(space)
    assert.ok(center.r>7.5&&center.r<25)
    const poses=[0,1,2,3].map(n=>gridSpot(center,n))
    for(const [j,p] of poses.entries()){
       const body=carBody(p,3)
       assert.equal(firstContact(w2,body),null)
       for(const other of poses.slice(j+1))assert.ok(!footprintOverlap(body,carBody(other,3)))
    }
    for(let a=0;a<Math.PI*2;a+=.15){
       const edge={x:center.x+Math.sin(a)*center.r,z:center.z+Math.cos(a)*center.r,yaw:a*3.2}
       assert.equal(firstContact(w2,carBody(edge,3)),null)
    }
    t.diagnostic(w.p.name+' '+center.r.toFixed(1)+' m • '+props.length+' props')
 }
})
test('neither a bike nor a seeker can tag through a wall, a parked car or a floor',()=>{
 const a={x:0,z:.8,y:.062},b={x:0,z:-.8,y:.062}
 const wall=open({tag:'wall',x:0,z:0,h:5,w:6,d:.04})
 const car=open()
 car.setVehicles([vehicle(0,0,0,0,0)])
 for(const hide of [true,false]){
    assert.ok(inReach(open(),a,b,hide))
    assert.equal(inReach(wall,a,b,hide),false)
    assert.equal(inReach(car,a,b,hide),false)
    assert.equal(inReach(open(),a,{...b,y:4},hide),false)
 }
 assert.equal(PREP,12)
})
test('a side impact costs more than the bonnet, shield and neutral contact never double-damage',()=>{
 const a=vehicle(0,3,0,13,0),b=vehicle(0,0,Math.PI/2,0,1)
 const h=bumpCars(a,b)
 assert.ok(h.power>11&&a.hp>b.hp&&b.hp>0&&b.jz< -1)
 assert.ok(!footprintOverlap(carBody(a),carBody(b)))
 const c=vehicle(0,3,0,13,0),d=vehicle(0,0,Math.PI/2,0,1)
 assert.ok(activateShield(d));assert.equal(activateShield(d),false)
 assert.equal(d.cooldown,RECHARGE)
 assert.ok(bumpCars(c,d).shield)
 assert.equal(d.hp,100)
 const e=vehicle(0,3,0,0,0),f=vehicle(0,0,Math.PI/2,0,1)
 assert.equal(bumpCars(e,f),undefined)
 assert.equal(e.hp,100);assert.equal(f.hp,100)
 assert.ok(classify(d)>classify({...c,hp:0,outAt:75}))
})
test('safe ring contracts monotonically, shields block impacts but not leaving the ring',()=>{
 const r=21,v=vehicle(1,15,1,0,1),center={x:0,z:0,r},a={center,space:open(),radius:8}
 let old=r
 for(let i=0;i<=75;i++){
    const value=safeRadius(i/75,r);assert.ok(value<=old&&value>=4);old=value
 }
 activateShield(v)
 for(let i=0;i<60;i++)driveRound(a,v,controls(),1/60,1)
 assert.ok(v.hp<91&&v.hp>90&&v.shield>0)
})
test('four-way AI driving keeps all four cars within reserved ground in different arena sizes',()=>{
 for(const r of [8.92,13.42,23.42]){
    const center={x:0,z:0,r},a={center,space:open(),radius:r}
    const cars=[0,1,2,3].map(i=>({...vehicle(0,0,0,0,i),...gridSpot(center,i)}))
    for(let t=0;t<29;t+=.01){
       a.radius=safeRadius(t/75,r)
       for(const v of cars)if(v.hp>0)driveRound(a,v,aiControls(a,cars,v,.01,t),.01,.77)
       for(let i=0;i<3;i++)for(let j=i+1;j<4;j++)bumpCars(cars[i],cars[j])
       for(const v of cars){
          edgeLimit(v,center)
          assert.ok(dist(v,center)<=r+.00001&&Number.isFinite(v.yaw))
          assert.ok(v.hp>=0&&v.hp<=100)
       }
    }
    assert.ok(cars.some(c=>c.hp<70))
 }
})
test('late packets cannot award a tag or send a car to another campus',()=>{
 const match={host:true,slot:0},g={plan:{bounds:open().bounds}}
 const s={round:1,game:g,hide:true,clock:PREP+1,challenge:freeMode('hide'),site:{start:{x:0,z:0}},
   canTag:true,closeRound(){throw Error('stale action')}}
 const h=new HuntLink(s,match)
 h.message({k:'huntAct',op:'tag',r:0})
 h.message({k:'hunt',n:1,r:1,u:[200000,6,0,0,0,0,0,3]})
 assert.equal(h.seen,0)
 const l=new DerbyLink({arena:{center:{x:0,z:0,r:12}}},{host:false,slot:1})
 const v=Array.from({length:4},()=>Array(14).fill(0))
 v[1][0]=5000;l.message({k:'cars',n:5,time:35,v})
 assert.equal(l.seen,0)
 v[1][0]=0;v[2][6]=NaN;l.message({k:'cars',n:5,time:35,v})
 assert.equal(l.seen,0)
})

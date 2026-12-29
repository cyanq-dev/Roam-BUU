import test from 'node:test'
import assert from 'node:assert/strict'
import {readKeys,defaultKeys,maxKeys,keySpace,keyPositions,snapKey,fitsKey} from '../src/quick-layout.js'

test('mobile controls migrate older saves and preserve the choice to hide every shortcut',()=>{
 assert.deepEqual(readKeys(undefined),defaultKeys())
 assert.deepEqual(readKeys([]),[])
 assert.deepEqual(readKeys([null, {key:'<b>'},{key:'523'}, {key:1}]),defaultKeys())
 assert.deepEqual(readKeys([{key:'9',x:1,y:-1},{key:'9'},{key:'165',x:.1,y:.88,extra:true}]),
    [{key:'9'},{key:'165',x:.1,y:.88}])
 assert.equal(readKeys(Array.from('123456789',key=>({key}))).length,maxKeys)
})
test('six shortcuts avoid joystick, fixed controls, prompts and the toolbar in either orientation',()=>{
 for(const [w,h,cutout=0,bottom=0] of [[568,252],[600,280],[640,320],[667,375],[736,414],[740,320,37,23],[812,375,47,21],[844,390,47,21],[932,430],[1180,820],[1024,768],[1366,768],[640,498],[540,340]]){
    const scene=keySpace(w-26-2*cutout,h-22-bottom,w,h)
    for(const manual of [false,true]){
       const keys=Array.from('123456',key=>manual?{key,x:.92,y:.9}:{key})
       const result=keyPositions(scene,keys)
       assert.equal(result.length,6)
       result.forEach((p,i)=>{
          assert.ok(p&&fitsKey(scene,p.x,p.y,result.filter((_,j)=>j!==i)),w+'x'+h+' slot '+i)
       })
       if(!manual&&w>=667)assert.ok(result.slice(0,3).every(p=>p.x>scene.w*.60))
    }
 }
})
test('dragging against the edge or the joystick clips to a usable part of the landscape view',()=>{
 const scene=keySpace(818,368,844,390)
 const other=keyPositions(scene,defaultKeys()).slice(1)
 for(const [x,y] of [[-100,-100],[1000,1000],[scene.stick.x,scene.stick.y],[760,290],[402,349],[257,156]]){
    const p=snapKey(scene,x,y,other)
    assert.ok(p&&fitsKey(scene,p.x,p.y,other))
    const normalized={key:'1',x:p.x/scene.w,y:p.y/scene.h}
    const restored=keyPositions(scene,[normalized,...defaultKeys().slice(1)])
    assert.ok(Math.hypot(p.x-restored[0].x,p.y-restored[0].y)<.2)
 }
})

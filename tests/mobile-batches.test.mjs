import assert from 'node:assert/strict'
import test from 'node:test'
import {InstancedMesh,BoxGeometry,MeshBasicMaterial,Color,Matrix4,PerspectiveCamera} from 'three'
import {MobileBatches} from '../src/mobile-batches.js'

function testScene(){
 const mesh=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),96)
 for(let i=0;i<96;i++){
    const x=i%4,z=i%2?130:-130
    const scale=i%8<4?.04:1
    mesh.setMatrixAt(i,new Matrix4().makeScale(scale,scale,scale).setPosition(x,2+(i%7),z))
    mesh.setColorAt(i,new Color((x+1)/5,.2,z>0?.8:.3))
 }
 const c=new PerspectiveCamera(55,2.13,.1,700)
 const m=new MobileBatches()
 m.add(mesh,[64,80,96])
 return {mesh,c,m}
}

test('mobile camera culling preserves transforms, colour pairing and quality levels when turning around',()=>{
 const {mesh,c,m}=testScene()
 const bound=mesh.boundingSphere.clone()
 const mat=new Matrix4(),col=new Color()
 function check(n,forward){
    assert.equal(mesh.count,n)
    assert.equal(mesh.visible,!!n)
    assert.ok(bound.equals(mesh.boundingSphere))
    for(let i=0;i<n;i++){
       mesh.getMatrixAt(i,mat);mesh.getColorAt(i,col)
       const a=mat.elements
       assert.equal(a[14],forward?-130:130)
       assert.ok(Math.abs(col.r-(a[12]+1)/5)<.0001)
       assert.ok(Math.abs(col.b-(forward?.3:.8))<.0001)
    }
 }
 m.update(c,0)
 check(16,true)
 const version=mesh.instanceMatrix.version
 m.update(c,0)
 c.fov=57
 c.updateProjectionMatrix()
 m.update(c,0)
 assert.equal(mesh.instanceMatrix.version,version)
 c.rotation.y=Math.PI
 m.update(c,0)
 check(16,false)
 m.update(c,1)
 check(20,false)
 m.update(c,2)
 check(48,false)
 c.rotation.y=0
 c.position.z=-121
 m.update(c,0)
 check(32,true)
 c.rotation.y=Math.PI/2
 c.position.z=0
 m.update(c,0)
 check(0,true)
 c.rotation.y=0
 m.update(c,2)
 check(48,true)
})
test('small, transparent and unsplit batches keep their original buffers',()=>{
 const {mesh}=testScene()
 const m=new MobileBatches()
 mesh.material.transparent=true
 m.add(mesh,[64,80,96])
 assert.equal(m.list.length,0)
 mesh.material.transparent=false
 mesh.count=15
 m.add(mesh,[15,15,15])
 assert.equal(m.list.length,0)
 const same=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),60)
 for(let i=0;i<60;i++)same.setColorAt(i,new Color(1,1,1))
 m.add(same,[60,60,60])
 assert.equal(m.list.length,0)
})

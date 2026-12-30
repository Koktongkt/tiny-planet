import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Color,Group,InstancedMesh,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {plantFilter} from '../../src/world/forestVisibility.js'
import {leanTree,treeInstances} from '../../src/world/leanTree.js'

test('a camera turn keeps plant colours and outlines together and leaving restores every instance',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60)
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,3)
  const batch={foliage:true,mesh,lo:mesh.clone(),lo2:mesh.clone(),hull:mesh.clone()}
  camera.position.z=12
  for(const [i,x] of [-3,0,3].entries()){
    mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,0,10))
    mesh.setColorAt(i,new Color().setRGB(i===0?1:0,i===1?1:0,i===2?1:0))
  }
  const source=mesh.instanceMatrix.array.slice(),colors=mesh.instanceColor.array.slice()
  for(const index of [1,0,2,1]){
    camera.lookAt(new Vector3((index-1)*3,0,10))
    filter.begin(camera,new Matrix4())
    filter.filter(batch,9.4)
    for(const obj of [mesh,batch.lo,batch.lo2,batch.hull])assert.equal(obj.count,1)
    assert.ok(batch.nearest > 1.5 && batch.nearest < 4)
    assert.equal(mesh.instanceMatrix.array[12],(index-1)*3)
    assert.equal(mesh.instanceColor.array[index],1)
  }
  filter.filter(batch,9.4,true)
  assert.equal(batch.nearest, undefined)
  for(const obj of [mesh,batch.lo,batch.lo2,batch.hull])assert.equal(obj.count,3)
  assert.deepEqual(mesh.instanceMatrix.array,source)
  assert.deepEqual(mesh.instanceColor.array,colors)
})

test('pebbles are filtered with their ink but keep the detail distance of the whole patch',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60)
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,2),hull=mesh.clone()
  hull.instanceMatrix=mesh.instanceMatrix
  camera.position.z=12
  mesh.setMatrixAt(0,new Matrix4().makeTranslation(-3,0,10))
  mesh.setMatrixAt(1,new Matrix4().makeTranslation(3,0,10))
  camera.lookAt(new Vector3(3,0,10))
  const batch={always:true,mesh,hull}
  filter.begin(camera,new Matrix4())
  filter.filter(batch,9.4)
  assert.equal(mesh.count,1)
  assert.equal(hull.count,1)
  assert.equal(hull.instanceMatrix.array[12],3)
  assert.equal(batch.nearest,undefined)
})

test('a tree batch outside the frame skips its colour pass and keeps its shadow',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60)
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,2),hull=mesh.clone()
  mesh.castShadow=true
  camera.position.z=12
  mesh.setMatrixAt(0,new Matrix4().makeTranslation(-3,0,10))
  mesh.setMatrixAt(1,new Matrix4().makeTranslation(-3.2,0,10))
  const batch={mesh,hull},drawn=()=>[mesh,hull].map(obj=>{obj.onBeforeRender();const n=obj.count;obj.onAfterRender();return n})
  for(const [x,n] of [[3,0],[-3,2],[3,0]]){
    camera.lookAt(new Vector3(x,0,10))
    filter.begin(camera,new Matrix4())
    filter.blank(batch,9.4)
    assert.deepEqual(drawn(),[n,n])
    assert.equal(mesh.count,2) // what the shadow pass reads
  }
  filter.blank(batch,9.4,true)
  assert.deepEqual(drawn(),[2,2])
})

test('a tree batch partly in the frame draws only those trees, and one that leans keeps leaning',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60)
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,3),hull=mesh.clone(),root=new Group()
  hull.instanceMatrix=mesh.instanceMatrix
  mesh.castShadow=true
  camera.position.z=12
  const at=[-3,3,3.2].map(x=>new Vector3(x,0,10))
  at.forEach((p,i)=>{mesh.setMatrixAt(i,new Matrix4().setPosition(p));mesh.setColorAt(i,new Color().setRGB(i,0,0))})
  const batch={mesh,hull},hits=treeInstances(root.add(mesh),at[0]),axis=new Vector3(0,0,1),m=new Matrix4()
  const trees=()=>[0,1,2].map(i=>{mesh.getMatrixAt(i,m);return [m.elements[12],mesh.instanceColor.array[i*3],m.elements[1]].map(v=>+v.toFixed(3)).join()})
  leanTree(hits,axis,.2)
  const all=trees().sort()
  for(const [x,first] of [[3,[3,3.2]],[-3,[-3]],[3,[3,3.2]]]){
    camera.lookAt(new Vector3(x,0,10))
    filter.begin(camera,new Matrix4())
    filter.blank(batch,9.4)
    leanTree(hits,axis,.2)
    for(const obj of [mesh,hull]){obj.onBeforeRender();assert.equal(obj.count,first.length);obj.onAfterRender();assert.equal(obj.count,3)}
    assert.deepEqual(trees().slice(0,first.length).map(t=>+t.split(',')[0]).sort(),first)
    assert.deepEqual(trees().sort(),all) // each keeps its colour, and only the first one leans
  }
})

test('a forest tree just outside the frame stays in the shadow pass and leaves the colour pass',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60)
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,3),hull=mesh.clone()
  hull.instanceMatrix=mesh.instanceMatrix
  mesh.castShadow=true
  camera.position.z=12
  camera.lookAt(new Vector3(0,0,10))
  for(const [i,x] of [-9,1.6,0].entries())mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,0,10)) // far off, just outside, in the middle
  const batch={foliage:true,mesh,hull}
  filter.begin(camera,new Matrix4())
  filter.filter(batch,9.4)
  assert.equal(mesh.instanceMatrix.array[12],0) // the one in the frame comes first
  for(const obj of [mesh,hull]){assert.equal(obj.count,2);obj.onBeforeRender();assert.equal(obj.count,1);obj.onAfterRender();assert.equal(obj.count,2)}
  filter.filter(batch,9.4,true)
  for(const obj of [mesh,hull]){obj.onBeforeRender();assert.equal(obj.count,3);obj.onAfterRender();assert.equal(obj.count,3)}
})

test('distant ground cover shares a draw across clusters and follows camera changes without stale colours',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60),parent=new Group()
  const medium={capacity:5},model=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,2)
  function cluster(x){
    const mesh=model.clone()
    for(const [i,z] of [11,16].entries()){
      mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,0,z))
      mesh.setColorAt(i,new Color().setRGB(x===1?1:0,i,0))
    }
    const lo=mesh.clone(),lo2=mesh.clone()
    lo2.layers.disable(0)
    parent.add(lo,lo2)
    return {foliage:true,mesh,lo,lo2,hull:mesh.clone(),medium}
  }
  const a=cluster(-1),b=cluster(1)
  function frame(z,detail=7){
    camera.position.z=z
    filter.reset()
    filter.begin(camera,new Matrix4())
    for(const batch of [a,b])filter.filter(batch,9.4,false,detail)
  }
  frame(20,0) // unchanged when splitting is disabled
  assert.equal(medium.mesh,undefined)
  assert.equal(a.mesh.count,2)
  frame(20)
  const pooled=medium.mesh
  for(const batch of [a,b]){
    assert.equal(batch.mesh.count,1)
    assert.equal(batch.hull.count,1)
    assert.equal(batch.mesh.instanceMatrix.array[14],16)
    assert.equal(batch.mesh.instanceColor.array[1],1)
  }
  assert.equal(pooled.count,2)
  assert.equal(pooled.instanceMatrix.array[12],-1)
  assert.equal(pooled.instanceMatrix.array[28],1)
  assert.deepEqual([...pooled.instanceColor.array.slice(0,6)],[0,0,0,1,0,0])
  const version=pooled.instanceMatrix.version
  frame(20)
  assert.equal(pooled.instanceMatrix.version,version)
  const plain=new InstancedMesh(model.geometry,model.material,1)
  plain.setMatrixAt(0,new Matrix4().makeTranslation(0,0,11))
  const lo=plain.clone()
  parent.add(lo)
  filter.filter({foliage:true,mesh:plain,lo,medium},9.4,false,7)
  assert.equal(plain.count,1) // uncoloured neighbours cannot borrow the pool's colours
  assert.equal(pooled.count,2)
  a.lo2.layers.enable(0) // leave the very far tier in its original draw
  frame(20)
  assert.equal(a.lo2.count,2)
  assert.equal(pooled.count,1)
  assert.equal(pooled.instanceMatrix.array[12],1)
  assert.equal(pooled.instanceColor.array[0],1)
  a.lo2.layers.disable(0)
  frame(16.5)
  assert.equal(pooled.visible,false)
  assert.equal(pooled.count,0)
  frame(20)
  assert.equal(medium.mesh,pooled)
  assert.equal(pooled.count,2)
  filter.reset()
  for(const batch of [a,b]){
    filter.filter(batch,9.4,true)
    assert.equal(batch.mesh.count,2)
    assert.equal(batch.mesh.instanceMatrix.array[14],11)
    assert.equal(batch.mesh.instanceColor.array[1],0)
  }
  let released=0
  pooled.addEventListener('dispose',()=>released++)
  medium.release()
  assert.equal(released,1)
  assert.equal(pooled.parent,null)
  assert.equal(a.lo.parent,parent)
})

test('tree detail keeps the near outline, both visible bodies and every shadow caster',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60)
  camera.position.z=20
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,3)
  mesh.castShadow=true
  for(const [i,[x,z]] of [[2.5,16],[0,11],[0,16]].entries())mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,0,z))
  const batch={foliage:true,mesh,lo:mesh.clone(),hull:mesh.clone()}
  const drawn=()=>[mesh,batch.lo,batch.hull].map(obj=>{
    obj.onBeforeRender()
    const n=obj.count
    obj.onAfterRender()
    assert.equal(obj.count,3)
    return n
  })
  filter.begin(camera,new Matrix4())
  filter.filter(batch,9.4,false,7)
  assert.deepEqual(drawn(),[2,2,1])
  assert.equal(mesh.instanceMatrix.array[12],0)
  assert.equal(mesh.instanceMatrix.array[14],16)
  filter.filter(batch,9.4)
  assert.deepEqual(drawn(),[2,2,2])
  filter.filter(batch,9.4,true)
  assert.deepEqual(drawn(),[3,3,3])
})

test('larger foliage keeps its outline longer without promoting a medium group',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60),parent=new Group()
  camera.position.z=20
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,2)
  mesh.setMatrixAt(0,new Matrix4().makeTranslation(0,0,13.5))
  mesh.setMatrixAt(1,new Matrix4().makeScale(2,2,2).setPosition(1,0,13.5))
  const lo=mesh.clone(),medium={capacity:2}
  parent.add(lo)
  const batch={foliage:true,mesh,lo,hull:mesh.clone(),medium}
  lo.layers.disable(0)
  filter.begin(camera,new Matrix4())
  filter.filter(batch,9.4,false,7)
  assert.equal(batch.hull.count,1)
  assert.equal(mesh.instanceMatrix.array[12],1)
  assert.equal(medium.mesh.count,1)
  filter.reset()
  lo.layers.enable(0)
  filter.filter(batch,9.4,false,7)
  assert.equal(medium.mesh.count,2)
  assert.equal(lo.count,0)
  medium.release()
})

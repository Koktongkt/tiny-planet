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

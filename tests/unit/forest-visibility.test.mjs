import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Color,InstancedMesh,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {plantFilter} from '../../src/world/forestVisibility.js'

test('a camera turn keeps plant colours and outlines together and leaving restores every instance',()=>{
  const filter=plantFilter(),camera=new PerspectiveCamera(45,1,.01,60)
  const mesh=new InstancedMesh(new BoxGeometry(.2,.2,.2),undefined,3)
  const batch={mesh,lo:mesh.clone(),lo2:mesh.clone(),hull:mesh.clone()}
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

import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {faceClearance} from '../../src/collections/clearance.js'

const box=new Box3(new Vector3(-.04,-.11,-.03),new Vector3(.04,.11,.03))
const up=new Vector3(0,1,0),forward=new Vector3(0,0,1)
for(const slide of [false,true]){
  test('Face clearance under rotation and stow scaling, slide '+slide,()=>{
    const separate=faceClearance(),result=new Vector3()
    const parent=new Group(),find=new Group()
    parent.add(find)
    parent.rotation.set(.8,1.35,-.35)
    parent.position.set(2,5,-2)
    const face=parent.position.clone()
    for(const scale of [.01,.3,1,1.62])for(let i=0;i<18;i++){
      find.position.set(0,-.006*i,.004*i)
      find.rotation.set(.16*i,.26*i,-.03*i)
      find.scale.setScalar(scale)
      const start=find.getWorldPosition(new Vector3())
      assert.ok(separate(find,box,face,.132,forward,up,slide,result))
      const gap=box.distanceToPoint(find.worldToLocal(face.clone()))*scale
      assert.ok(gap>=.132-1e-8, String(gap))
      assert.ok(find.getWorldPosition(new Vector3()).sub(start).distanceTo(result)<1e-8)
      if(slide)assert.ok(result.dot(up)>=-1e-8)
    }
  })
}
test('A clear grip stays in place',()=>{
  const prop=new Group()
  new Group().add(prop)
  prop.position.z=.32
  assert.equal(faceClearance()(prop,box,new Vector3(),.115,forward,up,true,new Vector3()),false)
  assert.equal(prop.position.z,.32)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {seatPose,sitWeight,greetingPose} from '../../src/animation/actions.js'

function rig(){
  return Object.fromEntries('root hips thL thR shLn shRn ftL ftR chest head upL upR foL foR'.split(' ').map(k=>[k,new Bone()]))
}
for(const [name,length] of [['Ren',.091],['Momo',.04],['Tetsuo',.067]]){
  test(name+' ankles remain fixed during sit and rise',()=>{
    const B=rig()
    B.root.add(B.hips)
    B.hips.add(B.thL)
    B.thL.add(B.shLn)
    B.shLn.add(B.ftL)
    B.shLn.position.set(0,-length,.003)
    B.ftL.position.set(0,-.05,-.003)
    const S={hipY:.1+length,knY:.1,hpL:{z:.004},knL:{z:.007}}
    const point=new Vector3(), start=B.ftL.getWorldPosition(new Vector3())
    for(let i=0;i<=180;i++){
      const t=i/30, w=sitWeight(name,t)
      assert.ok(w>=0 && w<=1)
      if(t===3)assert.equal(w,1)
      if(t===0 || t===6)assert.equal(w,0)
      seatPose(B,S,w,t,name)
      assert.ok(B.ftL.getWorldPosition(point).distanceTo(start)<1e-8)
    }
  })
}
test('greetings leave the cane and fan arms alone',()=>{
  for(const name of ['Ume','Shizuka','Sachi']){
    const B=rig()
    greetingPose(B,name,1.45)
    assert.equal(B.upL.rotation.x,0)
    assert.equal(B.foL.rotation.x,0)
    assert.ok(B.head.rotation.x>0)
    assert.equal(B.upR.rotation.z>0,name==='Sachi')
  }
})

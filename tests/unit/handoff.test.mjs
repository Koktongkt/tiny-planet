import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {handoffOwner,handoffPoint,createHandoff} from '../../src/animation/handoff.js'

for(const [kind,at,giver,receiver] of [['seed',1.8,'parent','child'],['straw',2.3,'child','parent']]){
  test(kind+' changes hands once and follows a continuous grip path',()=>{
    const parent=new Vector3(.017,.235,0),child=new Vector3(-.017,.235,0),soil=new Vector3(-.086,.077,.088)
    const sample=t=>handoffPoint(new Vector3(),kind,t,parent,child,soil)
    assert.equal(handoffOwner(kind,at-.001),giver)
    assert.equal(handoffOwner(kind,at),receiver)
    assert.ok(Math.abs(sample(at).x)<1e-9)
    assert.ok(sample(at-.001).distanceTo(sample(at+.001))<.001)
    assert.ok(sample(0).equals(giver==='parent'?parent:child))
    assert.ok(sample(3).equals(receiver==='parent'?parent:child))
    assert.equal(handoffOwner(kind,3.9),kind==='seed'?'soil':'parent')
    if(kind==='seed')assert.ok(sample(4).distanceTo(soil)<1e-9)
  })
}
test('no arm corrections when interrupted or missing the target',()=>{
  const pose=createHandoff('seed')
  for(const state of [{talking:true},{move:1},{actW:0}]){
    pose(null,null,{actW:1,...state},false,{})
  }
  pose(null,null,{actW:1},false,null)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, BoxGeometry } from 'three'
import { ACT, actLocked, startAct, tickAct } from '../../src/act.js'
import { satchelPlan, samplePickup, pickupAttempt } from '../../src/collections/contact.js'
import { satchelController } from '../../src/collections/satchel.js'
import { fits } from '../../src/collections/stance.js'

for (const pose of Object.keys(fits)) test(pose+' deposits only at the satchel, including slow frames', () => {
  const plan = satchelPlan(pose)
  for (const dt of [1/60, .05, .09]) {
    let grip = 0, stored = 0
    const attempt = pickupAttempt(plan, () => grip++, () => stored++)
    for (let time = 0; time <= plan.duration+.3; time += dt) {
      const frame = samplePickup(plan,time)
      attempt.step(frame,true,frame.store===1)
      assert.equal(stored,Number(frame.t>=plan.deposit))
    }
    assert.equal(grip,1)
  }
})
test('interruption restores the prop and cannot credit it', () => {
  const player = new Group(), parent = new Group(), prop = new Mesh(new BoxGeometry(.1,.1,.1))
  parent.add(prop)
  prop.position.set(.3,.1,0)
  const action = satchelController()({item:'wood'},prop,player,null,()=>assert.fail('cancelled'))
  startAct('pick',{stow:action,dur:action.duration,sound:false})
  tickAct({},.05)
  assert.equal(actLocked(),true)
  assert.equal(ACT.spark,null)
  prop.scale.setScalar(.4)
  prop.position.setScalar(0)
  startAct('wave',{sound:false})
  assert.equal(ACT.stow,null)
  action.cancel()
  assert.deepEqual(prop.position.toArray(),[.3,.1,0])
  assert.equal(prop.scale.x,1)
  prop.geometry.dispose()
  prop.material.dispose()
})

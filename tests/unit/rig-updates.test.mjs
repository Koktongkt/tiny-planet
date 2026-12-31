import assert from 'node:assert/strict'
import test from 'node:test'
import { Bone, Group, Quaternion, Vector3 } from 'three'
import { reachHand } from '../../src/art/chibi/cartGrip.js'

// Reference solver uses Three's full ancestor walk at each query.
function reference(bones, spec, side, worldTarget) {
  const shoulder = bones['up' + side], elbow = bones['fo' + side]
  const hand = spec['hd' + side].clone().sub(spec['el' + side])
  for (let i = 0; i < 4; i++) {
    for (const joint of [elbow, shoulder]) {
      const tip = elbow.localToWorld(hand.clone())
      const origin = joint.getWorldPosition(new Vector3())
      const inverse = joint.parent.getWorldQuaternion(new Quaternion()).invert()
      const current = tip.sub(origin).normalize().applyQuaternion(inverse)
      const desired = worldTarget.clone().sub(origin).normalize().applyQuaternion(inverse)
      joint.quaternion.premultiply(new Quaternion().setFromUnitVectors(current, desired))
    }
  }
}

function rig(side, pivot) {
  const root = new Group(), chest = new Bone(), upper = new Bone(), forearm = new Bone()
  root.add(chest)
  chest.add(upper)
  if (pivot) {
    const spacer = new Bone()
    spacer.rotation.z = .37
    upper.add(spacer)
    spacer.add(forearm)
  } else upper.add(forearm)
  root.position.set(2, -4, 10)
  chest.position.set(.04, .3, -.15)
  upper.position.set(side === 'L' ? -.18 : .18, .07, -.03)
  forearm.position.set(.015, -.2, .021)
  return { root, chest, upper, forearm, bones: { ['up' + side]: upper, ['fo' + side]: forearm } }
}

test('hand reaches keep exact joint rotations and matrices under moving, stretched and mirrored parents', () => {
  for (const side of ['L', 'R']) for (const pivot of [false, true]) {
    const a = rig(side, pivot), b = rig(side, pivot)
    const spec = { ['hd' + side]: new Vector3(.03, -.43, .04), ['el' + side]: new Vector3(0, -.21, 0) }
    for (let i = 0; i < 48; i++) {
      for (const r of [a, b]) {
        r.root.rotation.set(i * .21, -i * .034, i * .08)
        r.root.scale.set(i % 2 ? -1.1 : .7, 1, 1.05)
        r.chest.rotation.set(.04, Math.sin(i) * .9, 0)
        r.upper.scale.set(1, 1 + .09 * (i % 3), 1)
        r.upper.rotation.set(-i * .22, 0, .8)
        r.forearm.rotation.set(.03, .21, -i * .01)
      }
      const target = new Vector3(2 + Math.cos(i), -3.75 + .2 * Math.sin(i), 10.1)
      reference(a.bones, spec, side, target)
      reachHand(b.bones, spec, side, target)
      for (const key of ['upper', 'forearm']) {
        assert.deepEqual(b[key].quaternion.toArray(), a[key].quaternion.toArray())
        assert.deepEqual(b[key].matrixWorld.elements, a[key].matrixWorld.elements)
      }
    }
  }
})

test('a direct arm reads its ancestors once per solve', t => {
  const r = rig('R', false)
  const update = t.mock.method(r.root, 'updateWorldMatrix')
  reachHand(r.bones, { hdR: new Vector3(0, -.17, 0), elR: new Vector3() }, 'R', new Vector3(2, -4, 10))
  assert.equal(update.mock.callCount(), 1)
})

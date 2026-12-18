import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { meadowModel } from '../../src/meadow/meadowWildlife.js'
import { forestSquirrel } from '../../src/world/forestSquirrel.js'

const height = model => {
  const bounds = new Box3().setFromObject(model, true)
  return bounds.max.y - bounds.min.y
}

test('plume squirrel stays between the meadow bird and rabbit throughout its idle loop', () => {
  const bird = height(meadowModel('bird')), rabbit = height(meadowModel('rabbit'))
  const {root, pose} = forestSquirrel()
  for (let frame = 0; frame <= 144; frame++) {
    pose(frame / 24)
    const h = height(root)
    assert.ok(bird < h && h < rabbit)
  }
})

test('squirrels share baked geometry but pose independently', () => {
  const a = forestSquirrel(), b = forestSquirrel()
  const tail = root => root.getObjectByName('plume')
  assert.equal(tail(a.root).children[0].geometry, tail(b.root).children[0].geometry)
  a.pose(1)
  assert.notEqual(tail(a.root).rotation.y, tail(b.root).rotation.y)
})

import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../../src/art/vegetation/recipes.js'
import '../../src/world/apothecary.js'
import { makeProp } from '../../src/props/kit.js'

test('Ume’s cottage and planting stay within their mesh and triangle budgets', () => {
  for (const [id, options, calls, limit] of [
    ['woodlandApothecary', {}, 3, 15000],
    ['medicinalGarden', {}, 2, 15000],
    ['medicinalGarden', {middle:true}, 1, 5500],
    ['medicinalGarden', {far:true}, 1, 500]
  ]) {
    const meshes = makeProp(id, options).children
    const label = id + JSON.stringify(options)
    assert.equal(meshes.length, calls, label)
    let triangles = 0
    for (const mesh of meshes) {
      const {index, attributes} = mesh.geometry
      triangles += (index ?? attributes.position).count / 3
      assert.ok(attributes.position.array.every(Number.isFinite), label)
      assert.ok(attributes.normal.array.every(Number.isFinite), label)
      assert.equal(mesh.castShadow, false)
    }
    assert.ok(triangles <= limit, label + ' uses ' + triangles + ' triangles')
  }
})

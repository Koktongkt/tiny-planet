import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Builder, CATALOG } from '../../src/props/kit.js'
import '../../src/art/vegetation/recipes.js'

export const VEG_IDS = ['vegGrass', 'vegTallGrass', 'vegFern', 'vegBush', 'vegFlowerBush', 'vegFlower']
const build = (id, tier = 0, opts = {}) => { const d = CATALOG[id], k = new Builder({ ...d.pal }, { lo: tier > 0 }); d.build(k, { ...d.opts, ...opts, tier }); return k.geos() }

test('recipes: every plant is a tagged catalog prop', () => {
  for (const id of VEG_IDS) { assert.ok(CATALOG[id], id); for (const t of ['outdoor', 'plant', 'vegetation']) assert.ok(CATALOG[id].tags.includes(t), id + ' ' + t) }
})
test('recipes: rooted, finite, small, and cheaper per tier', () => {
  for (const id of VEG_IDS) {
    let prev = Infinity
    for (const tier of [0, 1, 2]) {
      const { body } = build(id, tier), p = body.attributes.position
      assert.ok(p.array.every(Number.isFinite), id)
      body.computeBoundingBox()
      assert.ok(body.boundingBox.min.y > -0.03, `${id} t${tier} min y ${body.boundingBox.min.y}`)
      assert.ok(body.boundingBox.max.y < 0.3, `${id} t${tier} max y ${body.boundingBox.max.y}`)
      assert.ok(p.count < prev, `${id} t${tier} ${p.count} !< ${prev}`)
      prev = p.count
    }
  }
})
test('recipes: only the wildflower petals take the instance tint', () => {
  for (const id of VEG_IDS) {
    const t = build(id).body.attributes.petalTint.array
    if (id === 'vegFlower') { assert.ok(t.some(x => x === 1)); assert.ok(t.some(x => x === 0)) } else assert.ok(t.every(x => x === 0), id)
  }
})
test('recipes: leaf and flower counts are options', () => {
  const n = (id, o) => build(id, 0, o).body.attributes.position.count
  assert.ok(n('vegFlowerBush', { flowers: 2 }) < n('vegFlowerBush', { flowers: 4 }))
  assert.ok(n('vegGrass', { leaves: 3 }) < n('vegGrass', { leaves: 5 }))
  assert.ok(n('vegBush', { lumps: 3 }) < n('vegBush', { lumps: 5 }))
})

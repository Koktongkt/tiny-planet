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

import { grassGeo, tallGrassGeo, fernGeo, bushGeo, floweringBushGeo, flowerGeo, plantMaterial, plantOutline, PLANT_PALETTE } from '../../src/art/vegetation/kit.js'
const KIT = { vegGrass: grassGeo, vegTallGrass: tallGrassGeo, vegFern: fernGeo, vegBush: bushGeo, vegFlowerBush: floweringBushGeo, vegFlower: flowerGeo }
test('kit: body + outline per tier, world-scaled, outline dropped far away', () => {
  for (const [id, f] of Object.entries(KIT)) for (const tier of [0, 1, 2]) {
    const { body, outline } = f(tier), n = body.attributes.position.count
    for (const a of ['normal', 'color', 'petalTint']) assert.equal(body.attributes[a].count, n, id + a)
    if (tier === 2) assert.equal(outline, null, id)
    else { assert.ok(outline, id); assert.equal(outline.attributes.normal.count, outline.attributes.position.count) }
    const room = build(id, tier).body; room.computeBoundingBox(); body.computeBoundingBox()
    assert.ok(Math.abs(body.boundingBox.max.y - room.boundingBox.max.y * 1.25) < 1e-6, id)
  }
})
test('kit: opts reach the recipe', () => {
  assert.ok(floweringBushGeo(0, { flowers: 2 }).body.attributes.position.count < floweringBushGeo(0).body.attributes.position.count)
})
test('kit: wildflower is rooted at the ground', () => {
  const { body } = flowerGeo(); body.computeBoundingBox(); assert.ok(Math.abs(body.boundingBox.min.y) < 0.006, body.boundingBox.min.y)
})
test('kit: materials keep distinct shader variants', () => {
  const keys = [plantMaterial(1), plantMaterial(2), plantMaterial(1, true), plantOutline(1), plantOutline(2)].map(m => m.customProgramCacheKey())
  assert.equal(new Set(keys).size, keys.length)
  assert.equal(PLANT_PALETTE.flower.length, 6)
})

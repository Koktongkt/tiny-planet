// Her cottage's picture mats: they keep to their footprint, stay low enough to walk on, light, and in the shared toon mesh.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Builder, CATALOG } from '../../src/props/kit.js'
import { blobs, petals } from '../../src/props/items/softMats.js'
import '../../src/props/items/house.js'

const build = (id, o = {}) => { const d = CATALOG[id], k = new Builder({ ...d.pal }); d.build(k, { ...d.opts, ...o }); return k }
const MATS = [['flowerRug', {}], ['pictureMat', {}], ['pictureMat', { picture: 'clover', w: 0.36, d: 0.3 }], ['pictureMat', { picture: 'cloud', w: 0.24, d: 0.42 }], ['pictureMat', { picture: 'cloud', w: 0.3, d: 0.2 }]]

test('mats keep to their footprint and lie flat', () => {
  for (const [id, o] of MATS) {
    const { w, d, picture } = { ...CATALOG[id].opts, ...o }, { body } = build(id, o).geos(); body.computeBoundingBox()
    const { min, max } = body.boundingBox
    assert.ok(max.x - min.x <= w * 1.02 && max.z - min.z <= d * 1.06, `${picture} ${max.x - min.x} x ${max.z - min.z}`)
    assert.ok(min.y >= -1e-6 && max.y <= 0.02, `${picture} height ${min.y}..${max.y}`)
  }
})
test('mats use the plain toon mesh and stay light', () => {
  let tris = 0
  for (const [id, o] of MATS) {
    const k = build(id, o), { body, outline } = k.geos()
    assert.deepEqual(Object.keys(k.pattern), []); assert.equal(k.glow.length, 0)
    tris += (body.index.count + outline.index.count) / 3
  }
  assert.ok(tris < 20000, `${tris} triangles`)
})
test('outlines go once round and never collapse', () => {
  for (const pts of [petals(1, 1, 10, 0.13), blobs([[0, 0, 0.5], [0.4, 0, 0.3]])]) for (const p of pts) assert.ok(p.length() > 0.45 && p.length() < 1.01)
})

import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Builder, CATALOG, makeProp } from '../../src/props/kit.js'
import '../../src/props/index.js'
import { THIRSTY, setBend } from '../../src/home/leafBend.js'
import { indexPaintedBatch, pairStaticInk } from '../../src/memory/paintedBatch.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const build = (id, o = {}, fit = CATALOG[id].fit) => { const d = CATALOG[id], k = new Builder({ ...d.pal, ...o.pal }, { fit }); d.build(k, { ...d.opts, ...o }); return k.geos() }
const points = g => g.attributes.position.count, tris = g => (g.index?.count ?? points(g)) / 3
const PLANTS = ['plant', 'bigPlant', 'flowerPot']

test('a plant splits into its pot and its leaves with nothing lost or doubled', () => {
  for (const id of PLANTS) {
    const [all, pot, leaves] = [{}, { part: 'pot' }, { part: 'leaves' }].map(o => tris(build(id, o).body))
    assert.ok(pot > 0 && leaves > 0, id); assert.equal(pot + leaves, all, id)
  }
})

test('only moving leaves carry the hinge, on the fill and on the ink alike', () => {
  for (const id of PLANTS) {
    const meshes = makeProp(id, { part: 'leaves', shadow: false }).children
    assert.ok(meshes.some(m => m.userData.outline), id)
    for (const { geometry: g } of meshes) {
      const h = g.attributes.hinge; assert.ok(h, id); assert.equal(h.count, points(g), id)
      for (let i = 0; i < h.count; i++) assert.ok(h.getZ(i) === 0 || Math.abs(Math.hypot(h.getX(i), h.getY(i)) - 1) < 1e-5, `${id}: the lean is a direction`)
    }
    for (const m of makeProp(id, { part: 'pot' }).children) assert.equal(m.geometry.attributes.hinge, undefined, id)
  }
})

test('ink that shares its leaves\' points bends with them (in the game the two layers are paired)', () => {
  for (const id of PLANTS) {
    const d = CATALOG[id], k = new Builder(d.pal, { fit: d.fit }); d.build(k, { ...d.opts, part: 'leaves' })
    const body = indexPaintedBatch(mergeGeometries(k.parts.map(p => p.geo))), ink = pairStaticInk(body, k.parts)
    assert.ok(body.attributes.hinge, id); assert.equal(ink.attributes.hinge, body.attributes.hinge, id)
  }
})

test('fit makes small parts lighter and keeps the size of the piece', () => {
  for (const id of [...PLANTS, 'desk', 'firewood']) {
    const a = build(id, {}, true).body, b = build(id, {}, false).body
    assert.ok(tris(a) < tris(b), id); a.computeBoundingBox(); b.computeBoundingBox()
    for (const end of ['min', 'max']) assert.ok(a.boundingBox[end].distanceTo(b.boundingBox[end]) < 0.006, `${id} ${end}`)
  }
})

test('thirsty leaves hang, watering ripples them, and they settle upright', () => {
  const u = {}
  setBend(u, 0, -1); assert.equal(u.x, THIRSTY); assert.equal(u.y, 0)
  setBend(u, 1, 0.4); assert.ok(u.y > 0)
  setBend(u, 1, 10); assert.equal(Math.abs(u.x), 0); assert.equal(u.y, 0)
})

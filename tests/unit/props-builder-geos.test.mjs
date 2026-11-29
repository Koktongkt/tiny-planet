import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Builder, CATALOG, makeProp } from '../../src/props/kit.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import '../../src/props/items/house.js'

const build = (id, o = {}) => { const d = CATALOG[id], k = new Builder({ ...d.pal }, o); d.build(k, { ...d.opts }); return k.geos() }
test('geos merges body and outline', () => {
  const { body, outline } = build('bush')
  assert.ok(body.attributes.position.count > 0)
  assert.ok(outline && outline.attributes.position.count > 0)
  assert.deepEqual(Object.keys(outline.attributes).sort(), ['leafMask', 'normal', 'position'])
  assert.ok(body.attributes.petalTint.array.every(x => x === 0))
  assert.equal(body.attributes.color.count, body.attributes.position.count)
})
test('lo uses fewer vertices', () => {
  assert.ok(build('bush', { lo: true }).body.attributes.position.count < build('bush').body.attributes.position.count)
})
test('tint marks only tinted parts', () => {
  const k = new Builder({ a: '#ffffff' }); k.ball(0.1, [0, 0, 0], 'a', { tint: true }); k.ball(0.1, [0.2, 0, 0], 'a')
  const t = k.geos().body.attributes.petalTint.array
  assert.ok(t.some(x => x === 1)); assert.ok(t.some(x => x === 0))
})
test('bake is unchanged', () => {
  let body; makeProp('bush').traverse(o => { if (o.isMesh && !o.userData.outline && o.material.vertexColors && o.geometry.attributes.color) body = body || o })
  // geos() is the same parts as bake(), welded
  assert.equal(mergeVertices(body.geometry.clone()).attributes.position.count, build('bush').body.attributes.position.count)
  assert.equal(body.geometry.index, null)
  assert.equal(body.geometry.attributes.petalTint, undefined)
})
test('no outlined parts gives null outline', () => {
  const k = new Builder({ a: '#ffffff' }); k.ball(0.1, [0, 0, 0], 'a', { out: false })
  assert.equal(k.geos().outline, null)
})
test('geos writes a leaf mask (1 on leaf parts: season tint and wind; 0 on bark, fruit)', () => {
  const k = new Builder({ a: '#88aa44', b: '#aa7744' }); k.ball(0.1, [0, 0.5, 0], 'a', { leaf: true }); k.ball(0.1, [0, 0, 0], 'b')
  const m = k.geos().body.attributes.leafMask.array
  assert.ok(m.some(x => x === 1)); assert.ok(m.some(x => x === 0))
})

import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry } from 'three'
import { memory } from '../../src/memory/index.js'
import { Builder, bakeShape, compose, makeProp, SHADOW } from '../../src/props/kit.js'
import { buildHouse, tileG } from '../../src/props/houses/buildHouse.js'
import '../../src/props/items/home.js'

function begin(t) {
  memory.start({ touch: true, inside: true, oldWorld: false, query: new URLSearchParams() })
  t.after(() => memory.disposeWorld())
}
function sameGeometry(a, b) {
  assert.deepEqual(a.index?.array, b.index?.array)
  assert.deepEqual(Object.keys(a.attributes), Object.keys(b.attributes))
  for (const name in a.attributes) assert.deepEqual(a.attributes[name].array, b.attributes[name].array)
}

test('scratch trimming counts only private bake sources and survives repeat calls', t => {
  begin(t)
  const box = () => bakeShape('test:box', () => new BoxGeometry())
  const g = box()
  assert.equal(g, box())
  let releases = 0
  g.addEventListener('dispose', () => releases++)
  const bytes = Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, g.index.array.byteLength)
  assert.equal(memory.trim('expired', 1), 0)
  assert.equal(memory.trim('scratch', 2), bytes)
  assert.equal(memory.trim('scratch', 3), 0)
  assert.notEqual(box(), g)
  memory.disposeWorld()
  assert.equal(releases, 1)
  assert.equal(memory.trim('scratch', 4), 0)
})

test('a trim preserves shared fire, shadow, shingle and prop templates and exact house rebakes', t => {
  begin(t)
  const fire = () => compose(k => k.fire([0, 0, 0], 1, 1)).children[0].geometry
  const bed = makeProp('bed'), house = buildHouse('teal-flowerbox')
  const tile = tileG(true), quad = fire()
  assert.ok(bed.children.some(m => m.material === SHADOW))
  let released = 0
  for (const g of [tile, quad, ...bed.children.map(m => m.geometry), ...house.children.map(m => m.geometry)]) {
    g.addEventListener('dispose', () => released++)
  }
  assert.ok(memory.trim('scratch', 1) > 0)
  assert.equal(released, 0)
  assert.equal(quad, fire())
  assert.equal(tile, tileG(true))
  const copy = makeProp('bed')
  bed.children.forEach((m, i) => assert.equal(m.geometry, copy.children[i].geometry))
  // An empty palette override requests a fresh bake with the same colours.
  const baked = buildHouse('teal-flowerbox', { colors: {} })
  assert.notEqual(baked.children[0].geometry, house.children[0].geometry)
  house.children.forEach((m, i) => sameGeometry(m.geometry, baked.children[i].geometry))
  assert.ok(memory.trim('scratch', 2) > 0)
  assert.equal(released, 0)
})

test('a rounded cache key keeps its original dimensions after releasing source arrays', t => {
  begin(t)
  const build = size => compose(k => {
    k.box(size, [0, 0, 0], 'wood', { belly: .1 })
    k.puff(size, [0, .12, 0], 'peach')
  })
  const original = [.1121, .04, .06]
  const before = build(original)
  original[0] = .5
  memory.trim('scratch', 1)
  const after = build([.1124, .04, .06])
  before.children.forEach((m, i) => sameGeometry(m.geometry, after.children[i].geometry))
})

test('plant merges leave builder inputs untouched and own the final arrays', () => {
  const builder = new Builder({})
  builder.ball(.1, [0, 0, 0], 'leaf', { leaf: true, tint: true })
  const source = builder.parts[0].geo, expected = source.clone()
  const { body, outline } = builder.geos()
  for (const g of [body, outline]) {
    g.translate(1, 2, 3)
    assert.equal(g.attributes.leafMask.getX(0), 1)
  }
  sameGeometry(source, expected)
})

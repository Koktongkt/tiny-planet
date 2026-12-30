import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, Matrix4, Mesh, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { memory } from '../../src/memory/index.js'
import { indexPaintedBatch, mergeWithInk, weld } from '../../src/memory/paintedBatch.js'
import { orbitDetail } from '../../src/world/orbitDetail.js'
import { Builder, makeProp, MAT, OUTLINE } from '../../src/props/kit.js'
import '../../src/props/items/home.js'
import '../../src/props/items/exterior.js'
import '../../src/props/items/market.js'
import { buildHouse } from '../../src/props/houses/buildHouse.js'
import { tideSanctuary } from '../../src/world/tideSanctuary.js'
import { coastalWood } from '../../src/world/coastalWood.js'
import { lookoutRuins } from '../../src/world/lookoutRuins.js'
import { shoreFragments } from '../../src/world/lakeField.js'

const start = () => memory.start({ touch: true, inside: true, oldWorld: false, query: new URLSearchParams() })
const expanded = g => g.index ? g.toNonIndexed() : g
const bytes = g => Object.values(g.attributes).reduce((n,a) => n + a.array.byteLength, g.index?.array.byteLength || 0)
function sameStream(a, b) {
  const old = expanded(a), next = expanded(b)
  assert.deepEqual(Object.keys(next.attributes).sort(), Object.keys(old.attributes).sort())
  for (const [key, attr] of Object.entries(old.attributes)) {
    const after = next.attributes[key]
    assert.equal(after.itemSize, attr.itemSize)
    assert.equal(after.normalized, attr.normalized)
    assert.deepEqual(after.array, attr.array, key)
  }
}

test('painted geometry preserves UVs, hard edges, vertex colours, ink and patterns', () => {
  const models = () => [makeProp('bed'), makeProp('market-fuku-seed-stall', {lit:true}),
    makeProp('market-day-catch', {quayside:true}), buildHouse('teal-flowerbox'), tideSanctuary()]
  const original = models()
  start()
  try {
    models().forEach((group, i) => {
      let before = 0, after = 0
      assert.equal(group.children.length, original[i].children.length)
      group.children.forEach((part, j) => {
        const ref = original[i].children[j]
        assert.equal(part.material, ref.material)
        if (!part.isMesh) return
        sameStream(ref.geometry, part.geometry)
        before += bytes(ref.geometry)
        after += bytes(part.geometry)
      })
      assert.ok(after < before)
    })
  } finally { memory.disposeWorld() }
})

test('title batches keep every painted triangle and ink edge with mixed geometry', () => {
  const build = keepIndices => {
    const k = new Builder({}, { keepIndices })
    k.use('cottage', new Matrix4().makeScale(1.25, 1.25, 1.25), { shadow: false })
    k.use('flowerBush', new Matrix4().makeTranslation(1, 0, 1), { flowers: 4 })
    // Keep per-face normals and patterned UVs alongside smooth indexed parts.
    k.add(new SphereGeometry().deleteAttribute('normal'))
    k.add(new SphereGeometry(), [0, 1, 0], 'white', { pattern: 'grid' })
    return k.bake(null, { shadow: false }).children
  }
  const original = build(false), compact = build(true)
  assert.equal(compact.length, original.length)
  for (const [i, mesh] of compact.entries()) {
    assert.equal(mesh.material, original[i].material)
    sameStream(original[i].geometry, mesh.geometry)
  }
  for (const material of [MAT, OUTLINE]) {
    const layer = parts => parts.find(m => m.material === material).geometry
    assert.equal(layer(original).index, null)
    assert.ok(bytes(layer(compact)) < bytes(layer(original)))
  }
})

test('the harbour pier retains its timber, ink, lamps and culling bounds', () => {
  const original = coastalWood({ value: 0 })
  start()
  try {
    const current = coastalWood({ value: 0 })
    assert.equal(current.children.length, original.children.length)
    current.children.forEach((mesh, i) => {
      const prior = original.children[i]
      assert.equal(mesh.userData.outline, prior.userData.outline)
      assert.equal(mesh.material.type, prior.material.type)
      sameStream(prior.geometry, mesh.geometry)
      prior.geometry.computeBoundingSphere()
      mesh.geometry.computeBoundingSphere()
      assert.deepEqual(mesh.geometry.boundingSphere, prior.geometry.boundingSphere)
    })
  } finally { memory.disposeWorld() }
})

test('the old stone ruins keep every cut face, colour and ink line in less storage', () => {
  // the carved disc of the Peak, as each site hands it over
  const build = pieces => lookoutRuins(() => 10.4, new SphereGeometry(.06, 24, 12), pieces)
  const layers = ({ body, ink }) => [body, ...ink.map(i => i.geometry)]
  for (const pieces of [undefined, shoreFragments]) {
    const original = build(pieces)
    start()
    try {
      const current = build(pieces)
      assert.deepEqual(current.ink.map(i => i.position), original.ink.map(i => i.position))
      layers(current).forEach((g, i) => sameStream(layers(original)[i], g))
      const size = ruins => layers(ruins).reduce((n, g) => n + bytes(g), 0)
      assert.ok(size(current) < size(original) * .85, 'kept ' + size(current) / size(original))
    } finally { memory.disposeWorld() }
  }
})

test('packing preserves one-bit differences, uses large indices and skips dynamic geometry', () => {
  const count = 66000, positions = new Float32Array(count * 6)
  for (let i = 0; i < count; i++) positions[3*i] = positions[3*(i+count)] = i
  positions[1] = -0
  positions[4] = 2 ** -149
  const source = new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3))
  const g = indexPaintedBatch(source.clone())
  assert.ok(g.index.array instanceof Uint32Array)
  assert.equal(g.attributes.position.count, count + 2)
  sameStream(source, g)
  source.attributes.position.setUsage(DynamicDrawUsage)
  assert.equal(indexPaintedBatch(source).index, null)
})

test('the orbit pass sees the same surface and restores the compact close mesh', () => {
  const full = new SphereGeometry(.14, 40, 30).toNonIndexed()
  const compact = indexPaintedBatch(full.clone())
  assert.ok(compact.attributes.position.count < 2000)
  const detail = orbitDetail(), a = new Mesh(full), b = new Mesh(compact)
  detail.reduce(a)
  detail.reduce(b)
  assert.notEqual(b.geometry, compact)
  sameStream(a.geometry, b.geometry)
  detail.restore()
  assert.equal(b.geometry, compact)
})

test('cached copies share only compatible geometry until the world is torn down', () => {
  start()
  const a = makeProp('bed'), b = makeProp('bed'), c = makeProp('bed', {pal:{quilt:'#8fc3e8'}})
  const mesh = g => g.children.find(m => m.material === MAT)
  assert.notEqual(mesh(a), mesh(b))
  assert.equal(mesh(a).geometry, mesh(b).geometry)
  assert.notEqual(mesh(a).geometry, mesh(c).geometry)
  let freed = 0
  mesh(a).geometry.addEventListener('dispose', () => freed++)
  memory.stage('villagers', 1)
  assert.equal(freed, 0)
  memory.disposeWorld()
  memory.disposeWorld()
  assert.equal(freed, 1)
  start()
  assert.notEqual(mesh(makeProp('bed')).geometry, mesh(a).geometry)
  memory.disposeWorld()
})

test('uniform store ink preserves every position and normal without storing unused colour', () => {
  start()
  try {
    const store = makeProp('market-general-store', {working:true})
    const custom = makeProp('market-general-store', {working:true, outlineMaterial:OUTLINE.clone()})
    const hull = group => group.children.find(m => m.userData.outline).geometry
    const painted = expanded(hull(custom))
    assert.ok(painted.attributes.color)
    assert.ok(store.children.find(m => m.material === MAT).geometry.attributes.color)
    // the whole prop: its ink borrows the body's vertices, so nothing is stored twice
    const stored = group => { const seen = new Set(); return group.children.filter(m => m.isMesh).reduce((n, m) => n + [m.geometry.index, ...Object.values(m.geometry.attributes)].reduce((k, a) => !a || seen.has(a) ? k : (seen.add(a), k + a.array.byteLength), 0), 0) }
    assert.equal(hull(store).attributes.position, store.children.find(m => m.material === MAT).geometry.attributes.position)
    assert.ok(stored(store) < stored(custom))
    painted.deleteAttribute('color')
    sameStream(painted, hull(store))
  } finally { memory.disposeWorld() }
})

test('permanently paired station ink shares body buffers while omitting uninked parts',async()=>{
  const {compose,composeStatic}=await import('../../src/props/kit.js')
  const recipe=k=>{
    for(let i=0;i<6;i++)k.box([.1,.2,.3],[i*.2,0,0],'#be7321',{out:i%2===0})
  }
  start()
  try {
    const reference=compose(recipe),pair=composeStatic(recipe)
    const [body,ink]=pair.children.map(m=>m.geometry)
    assert.equal(body.attributes.position,ink.attributes.position)
    assert.equal(body.attributes.normal,ink.attributes.normal)
    assert.ok(ink.index.count<body.index.count)
    sameStream(reference.children[0].geometry,body)
    sameStream(reference.children[1].geometry,ink)
  } finally { memory.disposeWorld() }
})

test('weld gives exactly what mergeVertices gives, for every plant and tree the kit welds', async () => {
  const { mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js')
  const { CATALOG, Builder } = await import('../../src/props/kit.js')
  await import('../../src/props/items/house.js')
  let seen = 0
  for (const [id, d] of Object.entries(CATALOG).filter((_, i) => i % 9 === 0 || _[0] === 'bush')) {
    seen++
    const k = new Builder({ ...d.pal }); d.build(k, { ...d.opts })
    for (const part of k.parts) {
      const g = part.geo, a = weld(g), b = mergeVertices(g)
      assert.deepEqual(Object.keys(a.attributes), Object.keys(b.attributes))
      for (const name in b.attributes) assert.deepEqual(a.attributes[name].array, b.attributes[name].array, id + ' ' + name)
      assert.deepEqual(a.index.array, b.index.array)
    }
  }
  assert.ok(seen >= 3, `${seen} kinds compared`)
})

test('the cottage batch: ink borrows its body\'s vertices and draws the same triangles as a separate ink batch', () => {
  start(); const room = new Group()
  // two flower pots share one geometry, the desk's patterned ink has vertices of its own
  for (const [id, x] of [['bed', 0], ['flowerPot', 1], ['flowerPot', 2], ['desk', 3]]) { const p = makeProp(id); p.position.set(x, .1 * x, 0); p.rotation.y = x; room.add(p) }
  room.updateMatrixWorld(true)
  const list = m => { const out = []; room.traverse(o => o.material === m && out.push(o)); return out }, copy = o => o.geometry.clone().applyMatrix4(o.matrixWorld)
  const bodies = list(MAT), inks = list(OUTLINE), { body, ink } = mergeWithInk(bodies, inks, copy)
  const own = inks.filter(i => !bodies.some(b => b.geometry.attributes.position === i.geometry.attributes.position))
  assert.ok(own.length && own.length < inks.length, 'both kinds of ink')
  assert.equal(ink.attributes.position, body.attributes.position)
  const only = (g, keys) => { const o = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(o.attributes)) if (!keys.includes(k)) o.deleteAttribute(k); return o }
  sameStream(mergeGeometries(bodies.map(b => only(copy(b), ['position', 'normal', 'color']))), body)
  sameStream(mergeGeometries(inks.map(i => only(copy(i), ['position', 'normal']))), ink)
})

import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CATALOG } from '../../src/props/kit.js'
import { TREE_IDS, TREE_KIND, treeGeo, treeMaterial, treeOutline } from '../../src/art/trees/kit.js'

const tris = (g) => g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0
const TRIS0 = { treePuffy: 4000, treeSakura: 4000, treeMaple: 4000, treeChestnut: 4000, treePersimmon: 3500, treeFir: 3000, treePine: 3000, treeCamphor: 6000, treeGiant: 20000 }
test('trees: the nine kinds are tagged catalog props', () => {
  assert.deepEqual(TREE_IDS, Object.keys(TRIS0))
  for (const id of TREE_IDS) assert.ok(CATALOG[id] && CATALOG[id].tags.includes('tree'), id)
})
test('trees: rooted, finite, cheaper per tier, crown masked and bark not', () => {
  for (const id of TREE_IDS) { let prev = Infinity
    for (const tier of [0, 1, 2]) { const { body, outline } = treeGeo(id, tier), p = body.attributes.position
      assert.ok(p.array.every(Number.isFinite), id); body.computeBoundingBox()
      assert.ok(body.boundingBox.min.y > -0.05, `${id} t${tier} min ${body.boundingBox.min.y}`)
      assert.ok(tris(body) < prev, `${id} t${tier} ${tris(body)} !< ${prev}`); prev = tris(body)
      const m = body.attributes.leafMask.array; assert.ok(m.some(x => x === 1) && m.some(x => x === 0), id)
      if (tier === 2) assert.equal(outline, null, id); else assert.equal(outline.attributes.leafMask.count, outline.attributes.position.count, id) } }
})
test('trees: light enough for the world', () => {
  for (const id of TREE_IDS) { const g0 = treeGeo(id, 0), n0 = tris(g0.body) + tris(g0.outline), n2 = tris(treeGeo(id, 2).body)
    assert.ok(n0 <= TRIS0[id], `${id}: ${n0} > ${TRIS0[id]}`); assert.ok(n2 <= (id === 'treeGiant' ? 3000 : 600), `${id} far: ${n2}`)
    assert.ok(tris(treeGeo(id, 2, { orbit: true }).body) < n2, `${id} orbit should be cheaper than the far walking mesh`)
  }
})
test('trees: persimmon fruit is unmasked and orange (keeps its colour all year)', () => {
  const { body } = treeGeo('treePersimmon', 0), m = body.attributes.leafMask, c = body.attributes.color
  let fruit = 0; for (let i = 0; i < m.count; i++) if (m.getX(i) === 0 && c.getX(i) > 0.6 && c.getX(i) > c.getY(i) * 1.4 && c.getZ(i) < 0.35) fruit++
  assert.ok(fruit > 20, `fruit vertices ${fruit}`)
})
test('trees: season kinds and material keys', () => {
  assert.deepEqual(TREE_KIND, { treePuffy: 'leaf', treeSakura: 'sakura', treeMaple: 'leaf', treeChestnut: 'leaf', treePersimmon: 'leaf', treeFir: 'ever', treePine: 'ever', treeCamphor: 'ever', treeGiant: 'ever', treeBirch: 'leaf', treeBirchCloud: 'leaf', treeBirchTwin: 'leaf', treeApple: 'leaf', treeAppleFork: 'leaf', treeAppleYoung: 'leaf', treeDunePine: 'ever' })
  assert.match(treeMaterial('treeSakura').customProgramCacheKey(), /^tree-sakura-/)
  assert.match(treeMaterial('treeFir').customProgramCacheKey(), /^tree-ever-/)
  const o = treeOutline('treePuffy'); assert.match(o.customProgramCacheKey(), /^treeOutline-leaf-/); assert.ok(o.vertexShader.includes('// @season-scale'))
  assert.equal(treeGeo('treeFir', 1), treeGeo('treeFir', 1))
})

test('review fix: the camphor canopy starts above the follow camera (crown bottom >= 1.0 world at s = 1)', () => {
  const { body } = treeGeo('treeCamphor', 0), m = body.attributes.leafMask, p = body.attributes.position
  let low = Infinity; for (let i = 0; i < m.count; i++) if (m.getX(i) === 1) low = Math.min(low, p.getY(i))
  assert.ok(low >= 1.0, 'crown bottom ' + low)
})

test('trunks reach up into their crowns at every tier (no floating crowns far away)', () => {
  for (const id of TREE_IDS) { if (id === 'treePine') continue
    for (const tier of [0, 1, 2]) {
      const { body } = treeGeo(id, tier), m = body.attributes.leafMask, p = body.attributes.position
      let crownLow = Infinity, barkHigh = -Infinity
      for (let i = 0; i < m.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
        if (m.getX(i) === 1) crownLow = Math.min(crownLow, y); else if (Math.hypot(x, z) < (id === 'treeGiant' ? 0.6 : 0.2)) barkHigh = Math.max(barkHigh, y) } // the giant's trunk is ~0.45 wide
      assert.ok(barkHigh > crownLow + 0.08, `${id} t${tier}: trunk top ${barkHigh.toFixed(2)} vs crown bottom ${crownLow.toFixed(2)}`)
    } }
})

test('coastal pine keeps bark supports under all three clouds at every tier', () => {
  for (const [tier, opts] of [[0], [1], [2], [2, { orbit: true }]]) {
    const { body } = treeGeo('treePine', tier, opts)
    const { leafMask, position } = body.attributes
    let upper = false, left = false, right = false
    for (let i = 0; i < position.count; i++) {
      if (leafMask.getX(i)) continue
      const x = position.getX(i), y = position.getY(i)
      upper ||= y > 0.79
      left ||= x < -0.045 && y > 0.55
      right ||= x > 0.51 && y > 0.53
    }
    assert.ok(upper && left && right, `pine tier ${tier} needs all three branches`)
  }
})

test('branch arms reach up into the leaves (no stubs ending in mid-air)', () => {
  const AXIS = { treeGiant: 0.62, treeCamphor: 0.17 }
  for (const id of TREE_IDS) { if (id === 'treeFir' || id === 'treePine') continue
    for (const tier of [0, 1]) {
      const { body } = treeGeo(id, tier), m = body.attributes.leafMask, p = body.attributes.position, c = body.attributes.color
      let crownLow = Infinity, armTop = -Infinity
      for (let i = 0; i < m.count; i++) { const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i))
        if (m.getX(i) === 1) crownLow = Math.min(crownLow, y)
        else if (r > (AXIS[id] ?? 0.11) && c.getZ(i) < 0.4 && !(c.getX(i) > 0.8 && c.getY(i) < 0.6)) armTop = Math.max(armTop, y) } // bark off the trunk axis (not fruit)
      assert.ok(armTop > crownLow + 0.05, `${id} t${tier}: arm tips ${armTop.toFixed(2)} vs crown bottom ${crownLow.toFixed(2)}`)
    } }
})

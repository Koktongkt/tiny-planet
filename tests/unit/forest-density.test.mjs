import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, zv, ZONES, waterAt, pathDir, distToCurve } from '../../src/world.js'
import { HOUSES } from '../../src/world/village.js'
import { groveTrees, nearWalk } from '../../src/world/forestLayout.js'
import { forestEdge } from '../../src/world/forestGround.js'
import { TRAIN_LAT } from '../../src/world/regions.js'
import { denseUnderstory, denseTrees, canopyFillers, dressing } from '../../src/world/forestDensity.js'
import { LEAF, buildClimbers, crownOnly } from '../../src/art/trees/climbers.js'
import { camphorSurface, barkAt, trunkTable, trunkRadius } from '../../src/art/trees/bark.js'
import { treeGeo } from '../../src/art/trees/kit.js'

const grove = groveTrees([], HOUSES), giant = zv(ZONES.giant)
const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3

test('the second tree layer is seeded, clear of the walks, road, houses and the giant, and inside the 4-unit margin', () => {
  const a = denseTrees(grove, []), b = denseTrees(grove, [])
  assert.deepEqual(a.map(t => t.n.toArray()), b.map(t => t.n.toArray()), 'same seed, same forest')
  const saplings = a.filter(t => t.role === 'sapling'), edge = a.filter(t => t.role === 'edge')
  assert.ok(saplings.length >= 10 && edge.length >= 12, `${saplings.length} saplings, ${edge.length} edge trees`)
  for (const t of a) {
    assert.ok(!nearWalk(t.n, .5) && !waterAt(t.n) && distToCurve(t.n, pathDir, 300) * R > .5)
    assert.ok(t.n.angleTo(giant) * R >= 2.18 && HOUSES.every(h => h.angleTo(t.n) * R >= 1))
    assert.ok(grove.every(g => g.n.angleTo(t.n) * R >= .55), 'trunks keep their spacing')
    assert.ok(Math.abs(Math.asin(t.n.y) - TRAIN_LAT) * R > 4, 'well clear of the railway')
    assert.ok(forestEdge(t.n, R) < 1.3)
  }
  assert.ok(saplings.every(t => t.s < .6), 'saplings stay small')
})

test('the understory fills the gaps but never the walks', () => {
  const plants = denseUnderstory(grove, [])
  assert.ok(plants.length > 400)
  assert.ok(plants.every(p => !nearWalk(p.n, .3) && p.n.angleTo(giant) * R >= 1.3))
  assert.ok(plants.filter(p => p.id === 'vegBush' || p.id === 'vegFlowerBush').length > 50, 'eye-level bushes')
})

test('canopy fillers sit between crowns and vines are trimmed to about three trees in five', () => {
  const big = [...grove, ...denseTrees(grove, []).filter(t => t.role === 'edge')]
  const fill = canopyFillers(big)
  assert.ok(fill.length >= 12 && fill.every(f => f.lift > 0 && f.n.angleTo(giant) * R >= 2.3))
  const d = dressing(big), vines = d.filter(t => t.vine).length / d.length, ivy = d.filter(t => t.ivy).length / d.length
  assert.ok(vines > .45 && vines < .75 && ivy > .45 && ivy < .75, `vines ${vines.toFixed(2)}, ivy ${ivy.toFixed(2)}`)
})

test('climbers ink themselves and stay light: per-tree budgets for each tier', () => {
  assert.equal(tris(LEAF), 12) // shared with the bee farm
  const c = buildClimbers(0), [ivy0, ivy1, ivy2] = c.ivy.map(tris), [vine0, vine1, vine2] = c.vine.map(tris)
  // before the redesign, ivy and vines drew 5,484 triangles per close tree with their outline hulls
  assert.ok(ivy0 <= 3900 && vine0 <= 1200 && ivy0 + vine0 < 5100, `close tier: ivy ${ivy0}, vines ${vine0}`)
  assert.ok(ivy1 <= ivy0 / 2 && ivy2 <= ivy0 / 4 && vine1 <= vine0 * .56 && vine2 <= vine0 * .26, `far tiers ${[ivy1, ivy2, vine1, vine2]}`)
  assert.equal(c.mats.climbInk, undefined)
  for (const g of [...c.ivy, ...c.vine]) { for (const k of ['leafMask', 'hang', 'color', 'normal', 'rim']) assert.ok(g.attributes[k], k)
    assert.ok(g.attributes.position.array.every(Number.isFinite)) }
  const { rim, leafMask } = c.vine[0].attributes, leaf = [...rim.array].filter((_, i) => leafMask.getX(i) > .5)
  assert.ok(leaf.includes(0) && leaf.some(r => r > .005 && r < .05), 'every vine leaf measures the way to its own edge')
  const body = treeGeo('treeCamphor', 0, { grove: true }).body, crown = crownOnly(body)
  assert.ok(tris(crown) > 0 && tris(crown) < tris(body), 'crown puffs without the trunk')
})

test('the ivy lies on the bark and the trunk table matches it', () => {
  const { wood } = camphorSurface(), table = trunkTable()
  for (const y of [.12, .3, .55, .8]) for (const a of [0, 1.3, 2.9, 4.4]) { const h = barkAt(wood, y, a); assert.ok(Math.abs(trunkRadius(table, y, a) - Math.hypot(h.p.x, h.p.z)) < .02, `${y} ${a}`) }
})

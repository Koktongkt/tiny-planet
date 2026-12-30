import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { place, R, ZONES, zv, waterAt, pathDir, distToCurve } from '../../src/world.js'
import { buildVeg, thinShrubs } from '../../src/world/vegLayer.js'
import { mulberry32, thinWorldPlantings } from '../../src/world/scatter.js'
import { HOUSES } from '../../src/world/village.js'
import { addBlockers, clearBlockers, insideBlocker } from '../../src/world/blockers.js'
import { groveTrees, logBlocks, nearWalk, woodAt } from '../../src/world/forestLayout.js'
import { forestEdge } from '../../src/world/forestGround.js'
import { beds, caps } from '../../src/world/forestStops.js'
import { nearNorthWalk } from '../../src/world/northWood.js'
import { denseTrees, denseUnderstory } from '../../src/world/forestDensity.js'
import { woodlandBeds } from '../../src/world/forestBeds.js'
import { GLADE, GLADE_BLOCKERS, RING_R, gladePoint } from '../../src/world/gladeLayout.js'
import { BONNETS, GLADE_PLANTS, SHELVES, gladeFlowers } from '../../src/world/gladeFlora.js'

const spots = [{ n: woodAt(3.71, -.42), stand: woodAt(3.96, -.42) }]
const grove = groveTrees(spots, HOUSES)
const trees = [...grove, ...denseTrees(grove, spots)]
const shrub = p => p.id.endsWith('Bush')
const distance = (a, b) => a.distanceTo(b) * R

test('woodland beds retain the seeded plant sequence and leave every trunk in place', () => {
  const trunks = trees.map(t => t.n.toArray())
  const stock = denseUnderstory(grove, spots)
  const plants = woodlandBeds(grove, spots, trees)
  assert.deepEqual(plants.map(p => p.id), stock.map(p => p.id))
  assert.deepEqual(plants.filter(shrub).map(p => p.original), stock.filter(shrub).map(p => p.n))
  assert.deepEqual(plants, woodlandBeds(grove, spots, trees))
  assert.deepEqual(trees.map(t => t.n.toArray()), trunks)
  assert.ok(plants.every((p, i) => p.s > 0 && p.s <= stock[i].s))
  assert.ok(plants.some(p => forestEdge(p.n, R) > 1), 'let plants reach beyond the painted oval')
  const pocket = (x, y, r) => plants.filter(p => distance(p.n, woodAt(x, y)) < r)
  for (const bank of [pocket(-5.39, .51, .77), pocket(-5.3, -1.4, .73)]) {
    assert.ok(bank.some(shrub) && bank.some(p => p.id === 'vegFern'))
  }
  assert.ok(!pocket(-5.78, -.46, .33).some(shrub), 'the opening between the two west banks')
  for (const bank of [pocket(-3.51, 1.19, .37), pocket(-.67, -2.75, .34)]) {
    assert.ok(bank.some(p => p.id === 'vegFern') && !bank.some(shrub), 'keep the walk and basin banks low')
  }
})

test('the forest trails, seats, pickups and their standing positions stay clear', t => {
  addBlockers('testBench', [{ n: woodAt(-2.66, -3.66), r: .21 / R }])
  t.after(() => clearBlockers('testBench'))
  const giant = zv(ZONES.giant)
  const pickups = [spots[0].n, spots[0].stand, ...beds.map(b => b.n), ...caps]
  for (const p of woodlandBeds(grove, spots, trees)) {
    const n = p.n, gap = shrub(p) ? .58 : .34
    assert.ok(!nearWalk(n, gap) && !nearNorthWalk(n, gap))
    assert.ok(!waterAt(n) && distToCurve(n, pathDir, 300) * R > .46)
    assert.ok(distance(n, giant) >= 1.52)
    assert.ok(trees.every(tree => distance(n, tree.n) >= .26))
    assert.ok(logBlocks.every(log => distance(n, log.n) >= log.r * R + .1))
    assert.ok(pickups.every(q => distance(n, q) >= .36))
    assert.ok(!insideBlocker(n, { grow: .075 }))
  }
})

test('the glade leaves a clear approach to the ring, bonnets, shelves and bounce caps', () => {
  const flowers = gladeFlowers().map(f => f.pos.clone().normalize())
  assert.ok(flowers.length <= 45 && GLADE_PLANTS.length <= 16)
  assert.equal(GLADE_PLANTS.filter(shrub).length, 1)
  const gate = Array.from({ length: 36 }, (_, i) => gladePoint(Math.sin(3.55) * .05 * i, Math.cos(3.55) * .05 * i))
  for (const n of [...flowers, ...GLADE_PLANTS.map(p => p.n)]) {
    assert.ok(distance(n, GLADE) > RING_R + .25)
    assert.ok(gate.every(q => distance(n, q) > .25))
    assert.ok(BONNETS.every(b => distance(n, b.n) > .18))
    assert.ok(SHELVES.every(s => distance(n, s.n) > .25))
    assert.ok(!insideBlocker(n, { grow: .075, list: GLADE_BLOCKERS }))
  }
})

test('the same camphor beds and glade render on both tiers without moving North Wood', () => {
  const dense = woodlandBeds(grove, spots, trees)
  const north = woodAt(1.5, 5.4)
  function render(touch) {
    const sets = buildVeg({ touch, place, R, dens: 0, LAWN: 0, trees: [], houses: [], dense,
      northPlants: [{ id: 'vegFern', n: north, s: 1 }], gladePlants: GLADE_PLANTS })
    const rows = sets.flatMap(({ id, items }) => items.map(p => ({ id, ...p })))
    const leaf = rows.find(p => p.n.equals(north))
    // Reproduce the original draws before the first northern fern.
    const random = mulberry32(20261223)
    for (let i = 0; i < dense.length * (touch ? 3 : 4); i++) random()
    if (!touch) random()
    assert.equal(leaf.s, .8 + random() * .45)
    assert.deepEqual(leaf.q, place(north, 0, random() * Math.PI * 2).q)
    assert.equal(leaf.c.r, .92 + random() * .16)
    return rows.filter(p => p !== leaf).sort((a, b) => a.n.x - b.n.x)
  }
  const desktop = render(false)
  assert.equal(desktop.length, dense.length + GLADE_PLANTS.length)
  assert.deepEqual(render(true), desktop)
})

test('thinning keeps the camphor gaps even when the wild verge has fewer shrubs', () => {
  for (const [id, gap] of [['vegBush', 4], ['vegFlowerBush', 9]]) {
    const wood = Array.from({ length: 42 }, (_, i) => ({ original: true, i }))
    const keep = wood.filter(p => (p.i + 1) % 10 !== gap)
    for (const count of [0, 3, 16, 31]) {
      const verge = Array.from({ length: count }, (_, i) => ({ i }))
      const north = Array.from({ length: 26 }, (_, i) => ({ i, north: true }))
      const shrubs = [...verge, ...wood, { planted: true }, ...north]
      const final = thinShrubs(id, shrubs)
      assert.deepEqual(final.filter(p => p.original), keep)
      const previous = thinWorldPlantings(shrubs, p => !p.planted)
      assert.deepEqual(final.filter(p => !p.original), previous.filter(p => !p.original))
    }
  }
})

import './_dom-stub.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { place, R } from '../../src/world.js'
import { insideBlocker } from '../../src/world/blockers.js'
import { underGrass } from '../../src/world/meadowLayout.js'
import { orchardFlowers, ORCHARD_PLANTS } from '../../src/world/orchardFlora.js'
import { orchardPoint, ORCHARD_BLOCKERS } from '../../src/world/orchardLayout.js'
import { MARKET_LANDSCAPE_R, SQUARE_C } from '../../src/world/square.js'
import { buildVeg } from '../../src/world/vegLayer.js'

test('all orchard accents fit between the market and the meadow on both detail settings', () => {
  let desktop
  for (const touch of [false, true]) {
    const sets = buildVeg({ touch, dens: 0, LAWN: 0, trees: [], houses: [], place, orchardPlants: ORCHARD_PLANTS })
    const items = sets.flatMap(set => set.items)
    assert.equal(items.length, 8)
    const layout = []
    for (const { n, id } of ORCHARD_PLANTS) {
      const item = items.find(p => p.n.distanceToSquared(n) < 1e-16)
      assert.ok(item?.planted, id)
      layout.push([item.pos, item.q, item.s])
      assert.ok(n.angleTo(SQUARE_C) * R > MARKET_LANDSCAPE_R && !underGrass(n), id)
      assert.ok(!insideBlocker(n, { list: ORCHARD_BLOCKERS, grow: id === 'vegFlowerBush' ? .22 : .08 }), id)
    }
    if (touch) assert.deepEqual(layout, desktop)
    else desktop = layout
  }
})

test('the fence opens onto a clear walk between low garden flowers and taller meadow flowers', () => {
  const flowers = orchardFlowers()
  const near = (x, y, r) => flowers.filter(f => f.pos.angleTo(orchardPoint(x, y)) * R < r)
  const fence = near(.7, -1.12, .68), hay = near(-1.92, 1.9, .84)
  assert.deepEqual(new Set(fence.map(f => f.family)), new Set([0, 2]))
  assert.deepEqual(new Set(hay.map(f => f.family)), new Set([4, 1]))
  assert.ok(Math.max(...fence.map(f => f.flowerScale)) < Math.min(...hay.map(f => f.flowerScale)))
  for (const [x, y] of [[-.67, -1.25], [.91, -.62], [-.53, -.69], [-.76, .04], [-1.06, .68], [-1.9, 1.24]]) {
    assert.equal(near(x, y, .21).length, 0)
    assert.ok(ORCHARD_PLANTS.every(p => p.n.angleTo(orchardPoint(x, y)) * R > .21))
  }
})

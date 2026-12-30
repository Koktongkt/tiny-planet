import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, height, place, pathDir, distToCurve, waterAt } from '../../src/world.js'
import { HOUSES, onHouse } from '../../src/world/village.js'
import { SQUARE_C, MARKET_LANDSCAPE_R } from '../../src/world/square.js'
import { blendEdge, drift } from '../../src/world/planting.js'
import { villageVerge } from '../../src/world/villageFlora.js'
import { buildVeg } from '../../src/world/vegLayer.js'
import { thinWorldPlantings } from '../../src/world/scatter.js'

test('planting transitions taper at both ends and turn with their site', () => {
  assert.deepEqual([-1, 0, .5, 1, 2].map(d => blendEdge(0, 1, d)), [0, 0, .5, 1, 1])
  assert.deepEqual(drift(2, 3, 0, 4, 1, .5, 0, 1), [2, 4.5])
  assert.deepEqual(drift(2, 3, 0, 4, 1, .5, -1, 1), [-2, 3.25])
  const [x, y] = drift(0, 0, Math.PI / 2, 4, 1, .5, 1, 1)
  assert.ok(Math.abs(x + .25) < 1e-8 && y === 4)
})

test('the last flowers on the lane fit outside the home, market and walking line on both settings', () => {
  const v = villageVerge(), home = HOUSES[0]
  assert.equal(v.items.length, 8)
  for (const { n } of v.items) {
    assert.ok(n.angleTo(home) * (R + height(home)) > 2.4)
    assert.ok(n.angleTo(SQUARE_C) * R > MARKET_LANDSCAPE_R)
    assert.ok(!waterAt(n) && distToCurve(n, pathDir, 900) * R > .4)
    assert.ok(!v.keep(n))
    for (let z = 1.8; z < 3.4; z += .1) assert.ok(n.angleTo(onHouse(0, 0, z)) * R > .38)
  }
  const collect = touch => buildVeg({ touch, place, trees: [], houses: [], dens: 0, LAWN: 0, clear: () => true, villageVerge: v })
    .flatMap(set => set.items).sort((a,b) => a.pos.x - b.pos.x)
  const desktop = collect(false)
  assert.equal(desktop.length, v.items.length)
  assert.deepEqual(desktop, collect(true))
})

test('removing lawn scatter inside the bed leaves the same distant shrubs after thinning', () => {
  const { items, keep } = villageVerge()
  const env = { seed: 112, touch: false, place, trees: [], houses: [], dens: 1, LAWN: 0, VERGE: .15, clear: () => true }
  const render = planted => {
    let i = 0
    const verge = { pick: () => ++i % 2 ? items[0].n : onHouse(0, 3, i / 100) }
    const sets = buildVeg({ ...env, verge, villageVerge: planted ? villageVerge() : null })
    const shrubs = sets.filter(s => s.id === 'vegBush' || s.id === 'vegFlowerBush')
    return shrubs.flatMap(s => thinWorldPlantings(s.items, p => !p.planted)).filter(p => planted ? !p.covered : keep(p.n))
  }
  const control = render(false)
  assert.ok(control.length > 10)
  assert.deepEqual(render(true), control)
})

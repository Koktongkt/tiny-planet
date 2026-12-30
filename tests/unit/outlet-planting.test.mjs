import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

// Use the playable five-stop line. Node's art tools default to the old ring.
const previous = globalThis.location
globalThis.location = { search: '?enter&nosave' }
const { R, place, onBridgeDeck, waterAt } = await import('../../src/world.js')
const { liveRail, railOff, railSpan } = await import('../../src/world/railway.js')
const { halts } = await import('../../src/world/railReview.js')
const { railVerge } = await import('../../src/world/railVerge.js')
const { bankPockets, outsideOutlet } = await import('../../src/world/bankPlants.js')
const { buildVeg } = await import('../../src/world/vegLayer.js')
const { riverNear } = await import('../../src/world/river.js')
globalThis.location = previous

const { plants, reeds } = bankPockets()
const lower = plants.filter(p => p.outlet)
const rail = railVerge()
const lon = n => (Math.atan2(n.x, n.z) + 2 * Math.PI) % (2 * Math.PI)

test('the outlet opens from reed beds to low grass before the trestle', () => {
  const fans = reeds.filter(p => riverNear(p.n).u > .6)
  assert.equal(fans.length, 12)
  assert.ok(fans.every(p => riverNear(p.n).u < .71))
  assert.equal(lower.filter(p => p.id === 'vegBush').length, 5)
  assert.ok(lower.filter(p => riverNear(p.n).u > .782).length >= 12)
  for (const { n, id } of lower) {
    const u = riverNear(n).u
    assert.ok(!outsideOutlet(n) && !waterAt(n) && !onBridgeDeck(n, .12))
    assert.ok(railOff(n) * R > .38)
    if (id === 'vegTallGrass') assert.ok(u < .76)
    if (u > .782) assert.equal(id, 'vegGrass')
  }
  assert.ok(plants.filter(p => !p.outlet).every(p => outsideOutlet(p.n)))
})

test('the railway follows its four habitats with breaks before crossings and stations', () => {
  assert.ok(liveRail)
  const sections = [
    [.3, 1.2, 'vegTallGrass'], [1.2, 2.26, 'vegGrass'],
    [2.36, 3.6, 'vegFern'], [3.9, 5.3, 'vegFlowerBush'],
  ]
  for (const [start, end, signature] of sections) {
    const part = rail.filter(p => lon(p.n) > start && lon(p.n) < end)
    assert.ok(part.filter(p => p.id === signature).length >= 3)
    if (signature === 'vegGrass') assert.ok(part.every(p => p.id === 'vegGrass'))
    const x = part.map(p => lon(p.n)).sort((a, b) => a - b)
    assert.ok(x.some((a, i) => i && railSpan(x[i - 1], a) > 1))
  }
  for (const { n, id } of rail) {
    const a = lon(n)
    assert.ok(!waterAt(n))
    assert.ok(Math.abs(railOff(n)) * R >= (id.endsWith('Bush') ? .46 : .29))
    assert.ok(halts.every(h => Math.abs(railSpan(h.lon, a)) > 1))
    assert.ok([1.35558, 1.83759].every(t => Math.abs(railSpan(t, a)) > .51))
  }
})

test('outlet, upper river and rail verge retain their turns, scales and tints independently', () => {
  const render = (bankPlants, railPlants, touch) =>
    buildVeg({ bankPlants, railPlants, touch, place, R, dens: 0, LAWN: 0, trees: [], houses: [] })
      .flatMap(set => set.items.filter(p => p.planted).map(p => [p.n, p.q, p.s, p.c, set.id]))
      .sort(([a], [b]) => a.x - b.x)
  const all = render(plants, rail, false)
  assert.equal(all.length, plants.length + rail.length)
  assert.deepEqual(render(plants, rail, true), all)
  const separate = [...render(plants.filter(p => !p.outlet), [], false),
    ...render(lower, [], false), ...render([], rail, false)]
  assert.deepEqual(separate.sort(([a], [b]) => a.x - b.x), all)
})

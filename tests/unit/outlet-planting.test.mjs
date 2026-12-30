import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

// Use the playable five-stop line. Node's art tools default to the old ring.
const previous = globalThis.location
globalThis.location = { search: '?enter&nosave' }
const { R, place, onBridgeDeck, pathDir, distToCurve, waterAt } = await import('../../src/world.js')
const { liveRail, railOff, railSpan } = await import('../../src/world/railway.js')
const { halts } = await import('../../src/world/railReview.js')
const { railVerge } = await import('../../src/world/railVerge.js')
const { bankPockets, outsideOutlet } = await import('../../src/world/bankPlants.js')
const { buildVeg } = await import('../../src/world/vegLayer.js')
const { drawnGround } = await import('../../src/world/groundGeo.js')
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
  assert.equal(lower.filter(p => p.id === 'vegBush').length, 10)
  assert.equal(lower.filter(p => p.id === 'vegFlowerBush').length, 1)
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

test('the two bridge banks have staggered shrub groups and a clear window over the water', () => {
  const groups = lower.filter(p => p.id.endsWith('Bush') && riverNear(p.n).u > .72)
  const bank = side => groups.filter(p => riverNear(p.n).side === side)
  assert.equal(bank(-1).length, 3)
  assert.equal(bank(1).length, 6)
  const across = bank(1).filter(p => p.id === 'vegFlowerBush')
  assert.equal(across.length, 1)
  const u = riverNear(across[0].n).u
  assert.ok(u > .761 && u < .777)
  for (const { n } of groups) {
    assert.ok(distToCurve(n, pathDir, 900) * R > .42 && railOff(n) * R > .48)
    assert.ok(!onBridgeDeck(n, .14))
  }
  const inView = (side, a, b) => bank(side).some(p => {
    const u = riverNear(p.n).u
    return u > a && u < b
  })
  assert.ok(!inView(-1, .749, .777) && inView(1, .761, .777))
  assert.ok(inView(-1, .777, .782) && !inView(1, .777, .782))
})

test('bank plants between the bridges sit on the drawn shore on both devices', () => {
  const bend = lower.filter(p => {
    const u = riverNear(p.n).u
    return u > .72 && u < .8
  })
  for (const touch of [false, true]) {
    const sets = buildVeg({ bankPlants: bend, touch, place, R, dens: 0, LAWN: 0, trees: [], houses: [] })
    const items = sets.flatMap(({ id, items }) => items.filter(p => p.planted).map(p => [id, p]))
    assert.equal(items.length, bend.length)
    for (const [id, p] of items) {
      const depth = R + drawnGround(p.n) - p.pos.length()
      assert.ok(Math.abs(depth - (id.endsWith('Bush') ? .024 : .008)) < 1e-6, id + ' ' + depth)
    }
  }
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

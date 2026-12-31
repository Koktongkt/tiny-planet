import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

// Exercise the playable railway around the harbour. The art tools default to the old ring.
const previous = globalThis.location
globalThis.location = { search: '?enter&nosave' }
const { R, ZONES, zv, dir, place, height, distToCurve, pathDir, waterAt } = await import('../../src/world.js')
const { OPEN_PLOTS } = await import('../../src/world/regions.js')
const { addBlockers, insideBlocker } = await import('../../src/world/blockers.js')
const { GROVE_BLOCKERS, BIRCHES } = await import('../../src/world/birchGrove.js')
const { HEATH_BLOCKERS, TORS, WAYS } = await import('../../src/world/heatherLayout.js')
const { SPRIGS, CLOUDBERRIES, WHITES } = await import('../../src/world/heatherFlora.js')
const { BONNETS } = await import('../../src/world/gladeFlora.js')
const { GLADE_BLOCKERS, GLADE, RING_R } = await import('../../src/world/gladeLayout.js')
const { nearHutTrail } = await import('../../src/world/millLayout.js')
const { railOff, liveRail } = await import('../../src/world/railway.js')
const { drawnGround } = await import('../../src/world/groundGeo.js')
const { sandAt } = await import('../../src/world/sandyCoast.js')
const { extraSpots } = await import('../../src/collections/fieldPlus.js')
const { findBeds } = await import('../../src/collections/fieldLayout.js')
const { buildVeg } = await import('../../src/world/vegLayer.js')
const { transitionPlants } = await import('../../src/world/transitionBeds.js')

globalThis.location = previous
addBlockers('birchGrove', GROVE_BLOCKERS)
addBlockers('heather', HEATH_BLOCKERS)
addBlockers('glade', GLADE_BLOCKERS)
const plants = transitionPlants()
const near = (n, radius) => plants.filter(p => p.n.distanceToSquared(n) < (radius / R) ** 2)

test('blue flowers taper into lilac on either side of the sunny walk to Heather Rocks', () => {
  const birch = near(dir(.17, 1.49), 1.27)
  const rocks = near(dir(.36, 1.446), 1.24)
  assert.ok(birch.some(p => p.petal === 5) && !birch.some(p => p.petal === 3))
  assert.ok(rocks.some(p => p.petal === 3) && rocks.some(p => p.id === 'vegFern'))
  for (const p of [...birch, ...rocks]) assert.ok(p.petal !== 0 && p.id !== 'vegBush')
  const line = [[.11, 1.47], [.16, 1.475], [.235, 1.45], [.30, 1.441], [.375, 1.445], [.42, 1.43]]
    .map(([lat, lon]) => dir(lat, lon))
  for (let i = 1; i < line.length; i++) {
    for (let j = 0; j <= 20; j++) assert.equal(near(line[i - 1].clone().lerp(line[i], j / 20).normalize(), .32).length, 0)
  }
})

test('each connecting walk keeps its local species and the open plot stays bare', () => {
  const banks = [
    ['rice hut', .62, 1.15, 'vegTallGrass', 1],
    ['east of the rocks', .35, 1.63, 'vegFern', 3],
    ['southern woods', -.19, 1.92, 'vegFern', 5],
    ['orchard crossing', .14, -.78, 'vegTallGrass', 0],
    ['west of the glade', -.57, 2.47, 'vegFern', 0],
    ['meadow railway', -.31, 3.81, 'vegTallGrass', 1],
  ]
  for (const [name, lat, lon, plant, petal] of banks) {
    const group = near(dir(lat, lon), .7)
    assert.ok(group.some(p => p.id === plant), name)
    assert.ok(group.some(p => p.petal === petal), name)
  }
  const [plot] = OPEN_PLOTS
  assert.equal(near(dir(plot.lat, plot.lon), plot.r * R).length, 0)
})

test('collection approaches, tree feet, climbing steps and the ring stay open', () => {
  const centres = Object.fromEntries(Object.entries(ZONES).map(([k, v]) => [k, zv(v)]))
  const beds = findBeds(extraSpots(centres).filter(p => p.zone === 'grove'), () => false)
  assert.equal(beds.size, 9)
  for (const { n, stand } of beds.values()) {
    assert.equal(near(n, .25).length, 0)
    assert.equal(near(stand, .2).length, 0)
  }
  for (const p of [...BIRCHES, ...SPRIGS, ...CLOUDBERRIES, ...WHITES, ...BONNETS]) assert.equal(near(p.n, .36).length, 0)
  for (const [i, t] of TORS.entries()) {
    const approach = WAYS[i][0].n.clone().multiplyScalar(2).sub(t.n).normalize()
    assert.equal(near(approach, .32).length, 0)
  }
  assert.equal(near(GLADE, RING_R + .65).length, 0)
})

test('the margins sit on dry ground off the path, hut trail, beach and rail bed', () => {
  assert.ok(liveRail)
  for (const { n, id, lift } of plants) {
    assert.ok(!waterAt(n) && sandAt(n) < .1)
    assert.ok(!nearHutTrail(n, .32) && distToCurve(n, pathDir, 900) * R > .38)
    assert.ok(Math.abs(railOff(n)) * R > .46)
    assert.ok(!insideBlocker(n, { grow: id === 'vegBush' ? .2 : .09 }))
    assert.ok(Math.abs(height(n) + lift - drawnGround(n)) < .01)
    assert.equal(near(n, .05).length, 1)
  }
})

test('the same plants reach desktop and touch without changing the existing batches', () => {
  const render = (touch, transitionPlants) => buildVeg({
    touch, seed: 31, trees: [], houses: [], dens: 0, LAWN: 0, place, transitionPlants,
    heathPlants: [{ n: dir(.51, 1.27), id: 'vegGrass', s: .8, planted: true }],
  }).flatMap(set => set.items.map(p => ({ ...p, id: set.id }))).sort((a, b) => a.pos.x - b.pos.x)
  const all = render(false, plants)
  assert.equal(all.length, plants.length + 1)
  assert.deepEqual(all, render(true, transitionPlants()))
  assert.deepEqual(all.filter(p => !near(p.n, .001).length), render(false))
})

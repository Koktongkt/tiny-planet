// The north wood (src/world/northWood.js, docs/camphor-forest.md): the camphor forest grown up the north lawn and over
// its two flanks. Nothing already in the forest may move, and the new layers keep the forest's own clearances.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, zv, ZONES, waterAt, pathDir, distToCurve } from '../../src/world.js'
import { HOUSES, onHouse } from '../../src/world/village.js'
import { groveTrees, nearWalk } from '../../src/world/forestLayout.js'
import { forestEdge } from '../../src/world/forestGround.js'
import { outsideGrove } from '../../src/world/peakLayout.js'
import { nearTrail } from '../../src/world/keeperTrail.js'
import { denseTrees, canopyFillers } from '../../src/world/forestDensity.js'
import { floorPockets } from '../../src/world/forestPockets.js'
import { forestWood, forestLitter, groundPaint } from '../../src/world/forestFloor.js'
import { caps } from '../../src/world/forestStops.js'
import {
  northWood, northTrees, northUnderstory, northPockets, northFronds, northFillers, northWalks, nearNorthWalk,
  northTimber, northLogBlocks, northCaps, northFireflies, inNorthGround, northEdge, at, uvOf,
} from '../../src/world/northWood.js'

const grove = groveTrees([], HOUSES), dense = denseTrees(grove, []), giant = zv(ZONES.giant)
const ctx = { spots: [], solid: [] }
const trees = northTrees([...grove, ...dense], ctx)
const big = trees.filter(t => t.role === 'edge'), saplings = trees.filter(t => t.role === 'sapling')
const north = { trees, pockets: northPockets(trees, ctx), logs: northTimber }
const units = (a, b) => a.angleTo(b) * R
const positions = g => Array.from(g.attributes.position.array)

test('the north wood is on in the woodland world, seeded, and only on its own ground', () => {
  assert.ok(northWood)
  const again = northTrees([...grove, ...dense], ctx)
  assert.deepEqual(again.map(t => t.n.toArray()), trees.map(t => t.n.toArray()), 'same seed, same wood')
  assert.ok(big.length >= 50 && saplings.length >= 15, `${big.length} camphors, ${saplings.length} saplings`)
  for (const t of trees) assert.ok(inNorthGround(t.n) && forestEdge(t.n, R) >= 1, 'outside today\'s oval, inside the new ground')
  // KT's two circles: both flanks are planted
  const [west, east] = [[-6.6, 2.2], [5.4, 1.6]].map(([u, v]) => trees.filter(t => { const [a, b] = uvOf(t.n); return Math.hypot(a - u, b - v) < 1.8 }).length)
  assert.ok(west >= 4 && east >= 3, `west flank ${west}, east flank ${east}`)
})

test('every new trunk keeps the forest\'s clearances', () => {
  const door = onHouse(9, 0, .52)
  for (const t of trees) {
    const sap = t.role === 'sapling'
    assert.ok(!nearNorthWalk(t.n, sap ? .5 : .62) && !nearWalk(t.n, .5), 'off every trail')
    assert.ok(distToCurve(t.n, pathDir, 300) * R > (sap ? .55 : .62), 'off the road')
    assert.ok(units(t.n, giant) >= 2.18 && HOUSES.every(h => units(h, t.n) >= 1.05), 'clear of the giant and the houses')
    assert.ok(units(t.n, door) > .6, 'the children\'s door stays open')
    assert.ok(outsideGrove(t.n) && !nearTrail(t.n, .4) && !waterAt(t.n), 'off the lookout, the Keeper steps and the water')
    assert.ok(northLogBlocks.every(b => units(t.n, b.n) > b.r * R + .3), 'off the fallen logs')
    assert.ok([...grove, ...dense].every(o => units(o.n, t.n) >= (sap ? .61 : .74)), 'spaced from the approved trees')
  }
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) assert.ok(units(big[i].n, big[j].n) >= .87)
})

test('the paths miss every approved trunk, meet the road and keep the shrine sightline', () => {
  assert.equal(northWalks.length, 3, 'the shrine lane, the west loop and the east loop')
  const approved = [...grove, ...dense]
  for (const c of northWalks) {
    const pts = c.getSpacedPoints(300).map(p => p.normalize())
    for (const t of approved) {
      const rim = Math.min(...pts.map(p => units(p, t.n))) - .16 * t.s
      assert.ok(rim > .1, `trunk at ${uvOf(t.n).map(x => x.toFixed(2))} is ${rim.toFixed(2)} from a path`)
    }
    assert.ok(distToCurve(pts.at(-1), pathDir, 1440) * R < .05 || northWalks.indexOf(c) === 0 && distToCurve(pts[0], pathDir, 1440) * R < .05, 'each path joins the road')
  }
  // the lane passes between the two old trunks at the forest's north edge (the gate)
  const gate = [[-2.23, 4.24], [-1.33, 4.31]].map(([u, v]) => at(u, v))
  const lane = northWalks[0].getSpacedPoints(400).map(p => p.normalize())
  const mid = gate[0].clone().add(gate[1]).normalize()
  assert.ok(Math.min(...lane.map(p => units(p, mid))) < .12, 'the lane runs through the gate')
})

test('the approved forest floor is unchanged: the north wood only appends to each batch', () => {
  const pockets = floorPockets(grove, [])
  const pairs = [
    [forestWood(grove, pockets), forestWood(grove, pockets, north)],
    [forestLitter(grove), forestLitter(grove, north)],
    [groundPaint(grove, false, pockets), groundPaint(grove, false, pockets, north)],
    [groundPaint(grove, true), groundPaint(grove, true, [], north)],
  ]
  for (const [before, after] of pairs) {
    const a = positions(before), b = positions(after)
    assert.ok(b.length > a.length, 'the north wood adds to the batch')
    assert.deepEqual(b.slice(0, a.length), a, 'today\'s geometry comes first, untouched')
  }
})

test('the new fillers, plants and stones stay in the north wood and off its paths', () => {
  const oldBig = [...grove, ...dense.filter(t => t.role === 'edge')], oldFill = canopyFillers(oldBig)
  assert.deepEqual(canopyFillers(oldBig).map(f => f.n.toArray()), oldFill.map(f => f.n.toArray()))
  const fill = northFillers(oldBig, big, oldFill)
  assert.ok(fill.length >= 10, `${fill.length} fillers`)
  assert.ok(fill.every(f => oldFill.every(o => units(f.n, o.n) >= 1.05) && units(f.n, giant) >= 2.3))
  const plants = [...northUnderstory([...trees, ...grove, ...dense], ctx), ...northFronds(trees, north.pockets, ctx, false)]
  assert.ok(plants.length > 400, `${plants.length} plants`)
  assert.ok(plants.every(p => inNorthGround(p.n) && !nearNorthWalk(p.n, .25) && !nearWalk(p.n, .25)))
  assert.ok(north.pockets.length >= 12 && north.pockets.every(p => inNorthGround(p.n) && !nearNorthWalk(p.n, .5)))
})

test('the logs, mushrooms and fireflies sit in the new wood beside its paths', () => {
  assert.equal(northTimber.length, 2)
  for (const { a, b } of northTimber) for (const n of [a, b]) {
    assert.ok(northEdge(n) < 1 && outsideGrove(n) && !nearNorthWalk(n, .35), 'a log beside the path, not on it')
  }
  assert.ok(northCaps.every(n => caps.includes(n)), 'the new colonies join the glowing caps')
  assert.ok(northFireflies.every(n => northEdge(n) < 1))
})

// node --test tests/unit: the letterboxes, washing lines and path lanterns (world/lane.js)
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, ZONES, zv, pathDir, distToCurve, waterAt, onBridge, around } from '../../src/world.js'
import { HOUSES } from '../../src/world/village.js'
import { inSquare } from '../../src/world/square.js'
import { depth } from '../../src/world/blockers.js'
import { LAMP_SPOTS, LANE_BLOCKERS, LETTERBOX_SPOTS, WASHING_SPOTS } from '../../src/world/lane.js'
import { LETTERBOXES } from '../../src/props/items/lane.js'
import { CATALOG } from '../../src/props/kit.js'
import { yardColliders, YARD, GARDEN_BEDS } from '../../src/home/yard.js'

const gap = (a, b) => a.angleTo(b) * R
const dry = n => [n, ...[0, 1, 2, 3].map(k => around(n, .12 / R, k * Math.PI / 2))].every(p => !waterAt(p) && !onBridge(p))

test('every house has its own letterbox, in a coat from the catalog', () => {
  assert.equal(LETTERBOX_SPOTS.length, HOUSES.length + 3) // and the harbour, mill and honey cottages
  for (const { id, n } of LETTERBOX_SPOTS) { assert.ok(LETTERBOXES[id] && CATALOG['letterbox-' + id], id); assert.ok(dry(n), id + ' in water') }
  HOUSES.forEach((h, i) => assert.ok(gap(h, LETTERBOX_SPOTS[i].n) < (i ? 1.1 : 2.3), `letterbox ${i} by its house`))
  for (const id of Object.keys(LETTERBOXES)) assert.ok(LETTERBOX_SPOTS.some(s => s.id === id), id + ' is used')
})

test('path lanterns: evenly spaced, on alternate sides, out of the forest and the meadow', () => {
  const sides = LAMP_SPOTS.map(({ n }) => {
    let t = 0, best = 9
    for (let i = 0; i < 3000; i++) { const u = i / 3000 * Math.PI * 2, d = n.angleTo(pathDir(u)); if (d < best) { best = d; t = u } }
    const p = pathDir(t), ahead = pathDir(t + .002).sub(p)
    return Math.sign(p.clone().cross(ahead).dot(n))
  })
  LAMP_SPOTS.forEach(({ n }, i) => {
    const off = distToCurve(n, pathDir, 1200) * R
    assert.ok(off > .3 && off < .5, `lantern ${i} is ${off.toFixed(2)} from the path`)
    assert.ok(dry(n) && !inSquare(n), `lantern ${i} on clear ground`)
    for (const z of ['forest', 'meadow']) assert.ok(n.angleTo(zv(ZONES[z])) > ZONES[z].r + .1, `lantern ${i} in the ${z}`)
    if (i) { const d = gap(n, LAMP_SPOTS[i - 1].n); assert.ok(d > 2.6 && d < 3.6, `lantern ${i} is ${d.toFixed(2)} from the last`); assert.equal(sides[i], -sides[i - 1], `lantern ${i} changes side`) }
  })
})

test('every piece is solid and clear of the others', () => {
  const at = n => LANE_BLOCKERS.filter(b => depth(b, n) > 0)
  for (const { n } of [...LETTERBOX_SPOTS, ...LAMP_SPOTS, ...WASHING_SPOTS]) assert.equal(new Set(at(n).map(b => b.what)).size, 1)
  for (const b of LANE_BLOCKERS) assert.ok(distToCurve(b.n, pathDir, 1200) * R - b.r * R > .2, b.what + ' on the walk line')
})

test('her workbench: solid, with room to stand at it clear of the beds, scarecrow and fence', () => {
  const [x, z] = YARD.benchStand, bench = yardColliders(false).filter(([a, b]) => Math.hypot(a - YARD.bench[0], b - YARD.bench[1]) < .3)
  assert.equal(bench.length, 3)
  for (const [a, b, r] of yardColliders()) assert.ok(Math.hypot(a - x, b - z) > r + .05, 'standing spot blocked')
  for (const [a, b] of GARDEN_BEDS) for (const [c, d, r] of bench) assert.ok(Math.hypot(a - c, b - d) > r + .14, 'bench on a bed')
  assert.ok(Math.hypot(YARD.bench[0] - x, YARD.bench[1] - z) < .5, 'within reach of the prompt')
})

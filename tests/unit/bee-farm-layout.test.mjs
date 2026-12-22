// The bee farm's layout (src/beefarm/layout.js): what is solid, what stays walkable, and what else on the planet it may touch.
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, pathDir, distToCurve } from '../../src/world.js'
import { BLOCKERS as SOLID, addBlockers, bodyRadius, insideBlocker, legBlocked, navRoute } from '../../src/world/blockers.js'
import { HOUSES } from '../../src/world/village.js'
import { RIDGE_TREE } from '../../src/world/meadowLayout.js'
import { FARM_BLOCKERS, FARM_C, TREES, HIVES, BENCH, TABLE, NESTS, pt, xy, trailAt, moveGrove, inFarm, plantClear, room } from '../../src/beefarm/layout.js'

addBlockers('beeFarm', FARM_BLOCKERS) // as App.jsx does
const gap = (n) => Math.min(...SOLID.map(b => { let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (insideBlocker(n, { list: [b], grow: m })) hi = m; else lo = m } return lo }))
test('pt and xy are inverse', () => { for (const [x, y] of [[0, 0], [2, -1], [-3.2, 1.1], [4, -2.4]]) { const q = xy(pt(x, y)); assert.ok(Math.hypot(q[0] - x, q[1] - y) < 1e-6) } })
test('every solid thing stands on the plot', () => { for (const b of SOLID) assert.ok(b.n.angleTo(FARM_C) * R < 4.6, b.what) })
test('the trail and the arch are clear from her gate to the meadow', () => { for (let u = 0; u <= 1; u += .005) { const p = trailAt(u); assert.ok(gap(pt(p.x, p.y)) >= bodyRadius.player + .05, `trail at ${u.toFixed(3)}: ${gap(pt(p.x, p.y)).toFixed(2)}`) } })
test('the main path keeps its width', () => { for (const b of SOLID) assert.ok(distToCurve(b.n, pathDir, 1200) * R > (b.hw ? Math.hypot(b.hw, b.hd) : b.r * R) + .2, b.what) })
test('each hive front, the bench and the table can be reached from the trail', () => {
  const from = pt(.98, -.34), spots = { ...Object.fromEntries(HIVES.map((h, i) => ['hive' + i, pt(h.x + .34, h.y + .34 * h.turn)])), bench: pt(BENCH.x - .27, BENCH.y), table: pt(TABLE.x - .07, TABLE.y - .3) }
  for (const [k, to] of Object.entries(spots)) { assert.equal(insideBlocker(to, { list: SOLID, grow: bodyRadius.player }), null, k + ' stands in something')
    let a = from; for (const b of navRoute(from, to, { list: SOLID })) { assert.equal(legBlocked(a, b, { list: SOLID }), null, k + ' walk'); a = b } }
})
test('the lone meadow tree stands alone', () => { for (const t of [...TREES, ...NESTS]) assert.ok(pt(t.x, t.y).angleTo(RIDGE_TREE.n) * R > 2.3) })
test('nothing stands within decorating distance of her home', () => { for (const b of SOLID) assert.ok(b.n.angleTo(HOUSES[0]) * R > 2.3, b.what) })
test('six trees step back and the rest stay', () => {
  const crowd = [[-2.56, 2], [-2.1, 1.62], [-2.04, 2.25], [-2.38, 2.56], [-1.5, 1.77], [-1.5, 2.24]], rest = [[2.07, .93], [4.17, 1.07], [.94, 3.86], [-.77, 4.79]]
  const trees = [...crowd, ...rest].map(([x, y]) => ({ n: pt(x, y) })), from = moveGrove(trees)
  assert.equal(from.length, 6)
  from.forEach((n, i) => assert.ok(n.distanceTo(pt(...crowd[i])) < 1e-9))
  rest.forEach((p, i) => assert.ok(trees[6 + i].n.distanceTo(pt(...p)) < 1e-9))
  for (const t of trees.slice(0, 6)) { assert.ok(t.n.angleTo(RIDGE_TREE.n) * R > 3); assert.equal(insideBlocker(t.n, { list: SOLID, grow: .15 }), null) }
})
test('scatter filters only act on the farm', () => {
  assert.ok(inFarm(pt(.6, -1.1))); assert.ok(!inFarm(pt(-3.2, 1.1))); assert.ok(!inFarm(HOUSES[0])); assert.ok(!inFarm(FARM_C.clone().negate()))
  assert.ok(!plantClear(pt(...Object.values(trailAt(.4)).slice(0, 2)))); assert.ok(plantClear(HOUSES[0])); assert.ok(room(1.6, -.95) > 0)
})
test('the planting list is scratch: a trim drops it and the seed grows the same flowers again', async () => {
  const { memory } = await import('../../src/memory/index.js'), { farmFlowers } = await import('../../src/beefarm/planting.js')
  const key = () => farmFlowers().map(f => [f.family, f.s, f.flowerScale, ...f.pos.toArray(), ...f.q.toArray()].join()).join('|')
  const before = key(), first = farmFlowers()[0]; assert.ok(memory.trim('scratch', 0) > 0); assert.equal(memory.trim('scratch', 0), 0)
  assert.equal(key(), before); assert.notEqual(farmFlowers()[0], first)
})

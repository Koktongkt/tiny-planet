// The sandy coast (docs/sandy-coast.md): where the sand lies, the dunes she walks over, and what stands and grows on them.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, dir, distToCurve, height, pathDir, waterAt } from '../../src/world.js'
import { addBlockers, bodyRadius, insideBlocker, reach } from '../../src/world/blockers.js'
import { railOff } from '../../src/world/railway.js'
import { shoreDist } from '../../src/world/shore.js'
import { DUNES, KX, duneLift, inland } from '../../src/world/dunes.js'
import { PLACES, beach, sandAt, sandWidth, sandy } from '../../src/world/sandyCoast.js'
import { beached, beachThings, coastFinds, driftwood, dunePines, postLines } from '../../src/world/coastFinds.js'
import { coastRocks } from '../../src/world/coastRocks.js'
import { coastPockets } from '../../src/world/coastLife.js'
import { duneFlora } from '../../src/world/duneFlora.js'
import { deckLevel } from '../../src/world/harbourPlan.js'
import { outdoorGround } from '../../src/audio/ground.js'
import { treeGeo } from '../../src/art/trees/kit.js'
import { plantGeo } from '../../src/art/vegetation/kit.js'
import '../../src/art/trees/dunePine.js'
import '../../src/props/items/dunes.js'
addBlockers('coast', [...coastFinds])
const at = (lon, y) => dir(-.804 + y / R, lon), LONS = Array.from({ length: 628 }, (_, i) => -Math.PI + i / 100)

test('one unbroken edge of sand round the open coast, and none in the harbour', () => {
  for (const lon of LONS) {
    if (sandy(lon) === 1) { const w = sandWidth(lon); assert.ok(w > .15 && w < 2, `${lon}: ${w}`); assert.ok(sandAt(at(lon, .06)) > .5, `a gap at ${lon}`) }
    if (lon > .95 && lon < 2.42) assert.equal(sandAt(at(lon, .1)), 0)
  }
})
test('it widens at three places only, far apart, and stays thin on two thirds of the coast', () => {
  const open = LONS.filter(l => sandy(l) === 1), wide = open.filter(l => sandWidth(l) > .7)
  assert.ok(wide.length < open.length * .34, `${wide.length} of ${open.length}`)
  assert.equal(wide.filter((l, i) => !i || l - wide[i - 1] > .02).length, 3); assert.ok(wide.every(l => beach(l) > 0))
  const ends = Object.values(PLACES).map(([lon, half]) => [lon - half / KX, lon + half / KX]).sort((a, b) => a[0] - b[0])
  for (let i = 1; i < 3; i++) assert.ok((ends[i][0] - ends[i - 1][1]) * KX > 8, 'a long quiet stretch between two places')
})
test('the dunes are hills she can walk over, on the sand, and change nothing elsewhere', () => {
  for (const [lon, mid, , , high] of DUNES) {
    const rise = height(at(lon, mid)) - height(at(lon, .3)); assert.ok(rise > .09 && rise < .5, `${lon}: ${rise}`); assert.ok(Math.abs(duneLift(-.804 + mid / R, lon) - high) < .001); assert.ok(sandAt(at(lon, mid)) > .95)
    for (let y = .2; y < 2; y += .02) assert.ok(Math.abs(height(at(lon, y + .02)) - height(at(lon, y))) < .025, 'too steep to walk')
  }
  for (const lon of LONS) { assert.equal(duneLift(-.804, lon), 0); assert.equal(duneLift(-.64, lon), 0) }
  assert.equal(inland(-.804), 0)
})
test('what stands on the sand is dry, clear of the rails, the rocks and each other', () => {
  const list = [...dunePines, ...beachThings.filter(t => t.id !== 'beachShell'), beached, ...driftwood]
  for (const t of list) { assert.ok(shoreDist(t.n) > .1 && !waterAt(t.n), `${t.id} in the water`); assert.ok(Math.abs(railOff(t.n)) * R > .6, `${t.id} by the rails`); assert.ok(distToCurve(t.n, pathDir, 720) * R > .6) }
  const solid = coastFinds.filter(b => b.what !== 'mooringPost')
  for (const a of solid) { for (const b of solid) if (a !== b) assert.ok(a.n.angleTo(b.n) * R > (reach(a) + reach(b)) * .8, `${a.what} and ${b.what}`); for (const r of coastRocks) assert.ok(a.n.angleTo(r.n) > r.r + (a.r ?? 0)) }
  assert.equal(coastFinds.length, postLines.flat().length + 1 + driftwood.length + dunePines.length + beachThings.filter(t => t.id !== 'beachShell').length)
})
test('she can walk from the lawn to the water at each place', () => {
  for (const [lon] of Object.values(PLACES)) {
    const free = (x, y) => !insideBlocker(at(lon + x / KX, y), { who: 'player', grow: bodyRadius.player }), key = (x, y) => `${Math.round(x * 10)},${Math.round(y * 10)}`
    const queue = [-1.5, -.5, 0, .5, 1.5].filter(x => free(x, 1.9)).map(x => [x, 1.9]), seen = new Set(queue.map(p => key(...p)))
    while (queue.length) { const [x, y] = queue.pop(); for (const [a, b] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1]]) { const X = x + a, Y = y + b, k = key(X, Y); if (Math.abs(X) < 2 && Y > .1 && Y < 2 && !seen.has(k) && free(X, Y)) { seen.add(k); queue.push([X, Y]) } } }
    assert.ok([-1, 0, 1].some(x => seen.has(key(x, .2))), `${lon}`)
  }
})
test('plants grow on the dunes and along the edge, never in the harbour or inside something solid', () => {
  const { marram, holly, thrift } = duneFlora(); assert.equal(duneFlora().marram, marram)
  assert.ok(marram.length > 60 && marram.length < 130 && holly.length >= 5 && thrift.length >= 8, `${marram.length} ${holly.length} ${thrift.length}`)
  for (const { n } of [...marram, ...holly, ...thrift]) { assert.ok(shoreDist(n) > .1 && !insideBlocker(n)); assert.equal(deckLevel(n, -.36), null) }
  for (const { n } of coastPockets().plants) assert.ok(sandAt(n) < .95, 'the coast\'s green pockets stand on the lawn side')
})
test('her steps sound like sand on it', () => {
  assert.equal(outdoorGround(at(-1.62, .9)), 'sand'); assert.equal(outdoorGround(at(-1.423, 1.05)), 'sand'); assert.equal(outdoorGround(at(-2.6, .9)), 'grass')
})
test('light pieces: each gets cheaper with distance', () => {
  const count = g => (g.index?.count ?? g.attributes.position.count) / 3
  const pine = [[0], [1], [2], [2, { orbit: true }]].map(a => count(treeGeo('treeDunePine', ...a).body)); assert.ok(pine[0] <= 3300 && pine[1] <= 1600 && pine[2] <= 300 && pine[3] <= 150, pine.join())
  for (const [id, caps] of [['marram', [500, 280, 70]], ['seaHolly', [1600, 1050, 200]]]) caps.forEach((cap, tier) => assert.ok(count(plantGeo(id, tier, id === 'marram' ? { ears: true } : {}).body) <= cap, `${id} ${tier}`))
  assert.ok(treeGeo('treeDunePine', 0).outline && treeGeo('treeDunePine', 1).outline)
})

// node --test tests/unit — what grows and washes up along the sea coast: clear of everything solid, on the ground, and light
import './_dom-stub.mjs'
import test from 'node:test'; import assert from 'node:assert/strict'
import { R, SEA_W, height } from '../../src/world.js'
import { shoreDist } from '../../src/world/shore.js'
import { turfBank } from '../../src/world/groundGeo.js'
import { deckLevel } from '../../src/world/harbourPlan.js'
import { coastRocks, footRocks } from '../../src/world/coastRocks.js'
import { coastFinds, postLines, beached, driftwood } from '../../src/world/coastFinds.js'
import { coastPockets, coastStretches } from '../../src/world/coastLife.js'
import { composeStatic } from '../../src/props/kit.js'

const { plants, cushions, trails } = coastPockets(), laid = [beached, ...driftwood]
const gap = (a, b) => a.angleTo(b) * R

test('plants grow on the sea bank, off the harbour, the river and the boat', () => {
  assert.ok(plants.length > 200 && cushions.length > 20 && trails.length > 30, `${plants.length} ${cushions.length} ${trails.length}`)
  for (const { n } of [...plants, ...cushions, ...trails]) {
    const d = shoreDist(n)
    assert.ok(d > 0 && d < .6 && height(n) > SEA_W, `${d.toFixed(2)} from the shore`)
    assert.equal(deckLevel(n, -.36), null); assert.ok(!turfBank(n), 'on a river bank')
    for (const b of laid) assert.ok(gap(b.n, n) > Math.hypot(b.hw, b.hd), `in the ${b.hw > .2 && b.hd > .3 ? 'boat' : 'driftwood'}`)
  }
})
test('clean grass between the pockets', () => {
  const lon = [...plants, ...cushions, ...trails].map(({ n }) => Math.atan2(n.x, n.z)).sort((a, b) => a - b)
  const gaps = lon.slice(1).filter((l, i) => (l - lon[i]) * R * .7 > .4).length
  assert.ok(gaps >= 8, `${gaps} clear gaps`)
})
test('posts stand in the water; the boat and driftwood lie on land; none overlap', () => {
  for (const { n } of postLines.flat()) { const d = shoreDist(n); assert.ok(d < -.1 && d > -.4 && height(n) < SEA_W); for (const r of coastRocks) assert.ok(gap(r.n, n) > r.s + .1, 'post in a rock') }
  for (const { n } of laid) assert.ok(shoreDist(n) > .1 && height(n) > SEA_W)
  for (const r of footRocks) assert.ok(height(r.n) < SEA_W)
  assert.equal(coastFinds.length, postLines.flat().length + laid.length)
})
test('light: under 65,000 triangles all the way round, eight stretches', () => {
  const list = coastStretches(); assert.ok(list.length <= 8)
  let tris = 0
  for (const { draw } of list) { const m = composeStatic(draw); assert.ok(m.children.length <= 2); const g = m.children[0].geometry; tris += (g.index?.count ?? g.attributes.position.count) / 3 }
  assert.ok(tris < 65000, `${tris} triangles`)
})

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
import { boat, oar, driftLog } from '../../src/world/beachProps.js'
import { Builder, composeStatic } from '../../src/props/kit.js'

const { plants, cushions, trails } = coastPockets(), laid = [beached, ...driftwood]
const gap = (a, b) => a.angleTo(b) * R

// the greenery only spills over the edge where no sand lies in front of it (sandyCoast.js)
test('plants grow on the sea bank, off the harbour, the river and the boat', () => {
  assert.ok(plants.length > 200 && cushions.length > 20 && trails.length > 5 && trails.length < 20, `${plants.length} ${cushions.length} ${trails.length}`)
  for (const { n } of [...plants, ...cushions, ...trails]) {
    const d = shoreDist(n)
    assert.ok(d > 0 && d < 1.2 && height(n) > SEA_W, `${d.toFixed(2)} from the shore`)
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
  assert.equal(coastFinds.filter(b => ['mooringPost', 'beachedBoat', 'driftwood'].includes(b.what)).length, postLines.flat().length + laid.length)
})
test('light: under 70,000 triangles all the way round, eight stretches', () => {
  const list = coastStretches(); assert.ok(list.length <= 8)
  let tris = 0
  for (const { draw } of list) { const m = composeStatic(draw); assert.ok(m.children.length <= 2); const g = m.children[0].geometry; tris += (g.index?.count ?? g.attributes.position.count) / 3 }
  assert.ok(tris < 70000, `${tris} triangles`)
})
test('each stretch is drawn around its own centre, so its ink outline shows up close', () => {
  for (const { at, draw } of coastStretches()) {
    assert.ok(Math.abs(at.length() - R) < 1e-6)
    const g = composeStatic(draw).children[0].geometry; g.computeBoundingSphere()
    assert.ok(g.boundingSphere.center.length() < 2.5, `drawn ${g.boundingSphere.center.length().toFixed(1)} from its origin`)
  }
})
test('the boat and driftwood are closed and face outwards', () => {
  for (const draw of [boat, oar, driftLog]) { const k = new Builder({}); draw(k)
    for (const { geo } of k.parts) { const a = geo.attributes.position.array; let v = 0
      for (let i = 0; i < a.length; i += 9) v += a[i] * (a[i + 4] * a[i + 8] - a[i + 5] * a[i + 7]) - a[i + 1] * (a[i + 3] * a[i + 8] - a[i + 5] * a[i + 6]) + a[i + 2] * (a[i + 3] * a[i + 7] - a[i + 4] * a[i + 6])
      assert.ok(v > 0, `${draw.name}: a part is inside out`) } }
})

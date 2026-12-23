import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACES, STATIONS } from '../../src/minimap/places.js'
import { ICONS, drawIcon } from '../../src/minimap/icons.js'
import { waterAt } from '../../src/world.js'
import { SQUARE_C } from '../../src/world/square.js'
import { FARM_C } from '../../src/beefarm/layout.js'
import { MILL, inField } from '../../src/world/meadowLayout.js'
import { halts } from '../../src/world/railReview.js'
const place = id => PLACES.find(p => p.id === id)

test('the map marks the real village, mill and bee farm, not a remembered spot', () => {
  for (const [id, n] of [['village', SQUARE_C], ['meadow', MILL], ['beefarm', FARM_C]]) assert.ok(place(id).n.angleTo(n) < 1e-6, id)
  assert.ok(inField(place('meadow').n))
})
test('every place is on the map once, on dry land unless it is water, with an icon the map can draw', () => {
  for (const id of ['village', 'beefarm', 'meadow', 'forest', 'terraces', 'museum', 'lake', 'harbour', 'lighthouse', 'peak', 'sea']) assert.equal(PLACES.filter(p => p.id === id).length, 1, id)
  for (const p of PLACES) {
    assert.ok(Math.abs(p.n.length() - 1) < 1e-9, p.id)
    if (p.water) assert.ok(waterAt(p.n, 0), p.id); else assert.ok(ICONS.includes(p.icon), p.id)
    if (['village', 'beefarm', 'meadow', 'forest', 'terraces', 'museum', 'lighthouse', 'peak'].includes(p.id)) assert.ok(!waterAt(p.n, 0), p.id)
  }
  assert.deepEqual(STATIONS.map(s => s.name), halts.map(h => h.name))
  const g = new Proxy({}, { get: (t, k) => t[k] ?? (() => {}), set: (t, k, v) => { t[k] = v; return true } })
  for (const id of ICONS) assert.doesNotThrow(() => drawIcon(g, id, 0, 0, 16))
})

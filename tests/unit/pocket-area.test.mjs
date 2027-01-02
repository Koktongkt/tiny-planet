import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/save/schema.js'
import { areaCentre, paintArea } from '../../src/minimap/pocketArea.js'
import { fieldGuide } from '../../src/ui/bag/inventory.js'
import { trackedPlan } from '../../src/ui/bag/tracking.js'
import { focusFor, nextHint, stepText } from '../../src/ui/bag/focus.js'
import { clue } from '../../src/ui/bag/guidance.js'
import { region } from '../../src/world/regions.js'
import { DIG_SITE_POS } from '../../src/world.js'

test('every clue maps to a world area without exposing a collectible location', () => {
  const s = fresh(), home = areaCentre('village')
  for (const id of fieldGuide) {
    const hint = clue(s, id)
    const n = areaCentre(hint.area, home)
    assert.ok(n && Math.abs(n.length() - 1) < .001, id)
    assert.ok(!hint.n && !hint.pos, id)
  }
})

test('Focus uses broad cliffs and live harbour banks, even when a bed moved across the bay', () => {
  const s = fresh()
  s.satchel.guidance = 'focus'
  const next = (id, spots) => focusFor(s, trackedPlan(s, 'item:' + id), { spots })
  for (const id of ['moon_crystal', 'mineral', 'stone', 'crystal']) {
    const { area } = next(id)
    assert.equal(area, 'cliff')
    assert.ok(areaCentre(area).dot(region('cliff')) > .9999)
    assert.ok(areaCentre(area).angleTo(areaCentre('peak')) > .18)
  }
  const bed = { id: 'plus-pearl-8', item: 'pearl', zone: 'harbour' }
  for (const area of ['lighthouse', 'harbour']) {
    const n = areaCentre(area)
    assert.deepEqual(next('pearl', [{ ...bed, n }]), { area, item: 'pearl' })
  }
  const sand = { item: 'clam', zone: 'coast' }
  const spots = [{ ...sand, id: 'plus-clam-1' }, { ...sand, id: 'plus-clam-7' }]
  assert.equal(next('clam', spots).area, 'coast')
  s.taken['plus-clam-1'] = s.day
  assert.equal(next('clam', spots).area, 'coastForest')
  s.dig.taken[0] = s.dig.taken[2] = s.dig.taken[3] = s.day
  const { area } = next('relic_lens')
  assert.equal(area, 'bridge')
  assert.ok(areaCentre(area).angleTo(DIG_SITE_POS(4)) < .18)
  assert.equal(clue(s, 'seedpack').area, next('seedpack').area)
  assert.match(clue(s, 'seedpack').action, /bench.*neighbour/)
})

test('only Focus adds a region, and it follows the next useful step', () => {
  const s = fresh(), pie = () => trackedPlan(s, 'apple_pie')
  s.inv = { apple: 2, honey: 1, flour: 1, wheat: 1 }
  assert.equal(focusFor(s, pie()), null)
  s.satchel.guidance = 'natural'
  assert.equal(focusFor(s, pie()), null)
  assert.doesNotMatch(stepText(pie().step, nextHint(s, pie())).place, /apple/i)
  s.satchel.guidance = 'focus'
  assert.deepEqual(focusFor(s, pie()), { area: 'orchard', item: 'apple' })
  s.inv.apple++
  assert.deepEqual(focusFor(s, pie()), { area: 'meadow', item: 'wheat' })
  s.inv.wheat++
  assert.deepEqual(focusFor(s, pie()), { area: 'meadow', item: null })
  s.personal.drawer.flour = 1
  assert.equal(focusFor(s, pie()).area, 'garden')
  s.inv.flour++
  assert.equal(focusFor(s, pie()).area, 'garden')
  assert.deepEqual(focusFor(s, trackedPlan(s, 'item:apple')), { area: 'orchard', item: 'apple' })
  s.satchel.hideTracked = true
  assert.equal(focusFor(s, pie()), null)
})

test('focus wash is confined to the globe, including locations behind the horizon', () => {
  const arcs = []
  const noop = () => {}
  const ctx = { save: noop, restore: noop, beginPath: noop, translate: noop, stroke: noop, fill: noop, arc: (...a) => arcs.push(a) }
  paintArea(ctx, 48, [.4, .4, .82])
  paintArea(ctx, 48, [.9, .05, -.4])
  assert.equal(arcs.length, 2)
  assert.equal(arcs[0][4], Math.PI * 2)
  assert.ok(arcs[1][4] - arcs[1][3] < .5)
  for (const [x,y,r] of arcs) assert.ok(Math.hypot(x,y) + r <= 48)
})

test('Focus keeps the region without pointing at an unavailable fish or a future bonus', () => {
  const s = fresh()
  s.satchel.guidance = 'focus'
  s.tools.rod = false
  const fish = trackedPlan(s, 'item:minnow')
  assert.equal(focusFor(s, fish).item, null)
  s.tools.rod = true
  assert.equal(focusFor(s, fish, { phase: 0 }).item, 'fish')
  const bonus = trackedPlan(s, 'item:gold_apple')
  assert.deepEqual(focusFor(s, bonus, {}, { area: 'orchard', returnDay: s.day + 1 }), { area: 'orchard', item: null })
})

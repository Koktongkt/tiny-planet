import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/save/schema.js'
import { clue, cookingFish, sourceId } from '../../src/ui/bag/guidance.js'
import { fieldGuide, section } from '../../src/ui/bag/inventory.js'
import { tableFish } from '../../src/game/fishStock.js'
import { harvestBonuses } from '../../src/collections/fieldConditions.js'
import { BEACH_PICKS } from '../../src/world/coastFinds.js'
import { pick as beachPick } from '../../src/world/beachWork.js'
import { BIRCHES } from '../../src/world/birchGrove.js'
import { chopBirch } from '../../src/world/birchWork.js'
import { BALES, BIG_TREES } from '../../src/world/orchardLayout.js'
import { pullHay, shakeApple, TRIES } from '../../src/world/orchardWork.js'
import { CLOUDBERRIES, SPRIGS, WHITES } from '../../src/world/heatherFlora.js'
import { pick as heathPick } from '../../src/world/heatherWork.js'
import { BONNETS, SHELVES } from '../../src/world/gladeFlora.js'
import { pick as gladePick } from '../../src/world/gladeWork.js'
import { takeHoney } from '../../src/beefarm/work.js'

test('all Guide entries have clues before discovery without changing the world', () => {
  const s = fresh(), before = structuredClone(s)
  assert.equal(fieldGuide.length, 144)
  for (const id of fieldGuide) {
    const h = clue(s, id)
    assert.ok(h.hidden && h.place && h.action && h.area, id)
    assert.equal(typeof h.when, 'string')
    assert.equal(typeof h.availability, 'string')
  }
  assert.equal(clue(s, 'apple_pie'), null)
  assert.deepEqual(s, before)
  s.satchel.guidance = 'natural'
  const broad = clue(s, 'moon_crystal')
  assert.equal(broad.action + broad.when + broad.availability, '')
  assert.doesNotMatch(broad.place, /peak|moon|crystal/i)
  s.satchel.guidance = 'focus'
  assert.equal(clue(s, 'moon_crystal').area, 'cliff')
  assert.equal(sourceId('soft_fleece'), 'wool')
  assert.equal(sourceId('gold_apple'), 'apple')
  assert.equal(sourceId('wax'), 'honey')
  assert.equal(sourceId('medicinal_bloom'), 'remedy')
  assert.equal(sourceId('relic_mask'), 'dig')
  assert.equal(sourceId('shard'), 'shard')
})

test('Shoreline collects both harbour banks and the dune beaches, keeping relics separate', () => {
  for (const id of ['shell', 'spiral_shell', 'rare_shell', 'clam', 'driftwood', 'seaweed', 'glass', 'rare_glass',
    'salt', 'pearl', 'sea_holly', 'beach_grass', 'sand_dollar']) assert.equal(section(id), 'Shoreline', id)
  for (const id of ['message', 'keepsake']) assert.equal(section(id), 'Relics', id)
})

test('the next coastal clue follows the remaining bank or beach when beds are picked', () => {
  const s = fresh()
  assert.equal(clue(s, 'pearl').area, 'lighthouse')
  assert.equal(clue(s, 'rare_shell').area, 'harbour')
  const areas = [['plus-clam-2', 'lighthouse'], ['plus-clam-3', 'harbour'], ['plus-clam-1', 'coast'], ['plus-clam-7', 'coastForest']]
  for (const [slot, area] of areas) {
    assert.equal(clue(s, 'clam').area, area)
    s.taken[slot] = s.day
  }
  s.taken['plus-glass-5'] = s.day
  assert.equal(clue(s, 'glass').area, 'coastVillage')
  assert.equal(clue(s, 'relic_lens').area, 'peak')
  s.dig.taken[0] = s.dig.taken[2] = s.day
  assert.equal(clue(s, 'relic_lens').area, 'lighthouse')
})

test('return hints apply only to known finds and use the real remaining regrowth', () => {
  const s = fresh()
  const moon = () => clue(s, 'moon_crystal', { night: 1 })
  s.taken['plus-moon_crystal-2'] = 0
  assert.equal(moon().returnDay, null)
  s.seen.moon_crystal = true
  assert.ok(moon().depleted)
  assert.equal(moon().returnDay, 5)
  assert.match(moon().availability, /day 6/)
  s.day = 5
  assert.equal(moon().availability, '')
  assert.match(clue(s, 'moon_crystal', { night: 0 }).availability, /dark/)
  s.seen.rice = true
  for (let i = 1; i < 6; i++) s.taken['rice-terraces-' + i] = 5
  assert.equal(clue(s, 'rice').depleted, false)
  s.taken['rice-terraces-0'] = 4
  assert.equal(clue(s, 'rice').returnDay, 7)
  const spots = [{ id: 'rice-terraces-1', item: 'rice', zone: 'terraces' }]
  assert.equal(clue(s, 'rice', { spots }).returnDay, 8)
})

test('field windows respect damp ground, rotation, low tide and the separate night gate', () => {
  const s = fresh()
  assert.ok(clue(s, 'blue_lotus', { soaked: false }).availability)
  assert.equal(clue(s, 'blue_lotus', { soaked: true, wet: 0 }).availability, '')
  assert.equal(clue(s, 'pearl', { phase: Math.PI / 2 }).availability, '')
  assert.match(clue(s, 'pearl', { phase: 0 }).availability, /tide/)
  s.seen.pearl = true
  s.taken['plus-pearl-8'] = 0
  assert.equal(clue(s, 'pearl').returnDay, 6)
  assert.equal(clue(s, 'eggshell').availability, '')
  assert.equal(clue(s, 'sunflower').availability, '')
  assert.equal(clue(s, 'snowdrop').returnDay, 21)
  s.day = 7
  assert.equal(clue(s, 'eggshell').returnDay, 28)
  assert.equal(clue(s, 'sunflower').availability, '')
  assert.ok(clue(s, 'firefly', { night: 0 }).availability)
  assert.equal(clue(s, 'firefly', { night: 1 }).availability, '')
})

test('the fishing table decides weather, habitats and suitable unstarred catches', () => {
  const s = fresh(), late = { phase: Math.PI, kind: 'clear' }
  assert.match(clue(s, 'lake_lord').availability, /rod/)
  s.tools.rod = true
  assert.ok(clue(s, 'lake_lord', late).availability)
  assert.equal(clue(s, 'lake_lord', { ...late, afterRain: true }).availability, '')
  assert.equal(clue(s, 'lake_lord', { ...late, kind: 'rain' }).availability, '')
  assert.equal(clue(s, 'rockfish').area, 'lighthouse')
  assert.match(clue(s, 'tuna').action, /skiff/)
  assert.equal(clue(s, 'fish').area, 'lake')
  s.satchel.favourites = tableFish.slice(1, 6)
  assert.equal(cookingFish(s, { phase: 0 }), 'crucian')
  assert.equal(cookingFish(s, late), 'loach')
  assert.equal(clue(s, 'fish', late).area, clue(s, cookingFish(s, late), late).area)
  s.satchel.favourites = tableFish.filter(id => id !== 'sardine')
  assert.equal(clue(s, 'fish').area, 'harbour')
  s.satchel.favourites.push('sardine')
  assert.equal(clue(s, 'fish').area, null)
  assert.equal(cookingFish(s), undefined)
})

test('daily pickups match actual beaches, glade, heather, apple trees, hay and birch slots', () => {
  const s = fresh()
  function consume(id, slots, pick) {
    s.seen[id] = true
    const take = i => pick(s.taken, id, i, s.day, slots.length)
    for (let i = 0; i < slots.length; i++) {
      if (take(i)) {
        s.taken = structuredClone(s.taken)
        const outstanding = slots.some((_, j) => pick({ ...s.taken }, id, j, s.day, slots.length))
        assert.equal(clue(s, id).depleted, !outstanding, id)
      }
    }
    assert.equal(clue(s, id).returnDay, 1, id)
  }
  for (const [id, rows] of Object.entries(BEACH_PICKS)) consume(id, rows, beachPick)
  consume('bonnet', BONNETS, gladePick)
  consume('shelf_mushroom', SHELVES, gladePick)
  consume('heather', SPRIGS, heathPick)
  consume('white_heather', WHITES, heathPick)
  consume('cloudberry', CLOUDBERRIES, heathPick)
  for (const id of ['apple', 'hay', 'birch_log']) s.seen[id] = true
  for (const tree of BIG_TREES) for (let i = 0; i < TRIES; i++) {
    assert.equal(clue(s, 'apple').depleted, false)
    shakeApple(s.taken, tree.i, 0)
  }
  for (const { i } of BALES) pullHay(s.taken, i, 0)
  for (const { i } of BIRCHES) chopBirch(s.taken, i, 0)
  assert.equal(clue(s, 'apple').returnDay, 1)
  assert.equal(clue(s, 'hay').returnDay, 1)
  assert.equal(clue(s, 'birch_log').returnDay, 2)
})

test('bonus harvests, planted crops and first jars use today’s real state', () => {
  const s = fresh()
  s.seen.honey = s.seen.wax = s.seen.soft_fleece = true
  assert.match(clue(s, 'honey', { rain: .4 }).availability, /rain/)
  assert.equal(clue(s, 'gold_comb').returnDay, 4)
  assert.ok(takeHoney(s.taken, 0, 0))
  harvestBonuses(s, 'apiary')
  assert.equal(clue(s, 'honey').returnDay, 1)
  assert.equal(clue(s, 'wax').returnDay, 1)
  harvestBonuses(s, 'flock')
  assert.equal(clue(s, 'soft_fleece').returnDay, null)
  harvestBonuses(s, 'flock')
  assert.equal(clue(s, 'soft_fleece').returnDay, 3)
  s.garden.plots = [{ cropId: 'skyseed', stage: 'mature', grown: 4 }]
  assert.match(clue(s, 'skyberry').availability, /4 of 5/)
  s.garden.plots[0].stage = 'ripe'
  assert.match(clue(s, 'skyberry').availability, /Ready/)
})

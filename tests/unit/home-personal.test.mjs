import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate, SAVE_VERSION } from '../../src/save/schema.js'
import { transfer, spare, storeAll, noteLimit } from '../../src/home/personal.js'

test('v8 keeps room and inventory and starts in the original outfit', () => {
  const room = { lamps: { desk: false }, quilt: 'messy' }
  const s = migrate({ v: 8, inv: { wood: 2 }, home: room })
  assert.equal(s.v, SAVE_VERSION)
  assert.deepEqual(s.home, room)
  assert.deepEqual(s.personal, { outfit: 'denim', book: null, pages: {}, drawer: {} })
  Object.assign(s.personal, { outfit: 'plum', book: 'wind', pages: { 0: 'The mill' } })
  assert.ok(transfer(s, 'wood', true))
  const next = migrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(next.personal, s.personal)
  assert.equal(next.inv.wood, 1)
  assert.ok(transfer(next, 'wood', false))
  assert.equal(next.inv.wood, 2)
  assert.deepEqual(next.personal.drawer, {})
  assert.equal(transfer(next, 'wood', false), false)
})
test('drawer conserves stacks and excludes tools, progression and late registrations', () => {
  const s = fresh()
  for (const id of ['can', 'skyseed', 'carrot', 'constructor']) {
    s.inv[id] = 1
    assert.equal(transfer(s, id, true), false)
  }
  s.inv.mushroom = 3
  for (let i = 0; i < 8; i++) transfer(s, 'mushroom', true)
  assert.equal(s.personal.drawer.mushroom, 3)
  assert.equal(s.inv.mushroom, undefined)
})
test('invalid personal data cannot inject items or arbitrary colours', () => {
  const s = migrate({ v: 9, personal: { outfit: '__proto__', book: 'constructor',
    drawer: { can: 2, wood: -1, flower: 2.5, moss: '2' }, pages: { 1: 'a'.repeat(999), 2: 4, '-1': 'no' } } })
  assert.deepEqual(s.personal, { outfit: 'denim', book: null, drawer: {}, pages: { 1: 'a'.repeat(noteLimit) } })
})
test('stacks move whole, and Store all leaves favourites, rare finds and tools in the bag', () => {
  const s = fresh()
  s.inv = { wood: 12, mushroom: 3, crystal: 2, flower: 5, skyseed: 1 }
  s.personal.drawer = { wood: 4 }
  assert.ok(transfer(s, 'mushroom', true, 2)); assert.equal(s.inv.mushroom, 1)
  assert.ok(transfer(s, 'mushroom', false, Infinity)); assert.equal(s.inv.mushroom, 3)
  for (const amount of [0, -1, 1.5, NaN]) assert.equal(transfer(s, 'wood', true, amount), false)
  s.satchel.favourites = ['flower']
  const rare = id => id === 'crystal'
  assert.deepEqual(spare(s, rare), ['wood', 'mushroom'])
  assert.equal(storeAll(s, rare), 2)
  assert.deepEqual(s.inv, { crystal: 2, flower: 5, skyseed: 1 })
  assert.deepEqual(s.personal.drawer, { wood: 16, mushroom: 3 })
  assert.equal(storeAll(s, rare), 0)
})
test('field finds in the drawer survive a reload that runs before they are registered', () => {
  const s = fresh()
  s.personal.drawer = { wood: 1, wheat: 3, blue_lotus: 2, can: 1 }
  const next = migrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(next.personal.drawer, { wood: 1, wheat: 3, blue_lotus: 2 })
  assert.equal(transfer(next, 'wheat', false), false) // out of reach until the find is registered
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate } from '../../src/save/schema.js'
import { transfer, noteLimit } from '../../src/home/personal.js'

test('v8 keeps room and inventory and starts in the original outfit', () => {
  const room = { lamps: { desk: false }, quilt: 'messy' }
  const s = migrate({ v: 8, inv: { wood: 2 }, home: room })
  assert.equal(s.v, 10)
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
  for (const id of ['can', 'skyseed', 'bridgekit', 'carrot', 'constructor']) {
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

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fresh } from '../../src/save/schema.js'
import { standing } from '../../src/making/ready.js'
import { book } from '../../src/ui/bag/inventory.js'
import { PROFILES } from '../../src/talk/profiles.js'

test('every plan in the recipe book can say where it stands', () => {
  const s = fresh()
  for (const r of book) {
    const at = standing(s, r.id)
    assert.ok(at, r.id)
    assert.equal(at.dish, ['Meals & snacks', 'Drinks'].includes(r.category), r.id)
    assert.equal(at.here, false, r.id)
  }
  assert.equal(standing(s, 'no-such-plan'), null)
})

test('a dish is ready at the stove, and counts how many the bag allows', () => {
  const s = fresh(), soup = book.find(r => r.name === 'Mushroom soup')
  s.inv = { mushroom: 7, water: 2 }
  for (const id in s.inv) s.seen[id] = true
  assert.equal(standing(s, soup.id, { atStove: true }).here, true)
  assert.equal(standing(s, soup.id, {}).here, false)
  assert.equal(standing(s, soup.id).max, 2)
})

test('a tool she owns is not offered again', () => {
  const s = fresh()
  assert.equal(standing(s, 'rod').owned, false)
  s.tools.rod = true
  assert.equal(standing(s, 'rod').owned, true)
})

test('every neighbour in the phone journal has a portrait', () => {
  const { ids } = JSON.parse(fs.readFileSync(new URL('../../src/ui/pocket/faces.json', import.meta.url)))
  assert.deepEqual(Object.keys(PROFILES).filter(id => !ids.includes(id)), [])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fresh } from '../../src/save/schema.js'
import { standing } from '../../src/making/ready.js'
import { book } from '../../src/ui/bag/inventory.js'
import { PROFILES } from '../../src/talk/profiles.js'
import { FOOD } from '../../src/systems/buffs.js'
import { slot } from '../../src/ui/bag/artIndex.js'
import { biteAt, tidy } from '../../src/ui/pocket/bites.js'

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

test('food is eaten bite by bite until nothing is left', () => {
  const size = 96
  for (const [w, h] of [[40, 40], [43, 18], [16, 43]]) { // round, a wide dish, a tall glass
    const data = new Uint8ClampedArray(size * size * 4)
    for (let p = 0; p < size * size; p++) if (((p % size - 48) / w) ** 2 + (((p / size | 0) - 48) / h) ** 2 < 1) data.set([240, 170, 80, 255], p * 4)
    let whole = 0, before = Infinity, n = 0
    for (; n < 9; n++) {
      const bite = biteAt(data, size, n, whole); whole ||= bite.area
      assert.ok(bite.area < before, `bite ${n} of ${w}x${h} took something`); before = bite.area
      if (bite.last) break
      if (!n) assert.ok(bite.crumbs.length > 2 && bite.crumbs.every(c => c === 'rgb(240,170,80)'))
      for (const [x, y, r] of bite.circles) for (let p = 0; p < size * size; p++) if (Math.hypot(p % size - x, (p / size | 0) - y) < r) data[p * 4 + 3] = 0
      tidy(data, size)
    }
    assert.ok(n >= 3 && n <= 5, `${w}x${h} takes ${n + 1} bites`); assert.ok(before < whole * .5, `${before} of ${whole} left for the last bite`)
  }
})

test('a loose sliver goes, the rest stays', () => {
  const size = 20, data = new Uint8ClampedArray(size * size * 4), put = (x, y) => { data[(y * size + x) * 4 + 3] = 255 }
  for (let x = 2; x < 12; x++) for (let y = 2; y < 12; y++) put(x, y)
  put(17, 17)
  assert.equal(tidy(data, size), true); assert.equal(data[(17 * size + 17) * 4 + 3], 0); assert.equal(data[(5 * size + 5) * 4 + 3], 255)
  assert.equal(tidy(data, size), false)
})

test('everything she can eat has a picture to bite', () => { for (const id of Object.keys(FOOD)) assert.ok(slot(id), id) })

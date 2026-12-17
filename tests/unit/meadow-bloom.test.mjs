import test from 'node:test'
import assert from 'node:assert/strict'
import { meadowBloom, meadowGust, bloomColours } from '../../src/world/meadowBloom.js'

test('meadow has six distinct flower families with broad gaps of plain grass', () => {
  const families = new Set()
  let patches = 0, samples = 0
  for (let x = -7; x <= 7; x += .1) for (let y = -7; y <= 7; y += .1) {
    if (x*x + y*y > 49) continue
    const id = meadowBloom(x, y, 0)
    samples++
    if (id !== -1) { patches++; families.add(id) }
    assert.equal(meadowBloom(x, y, .99), -1)
  }
  assert.equal(families.size, 6)
  assert.equal(bloomColours.length, 6)
  assert.ok(patches / samples < .32)
})

test('windmill gust rises and subsides without reversing the sail direction', () => {
  const values = Array.from({ length: 240 }, (_, i) => meadowGust(3, 2, i/30))
  assert.ok(values.every(x => x >= 0 && x <= 1))
  assert.ok(Math.min(...values) < .01 && Math.max(...values) > .99)
})

import { sailSpeed } from '../../src/world/meadowBloom.js'
test('a gust accelerates the sails gradually and a quiet dusk slows them at any frame rate', () => {
  const v = sailSpeed(.47, 1, 0, .1)
  assert.ok(v > .47 && v < .76)
  const after = fps => Array.from({length:fps}).reduce(s => sailSpeed(s, 0, 1, 1/fps), v)
  assert.ok(after(30) < .47 && after(30) > 0)
  assert.ok(Math.abs(after(30)-after(60)) < 1e-10)
})

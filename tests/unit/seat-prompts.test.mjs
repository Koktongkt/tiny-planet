import assert from 'node:assert/strict'
import test from 'node:test'
import { canApproachSeat } from '../../src/game/prompt/logic.js'

test('a distant seat never scans the cast, even at the exact reach boundary', () => {
  let reads = 0
  const cast = Array.from({ length: 26 }, () => ({ get quayBench() { reads++; return null } }))
  const seat = {}
  for (const reach of [.34, .42, .48]) {
    assert.equal(canApproachSeat(seat, reach, reach, cast), false)
    assert.equal(canApproachSeat(seat, reach + .01, reach, cast), false)
  }
  assert.equal(reads, 0)
  assert.equal(canApproachSeat(seat, .419, .42, cast), true)
  assert.equal(reads, 26)
})

test('seats follow current villager reservations, including changes during a conversation', () => {
  const seat = { x: 1 }, other = { x: 1 }
  const cast = [{ quayBench: other }, { quayBench: null }]
  for (const n of [seat, other, null, seat]) {
    cast[1].quayBench = n
    for (const target of [seat, other]) for (const d of [0, .339, .34, .5]) {
      const expected = !cast.some(v => v.quayBench === target) && d < .34
      assert.equal(canApproachSeat(target, d, .34, cast), expected)
      assert.equal(canApproachSeat(target, d, .34, null), d < .34)
    }
  }
})

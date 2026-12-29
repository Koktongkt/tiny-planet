// The village record notices a change made on purpose, and names the right people only.
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadVillage } from '../village/world.mjs'
import { clockTime, cycleOf, villageRecord } from '../village/record.mjs'
import { compare, report } from '../village/compare.mjs'

const game = await loadVillage(), SHORT = 84
const by = key => game.walkers.find(w => w.key === key), before = villageRecord(game, SHORT)
const changed = () => compare(before, villageRecord(game, SHORT), SHORT)

test('asking twice gives the same answer', () => assert.equal(changed().size, 0))

test('a moved stop names only the person who stands there', () => {
  const plan = by('basket girl').plan, was = plan.day
  plan.day = was.map((s, i) => i === 1 ? { ...s, n: s.n.clone().addScalar(.002).normalize() } : s)
  const changes = changed(); plan.day = was
  assert.deepEqual([...changes.keys()], ['hana'])
  assert.match(changes.get('hana')[0], /84 of 84 dry days differ\. Day 0: 09:24 plan, stop 2: was "browse .*", now "browse/)
})
test('an outing on another day names who goes', () => {
  const w = by('toddler'), was = w.visitOn; w.visitOn = 0
  const changes = changed(); w.visitOn = was
  assert.match(report(changes), /momo\n {2}\d+ of 84 dry days differ\. Day 0: 09:24 was plan, now market/)
  assert.deepEqual([...changes.keys()], ['momo', 'natsu']) // the two go to the meadow together
  assert.ok(changes.get('natsu').every(l => l.startsWith('booked')))
})
test('someone new at the end changes nobody, and someone new in the middle shifts everyone after them', () => {
  const extra = { ...by('baker'), key: 'visitor', cfg: { name: 'visitor' } }
  game.walkers.push(extra); const end = changed(); game.walkers.pop()
  assert.deepEqual([...end.keys()], ['_shared', 'visitor']); assert.deepEqual(end.get('visitor'), ['is new to the village'])
  game.walkers.splice(20, 0, extra); const middle = changed(); game.walkers.splice(20, 1)
  assert.deepEqual([...middle.keys()], ['_shared', 'genji', 'mio', 'momo', 'nagi', 'natsu', 'visitor', 'yui'])
  assert.match(middle.get('momo')[0], /placeInList: was 21, now 22/)
})
test('someone who leaves is reported, never skipped', () => {
  const [gone] = game.walkers.splice(-1); const changes = changed(); game.walkers.push(gone)
  assert.deepEqual(changes.get('mio'), ['is gone from the village'])
})
test('a day starts at six, and a repeating calendar is found', () => {
  assert.equal(clockTime(0), '06:00'); assert.equal(clockTime(1439), '05:59')
  assert.equal(cycleOf([...'abcabcab']), 3); assert.equal(cycleOf([...'abcd']), 0)
})

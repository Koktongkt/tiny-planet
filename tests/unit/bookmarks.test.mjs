import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate, SAVE_VERSION } from '../../src/save/schema.js'
import { goalMark, isSaved, isTracking, savedKeys, toggleBookmark, track } from '../../src/ui/bag/bookmarks.js'
import { book, fieldGuide } from '../../src/ui/bag/inventory.js'

const reload = s => migrate(JSON.parse(JSON.stringify(s)))

test('v14 keeps the old bench selection and the selected quest independently', () => {
  assert.equal(SAVE_VERSION, 15)
  const s = migrate({ v: 13, satchel: { tracked: 'live-soup', favourites: ['apple'] }, errands: { track: 'board', list: [], log: [] } })
  assert.ok(isTracking(s, 'soup'))
  assert.ok(isSaved(s, 'soup'))
  assert.deepEqual(savedKeys(s), ['soup'])
  toggleBookmark(s, 'item:apple')
  assert.ok(isTracking(s, 'soup'))
  track(s, 'apple_pie')
  s.satchel.hideTracked = true
  const next = reload(s)
  assert.deepEqual(next.satchel, s.satchel)
  assert.ok(next.satchel.hideTracked)
  assert.deepEqual(savedKeys(next), ['apple_pie', 'soup', 'item:apple'])
  next.errands.track = 'story01'
  assert.ok(isTracking(next, 'apple_pie'))
  track(next, 'item:apple')
  assert.equal(next.satchel.hideTracked, false)
  track(next, '')
  assert.ok(isSaved(next, 'item:apple'))
  assert.equal(next.satchel.tracked, '')
  track(next, 'soup')
  toggleBookmark(next, 'soup')
  assert.equal(next.satchel.tracked, '')
  assert.ok(!isSaved(next, 'soup'))
  assert.deepEqual(next.satchel.favourites, ['apple'])
  assert.equal(next.errands.track, 'story01')
})
test('every Guide entry and plan is separately selectable and survives save/load', () => {
  const s = fresh(), before = JSON.stringify(s.errands)
  const goals = [...fieldGuide.map(id => 'item:' + id), ...book.map(plan => plan.id)]
  for (const key of goals) {
    track(s, key)
    assert.ok(isTracking(s, key), key)
  }
  const next = reload(s)
  assert.deepEqual(new Set(savedKeys(next)), new Set(goals))
  assert.equal(JSON.stringify(next.errands), before)
  assert.deepEqual(next.inv, {})
  assert.deepEqual(next.satchel.favourites, [])
  assert.deepEqual(next.seen, {})
})
test('discard malformed bookmarks, preserve valid ones and never select a retired recipe', () => {
  const s = migrate({ v: SAVE_VERSION, satchel: { tracked: 1, bookmarks: [null, 'soup', 'soup', {}, '', 'item:', 'net', 'live-soup', 'item:wood'], hideTracked: true } })
  assert.equal(s.satchel.tracked, '')
  assert.equal(s.satchel.hideTracked, false)
  assert.deepEqual(savedKeys(s), ['soup', 'item:wood'])
  assert.deepEqual(migrate({ v: 13, satchel: null }).satchel, fresh().satchel)
})

test('v15 keeps selected bookmarks and gives guidance only at the requested level', () => {
  const old = migrate({ v: 14, satchel: { bookmarks: ['item:apple'], tracked: 'item:apple' } })
  assert.deepEqual(savedKeys(old), ['item:apple'])
  assert.equal(old.satchel.guidance, 'gentle')
  for (const mode of ['natural', 'gentle', 'focus']) {
    old.satchel.guidance = mode
    assert.equal(reload(old).satchel.guidance, mode)
  }
  old.satchel.guidance = 'bogus'
  assert.equal(reload(old).satchel.guidance, 'gentle')
})

test('a goal has one consistent mark across lists, including old hidden trackers', () => {
  const s = fresh(), item = 'item:apple'
  s.satchel.favourites.push('apple')
  for (const key of [...fieldGuide.map(id => 'item:' + id), ...book.map(r => r.id)]) {
    track(s, key)
    assert.equal(goalMark(s, key), 'pin', key)
    s.satchel.hideTracked = true
    assert.equal(goalMark(s, key), 'bookmark', key)
    track(s, '')
    assert.equal(goalMark(s, key), 'bookmark', key)
    toggleBookmark(s, key)
    assert.equal(goalMark(s, key), null, key)
  }
  track(s, 'apple_pie')
  assert.equal(goalMark(s, item), null)
  toggleBookmark(s, item)
  assert.equal(goalMark(s, item), 'bookmark')
  assert.equal(goalMark(s, 'apple_pie'), 'pin')
  assert.deepEqual(s.satchel.favourites, ['apple'])
})

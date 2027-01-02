import test from 'node:test'
import assert from 'node:assert/strict'
import { familyCount, familyLine, MAX_HEARTS, newFriend } from '../../src/systems/friendship.js'
import { people } from '../../src/systems/journalPages.js'
import { PROFILES } from '../../src/talk/profiles.js'

test('five hearts is family, and the count is quiet', () => {
  const friends = { day: 0, list: {} }, { total } = people({ friends }, PROFILES)
  assert.equal(total, 29) // everybody in the village, the same number the journal counts for who she has met
  assert.deepEqual(familyCount(friends, total), { n: 0, of: 29 })
  friends.list.cook = { ...newFriend('cook'), hearts: 4.9 }
  friends.list.baker = { ...newFriend('baker'), hearts: MAX_HEARTS }
  assert.equal(familyLine(friends, total), '1 of 29 neighbours feel like family')
})

test('everybody at five hearts fills the line, and it does not list names', () => {
  const friends = { day: 0, list: {} }
  for (const key of [...Object.keys(PROFILES), 'somebody from an old save']) friends.list[key] = { hearts: 5 }
  assert.equal(familyLine(friends, 29), '29 of 29 neighbours feel like family')
})

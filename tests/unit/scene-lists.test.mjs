import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { listsStale, meshesReleased } from '../../src/hull.js'

test('the culling lists refresh on their timer, at a new boot stage and when the view switches', () => {
  const last = {}
  assert.equal(listsStale(last, 3, 8, false), true)
  assert.equal(listsStale(last, 3, 12, false), false)
  assert.equal(listsStale(last, 4, 16, false), true)
  assert.equal(listsStale(last, 4, 20, true), true)
  assert.equal(listsStale(last, 4, 24, false), false)
  assert.equal(listsStale(last, 4, 241, false), true)
})

test('a character that lets go of its meshes makes the next pass rebuild the lists, once', () => {
  const last = {}
  listsStale(last, 3, 8, false)
  meshesReleased()
  meshesReleased()
  assert.equal(listsStale(last, 3, 12, false), true)
  assert.equal(listsStale(last, 3, 16, false), false)
})

test('changing clothes reports the released meshes', () => {
  const source = readFileSync(new URL('../../src/GhibliPerson.jsx', import.meta.url), 'utf8')
  assert.match(source, /R\.dispose\(\)[;,]? *meshesReleased\(\)/)
})

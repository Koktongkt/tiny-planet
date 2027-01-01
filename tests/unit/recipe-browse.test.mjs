import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/save/schema.js'
import { book, recipeById } from '../../src/ui/bag/inventory.js'
import { track, toggleBookmark } from '../../src/ui/bag/bookmarks.js'
import { browseRecipes, destination, recipeStatus } from '../../src/making/browse.js'
import { benchStations, millStations, projects } from '../../src/making/projects.js'
import { meals } from '../../src/kitchen/meals.js'
import { standing } from '../../src/making/ready.js'

const ids = (s, opts, recipes = book) => browseRecipes(s, recipes, opts).map(x => x.r.id)
const at = (s, near) => ({ standing: id => standing(s, id, near) })

test('every pocket plan matches its station version by name and by station', () => {
  const s = fresh()
  for (const r of [...projects, ...meals]) {
    for (const query of [r.name, r.station, destination(r)]) {
      assert.deepEqual(ids(s, { query }, [r]), [r.id])
      assert.deepEqual(ids(s, { query }, [recipeById(r.id)]), [r.id])
    }
  }
  for (const [query, id] of [['  aPple  PIE ', 'apple_pie'], ['Woodland herbs', 'cup'], ['Minnow', 'ball'],
    ['cottage stove', 'apple_pie'], ['mill table', 'birch_board'], ['Fallen branch', 'board']]) {
    assert.ok(ids(s, { query }).includes(id), query)
  }
})

test('one left counts kinds, excluding ingredients at home, locked recipes and owned tools', () => {
  const s = fresh(), list = ['apple_pie', 'tart', 'rod'].map(recipeById)
  s.inv = { flour: 2, honey: 1, prize_fruit: 1, reed: 3 }
  s.seen = { apple: true, wood: true, wild_honey: true }
  s.tools.rod = true
  s.personal.drawer.apple = 3
  assert.deepEqual(ids(s, { recipeFilter: 'One left' }, list), ['apple_pie'])
  assert.deepEqual(ids(s, { recipeFilter: 'To learn' }, list), ['tart'])
  assert.deepEqual(ids(s, { recipeFilter: 'Packed' }, list), [])
  s.inv.apple = 3
  assert.deepEqual(ids(s, { recipeFilter: 'Packed' }, list), ['apple_pie'])
  assert.deepEqual(ids(s, { recipeFilter: 'One left' }, list), [])
})

test('packed at a distance, ready at the right bench, mill or stove', () => {
  const s = fresh(), list = ['apple_pie', 'soup', 'flour', 'wreath'].map(recipeById)
  s.inv = { apple: 3, flour: 2, honey: 1, mushroom: 3, water: 2, wheat: 5, flower: 5, reed: 1 }
  const here = near => ids(s, { making: at(s, near), recipeFilter: 'Ready here' }, list)
  assert.equal(recipeStatus(s, list[0]).note, 'Packed')
  assert.equal(recipeStatus(s, list[0], at(s, { atStove: true })).note, 'Ready here')
  assert.deepEqual(here({}), [])
  assert.deepEqual(here({ atBench: true, stations: benchStations }), ['soup', 'wreath'])
  assert.deepEqual(here({ atStove: true }), ['apple_pie', 'soup'])
  assert.deepEqual(here({ stations: millStations }), ['flour'])
})

test('bookmarked includes the active plan first, while item goals stay separate', () => {
  const s = fresh(), opts = { recipeFilter: 'Bookmarked' }
  toggleBookmark(s, 'item:apple')
  toggleBookmark(s, 'apple_pie')
  track(s, 'tart')
  assert.deepEqual(ids(s, opts), ['tart', 'apple_pie'])
  assert.deepEqual(ids(s, { ...opts, query: 'tart' }), ['tart'])
  assert.deepEqual(ids(s, opts, projects), [])
})

test('packed respects alternatives and fish favourites', () => {
  const s = fresh(), list = ['ball', 'cup'].map(recipeById)
  s.inv = { rice: 2, minnow: 1, tea: 1, herbs: 1, water: 1 }
  const packed = () => ids(s, { recipeFilter: 'Packed' }, list)
  assert.deepEqual(packed(), ['ball', 'cup'])
  s.satchel.favourites.push('minnow')
  assert.deepEqual(packed(), ['cup'])
})

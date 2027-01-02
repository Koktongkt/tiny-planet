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

test('the default list ranks shortages ahead of locked and owned plans and ignores home stock', () => {
  const s = fresh(), list = ['apple_pie', 'tart', 'rod'].map(recipeById)
  s.inv = { flour: 2, honey: 1, prize_fruit: 1, reed: 3 }
  s.seen = { apple: true, wood: true, wild_honey: true }
  s.tools.rod = true
  s.personal.drawer.apple = 3
  assert.deepEqual(ids(s, {}, [...list].reverse()), ['apple_pie', 'tart', 'rod'])
  assert.equal(recipeStatus(s, list[0]).gaps.length, 1)
  assert.equal(recipeStatus(s, list[1]).locked, true)
  assert.equal(recipeStatus(s, list[1]).note, 'Unlearned')
  assert.equal(recipeStatus(s, list[0]).note, '1 kind left')
  assert.equal(recipeStatus(s, list[2]).owned, true)
  assert.equal(recipeStatus(s, list[0]).ready, false)
  s.inv.apple = 3
  assert.equal(recipeStatus(s, list[0]).ready, true)
})

test('packed at a distance, ready at the right bench, mill or stove', () => {
  const s = fresh(), list = ['apple_pie', 'soup', 'flour', 'wreath'].map(recipeById)
  s.inv = { apple: 3, flour: 2, honey: 1, mushroom: 3, water: 2, wheat: 5, flower: 5, reed: 1 }
  const here = near => ids(s, { making: at(s, near), recipeFilter: 'Ready here' }, list)
  assert.equal(recipeStatus(s, list[0]).ready, true)
  assert.equal(recipeStatus(s, list[0]).note, null)
  assert.equal(recipeStatus(s, list[0], at(s, { atStove: true })).note, 'Ready here')
  assert.deepEqual(here({}), [])
  assert.deepEqual(here({ atBench: true, stations: benchStations }), ['soup', 'wreath'])
  assert.deepEqual(here({ atStove: true }), ['apple_pie', 'soup'])
  assert.deepEqual(here({ stations: millStations }), ['flour'])
})

test('tracking sorts first without hiding other recipes or introducing item goals', () => {
  const s = fresh(), opts = {}
  toggleBookmark(s, 'item:apple')
  toggleBookmark(s, 'apple_pie')
  track(s, 'tart')
  assert.equal(ids(s, opts)[0], 'tart')
  assert.equal(ids(s, opts).length, book.length)
  assert.ok(ids(s, opts).includes('apple_pie'))
  assert.deepEqual(ids(s, { ...opts, query: 'tart' }), ['tart', 'gold_tart'])
  assert.equal(ids(s, opts, projects).length, projects.length)
})

test('packed respects alternatives and fish favourites', () => {
  const s = fresh(), list = ['ball', 'cup'].map(recipeById)
  s.inv = { rice: 2, minnow: 1, tea: 1, herbs: 1, water: 1 }
  const packed = () => browseRecipes(s, list).filter(x => x.j.ready).map(x => x.r.id)
  assert.deepEqual(packed(), ['ball', 'cup'])
  s.satchel.favourites.push('minnow')
  assert.deepEqual(packed(), ['cup'])
})

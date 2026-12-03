// node --test tests/unit — SUMMER_ONLY (seasons paused for now): every day is summer with no cross-fades, rain days are
// untouched, forage + fish tables still work, the score keeps one arrangement, the fireflies are a calm sprinkle, the
// four-season code is still there behind the flag, and the weather badge art/CSS stay centred.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { SUMMER_ONLY, DEFAULT_SEASON } from '../../src/systems/seasonMode.js'
import { SEASONS, seasonIndex, seasonOf, seasonWeights, applyTo, isRainDay, rainDayOfBlock, rainWindow, TAU } from '../../src/systems/weather.js'
import { FORAGE as FORAGE_BY_SEASON } from '../../src/systems/collection.js'
import { FORAGE, forageFor, forageSpawns, FORAGE_IDS } from '../../src/game/forageTable.js'
import { FORAGE_RELIC_TEXT } from '../../src/game/itemsC.js'
import { fishFor, FISH as FISH_DRAFT } from '../../src/game/fishTable.js'
import { candidates, FISH } from '../../src/systems/fish.js'
import { THEMES, arrange } from '../../src/audio/music/score.js'
import { createDrift, FIREFLY_DENS } from '../../src/art/season/drift.js'
import { readWeather } from '../../src/art/season/hooks.js'
import { WX } from '../../src/ui/glass/glyphs.js'

const PERIODS = ['morning', 'day', 'evening', 'night'], HABITATS = ['lake', 'river', 'harbour']

test('the switch is on: summer is the default season', () => { assert.equal(SUMMER_ONLY, true); assert.equal(DEFAULT_SEASON, 'summer'); assert.equal(readWeather({}, {}).season, 'summer') })

test('every day is summer, one-hot weights, no cross-fade on the old last-day-of-season', () => {
  for (let day = 0; day < 120; day++) {
    assert.equal(seasonOf(day), 'summer', 'day ' + day); assert.equal(seasonIndex(day), 1)
    for (const u of [0, 0.25, 0.5, 0.99]) assert.deepEqual(seasonWeights(day, u), [0, 1, 0, 0], `day ${day} u ${u}`)
  }
  for (let day = 0; day < 60; day++) for (const u of [0.1, 0.5, 0.95]) { const T = applyTo({}, -Math.PI / 2 + (day + u) * TAU); assert.equal(T.season, 'summer'); assert.deepEqual(T.seasonW, [0, 1, 0, 0]) }
  const w = [9, 9, 9, 9]; assert.equal(seasonWeights(6, 0.5, w), w); assert.deepEqual(w, [0, 1, 0, 0]) // the reused array is still filled in place
})

test('reversible: with the flag off the four seasons are all still there', () => {
  assert.deepEqual(SEASONS, ['spring', 'summer', 'autumn', 'winter'])
  assert.deepEqual([0, 7, 14, 21, 28].map(d => seasonOf(d, false)), ['spring', 'summer', 'autumn', 'winter', 'spring'])
  const w = seasonWeights(13, 0.5, undefined, false); assert.ok(w[1] > 0.4 && w[2] > 0.4)
})

test('rain days and windows are exactly as before (values captured from 52cbf46)', () => {
  assert.deepEqual(Array.from({ length: 8 }, (_, b) => rainDayOfBlock(b)), [2, 7, 14, 24, 29, 35, 43, 54])
  assert.deepEqual(Array.from({ length: 56 }, (_, d) => d).filter(isRainDay).map(d => [d, ...rainWindow(d)]), [[2, 1, 8], [7, 6, 13], [14, 2, 9], [24, 1, 6], [29, 3, 9], [35, 3, 7], [43, 6, 12], [54, 4, 11]])
  assert.ok(!isRainDay(0) && !isRainDay(1))
})

test('summer-only forage is not empty and every summer node can spawn', () => {
  assert.deepEqual(forageFor(DEFAULT_SEASON).map(f => f.id), FORAGE_BY_SEASON.summer); assert.ok(forageFor('summer').length >= 2)
  for (const wet of [0, 0.5, 1]) { const rows = forageSpawns(DEFAULT_SEASON, wet); assert.equal(rows.length, FORAGE_BY_SEASON.summer.length); for (const [zone, id, n] of rows) { assert.ok(zone && FORAGE_IDS.includes(id) && n > 0); assert.ok(FORAGE_RELIC_TEXT[id]?.name, id + ' has text') } }
  for (const s of SEASONS) assert.ok(forageFor(s).length > 0, s + ' table is kept for later') // the other seasons' data is untouched
  assert.equal(FORAGE.length, 9)
})

test('summer-only fish: every spot has a catch at every time of day and weather, a common one included', () => {
  for (const h of HABITATS) for (const period of PERIODS) for (const kind of ['clear', 'rain']) {
    const c = candidates(h, { season: DEFAULT_SEASON, period, kind }); assert.ok(c.length > 0, `${h}/${period}/${kind}`); assert.ok(c.some(([id]) => FISH[id].rarity === 'common'), `${h}/${period}/${kind} has a common`)
    assert.ok(fishFor({ spot: h, season: DEFAULT_SEASON, period, weather: kind }).length > 0, `${h}/${period}/${kind} (table)`)
  }
  assert.ok(FISH_DRAFT.some(f => f.season !== 'any' && f.season.includes('summer')), 'some species are summer-tagged')
})

test('the score plays one arrangement whatever the season says (no season changes)', () => {
  for (const id of Object.keys(THEMES)) for (const period of ['day', 'evening', 'night']) for (const rain of [0, 1]) for (let c = 0; c < 3; c++) {
    const ref = JSON.stringify(arrange(id, { season: 'summer', period, rain }, c, c))
    for (const season of [...SEASONS, undefined, 'monsoon']) assert.equal(JSON.stringify(arrange(id, { season, period, rain }, c, c)), ref, `${id}/${period}/${season}`)
  }
})

test('fireflies: a calm sprinkle at night (a third to a half of the old .7), no daytime pollen motes', () => {
  assert.ok(FIREFLY_DENS >= 0.7 / 3 - 0.01 && FIREFLY_DENS <= 0.35, 'FIREFLY_DENS ' + FIREFLY_DENS)
  const vs = createDrift({ count: 8 }).material.vertexShader
  assert.ok(/type < 1\.5 \? 0\.30 \* uNight/.test(vs), 'summer density = FIREFLY_DENS * uNight: zero by day'); assert.ok(!vs.includes('mix(.35, .7, uNight)'), 'old pollen/firefly mix is gone')
})

test('weather badge art: every glyph is a 64-grid svg re-centred and fitted by W(), and no stale CSS shrinks it', () => {
  assert.deepEqual(Object.keys(WX).sort(), ['breezy', 'clear', 'cloudy', 'drizzle', 'night', 'nightcloudy', 'nightrain', 'rain'])
  for (const [k, svg] of Object.entries(WX)) {
    assert.ok(svg.startsWith('<svg viewBox="0 0 64 64"><g transform="translate('), k)
    const m = /translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)/.exec(svg), s = +m[3], cx = (32 - +m[1]) / s, cy = (32 - +m[2]) / s
    assert.ok(s >= 0.9 && s <= 1, k + ' scale ' + s); assert.ok(Math.abs(cx - 32) <= 8 && Math.abs(cy - 32) <= 8, `${k} centre ${cx.toFixed(1)},${cy.toFixed(1)}`)
  }
  const ui = fs.readFileSync(new URL('../../src/game/ui.css', import.meta.url), 'utf8'), glass = fs.readFileSync(new URL('../../src/ui/glass/glass.css', import.meta.url), 'utf8')
  assert.ok(!/\.tp-clock\s+svg\s*\{[^}]*width/.test(ui), 'ui.css must not size .tp-clock svg (it pinned the badge art to a 22px top-left corner)')
  assert.ok(/\.g-svg svg\{display:block;width:100%;height:100%\}/.test(glass))
})

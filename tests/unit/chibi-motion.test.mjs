import test from 'node:test'
import assert from 'node:assert/strict'
import { HER_MOTION, FUKU_MOTION, HOSHINO_MOTION, HANA_MOTION, KIKO_MOTION, motionProfile, between } from '../../src/art/chibi/motion.js'

test('motionProfile overrides only what is given and keeps the base intact', () => {
  const grandma = motionProfile(HER_MOTION, { name: 'fuku', lively: 0.6, sitAfter: 8, can: { skip: false }, sets: { day: ['look', 'hum'] }, gestures: { wood: 'pluck' } })
  assert.equal(grandma.name, 'fuku'); assert.equal(grandma.lively, 0.6); assert.equal(grandma.sitAfter, 8)
  assert.equal(grandma.can.skip, false); assert.equal(grandma.can.wave, true) // nested objects merge
  assert.deepEqual(grandma.sets.day, ['look', 'hum']); assert.deepEqual(grandma.sets.rain, HER_MOTION.sets.rain)
  assert.equal(grandma.gestures.wood, 'pluck')
  assert.equal(HER_MOTION.can.skip, true); assert.equal(HER_MOTION.sitAfter, 18) // base untouched
})

test('every fidget in a set has a duration', () => {
  for (const [k, list] of Object.entries(HER_MOTION.sets)) for (const f of list) assert.ok(HER_MOTION.fidgets[f] > 0, `${k}: ${f}`)
})

test('between stays in range', () => {
  for (let i = 0; i < 50; i++) { const v = between(Math.random, [5, 11]); assert.ok(v >= 5 && v <= 11) }
})

test('Fuku and Hoshino profiles: every fidget in a set has a duration, her base is untouched', () => {
  assert.equal(HER_MOTION.lively, 1)
  assert.equal(HER_MOTION.can.skip, true)
  assert.ok(!('restActs' in HER_MOTION))
  for (const P of [FUKU_MOTION, HOSHINO_MOTION]) {
    assert.ok(P.lively < 1)
    assert.equal(P.can.skip, false)
    assert.equal(P.can.skid, false)
    assert.ok(Array.isArray(P.restActs) && P.restActs.length)
    for (const [k, list] of Object.entries(P.sets)) for (const f of list) assert.ok(P.fidgets[f] > 0, `${P.name} ${k}: ${f}`)
  }
  for (const f of ['nod', 'fond', 'hum']) assert.ok(FUKU_MOTION.fidgets[f] > 0 && FUKU_MOTION.sets.day.includes(f), `fuku day: ${f}`)
  assert.ok(!FUKU_MOTION.sets.seated.includes('tea')) // the teacup is gone (pass 40)
  assert.ok(HOSHINO_MOTION.fidgets.glasses > 0) // KT (pass with his own acts): he does take out a notebook now and then
  for (const f of ['eureka', 'peer', 'chin', 'lecture', 'behind', 'notebook']) assert.ok(HOSHINO_MOTION.sets.day.includes(f), `hoshino day: ${f}`)
  assert.ok(HOSHINO_MOTION.fidgets.greet > 0)
  assert.ok(HOSHINO_MOTION.sets.day.includes('glasses'))
})


test('Kiko has a grounded draft motion profile with valid fidget durations', () => {
  assert.equal(KIKO_MOTION.name, 'kiko')
  for (const action of ['skip', 'skid', 'sit', 'lie']) assert.equal(KIKO_MOTION.can[action], false)
  assert.equal(KIKO_MOTION.can.wave, true)
  for (const list of Object.values(KIKO_MOTION.sets)) for (const f of list) assert.ok(KIKO_MOTION.fidgets[f] > 0, f)
  assert.equal(HER_MOTION.can.skip, true)
})

test('Hana: her own moves are timed and in her idle sets', () => {
  for (const [k, set] of Object.entries(HANA_MOTION.sets)) for (const f of set) assert.ok(HANA_MOTION.fidgets[f] > 0, `hana ${k}: ${f}`)
  for (const f of ['twirl', 'sniff', 'pick', 'bounce']) assert.ok(HANA_MOTION.sets.day.includes(f), `hana day: ${f}`)
  assert.ok(HANA_MOTION.fidgets.greet > 0)
  assert.equal(HANA_MOTION.sets.indoor.includes('sniff') || HANA_MOTION.sets.indoor.includes('pick'), false) // no flowers to pick indoors
  assert.equal(HER_MOTION.fidgets.twirl, undefined) // her base is untouched
})

test('Daikichi: every move in his station list and idle sets has a duration', async () => {
  const { DAIKICHI_MOTION, HER_MOTION } = await import('../../src/art/chibi/motion.js')
  const F = DAIKICHI_MOTION.fidgets
  for (const n of ['cook', 'welcome', 'laugh']) assert.ok(F[n] > 0, n)
  for (const n of DAIKICHI_MOTION.station) assert.ok(F[n] > 0, `station: ${n}`)
  for (const n of DAIKICHI_MOTION.tout) assert.ok(F[n] > 0, `tout: ${n}`)
  for (const a of ['cook', 'tout']) assert.ok(DAIKICHI_MOTION.restActs.includes(a), `${a} counts as idle, so his moves play at the game's stops`)
  assert.ok(!DAIKICHI_MOTION.tout.includes('cook'), 'no cooking away from the stove')
  for (const [k, list] of Object.entries(DAIKICHI_MOTION.sets)) for (const n of list) assert.ok(F[n] > 0, `${k}: ${n}`)
  assert.ok(!DAIKICHI_MOTION.sets.day.includes('cook'), 'he only cooks at the station')
  assert.equal(HER_MOTION.fidgets.cook, undefined, 'her profile is unchanged')
})

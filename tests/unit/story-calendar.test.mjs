// The days the quest guide promises are the days the village keeps: read against the village record.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { next, turns } from '../../src/stories/things/calendar.js'

const record = who => { const r = JSON.parse(readFileSync(new URL(`../village/record/${who}.json`, import.meta.url))), list = r.days.dry.days.split(' '); return d => r.pages[list[d % list.length]] }
test('Ishi is by the great camphor on the evenings the guide names', () => {
  const page = record('ishi'); let n = 0
  for (let d = 0; d < 60; d++) { const [period, on] = turns.quiet; assert.equal(period, 'evening'); if (on(d)) { n++; assert.match(page(d), /16:47 forest:contemplate/, `day ${d}`) } }
  assert.ok(n >= 6, `${n} evenings in 60 days`)
})
test('the tea guests come on the days the guide names', () => {
  for (const [key, who] of [['scholar', 'hoshino'], ['farm wife', 'sachi'], ['grandpa', 'ishi'], ['grandma', 'fuku']]) {
    const page = record(who), [period, on] = turns['tea ' + key]
    assert.equal(period, 'day')
    for (let d = 0; d < 60; d++) assert.equal(/09:24 market/.test(page(d)), on(d), `${who} on day ${d}`)
  }
})
test('Tetsuo mends the scarecrow, and Sachi is out with the cart, on the days the guide names', () => {
  const tetsuo = record('tetsuo'), yui = record('yui')
  const [mend, on] = turns.mend, [cart, out] = turns.cart; assert.deepEqual([mend, cart], ['day', 'evening'])
  for (let d = 0; d < 60; d++) { assert.equal(/09:24 repair/.test(tetsuo(d)), on(d), `scarecrow on day ${d}`); assert.equal(/16:47 family-48b6cd8/.test(yui(d)), out(d), `Yui by the road on day ${d}`) }
})
test('Jiro comes down to the harbour on the days the guide names', () => {
  const jiro = record('jiro'), [part, on] = turns.herring; assert.equal(part, 'day')
  for (let d = 0; d < 60; d++) if (on(d)) assert.match(jiro(d), /(09|10):\d\d harbour/, `day ${d}`)
  assert.ok([...Array(12)].some((_, i) => on(20 + i)))
})
test('the next time is today while that part of the day is still to come, and otherwise a later day', () => {
  const every = { quiet: ['evening', d => d % 5 === 2] }
  assert.deepEqual(next('quiet', 2, 'day', every), { days: 0, period: 'evening' })
  assert.deepEqual(next('quiet', 2, 'evening', every), { days: 0, period: 'evening' })
  assert.deepEqual(next('quiet', 2, 'night', every), { days: 5, period: 'evening' })
  assert.deepEqual(next('quiet', 6, 'morning', every), { days: 1, period: 'evening' })
  assert.equal(next('nobody', 6, 'morning', every), null)
})

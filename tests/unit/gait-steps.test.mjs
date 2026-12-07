import test from 'node:test'
import assert from 'node:assert/strict'
import { stepRate, strideK, runK, speedEase, WALK_V, RUN_V } from '../../src/gait.js'
import { hookGame } from '../../src/audio/hooks.js'
import { firstAbove, STEP_SPRITE } from '../../src/audio/steps.js'

test('gait: the approved walk and run are unchanged; slower means shorter and fewer steps', () => {
  assert.ok(Math.abs(stepRate(WALK_V) - 7.4) < 1e-9 && strideK(WALK_V) === 1)
  assert.ok(Math.abs(stepRate(RUN_V) - 10) < 1e-9 && strideK(RUN_V) === 1 && runK(RUN_V) === 1)
  assert.equal(stepRate(0), 0); assert.equal(strideK(0), 0)
  for (const v of [0.1, 0.3, 0.5, 0.7]) { // below the walk, cadence x stride follows speed: the feet stay planted
    const k = stepRate(v) * strideK(v) / (stepRate(WALK_V) * strideK(WALK_V)); assert.ok(Math.abs(k - v / WALK_V) < 1e-9, `v ${v}`)
    assert.ok(stepRate(v) < 7.4 && strideK(v) < 1) }
  assert.equal(runK(0.6 * 1.15 * 1.25 * 1.08), 0, 'the indoor brisk walk is not a run')
})

test('gait: she sets off slower than she stops', () => {
  let up = 0, down = 1; for (let i = 0; i < 6; i++) { up = speedEase(up, 1, 1 / 60); down = speedEase(down, 0, 1 / 60) }
  assert.ok(up < 1 - down, `up ${up} vs down ${1 - down}`)
  assert.ok(speedEase(0.5, -1, 0.1) < 0.5, 'a reversal brakes first')
})

const run = (rate, surfaceW = {}, Z = { village: 0, rain: 0 }) => {
  const played = [], synth = [], w = { __player: { phase: 0, move: 1, h: 0 }, __game: { G: { ui: { panel: null, fish: null }, s: { inv: {}, tutorial: { done: {} } } } }, ...surfaceW }
  const S = { play: (n, o) => { synth.push([n, o && o.at]); return true }, steps: { play: (s, o) => { played.push([s, o.at]); return true } } }
  const H = hookGame(S, w), L = { mode: 'follow' }
  let t = 0; for (let i = 0; i < 40; i++) { t += 0.1; w.__player.phase += rate * 0.1; H.tick(L, Z, t) }
  return { played, synth }
}

test('footsteps: one recorded step per footfall (phase pi/2 + k pi), following her cadence', () => {
  for (const rate of [4, 7.4, 10]) {
    const { played } = run(rate), ats = played.map(p => p[1])
    assert.ok(played.every(p => p[0] === 'grass'))
    for (const a of ats) { const ph = a * rate - Math.PI / 2, k = Math.round(ph / Math.PI); assert.ok(Math.abs(ph - k * Math.PI) < 0.02, `rate ${rate}: step at phase ${a * rate}`) }
    for (let i = 1; i < ats.length; i++) assert.ok(Math.abs(ats[i] - ats[i - 1] - Math.PI / rate) < 1e-6, 'evenly spaced, one per half stride')
    assert.ok(Math.abs(ats.length - 4 * rate / Math.PI) <= 2, `count at rate ${rate}: ${ats.length}`)
  }
})

test('footsteps: surface by place; rain on grass adds the wet layer', () => {
  assert.ok(run(7.4, { __home: { inside: true } }).played.every(p => p[0] === 'wood'))
  assert.ok(run(7.4, {}, { village: 1, rain: 0 }).played.every(p => p[0] === 'stone'))
  const wet = run(7.4, {}, { village: 0, rain: 1 }); assert.ok(wet.played.length && wet.synth.some(s => s[0] === 'step_wet'))
  assert.equal(run(7.4, { __bike: { RIDE: { mounted: true } } }).played.length, 0, 'no footsteps on the bicycle')
})

test('steps sprite: slices are found from their first sample', () => {
  const x = new Float32Array(100); x[37] = 0.01; assert.equal(firstAbove(x, 0, 100, 0.003), 37); assert.equal(firstAbove(x, 40, 100, 0.003), -1)
  const slots = ['grass', 'stone', 'wood'].map(k => STEP_SPRITE[k]); assert.deepEqual(slots.map(s => s.first), [0, 6, 12])
  assert.ok(slots.every(s => s.len < STEP_SPRITE.slot && s.len <= Math.PI / 10 + 0.01), 'each slice ends before the next step at a run')
})

// Kiko's own work poses (src/art/chibi/kikoActs.js): applied through the character's ext.act hook, which blends each
// target in with the act weight w via mix(bone, axis, value).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { knead, KNEAD_CYCLE, sell, SELL_CYCLE, call, CALL_DUR, wave2, WAVE2_DUR, chat, greet, GREET_CYCLE } from '../../src/art/chibi/kikoActs.js'
import { KIKO_MOTION } from '../../src/art/chibi/motion.js'

const NAMES = ['root', 'chest', 'head', 'upL', 'upR', 'foL', 'foR']
const bones = () => Object.fromEntries(NAMES.map(n => [n, new THREE.Object3D()]))
const mixer = w => (o, k, v) => { o.rotation[k] += (v - o.rotation[k]) * w }
const rots = B => NAMES.flatMap(n => ['x', 'y', 'z'].map(k => B[n].rotation[k]))

test('knead at weight 0 leaves every bone alone', () => {
  const B = bones(); knead(B, mixer(0), 0.7)
  assert.deepEqual(rots(B), new Array(NAMES.length * 3).fill(0))
})

test('knead: a push-fold-turn cycle on the dough, both hands together', () => {
  const pushes = [], arms = []
  for (let i = 0; i <= 36; i++) {
    const t = (i / 36) * KNEAD_CYCLE, B = bones(), r = knead(B, mixer(1), t)
    assert.equal(r.mood, 'focus')
    pushes.push(r.push)
    assert.ok(B.upL.rotation.x < 0 && B.upR.rotation.x < 0, 'arms forward')
    assert.ok(Math.abs(B.upL.rotation.x - B.upR.rotation.x) <= 0.05, 'hands together')
    for (const v of rots(B)) assert.ok(Math.abs(v) <= 1.4, `rotation ${v}`)
    arms.push(B.upR.rotation.x)
  }
  assert.ok(Math.max(...pushes) - Math.min(...pushes) >= 0.8, 'the dough goes from round to pressed flat')
  assert.ok(Math.min(...pushes) >= 0 && Math.max(...pushes) <= 1)
  const atPress = arms[pushes.indexOf(Math.max(...pushes))], atRest = arms[pushes.indexOf(Math.min(...pushes))]
  assert.ok(atPress < atRest, 'the arms reach further forward on the press')
})

test('sell at weight 0 leaves every bone alone', () => {
  const B = bones(); sell(B, mixer(0), 3)
  assert.deepEqual(rots(B), new Array(NAMES.length * 3).fill(0))
})

test('sell: lifts a bun, offers it with both hands, puts it back', () => {
  const step = 0.05; let held = 0, empty = 0
  for (let t = 0; t < SELL_CYCLE; t += step) {
    const B = bones(), r = sell(B, mixer(1), t)
    assert.ok(r.bun >= 0 && r.bun <= 1)
    if (r.bun > 0.9) { held += step; assert.ok(B.foL.rotation.x < -0.5 && B.foR.rotation.x < -0.5, 'both forearms forward while offering') }
    if (r.bun === 0) empty += step
    for (const v of rots(B)) assert.ok(Math.abs(v) <= 1.6, `rotation ${v}`)
  }
  assert.ok(held >= 2, `offers for ${held} s`)
  assert.ok(empty >= 2, `rests for ${empty} s`)
})

test('call, wave2, chat and greet at weight 0 leave every bone alone', () => {
  for (const f of [call, wave2, chat, greet]) { const B = bones(); f(B, mixer(0), 1.1); assert.deepEqual(rots(B), new Array(NAMES.length * 3).fill(0), f.name) }
})

test('wave2: both arms up and out beside the hair, waving out of phase, a small heel lift', () => {
  let maxLift = 0, outOfPhase = false
  for (let t = 0; t <= WAVE2_DUR; t += 0.05) {
    const B = bones(), r = wave2(B, mixer(1), t)
    assert.equal(r.mood, 'excited')
    assert.ok(Math.abs(B.upL.rotation.z) <= 1.75 && Math.abs(B.upR.rotation.z) <= 1.75, 'hands stay beside the hair')
    maxLift = Math.max(maxLift, r.lift)
    const devL = B.foL.rotation.z + 0.6, devR = -(B.foR.rotation.z - 0.6) // each hand's wave about the yawn bend (mirrored)
    if (r.lift > 0 && Math.abs(devL - devR) > 0.3) outOfPhase = true
  }
  assert.ok(maxLift > 0 && maxLift <= 0.004, `lift ${maxLift}`)
  assert.ok(outOfPhase, 'the two hands wave out of phase')
})

test('call: a hand cupped by the mouth, then the other beckons', () => {
  const cup = bones(); call(cup, mixer(1), CALL_DUR * 0.25)
  assert.ok(cup.upL.rotation.x < -0.8 && cup.foL.rotation.x < -1.2, 'left hand up by the mouth')
  const beck = bones(); const r = call(beck, mixer(1), CALL_DUR * 0.7)
  assert.equal(r.mood, 'excited')
  assert.ok(beck.upR.rotation.x < -0.6, 'right arm out to beckon')
})

test('chat nods and talks with an open hand; greet cycles look, call and wave', () => {
  const B = bones(); chat(B, mixer(1), 1.3)
  assert.ok(B.upR.rotation.x < -0.2)
  const seen = new Set()
  for (let t = 0; t < GREET_CYCLE; t += 0.25) seen.add(greet(bones(), mixer(1), t).part)
  for (const p of ['look', 'call', 'wave']) assert.ok(seen.has(p), p)
})

test('Kiko picks call and wave2 when idle', () => {
  assert.equal(KIKO_MOTION.fidgets.call, CALL_DUR)
  assert.equal(KIKO_MOTION.fidgets.wave2, WAVE2_DUR)
  assert.ok(KIKO_MOTION.sets.day.includes('call') && KIKO_MOTION.sets.day.includes('wave2'))
  assert.ok(!KIKO_MOTION.sets.indoor.includes('call'))
  for (const list of Object.values(KIKO_MOTION.sets)) for (const f of list) assert.ok(KIKO_MOTION.fidgets[f] > 0, f)
})

test('a balanced smile: the mouth opens only at the speaking moments, a closed smile the rest', () => {
  for (const [name, f, span] of [['sell', sell, SELL_CYCLE], ['chat', chat, 12], ['greet', greet, GREET_CYCLE]]) {
    let open = 0, n = 0
    for (let t = 0; t < span; t += 0.05, n++) { const m = f(bones(), mixer(1), t).mood; assert.ok(m === 'happy' || m === 'excited', `${name} ${m}`); if (m === 'excited') open++ }
    const k = open / n
    assert.ok(k >= 0.15 && k <= 0.6, `${name}: mouth open ${(k * 100).toFixed(0)}% of the time`)
  }
})

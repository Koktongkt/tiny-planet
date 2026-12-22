// The bee farm's living details: when bees are out, how loud they hum, how a shaken tree moves, and the bench (docs/bee-farm.md).
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R } from '../../src/world.js'
import { addBlockers, bodyRadius, insideBlocker, BLOCKERS } from '../../src/world/blockers.js'
import { BENCH, FARM_BLOCKERS, HIVES, TREES, facing, pt } from '../../src/beefarm/layout.js'
import { beesAwake, humAt, HUM_FAR, SHAKE, treeLean } from '../../src/beefarm/rhythm.js'
import { beeHum } from '../../src/audio/bees.js'
import { GESTURE_DUR, gestureOf } from '../../src/game/actItems.js'
import { DEF, render } from '../../src/audio/sfx.js'
addBlockers('beeFarm', FARM_BLOCKERS)
const src = (p) => fs.readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8')

test('bees are out by day, in at night, at dusk and in rain', () => {
  assert.equal(beesAwake({}), 1); assert.equal(beesAwake({ night: 1 }), 0); assert.equal(beesAwake({ dusk: 1 }), 0); assert.equal(beesAwake({ rain: 1 }), 0)
  assert.ok(beesAwake({ dusk: .5 }) > 0 && beesAwake({ dusk: .5 }) < 1)
})
test('the hum is full at a hive, fades with distance and stops outside the farm', () => {
  const at = (d) => humAt(pt(HIVES[1].x + d, HIVES[1].y))
  assert.ok(humAt(pt(HIVES[0].x + .3, HIVES[0].y)) > .99)
  let last = 2; for (const [x, y] of [[.1, -1.2], [-1.6, -1.2], [-2.6, -1.2], [-3.4, -1.2], [-4.2, -1.2]]) { const v = humAt(pt(x, y)); assert.ok(v <= last + 1e-9); last = v }
  assert.ok(at(.3) > .95); assert.equal(humAt(pt(9, -1)), 0); assert.equal(humAt(pt(0, 0).negate()), 0); assert.ok(HUM_FAR > 3)
})
test('a shaken tree stays still until she has hold, leans gently and settles', () => {
  assert.equal(treeLean(0), 0); assert.equal(treeLean(SHAKE.grip), 0)
  const peak = Math.max(...Array.from({ length: 400 }, (_, i) => Math.abs(treeLean(i / 100))))
  assert.ok(peak > .03 && peak <= SHAKE.lean); assert.ok(Math.abs(treeLean(3.2)) < 1e-6); assert.equal(treeLean(20), 0)
})
test('shaking is its own gesture and sound', () => {
  assert.equal(gestureOf('farm_tree'), 'shake'); assert.equal(GESTURE_DUR.shake, SHAKE.dur)
  assert.match(src('characters/player/acts.js'), /\n {2}shake\(B, mix/)
  const x = render('tree_rustle', 24000, 1); let peak = 0; for (const v of x) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)) }
  assert.ok(DEF.tree_rustle && peak > .05 && peak <= 1)
})
test('she can sit on the bench facing the hives, and get up onto clear ground', () => {
  const b = FARM_BLOCKERS.find(x => x.what === 'farmBench'); assert.ok(b.usable)
  const n = pt(BENCH.x, BENCH.y), f = facing(BENCH.x, BENCH.y, BENCH.fx, BENCH.fy)
  assert.ok(f.dot(pt(HIVES[1].x, HIVES[1].y).sub(n).normalize()) > .97)
  const stand = n.clone().addScaledVector(f, .26 / R).normalize(); assert.equal(insideBlocker(stand, { list: BLOCKERS, grow: bodyRadius.player - .02 }), null)
  assert.match(src('game/World.jsx'), /farmBench/)
})
test('she can reach every trunk she can shake', () => {
  for (const t of TREES.filter(t => t.id === 'treePersimmon')) { let open = 0
    for (let a = 0; a < 24; a++) { const p = pt(t.x + .29 * Math.cos(a / 24 * 6.283), t.y + .29 * Math.sin(a / 24 * 6.283)); if (!insideBlocker(p, { list: BLOCKERS, grow: bodyRadius.player })) open++ }
    assert.ok(open >= 8, `${t.x},${t.y}: ${open}`) }
})
test('the hum runs only while it can be heard', () => {
  const made = [], param = (v = 0) => ({ value: v, setTargetAtTime(x) { this.value = x } })
  const node = (x) => { const n = { connect() {}, disconnect() { n.off = true }, ...x }; made.push(n); return n }
  const ctx = { currentTime: 0, createGain: () => node({ gain: param(1) }), createBiquadFilter: () => node({ frequency: param(), Q: param() }), createStereoPanner: () => node({ pan: param() }),
    createOscillator: () => node({ osc: true, frequency: param(), detune: param(), start() { this.on = true }, stop() { this.on = false } }) }
  const hum = beeHum(ctx, node({})), live = () => made.filter(n => n.osc && n.on).length
  hum.update(0); assert.equal(live(), 0); hum.update(.5); const n = live(); assert.ok(n > 3 && n < 24); hum.update(.9); assert.equal(live(), n)
  hum.update(0); ctx.currentTime = 5; hum.update(0); assert.equal(live(), 0); hum.update(.5); assert.equal(live(), n); hum.dispose(); assert.equal(live(), 0)
})

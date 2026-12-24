import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { Group, Vector3, Box3 } from 'three'
register('./_jsx-loader.mjs', import.meta.url)
globalThis.location ??= { search: '?nosave' }; globalThis.window ??= globalThis
const { critter, step, walk, shift, point } = await import('../../src/meadow/meadowMotion.js')
const { actors } = await import('../../src/world/blockers.js')
const { gap, turn } = await import('../../src/meadow/animalVisits.js')

const rabbit = (kind = 0) => { actors.clear(); return critter(new Group(), kind, -1.34, -.6) }
// walk to a point `far` units off, at a pace, then stand for a while
function trip(a, fps, pace, far, still, look = () => {}) {
  const dt = 1 / fps, to = shift(a.n, far, 0); let t = 0, going = true
  for (let k = 0; k < fps * (far / pace + 2 + still); k++) { t += dt; going = going && walk(a, to, dt, pace); step(a, t, dt, going, 0, false, false); look(going, t, dt) }
}
const pitch = a => a.nodes.body.rotation.x + a.nodes.head.rotation.x

test('a hop has footing: planted while down, in the air only to travel, and never frantic', () => {
  for (const fps of [30, 60, 120]) for (const pace of [.36, .95, 1.24]) {
    const a = rabbit(), was = new Vector3(); let down = 0, moving = 0, hops = 0, on = false, secs = 0, off = 0
    trip(a, fps, pace, 2, 1, (going, t, dt) => {
      if (!a.hop.on && !on && t > dt * 1.5) assert.ok(gap(was, a.hop.n) < 1e-9, 'feet slid')
      if (a.hop.on && !on) hops++
      if (going) { moving++; secs += dt; if (!a.hop.on) down++; off = Math.max(off, gap(a.hop.n, a.n)) }
      on = a.hop.on; was.copy(a.hop.n)
    })
    const at = `${fps} fps at ${pace}`
    assert.ok(down / moving >= .35, `${at}: down ${(down / moving).toFixed(2)}`)
    assert.ok(hops / secs <= 5 && hops / secs > 1.5, `${at}: ${(hops / secs).toFixed(1)} hops a second`)
    assert.ok(off < .1, `${at}: drawn ${off.toFixed(3)} from its ground point`)
    assert.ok(!a.hop.on && gap(a.hop.n, a.n) < .05, `${at}: ends where it stopped`)
  }
})
test('stopping or turning on the spot always finishes on the ground', () => {
  for (const pace of [.36, 1.24]) {
    const a = rabbit(), to = shift(a.n, 2, 0); let t = 0, air = 0
    for (let k = 0; k < 47; k++) { t += 1 / 60; walk(a, to, 1 / 60, pace); step(a, t, 1 / 60, true, 0, false, false) }
    for (let k = 0; k < 90; k++) { t += 1 / 60; step(a, t, 1 / 60, false, 0, false, false); if (a.hop.on) air = k / 60 }
    assert.ok(air < .5, `down after ${air}`)
  }
  const a = rabbit(), behind = shift(a.n, 0, 0).addScaledVector(a.f, -.05).normalize(); let t = 0, longest = 0, run = 0
  for (let k = 0; k < 150; k++) { t += 1 / 60; turn(a.n, a.f, behind, 1 / 60); step(a, t, 1 / 60, false, 0, false, false); run = a.hop.on ? run + 1 : 0; longest = Math.max(longest, run) }
  assert.ok(longest < 24 && !a.hop.on); assert.ok(a.hop.f.angleTo(a.f) < .5, 'faces round')
})
test('every pose eases into the next', () => {
  const a = rabbit(), dt = 1 / 60; let t = 0, last = null, worst = 0, when = ''
  for (const [mood, food] of [['graze', true], ['watch', false], ['rest', false], ['stretch', false], ['tall', false], ['graze', true], ['scratch', false], ['wash', false], ['graze', true], ['rest', false], ['graze', false]]) {
    a.mood = mood
    for (let k = 0; k < 100; k++) { t += dt; step(a, t, dt, false, mood === 'watch' ? Math.sin(t * 2) : 0, food, false); const p = pitch(a); if (last !== null && Math.abs(p - last) > worst) { worst = Math.abs(p - last); when = mood } last = p }
  }
  assert.ok(worst < .2, `${worst.toFixed(2)} in ${when}`)
})
test('toes and paws stay on or above the ground, and planted toes do not drift', () => {
  const a = rabbit(), box = new Box3(); let low = 0
  const check = () => { a.model.position.set(0, 0, 0); a.model.quaternion.identity(); a.model.updateMatrixWorld(true); for (const s of [-1, 1]) for (const k of ['foot', 'paw']) low = Math.min(low, box.setFromObject(a.nodes[k + s], true).min.y) }
  let k = 0; trip(a, 60, .95, 1.5, 1, () => { if (k++ % 2) check() })
  for (const mood of ['graze', 'tall', 'stretch', 'scratch', 'wash', 'rest']) { a.mood = mood; for (let i = 0; i < 90; i++) { step(a, 9 + i / 60, 1 / 60, false, 0, mood === 'graze', false); if (i % 5 === 0) check() } }
  assert.ok(low > -.0045, `${(low * 1000).toFixed(1)} thousandths under the ground`)
})
test('slow frames, nudges and moves out of sight are all calm', () => {
  const a = rabbit(), home = a.n.clone(); let t = 0
  for (const dt of [.05, .2, .5, 0]) { trip(a, 1 / (dt || .05), .95, .8, .5, () => {}); step(a, t += dt, dt, false, 0, false, false)
    assert.ok(Number.isFinite(a.model.quaternion.x + a.model.position.x + pitch(a)) && gap(a.hop.n, a.n) < .1) }
  a.n.copy(point(3, .3)); a.goal.copy(a.n); step(a, t, 1 / 60, false, 0, false, false); assert.ok(gap(a.hop.n, a.n) < 1e-9 && !a.hop.on, 'appears where it is')
  a.n.copy(home); let hops = 0
  for (let k = 0; k < 300; k++) { step(a, t += 1 / 60, 1 / 60, false, 0, false, false); if (k > 2) { a.n.copy(home).addScaledVector(a.f, k % 2 ? .0005 : 0).normalize(); hops += a.hop.on } }
  assert.equal(hops, 0, 'a nudge is not a hop')
})

import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { cloudSheep } from '../../src/meadow/cloudSheep.js'
import { bindSheep, duration, chewing } from '../../src/meadow/cloudMotion.js'
import { makeFlock, turning } from '../../src/meadow/cloudFlock.js'
import { R } from '../../src/world.js'
import { actors, addBlockers, bodyRadius, clearBlockers, insideBlocker } from '../../src/world/blockers.js'
import { COUNTRYSIDE, DESTINATION_BLOCKERS, MILL_YARD_BLOCKERS, MILL, MILL_R, RIDGE_TREE, inField, millYard } from '../../src/world/meadowLayout.js'

addBlockers('flock-test', [...COUNTRYSIDE, ...DESTINATION_BLOCKERS, ...MILL_YARD_BLOCKERS, { n: MILL, r: MILL_R / R }])
const gap = (a, b) => a.distanceTo(b) * R
const HOUR = 150 // seconds of play per game hour
const lying = s => ['sit', 'rest', 'sleep'].includes(s.action)
const herd = opts => { const flock = Array.from({ length: 4 }, () => ({ n: new Vector3(), f: new Vector3() })); return { flock, tick: makeFlock(flock, opts) } }

// ---- the pose
function rig() {
  const model = cloudSheep(), pose = bindSheep(model), at = name => model.getObjectByName(name)
  const read = () => [at('head').rotation.x, at('head').rotation.y, at('torso').rotation.x, ...['leg-1:-1', 'leg-1:1', 'leg1:-1', 'leg1:1'].map(n => at(n).rotation.x)]
  return { pose, read, at }
}
const jump = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))

test('a change of action blends instead of snapping', () => {
  const { pose, read } = rig(), dt = 1 / 30
  let clock = 0, travel = 0
  const play = (action, seconds, speed = 0, from = 0) => {
    let worst = 0, last = null
    for (let t = from; t < from + seconds; t += dt) {
      clock += dt; travel += speed * dt
      pose(action, t, clock, travel, speed)
      const now = read(); if (last) worst = Math.max(worst, jump(now, last)); else worst = play.last ? jump(now, play.last) : 0
      if (!last) play.entry = worst
      last = now
    }
    play.last = last
  }
  play('idle', 1)
  for (const [action, seconds, speed, from] of [['walk', 2.03, .143], ['eat', 2], ['idle', 1], ['sleep', 1, 0, 2.5], ['rise', .8], ['look', .7], ['walk', 1.51, .143], ['greet', 1.1], ['idle', 1]]) {
    play(action, seconds, speed, from)
    assert.ok(play.entry < .1, `${action} jumps ${play.entry.toFixed(3)}`)
  }
})
test('legs step through a turn and settle after it', () => {
  const { pose, read } = rig(), dt = 1 / 30, legs = () => read().slice(3)
  let clock = 0, moved = 0, last
  for (let i = 0; i < 60; i++) { clock += dt; pose('idle', i * dt, clock, 0, 0, 0, false, undefined, 1.5); if (last) moved = Math.max(moved, jump(legs(), last)); last = legs() }
  assert.ok(moved > .01, 'the feet move while turning')
  for (let i = 0; i < 18; i++) { clock += dt; pose('idle', 2 + i * dt, clock, 0, 0) }
  last = legs(); clock += dt; pose('idle', 2.7, clock, 0, 0)
  assert.ok(jump(legs(), last) < .002 && Math.max(...legs().map(Math.abs)) < .02, 'and rest once it stops')
})
test('a long graze keeps the head down, then lifts it to chew', () => {
  const { pose, at } = rig(), span = 10, x = t => { pose('eat', t, 5 + t, 0, 0, 0, false, span); return at('head').rotation.x }
  let up = 0; for (let t = 0; t < .1; t += 1 / 30) up = x(t)
  const seen = []; for (let t = .1; t < span; t += 1 / 30) seen.push([t, x(t)])
  for (const [t, v] of seen) {
    if (t > 1.3 && t < span - chewing) assert.ok(v > up + .4, `head down at ${t.toFixed(1)}`)
    if (t > span - 1.6) assert.ok(v < up + .15, `head up at ${t.toFixed(1)}`)
  }
})
test('a long frame neither leaps nor breaks the pose', () => {
  const { pose, read } = rig()
  pose('walk', 1, 1, .1, .143); pose('walk', 40, 40, 5.7, .143, 0, false, undefined, 0); pose('idle', 0, 90, 5.7, 0)
  assert.ok(read().every(v => Number.isFinite(v) && Math.abs(v) < 1.2))
})

// ---- the routine
let recorded
function day() {
  if (recorded) return recorded
  const { flock, tick } = herd(), dt = 1 / 20, out = { replays: 0, samples: [], closest: 9, homes: [], leave: {} }
  let last = null
  for (let i = 0; i < 24 * HOUR / dt; i++) {
    const hour = (6 + i * dt / HOUR) % 24, was = flock.map(s => [s.action, s.elapsed])
    tick(dt, hour)
    flock.forEach((s, k) => {
      if (s.action === 'sleep' && was[k][0] === 'sleep' && s.elapsed < was[k][1]) out.replays++
      if (!inField(s.n) || insideBlocker(s.n, { who: 'pet', grow: .179 })) out.outside = `${hour.toFixed(2)} sheep ${k}`
      for (const o of flock) if (o !== s) out.closest = Math.min(out.closest, gap(s.n, o.n))
    })
    const homes = flock.map(s => s.home.clone())
    if (flock.every(s => !s.leave) && (!last || gap(last[0], homes[0]) > .01)) { out.homes.push(homes); last = homes }
    if (i % 10 === 0) out.samples.push({ hour, sheep: flock.map(s => ({ n: s.n.clone(), action: s.action, down: s.action === 'eat' && s.elapsed > 1.2 && s.elapsed < s.span - chewing })) })
  }
  return recorded = out
}
const share = (list, f) => list.reduce((n, x) => n + f(x), 0) / list.length
const pasture = d => d.samples.filter(s => s.hour >= 6.5 && s.hour < 11.4 || s.hour >= 14.4 && s.hour < 19.3)

test('they stay on open grass, clear of each other', () => {
  const d = day(); assert.equal(d.outside, undefined); assert.ok(d.closest >= .389, `closest ${d.closest}`)
})
test('sleep is never replayed, and most of the night is slept', () => {
  const d = day(); assert.equal(d.replays, 0)
  const night = d.samples.filter(s => s.hour >= 21 || s.hour < 5.5)
  assert.ok(share(night, s => s.sheep.filter(o => o.action === 'sleep').length / 4) > .75)
})
test('heads are down for a good part of the grazing day', () => {
  const n = share(pasture(day()), s => s.sheep.filter(o => o.down).length / 4); assert.ok(n > .2, `heads down ${n.toFixed(2)}`)
})
test('by day they are loose and uneven, never one unit', () => {
  const p = pasture(day()), near = s => s.sheep.map(a => Math.min(...s.sheep.filter(b => b !== a).map(b => gap(a.n, b.n))))
  const mean = share(p, s => near(s).reduce((a, b) => a + b) / 4); assert.ok(mean > 1.1, `nearest neighbour ${mean.toFixed(2)}`)
  const bunched = share(p, s => +(Math.max(...s.sheep.flatMap(a => s.sheep.map(b => gap(a.n, b.n)))) < 1.9)); assert.ok(bunched < .1, `bunched ${bunched.toFixed(2)}`)
  assert.ok(share(p, s => +(Math.min(...near(s)) < .75)) > .01, 'yet pairs still meet')
})
test('each pasture has its own arrangement', () => {
  const shapes = day().homes.map(h => h.flatMap((a, i) => h.slice(i + 1).map(b => gap(a, b).toFixed(1))).join())
  assert.ok(shapes.length >= 6); assert.ok(new Set(shapes).size >= shapes.length - 1)
})
test('they set off and lie down one after another, and one keeps watch at midday', () => {
  const { flock, tick } = herd(), dt = 1 / 20, left = {}, down = {}
  for (let i = 0; i < 60 / dt; i++) tick(dt, 11.3)
  const from = flock.map(s => s.n.clone())
  let up = 0, n = 0
  for (let i = 0; i < 300 / dt; i++) {
    tick(dt, 12)
    flock.forEach((s, k) => { if (gap(s.n, from[k]) > .6) left[k] ??= i * dt; if (lying(s)) down[k] ??= i * dt })
    if (i * dt > 120) { n++; up += flock.some(s => !lying(s)) }
  }
  const spread = o => Math.max(...Object.values(o)) - Math.min(...Object.values(o))
  assert.equal(Object.keys(left).length, 4); assert.ok(spread(left) > 5, `left over ${spread(left)} s`)
  assert.ok(spread(down) > 5, `lay down over ${spread(down)} s`); assert.ok(up / n > .8, `watched ${(up / n).toFixed(2)}`)
})
test('rain sends everyone to the tree without waiting for a turn', () => {
  const { flock, tick } = herd(), dt = 1 / 20
  for (let i = 0; i < 90 / dt; i++) tick(dt, 10)
  for (let i = 0; i < 6 / dt; i++) tick(dt, 10, true)
  assert.ok(flock.every(s => s.route.length || gap(s.n, s.home) < .9), 'all on their way')
  for (let i = 0; i < 60 / dt; i++) tick(dt, 10, true)
  assert.ok(flock.every(s => gap(s.n, RIDGE_TREE.n) < 2.4), 'all sheltered')
})
test('a world that opens at night finds them asleep under the tree', () => {
  const { flock, tick } = herd(); tick(.05, 23)
  assert.ok(flock.every(s => lying(s) && gap(s.n, RIDGE_TREE.n) < 2.4))
})
test('no sheep paces the night away, however the evening left them', () => {
  for (let k = 0; k < 24; k++) {
    const { flock, tick } = herd({ spacing: 1.1 + (k % 6) * .16, graze: .5 + Math.floor(k / 6) * .15 }), dt = 1 / 20
    for (let i = 0; i < (40 + k * 7) / dt; i++) tick(dt, 19.2)
    for (let i = 0; i < 260 / dt; i++) tick(dt, 19.6 + i * dt / HOUR)
    assert.ok(flock.every(s => lying(s) && gap(s.n, RIDGE_TREE.n) < 2.6), `evening ${k}: ${flock.map(s => s.action)}`)
  }
})
test('a held or visited sheep takes no grazing steps', () => {
  const { flock, tick } = herd(), s = flock[0]; tick(.05, 10)
  tick.play(s, 'eat', 9); s.visit = 'player'; const at = s.n.clone()
  for (let i = 0; i < 160; i++) tick(.05, 10)
  assert.ok(gap(s.n, at) < 1e-9)
})
// one frame as CloudFlock.jsx runs it: the routine, then room for whoever else stands there
const live = (tick, flock) => { tick(.05, 10); for (const s of flock) actors.place(s, s.n, bodyRadius.sheep, p => !insideBlocker(p, { who: 'pet', grow: .16 })) }
const ahead = (s, d) => s.n.clone().addScaledVector(s.f, d / R).normalize()
test('a sheep never circles a rabbit that rests where it is going', () => {
  for (const legs of [1, 2]) for (const [off, side] of [[0, 0], [.2, 0], [0, .2]]) {
    actors.clear(); const { flock, tick } = herd(), s = flock[0], rabbit = {}
    for (let i = 0; i < 40; i++) live(tick, flock)
    let goal; for (let k = 0; k < 24 && !goal; k++) { s.f.applyAxisAngle(s.n, .26); const p = ahead(s, 1); if (tick.go(s, p, 'eat') && s.route.length === 1) goal = p }
    assert.ok(goal, 'somewhere to go')
    const by = new Vector3().crossVectors(s.n, s.f), at = goal.clone().addScaledVector(s.f, off / R).addScaledVector(by, side / R).normalize()
    if (legs === 2) s.route.push(ahead(s, 1.6)) // the taken place is a bend on the way
    actors.place(rabbit, at, .077); let met = false, after = 0
    for (let i = 0; i < 1200; i++) { live(tick, flock); if (!s.route.length) { if (met) break; continue } met ||= actors.touched(s) === rabbit; if (met) after += .05 }
    assert.ok(met && after < 5, `${legs} legs, rabbit ${off} ${side}: walked on for ${after.toFixed(1)} s after meeting it`)
  }
  actors.clear()
})
test('a sheep picks a spot nobody is in, but one in care may still take its short step', () => {
  actors.clear(); const { flock, tick } = herd(), s = flock[0]; tick(.05, 10)
  let goal; for (let k = 0; k < 24 && !goal; k++) { s.f.applyAxisAngle(s.n, .26); const p = ahead(s, .8); if (tick.go(s, p)) goal = p }
  assert.ok(goal); s.route = []; actors.place({}, goal, .077)
  assert.equal(tick.go(s, goal), false); s.visit = 'player'; assert.equal(tick.go(s, goal), true); actors.clear()
})
test('a pasture on top of a tree is moved to clear ground', () => {
  addBlockers('flock-grove', Array.from({ length: 40 }, (_, i) => ({ n: millYard(-4.8 + (i % 8) * .7, -2 + Math.floor(i / 8) * .7).n, r: .1 / R, what: 'testTree' })))
  const { flock, tick } = herd()
  for (const hour of [7, 9, 11, 15, 17, 18.5]) { for (let i = 0; i < 1200; i++) tick(.05, hour); for (const s of flock) assert.equal(insideBlocker(s.home, { who: 'pet', grow: .2 }), null, `${hour}`) }
  clearBlockers('flock-grove')
})
test('turning reports the signed yaw rate once per step', () => {
  const s = { n: new Vector3(0, 1, 0), f: new Vector3(0, 0, 1) }; turning(s, .05); s.f.applyAxisAngle(s.n, .05)
  assert.ok(Math.abs(turning(s, .05) - 1) < 1e-6); assert.ok(Math.abs(turning(s, .05)) < 1e-9)
})
test('grazing gives a longer span than the old single dip', () => { assert.ok(duration.eat >= 8) })

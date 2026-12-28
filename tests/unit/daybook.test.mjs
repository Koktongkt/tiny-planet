import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { R } from '../../src/world.js'
import { daybook, dayPlan, dayRoute, asleep, dayOf, lateNight } from '../../src/npc/daybook.js'
import { hobbySound, KICK, KICK_AT } from '../../src/animation/hobby.js'
import { hobbySounds, renderHobby } from '../../src/audio/hobbyClips.js'
import { entersWater } from '../../src/world/playerWater.js'
import { crossesMarketFence } from '../../src/world/square.js'
import { crossesYardFence, inYard } from '../../src/home/fenceWorld.js'
import { periodAt } from '../../src/talk/state.js'
import { stops } from '../../src/npc/lakeVisits.js'
import { PROFILES } from '../../src/talk/profiles.js'

const TAU = Math.PI * 2, HOUR = 3600, keys = ['cap boy', 'tall teen'], speed = { 'cap boy': 0.129, 'tall teen': 0.228 } // their own strides, units a second
// live a stretch of days at walking pace, in quarter seconds
function live(key, from, days, { wet = () => false, extra = () => ({}) } = {}) {
  const book = daybook(key), log = [], state = { cur: null }, dt = 0.25
  for (let i = 0; i < days * HOUR / dt; i++) {
    const a = from + i * dt * TAU / HOUR, c = { a, day: dayOf(a) + 1, per: periodAt(a), wet: wet(a), dt, held: false, cur: state.cur, her: null, friend: false, lake: null, ...extra(a, book) }
    const p = book.step(c)
    state.cur ??= p.n.clone()
    const gap = state.cur.angleTo(p.n) * R, moving = gap > 0.015
    if (moving) state.cur.lerp(p.n, Math.min(1, speed[key] * dt / gap)).normalize()
    book.show({ moving, arrived: !moving, talking: c.held, gap: 0, dt })
    const e = log.at(-1)
    if (!e || e.id !== book.activity) log.push({ id: book.activity, a, day: dayOf(a), stage: p.stage, poses: new Set([book.out.pose]), secs: 0 })
    const now = log.at(-1); now.poses.add(book.out.pose); if (p.stage !== 'walk') { now.stage = p.stage; now.secs += dt }
  }
  return log
}

test('every activity ends, none repeats straight away, and each day runs in its own order', () => {
  for (const key of keys) {
    const log = live(key, 4.3, 6)
    log.forEach((e, i) => { if (i) assert.notEqual(e.id, log[i - 1].id, key); if (e.id !== 'home') assert.ok(e.secs < 240, `${e.id} took ${e.secs} s`) })
    const days = [0, 1, 2, 3, 4, 5].map(d => log.filter(e => e.day === d && e.id !== 'home').map(e => e.id))
    for (const d of days) { assert.ok(d.length >= 9, `${key}: ${d}`); assert.ok(new Set(d).size >= 5, `${key}: ${d}`) }
    assert.equal(new Set(days.map(d => d.slice(0, 7).join())).size, 6)
    const poses = new Set(log.flatMap(e => [...e.poses]))
    assert.ok(poses.size >= (key === 'cap boy' ? 8 : 6), [...poses].join())
  }
})
test('both sleep at home, with a late night every third day', () => {
  for (const key of keys) for (let d = 0; d < 6; d++) {
    const dawn = 4.3 + d * TAU
    assert.ok(asleep(key, dawn + 5.3) && asleep(key, dawn + 6.2) && asleep(key, dawn + 0.01))
    assert.ok(!asleep(key, dawn + 1.2) && !asleep(key, dawn + 3))
    assert.equal(asleep(key, dawn + 4.3), !lateNight(key, d))
  }
  assert.ok(![0, 1, 2].some(d => keys.every(k => lateNight(k, d))))
})
test('rain sends them under the eaves and indoors, and out again after', () => {
  for (const key of keys) {
    const log = live(key, 5.8, 0.35, { wet: a => a > 6.1 && a < 6.9 })
    const wet = log.filter(e => e.a > 6.12 && e.a < 6.9).map(e => e.id)
    assert.ok(wet.length > 2 && wet.every(id => ['snail', 'sketch-eaves', 'indoors'].includes(id)), wet.join())
    assert.ok(!['snail', 'sketch-eaves', 'indoors'].includes(log.at(-1).id))
  }
})
test('a chat holds the clock, and the shy ones hide it first', () => {
  for (const [key, first, friend, second] of [['cap boy', 'hide', false, 'jar'], ['tall teen', 'hug', true, 'show'], ['tall teen', 'hug', false, 'sketch']]) {
    const book = daybook(key), cur = { v: null }, seen = []
    let held = 0, near = 0
    for (let i = 0; i < 9000; i++) {
      const c = { a: 5.7, day: 3, per: 'day', wet: false, dt: 0.1, held: false, cur: cur.v, her: null, friend, lake: null }
      const shy = book.out.pose === (key === 'cap boy' ? 'jar' : 'sketch')
      if (shy && !near && i > 300) near = i
      if (near) c.her = cur.v.clone().addScaledVector(cur.v.clone().cross({ x: 0, y: 1, z: 0 }), 0.04)
      const p = book.step(c); cur.v = p.n.clone(); book.show({ moving: false, arrived: true, talking: false, gap: 0, dt: 0.1 })
      if (near && seen.at(-1) !== book.out.pose) seen.push(book.out.pose)
      const k = seen.indexOf(first)
      if (k >= 0 && seen.length > k + 1) break
      if (k >= 0 && !held && near) { // she speaks to him mid-secret: nothing moves on until they finish
        const t = book.out.t; for (let j = 0; j < 80; j++) book.step({ ...c, held: true })
        assert.equal(book.out.t, t); held = 1
      }
    }
    const k = seen.indexOf(first)
    assert.ok(k >= 0, `${key}: ${seen}`); assert.equal(seen[k + 1], second)
  }
})
test('an invited lake visit happens once, then the day goes on', () => {
  for (const key of keys) {
    const log = live(key, 5.8, 0.2, { extra: () => ({ day: 4, lake: stops[key] }) })
    assert.equal(log.filter(e => e.id === 'lake').length, 1); assert.equal(log[0].id, 'lake'); assert.ok(log[0].secs > 0.75 * stops[key].dur && log.length > 3)
  }
})
test('walks between stops keep to dry ground and use the market gate', () => {
  for (const key of keys) {
    const all = [...new Set([...Object.values(dayPlan(key)).flat().map(s => s.n), stops[key].n])]
    for (const from of all) for (const to of all) if (from !== to) {
      let n = from
      for (const next of dayRoute(from, to, (a, b) => [b])) { assert.ok(!entersWater(n, next), `${key} wades`); assert.ok(!crossesMarketFence(n, next), `${key} climbs the fence`); n = next }
      assert.ok(n.distanceTo(to) < 1e-9)
    }
    // the walker hands over the same live vector every time
    const cur = all[0].clone()
    for (const to of all) { let n = cur.clone(); for (const next of dayRoute(cur, to, (a, b) => [b])) { assert.ok(!entersWater(n, next), key); n = next } cur.copy(to) }
  }
})
test('every activity has lines of its own, and every pose is drawn', () => {
  const rig = readFileSync(new URL('../../src/characters/rig/activities.js', import.meta.url), 'utf8')
  for (const key of keys) {
    const stages = new Set(Object.values(dayPlan(key)).flat().map(s => s.stage)); stages.delete('inside')
    for (const s of stages) assert.ok(PROFILES[key].lines[s]?.length >= 2, `${key} ${s}`)
    for (const e of live(key, 4.3, 2)) for (const pose of e.poses) assert.match(rig, new RegExp(`\\n  ${pose}: \\{`))
  }
})
test('sounds follow the pose clock and are made in code', () => {
  const kicks = []
  for (let t = 0; t < 8; t += 0.02) { const s = hobbySound({ pose: 'kick', t, u: t / 8 }); if (s && s.join() !== kicks.at(-1)?.s) kicks.push({ s: s.join(), t }) }
  assert.equal(kicks.length, 6); kicks.forEach((k, i) => assert.ok(Math.abs(k.t - KICK_AT - i * KICK) < 0.03))
  assert.equal(hobbySound({ pose: 'paint', t: 1, u: 0, talking: true }), undefined)
  for (const name of hobbySounds) for (let v = 0; v < 3; v++) { const x = renderHobby(name, v); assert.ok(x.every(Number.isFinite)); assert.ok(Math.max(...x) <= 0.81 && Math.abs(x.at(-1)) < 1e-6) }
})
test('nobody stops in her yard or walks through her fence', () => {
  const nav = (a, b) => [b]
  for (const key of keys) {
    const plan = Object.values(dayPlan(key)).flat()
    for (const s of plan) assert.ok(!inYard(s.n), `${key} ${s.stage} stands in her yard`)
    for (const a of plan) for (const b of plan) {
      let from = a.n
      for (const to of dayRoute(a.n, b.n, nav)) { assert.ok(!crossesYardFence(from, to), `${key}: ${a.stage} to ${b.stage}`); from = to }
    }
  }
})

// The meadow follows the village diary: visitors come, stay and go by the clock (src/meadow/meadowCompany.js).
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { Vector3 } from 'three'
register('./_jsx-loader.mjs', import.meta.url)
globalThis.location ??= { search: '?nosave' }; globalThis.window ??= globalThis
const { millYard } = await import('../../src/world/meadowLayout.js')
const { actors, bodyRadius } = await import('../../src/world/blockers.js')
const { COMPANY } = await import('../../src/npc/neighbours.js')
const { makeFlock } = await import('../../src/meadow/cloudFlock.js')
const { gap, reservations } = await import('../../src/meadow/animalVisits.js')
const { company, outings, lastStart } = await import('../../src/meadow/meadowCompany.js')

const KIDS = ['toddler', 'big sister'], PACE = 2.5 // seconds in a game minute
const booking = (name, who, walk = 32) => ({ name, who, walk, day: 4, from: 100, back: 100 + 2 * walk + 32 })
/** the meadow, some people a walk away from it, and a clock that runs */
function meadow(visits, { at = 99, far = 12, solid = false } = {}) {
  actors.clear()
  const flock = Array.from({ length: 4 }, (_, i) => ({ n: new Vector3(), f: new Vector3(), id: 'wool-sheep-' + i, pos: new Vector3() })), drive = makeFlock(flock)
  const cast = company({ player: null, flock, drive, slots: reservations(flock, drive) }, false)
  const people = [...new Set(visits.flatMap(b => b.who)), 'genji', 'miller girl'].map((key, i) => {
    const near = key === 'genji' || key === 'miller girl', n = millYard(near ? 3 : far, near ? 2 : i * .4).n
    return { key, w: { mill: near || undefined }, st: {}, n: n.clone(), home: n, ready: true, hold: false }
  })
  const now = { day: 4, minute: at, visits, wet: false, busy: null }, by = key => people.find(p => p.key === key)
  function step(dt = .05, near = false) {
    now.minute += dt / PACE
    drive(dt, 6 + now.minute / 60, false, false, millYard(0, 0).n)
    cast.tick(dt, 6 + now.minute / 60, false, near, now)
    for (const p of people) { const go = cast.move(p, dt, (a, b) => [b], p.hold); p.away = !!go; if (go) { if (solid) actors.place(p, go.n, bodyRadius.villager); p.n.copy(go.n) } }
  }
  const until = (minute, near, look) => { while (now.minute < minute) { step(.05, near); look?.() } }
  return { cast, flock, now, by, step, until, home: key => gap(by(key).n, by(key).home) < .05 }
}
test('a booked visit runs from the first step to the last, with nobody watching', () => {
  const b = booking('discover', KIDS), m = meadow([b]); let shown = 0, longest = 0, run = 0
  m.until(b.from - .1); assert.ok(!m.cast.guests[0] && !m.by('toddler').away)
  m.until(b.back - b.walk, false, () => { run = m.by('toddler').st.meadowMoment ? run + .05 : 0; shown += run > 0 ? .05 : 0; longest = Math.max(longest, run) })
  assert.ok(shown > 25, `busy for ${shown.toFixed(0)} s`); assert.ok(longest < 15.2, 'with quiet moments in between')
  m.until(b.back); for (const key of KIDS) { assert.ok(m.home(key), key); assert.ok(!m.by(key).away, 'back to their own day') }
  m.until(b.back + 60); assert.ok(!m.cast.guests[0], 'and it does not start again')
})
test('rain sends everyone home and the visit is not made up later that day', () => {
  const b = booking('kite', KIDS, 24), m = meadow([b])
  m.until(b.from + 30); assert.ok(m.cast.guests[0].time > 0 && m.cast.guests[0].kite)
  m.now.wet = true; m.step(); assert.ok(!m.cast.guests[0] && !m.by('toddler').st.meadowMoment)
  m.now.wet = false; m.until(b.back + 5); for (const key of KIDS) assert.ok(m.home(key), key); assert.ok(!m.cast.guests[0])
})
test('after a reload partway through, people come only if it is still worth the walk', () => {
  const b = booking('butterfly', ['basket girl'])
  const soon = meadow([b], { at: lastStart(b) - 3 }); soon.until(lastStart(b)); assert.ok(soon.cast.guests[0])
  const late = meadow([b], { at: lastStart(b) + 1 }); late.until(b.back + 10, false, () => assert.ok(!late.by('basket girl').away))
})
test('a jump of the clock ends the visit', () => {
  const b = booking('herbs', ['old lady']), m = meadow([b])
  m.until(b.from + 20); m.now.day = 5; m.now.minute = 0; m.now.visits = []; m.step(); assert.ok(!m.cast.guests[0])
  for (let i = 0; i < 2000; i++) m.step(); assert.ok(m.home('old lady'))
})
test('someone held up in conversation leaves late and is still back on time', () => {
  const b = booking('ridge', ['grandpa']), m = meadow([b], { far: 14 }); m.by('grandpa').hold = true
  m.until(b.from + 8); assert.ok(!m.by('grandpa').away); m.by('grandpa').hold = false
  m.until(b.back); assert.ok(m.home('grandpa'))
})
test('several parties can be here at once, each with its own time and spot', () => {
  const list = [booking('butterfly', ['basket girl'], 26), { ...booking('kite', KIDS, 24), from: 110 }, booking('ridge', ['grandpa'], 22)], m = meadow(list); let most = 0
  m.until(200, true, () => { most = Math.max(most, m.cast.guests.filter(g => g.time > 0).length) })
  assert.equal(most, 3); for (const b of list) for (const key of b.who) assert.ok(m.home(key), key)
  const sheep = millYard(-1, 0).n, fixed = ['kite', 'butterfly', 'herbs', 'notes', 'ridge'].map(n => Object.values(outings[n](sheep))[0].n)
  fixed.forEach((n, i) => fixed.slice(0, i).forEach(o => assert.ok(gap(n, o) > .8)))
})
test('someone who is sitting stands up before they walk', () => {
  const b = booking('ridge', ['grandpa']), m = meadow([b]), ishi = m.by('grandpa'); Object.assign(ishi.st, { act: 'sit', actW: 1 })
  m.until(b.from + 2); assert.ok(gap(ishi.n, ishi.home) < 1e-6)
  ishi.st.actW = .02; m.until(b.from + 3); assert.ok(gap(ishi.n, ishi.home) > .1)
})
test('people standing about on the way are walked round, there and back', () => {
  const b = booking('ridge', ['grandpa']), m = meadow([b], { solid: true }), ishi = m.by('grandpa'), to = Object.values(outings.ridge())[0].n
  const on = (side, ahead) => { const n = ishi.home.clone().lerp(to, .5).normalize(), way = to.clone().sub(ishi.home).projectOnPlane(n).normalize(); return n.clone().addScaledVector(way.clone().cross(n), side / 10.4).addScaledVector(way, ahead / 10.4).normalize() }
  // friends in a half circle in the middle of the way, open towards him, too close together to slip between
  const chat = [[0, .3], [-.24, .2], [.24, .2], [-.34, -.02], [.34, -.02]].map(([x, z], i) => ({ key: 'friend' + i, st: { move: 0 }, w: {}, ready: true, n: on(x, z), velocity: new Vector3() }))
  try {
    COMPANY.push(...chat); for (const p of chat) actors.place(p, p.n.clone(), bodyRadius.villager)
    m.until(b.from + b.walk); assert.ok(gap(ishi.n, to) < .05, `${gap(ishi.n, to).toFixed(2)} from the ridge`)
    m.until(b.back); assert.ok(m.home('grandpa'), 'home again')
  } finally { COMPANY.length = 0; actors.clear() }
})
test('nobody leaves while they are needed where they are', () => {
  const b = booking('herbs', ['old lady']), m = meadow([b]); let waiting = true; m.now.busy = key => waiting && key === 'old lady'
  m.until(b.from + 10); assert.ok(!m.by('old lady').away)
  waiting = false; m.step(); assert.ok(m.by('old lady').away)
})
test('a visit waits a while for a free sheep', () => {
  const b = booking('momo', KIDS), m = meadow([b]); m.flock.forEach(s => { s.held = true })
  m.until(b.from + 5); assert.ok(!m.cast.guests[0])
  m.flock[2].held = false; m.until(b.from + 8); assert.equal(m.cast.guests[0]?.s, m.flock[2])
  m.until(b.back); assert.ok(!m.flock[2].visit, 'the sheep is let go')
})
test("the mill's two carry on with their turns beside a visit, never on the same spot", () => {
  const b = booking('butterfly', ['basket girl'], 26), m = meadow([b]), names = new Set(); let together = 0
  m.until(b.back, true, () => {
    const { turn, guests: [visit] } = m.cast
    if (!turn || !visit) return
    together++; names.add(turn.name)
    for (const p of Object.values(turn.stops)) for (const q of Object.values(visit.stops)) assert.ok(gap(p.n, q.n) >= .5, `${turn.name} beside ${visit.name}`)
  })
  assert.ok(together > 200 && names.size > 2, [...names].join()); assert.ok(!names.has('flowers'))
  m.now.wet = true; m.step(.05, true); assert.ok(!m.cast.turn, 'and they stay in when it is wet')
})
test('without a clock nobody is booked, and every visit has a place to stand', () => {
  const m = meadow([booking('ridge', ['grandpa'])]); m.now.visits = []; m.until(300, false); assert.ok(!m.cast.guests[0])
  const sheep = millYard(-1, 0).n
  for (const [name, plan] of Object.entries(outings)) { const spots = Object.values(plan(sheep)); if (spots.length > 1) assert.ok(gap(spots[0].n, spots[1].n) > .25, name) }
  actors.clear()
})
test('a gesture eases in and out, and never jumps partway', async () => {
  const { gesture } = await import('../../src/meadow/meadowCompany.js'), parts = ['chest', 'head', 'upR', 'foR', 'root']
  for (const k of ['butterfly', 'herbs', 'notes', 'ridge', 'kite', 'family', 'discover', 'momo']) {
    let last = null
    for (let t = 1 / 60; t <= 15; t += 1 / 60) {
      const B = Object.fromEntries(parts.map(p => [p, { rotation: new Vector3(), position: new Vector3() }]))
      gesture(B, { meadowMoment: k, momentTime: t, momentLeft: 15 - t }, 1)
      const pose = parts.flatMap(p => [...B[p].rotation, ...B[p].position]), was = last || pose.map(() => 0); last = pose
      pose.forEach((v, i) => assert.ok(Math.abs(v - was[i]) < .09, `${k} at ${t.toFixed(2)} s`))
    }
    assert.ok(last.every(v => Math.abs(v) < .08), `${k} ends at rest`)
  }
})

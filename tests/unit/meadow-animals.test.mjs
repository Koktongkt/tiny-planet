import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { Vector3 } from 'three'
register('./_jsx-loader.mjs', import.meta.url) // the prompts' anchors reach the scene's planet through a React file
globalThis.location ??= { search: '?nosave' }; globalThis.window ??= globalThis; window.flockGrass = Array.from({ length: 9 }, () => new Vector3())
const { millYard, MILL_YARD_BLOCKERS, COUNTRYSIDE, DESTINATION_BLOCKERS, HOLLOWS, inField } = await import('../../src/world/meadowLayout.js')
const { actors, addBlockers, insideBlocker } = await import('../../src/world/blockers.js')
const { MEADOW_HOMES, PATCH, nearest } = await import('../../src/meadow/meadowHomes.js')
const { makeFlock } = await import('../../src/meadow/cloudFlock.js')
const { wildlife } = await import('../../src/meadow/wildlife.js')
const { gap, reservations } = await import('../../src/meadow/animalVisits.js')
addBlockers('meadow', [...COUNTRYSIDE, ...MILL_YARD_BLOCKERS, ...DESTINATION_BLOCKERS])

function field(at = [0, -.6]) {
  actors.clear()
  const flock = Array.from({ length: 4 }, (_, i) => ({ n: new Vector3(), f: new Vector3(), id: 'wool-sheep-' + i, pos: new Vector3() })), tick = makeFlock(flock)
  const P = { ...millYard(...at), h: 0, move: 0, gs: 0, face: new Vector3() }, visits = { player: P, flock, drive: tick, slots: reservations(flock, tick), pip: { current: null, stop() {} } }, m = wildlife(visits, false); m.init()
  const step = (hour = 10, rain = false) => { tick(.05, hour, rain, false, P.n); m.update(.05, hour, rain) }
  return { m, P, flock, visits, step, end() { m.dispose(); actors.clear() } }
}
test('five rabbits and six songbirds live well apart, on open grass', () => {
  const rabbits = MEADOW_HOMES.filter(h => h.kind === 'rabbit'), birds = MEADOW_HOMES.filter(h => h.kind === 'bird'); assert.equal(rabbits.length, 5); assert.equal(birds.length, 6)
  const at = h => millYard(...h.at).n
  for (const h of MEADOW_HOMES) { assert.ok(inField(at(h)) && !insideBlocker(at(h), { who: 'pet', grow: .1 }), h.name); assert.ok(HOLLOWS.every(q => gap(q, at(h)) > .5), h.name) }
  for (const a of rabbits) for (const b of rabbits) if (a !== b) assert.ok(gap(at(a), at(b)) > 2, `${a.name} ${b.name}`)
  const far = Math.max(...MEADOW_HOMES.flatMap(a => MEADOW_HOMES.map(b => gap(at(a), at(b))))); assert.ok(far > 7, `spread ${far.toFixed(1)}`)
})
test('each keeps to its own patch and its own time, and never stands in anything', () => {
  const f = field(), roam = {}, moods = {}, away = {}; let guests = 0
  f.m.event // the shared moments run too
  for (let i = 0; i < 24000; i++) { f.step(); if (i % 5) continue
    for (const a of f.m.animals) { assert.ok(Math.abs(a.n.length() - 1) < 1e-6 && Number.isFinite(a.model.quaternion.x)); if (a.range > 7) continue
      if (a.air < .012 && !(a.lift > 0) && !a.riding) assert.ok(!insideBlocker(a.n, { who: 'pet' }), `${a.name} inside ${insideBlocker(a.n, { who: 'pet' })?.what}`)
      if (a.rabbit) { (moods[a.i] ||= []).push(a.mood); if (a.guest) guests++; else if (!f.m.event && a.away <= 0) { roam[a.i] = Math.max(roam[a.i] || 0, gap(a.n, a.home)); away[a.i] = (away[a.i] || 0) + (gap(a.n, a.home) > PATCH * 1.05) } }
      for (const b of f.m.animals) if (a.i < b.i && a.air < .012 && b.air < .012 && !a.lift && !b.lift && !a.riding && !b.riding) assert.ok(gap(a.n, b.n) >= a.r + b.r - .002, `${a.name} and ${b.name}`) } }
  assert.ok(guests > 0, 'neighbours call on each other')
  const share = (i, m) => moods[i].filter(x => x === m).length / moods[i].length
  assert.ok(share(2, 'rest') > .3 && share(2, 'rest') > share(4, 'rest') * 2, 'the sleepy one sleeps'); assert.equal(new Set(Object.values(moods).map(x => x.slice(0, 900).join())).size, Object.keys(moods).length)
  for (const i in away) assert.ok(away[i] / moods[i].length < .15, `rabbit ${i} strays ${away[i]}`); f.end()
})
test('rabbits sit up, scratch, wash and stretch after a doze, and only the bold and the racer leap, now and then', () => {
  const f = field(), seen = {}, leaps = {}, before = {}; let secs = 0
  for (let i = 0; i < 24000; i++) { f.step(); secs += .05
    for (const a of f.m.animals) { if (!a.rabbit || a.range > 7) continue
      if (a.mood === 'stretch' && before[a.i] !== 'stretch') assert.equal(before[a.i], 'rest', 'a stretch follows a doze')
      if (a.hop.leap && !a.leaping) leaps[a.name] = (leaps[a.name] || 0) + 1
      a.leaping = a.hop.leap; before[a.i] = a.mood; (seen[a.name] ||= new Set()).add(a.mood) } }
  for (const [name, moods] of Object.entries(seen)) for (const m of ['graze', 'tall', 'scratch', 'wash', 'rest', 'stretch']) assert.ok(moods.has(m), `${name} never does ${m}`)
  for (const name of ['bold', 'racer']) assert.ok(leaps[name] >= 2 && secs / leaps[name] > 40, `${name} leaps ${leaps[name]} times in ${secs | 0} s`)
  assert.deepEqual(Object.keys(leaps).sort(), ['bold', 'racer']); f.end()
})
test('birds fly between the grass and their lookouts, pairs together', () => {
  const f = field([-2.2, 1.9]); let flown = new Set(), high = 0
  for (let i = 0; i < 16000; i++) { f.step(); for (const a of f.m.animals) { if (a.flight) flown.add(a.i); if (a.lift > .2 && !a.flight && !a.riding) { high++; assert.ok(gap(a.n, a.home) < 4) } } }
  assert.ok([7, 8, 9].every(i => flown.has(i)), [...flown].join()); assert.ok(high > 0, 'the ridge loner uses the hay'); assert.ok(gap(f.m.animals[7].n, f.m.animals[8].n) < 2.2); f.end()
})
test('shared moments call only on animals in reach, and nothing crosses the field for one', () => {
  for (const at of [[0, -.6], [-2.9, 2.6], [3.4, .9], [-2.2, -2.8]]) { const f = field(at), seen = new Set(), was = new Map()
    for (let i = 0; i < 9000; i++) { f.step(); const e = f.m.event; if (e && !seen.has(e)) { seen.add(e); if (e.rider) assert.ok(gap(e.from, e.s.n) < 4.01); if (e.pair) assert.ok(gap(e.pair[0].n, e.pair[1].n) < 1.4) }
      for (const a of f.m.animals) { const w = was.get(a.i); if (w && a.range < 7) assert.ok(gap(w, a.n) < .25, `${a.name} jumped ${gap(w, a.n).toFixed(2)} in ${e?.name}`); (w || was.set(a.i, new Vector3()).get(a.i)).copy(a.n) } }
    assert.ok(seen.size > 0, `something happens at ${at}`); f.end() }
  const list = [{ rabbit: true, n: millYard(0, 0).n }, { rabbit: true, n: millYard(3, 0).n }]; assert.equal(nearest(list, true, millYard(2.6, 0).n, 1), list[1]); assert.equal(nearest(list, true, millYard(1.4, 0).n, 1), null); assert.equal(nearest(list, false, millYard(0, 0).n, 9), null)
})
test('only the five nearest part the grass, and rain sends everyone home', () => {
  const f = field(); for (let i = 0; i < 60; i++) f.step()
  const slots = f.m.animals.filter(a => a.slot !== undefined).map(a => a.slot); assert.ok(slots.length <= 5 && slots.every(s => s >= 4 && s <= 8) && new Set(slots).size === slots.length)
  f.step(10, true); assert.equal(f.m.group.visible, false); assert.ok(f.m.animals.every(a => a.slot === undefined)); f.step(); assert.equal(f.m.group.visible, true); f.end()
})

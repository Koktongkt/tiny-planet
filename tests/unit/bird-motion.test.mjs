import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { Vector3 } from 'three'
register('./_jsx-loader.mjs', import.meta.url)
globalThis.location ??= { search: '?nosave' }; globalThis.window ??= globalThis; window.flockGrass = Array.from({ length: 9 }, () => new Vector3())
const { R } = await import('../../src/world.js')
const { millYard, MILL_YARD_BLOCKERS, COUNTRYSIDE, DESTINATION_BLOCKERS } = await import('../../src/world/meadowLayout.js')
const { actors, addBlockers, insideBlocker } = await import('../../src/world/blockers.js')
const { makeFlock } = await import('../../src/meadow/cloudFlock.js')
const { wildlife } = await import('../../src/meadow/wildlife.js')
const { gap, reservations } = await import('../../src/meadow/animalVisits.js')
const { planFlight, alongFlight, peck } = await import('../../src/meadow/birdMotion.js')
const { critter, step } = await import('../../src/meadow/meadowMotion.js')
const { groveTrees } = await import('../../src/world/forestLayout.js'), { HOUSES } = await import('../../src/world/village.js')
const { forestWildlife } = await import('../../src/world/forestWildlife.js'), { chooseClimbTrees, canopy } = await import('../../src/world/climbTrees.js')
addBlockers('meadow', [...COUNTRYSIDE, ...MILL_YARD_BLOCKERS, ...DESTINATION_BLOCKERS])

// The bug KT saw: wings out, going nowhere. Watches how far a bird with spread wings gets in each second.
function watcher(dt) {
  const seen = new Map(), n = Math.round(1 / dt), out = { worst: 9, aloft: 0 }
  out.see = a => {
    let h = seen.get(a); if (!h) seen.set(a, h = [])
    if (!a.model.visible || !a.nodes.spread1.visible) { h.length = 0; return }
    out.aloft++; h.push(a.model.position.clone()); if (h.length > n + 1) h.shift()
    if (h.length > n) out.worst = Math.min(out.worst, h[0].distanceTo(h[n]))
  }
  return out
}
function field(at) {
  actors.clear()
  const flock = Array.from({ length: 4 }, (_, i) => ({ n: new Vector3(), f: new Vector3(), id: 'wool-sheep-' + i, pos: new Vector3() })), tick = makeFlock(flock)
  const P = { ...millYard(...at), h: 0, move: 0, gs: 0, face: new Vector3() }, m = wildlife({ player: P, flock, drive: tick, slots: reservations(flock, tick), pip: { current: null, stop() {} } }, false); m.init()
  return { m, flock, step() { tick(.05, 10, false, false, P.n); m.update(.05, 10, false) }, end() { m.dispose(); actors.clear() } }
}
test('a flight starts and ends exactly where planned, and slows before it lands, at any frame rate', () => {
  for (const fps of [20, 60, 120]) for (const d of [.2, 1, 3]) {
    const f = planFlight(d, { from: .1, to: .3, side: .2 }); let last = 0, fast = 0, i = 0, before = 0
    while (!alongFlight(f, 1 / fps) && i++ < 2000) { assert.ok(f.m >= last - 1e-9 && f.up > .09); before = f.m - last; fast = Math.max(fast, before); last = f.m }
    assert.ok(Math.abs(f.m - 1) < 1e-9 && Math.abs(f.up - .3) < 1e-9 && Math.abs(f.out) < 1e-9); assert.ok(before < fast * .6, `${before} ${fast}`)
  }
})
test('no meadow bird ever hangs in the air: gusts carry it somewhere and set it down on open grass', () => {
  for (const at of [[-2.2, 1.9], [2.2, 1]]) {
    const f = field(at), w = watcher(.05), moved = []; let from = null, event = null
    for (let i = 0; i < 14000; i++) {
      f.step(); const birds = f.m.animals.filter(a => !a.rabbit); birds.forEach(w.see)
      if (f.m.event?.name === 'gust' && f.m.event !== event) { event = f.m.event; from = new Map() }
      if (event) for (const a of birds) if (a.gust === event && a.flight?.glide && !from.has(a)) from.set(a, gap(a.flight.from, a.flight.to))
      if (event && f.m.event !== event) { moved.push(...from.values()); event = null }
      for (const a of birds) if (!a.flight && !a.lift && !a.riding && a.range < 7) assert.ok(!insideBlocker(a.n, { who: 'pet' }), a.name)
    }
    assert.ok(w.aloft > 500 && w.worst > .15, `least travel in a second ${w.worst.toFixed(2)}`)
    assert.ok(moved.length > 10 && Math.min(...moved) > .25, `${moved.length} ${Math.min(...moved)}`); f.end()
  }
})
test('no forest bird ever hangs in the air, even when every bough near it is taken', () => {
  const grove = groveTrees([], HOUSES), life = forestWildlife(grove), can = canopy(chooseClimbTrees(grove)), w = watcher(.05), player = { n: null }; life.share(can)
  const v = life.visitors.find(q => !q.a.rabbit), modes = new Set(); life.update(.05, 0, v.homes[0].end); player.n = v.a.n.clone()
  for (let i = 0; i < 6000; i++) {
    if (i % 600 === 300) for (const l of can.lanes) can.register.claim('monkey', l, .5)
    if (i % 600 === 0) can.register.leave('monkey')
    life.update(.05, i * .05, player.n); w.see(v.a); modes.add(v.mode)
    if (v.mode === 'crown') assert.ok(v.a.perched && (v.a.pose.down < .2 || !v.a.nodes.spread1.visible), 'it sits on the leaves with its wings folded')
  }
  assert.ok(modes.has('crown') && w.aloft > 20 && w.worst > .15, `${[...modes]} ${w.aloft} ${w.worst}`)
  life.hide(); life.share(null); can.dispose()
})
test('now and then a bird rides a sheep, stays on its back, and leaves the sheep to do as it likes', () => {
  const f = field([-2.2, 1.9]); let rides = 0, on = 0, was = null, longest = 0, run = 0
  for (let i = 0; i < 24000; i++) {
    f.step(); const e = f.m.event, up = f.m.animals.filter(a => a.riding); assert.ok(up.length <= 1); if (!up.length) { run = 0; continue }
    on++; run += .05; longest = Math.max(longest, run); if (e !== was) { was = e; rides++ }
    assert.ok(gap(up[0].n, e.s.n) < .1 && !e.s.visit && (up[0].pose.down < .2 || !up[0].nodes.spread1.visible), `${gap(up[0].n, e.s.n)} ${e.s.visit}`)
  }
  assert.ok(rides >= 4 && rides <= 24, `${rides} rides in 20 minutes`); assert.ok(longest > 8 && longest < 21, `${longest}`); assert.ok(on * .05 < 400); f.end()
})
test('a bird leaves the sheep when a villager starts to brush or feed it, and stays while they only watch', () => {
  for (const [scene, stays] of [['brush', false], ['feed', false], ['momo', true]]) {
    const f = field([-1.2, -.5]), cast = f.m.company; let done = false
    for (let i = 0; i < 60000 && !done; i++) {
      f.step(); const e = f.m.event; if (e?.name !== 'passenger' || e.phase !== 'on' || e.on < 1 || e.stay - e.on < 6) continue
      cast.finish(); cast.walks.clear(); const others = f.flock.filter(o => o !== e.s); others.forEach(o => { o.held = true }); cast.begin(scene); others.forEach(o => { o.held = false })
      if (cast.current?.s !== e.s) continue
      for (let k = 0; k < 20; k++) f.step()
      assert.ok(e.rider.riding, `${scene}: it stays while the villager is on the way`)
      for (const w of cast.walks.values()) w.arrived = true
      for (let k = 0; k < 20; k++) f.step()
      assert.equal(e.rider.riding, stays, scene); done = true
    }
    assert.ok(done, `${scene} met a ride`); f.end()
  }
})
test('poses never jump, and frame rates agree', () => {
  for (const fps of [20, 60]) {
    const a = critter({ add() {} }, 2, -2.4, 1), dt = 1 / fps; let last = 0, worst = 0
    for (let i = 0; i < 30 * fps; i++) {
      const t = i * dt, k = t % 5; if (k < dt) a.flight = planFlight(1); a.air = a.flight?.t > 0 ? .1 : 0
      if (a.flight && alongFlight(a.flight, dt)) { a.flight = null; a.air = 0 }
      step(a, t, dt, false, 0, true, false); const x = a.nodes.body.rotation.x; assert.ok(Number.isFinite(x) && Math.abs(x) < 1.4)
      worst = Math.max(worst, Math.abs(x - last)); last = x
    }
    assert.ok(worst < (fps === 20 ? 1 : .5), `${fps}: ${worst}`)
  }
  assert.ok(peck(.15) > .9 && peck(2.5) === 0); assert.ok(R > 0)
})

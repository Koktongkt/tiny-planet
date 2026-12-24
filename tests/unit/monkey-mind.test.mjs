import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Triangle, Vector3 } from 'three'
import { HOUSES } from '../../src/world/village.js'
import { R, height } from '../../src/world.js'
import { groveTrees } from '../../src/world/forestLayout.js'
import { denseTrees } from '../../src/world/forestDensity.js'
import { northTrees, northLogBlocks, northWalks } from '../../src/world/northWood.js'
import { addBlockers, actors } from '../../src/world/blockers.js'
import { forestWildlife } from '../../src/world/forestWildlife.js'
import { monkeyFamily } from '../../src/world/monkeyFamily.js'
import { camphorSurface } from '../../src/art/trees/bark.js'
import { gap } from '../../src/meadow/animalVisits.js'

const grove = groveTrees([], HOUSES), dense = denseTrees(grove, []), trees = northTrees([...grove, ...dense], { spots: [], solid: [] })
addBlockers('tree', [...grove, ...dense, ...trees].map(t => ({ n: t.n, r: .16 * t.s / R }))); addBlockers('camphorLog', northLogBlocks)
const camphors = [...trees, ...dense, ...grove], dry = { night: 0, rain: 0, kind: 'clear' }, wood = camphorSurface().wood
const life = forestWildlife(grove, trees), make = () => monkeyFamily(trees, life, null, { camphors })
const tri = new Triangle(), near = new Vector3(), at = new Vector3(), c = new Vector3()
// how deep a monkey is in the wood of any climbing tree
function sunk(family, m) {
  let worst = -9; m.model.root.updateMatrixWorld(true)
  const own = m.climb?.frame, list = own ? [...family.canopy.trees, own] : family.canopy.trees
  for (const tree of list) { if (tree.o.distanceTo(m.pos) > 1.4) continue
    for (const [name, y, rad] of [['head', 0, .064], ['body', 0, .036], ['body', -30, .028]]) {
      m.model.root.getObjectByName(name).localToWorld(c.set(0, y, 0)).sub(tree.o); at.set(c.dot(tree.x), c.dot(tree.n), c.dot(tree.z)).divideScalar(tree.s)
      const k = Math.cos(tree.turn), s = Math.sin(tree.turn); at.set(at.x * k - at.z * s, at.y, at.x * s + at.z * k)
      let d = 9; for (const t of wood) { if (Math.min(t.a.y, t.b.y, t.c.y) > at.y + .12 || Math.max(t.a.y, t.b.y, t.c.y) < at.y - .12) continue; tri.set(t.a, t.b, t.c); tri.closestPointToPoint(at, near); d = Math.min(d, near.distanceToSquared(at)) }
      worst = Math.max(worst, rad - Math.sqrt(d) * tree.s) } }
  return worst
}
// she stands by each group of climbing trees in turn, close enough to see the crew there
const spotBy = (f, g) => ({ n: f.canopy.trees.filter(t => t.group === g).reduce((v, t) => v.add(t.n), new Vector3()).normalize(), move: 0 })
const crewOf = (f, player, day = 1, period = 'day') => { f.hide(); actors.clear(); f.update(.05, player, day, dry, period, false); return f.monkeys.filter(m => m.active).length }
const places = f => { const out = [...new Set(f.canopy.trees.map(t => t.group))].map(g => spotBy(f, g)).map(p => [p, crewOf(f, p)]).filter(x => x[1] > 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]); f.hide(); actors.clear(); return out }

test('the canopy is found in the game wood, and nobody needs it to live', () => {
  const f = make(); assert.ok(f.canopy.vines.length >= 2, `${f.canopy.vines.length} pairs`); assert.equal(f.monkeys.length, 7)
  const bare = monkeyFamily(trees, null, null, { aloft: false }), a = bare.monkeys[0]
  for (let i = 0; i < 900; i++) { bare.update(.05, { n: a.points[2], move: 0 }, 1, dry, 'day', false); assert.ok(bare.monkeys.every(m => !m.air)) }
  bare.dispose(); f.dispose()
})
test('six different minds: most of a dry day in the trees, no collisions, nobody sinks into a tree', t => {
  const f = make(), up = {}, all = {}, seen = new Set(), stories = {}; let worst = [-9], roots = [-9], crowd = 9, chasers = 0
  for (const day of [1, 2, 11]) for (const player of places(f)) { f.hide(); actors.clear()
    for (let i = 0; i < 3600; i++) { f.update(1 / 20, player, day, dry, 'day', false)
      for (const m of f.monkeys) { if (!m.active) continue
        all[m.i] = (all[m.i] || 0) + 1; if (m.air) { up[m.i] = (up[m.i] || 0) + 1; const s = m.air.steps[0]?.k; if (s) { seen.add(s); if (stories[m.i]?.at(-1) !== s) (stories[m.i] ||= []).push(s) } }
        if (i % 7 === m.i % 7) { const d = sunk(f, m), low = !m.bark && (!m.air || m.air.steps[0]?.k === 'mount' && !m.air.t); if (d > (low ? roots : worst)[0]) (low ? roots : worst).splice(0, 9, d, m.i, m.air?.steps[0]?.k ?? (m.bark ? 'bark' : m.route.length ? 'walk' : m.action), day, i, m.air ? `tree ${m.air.tree.i} of ${m.air.tree.size}, from ${m.air.lane?.id} ${m.air.lane?.high} ang ${m.air.ang.toFixed(2)} lanes ${m.air.tree.lanes.map(l => l.ang.toFixed(2))}` : '') }
        assert.ok(m.pos.toArray().every(Number.isFinite)) }
      if (i % 4 === 0) { const live = f.monkeys.filter(m => m.active); for (const a of live) for (const b of live) if (a.i < b.i) { const d = a.pos.distanceTo(b.pos); if (d < crowd) { crowd = d; t.diagnostic(`closest ${d.toFixed(3)}: ${a.i} ${a.air?.steps[0]?.k} and ${b.i} ${b.air?.steps[0]?.k}`) } }
        chasers = Math.max(chasers, live.filter(m => m.air?.chase).length) } } }
  const share = Object.values(up).reduce((s, x) => s + x, 0) / Object.values(all).reduce((s, x) => s + x, 0)
  t.diagnostic(`share aloft ${share.toFixed(2)}, each ${JSON.stringify(Object.fromEntries(Object.keys(all).map(i => [i, ((up[i] || 0) / all[i]).toFixed(2)])))}`); t.diagnostic(`moves ${[...seen]}`); t.diagnostic(`deepest ${worst}`)
  assert.ok(share > .6 && share < .82, `share aloft ${share.toFixed(2)}`)
  assert.ok(worst[0] < .012, `deepest in wood, off the ground: ${worst}`)
  assert.ok(roots[0] < .02, `deepest while stepping over roots: ${roots}`)
  assert.ok(crowd > .09, `closest pair ${crowd.toFixed(3)}`)
  for (const move of ['mount', 'bark', 'hop', 'go', 'act', 'dangle', 'under', 'reach', 'vine', 'fly', 'gap', 'jumpDown']) assert.ok(seen.has(move), move)
  assert.ok(up[4] > 0, 'Silver climbs too')
  assert.ok(chasers >= 1 && chasers <= 2, `${chasers} in a chase`)
  const lives = Object.values(stories).map(s => s.slice(0, 40).join()); assert.equal(new Set(lives).size, lives.length); f.dispose()
})
test('rain, night, hiding and walking away free every bough and vine at once', () => {
  const f = make(), [player] = places(f), reg = f.canopy.register
  const fill = () => { for (let i = 0; i < 1200; i++) f.update(.05, player, 1, dry, 'day', false); assert.ok(reg.held.length > 0) }
  const empty = () => { assert.equal(reg.held.length, 0); assert.ok(f.canopy.vines.every(v => !v.owner)); assert.ok(f.monkeys.every(m => !m.air)) }
  fill(); f.update(.05, player, 1, { ...dry, kind: 'rain', rain: .6 }, 'day', false); empty()
  fill(); f.update(.05, player, 1, { ...dry, night: 1 }, 'night', false); empty()
  fill(); f.hide(); empty(); assert.ok(f.monkeys.every(m => !m.model?.root.visible))
  fill(); f.update(.05, { n: player.n.clone().negate(), move: 0 }, 1, dry, 'day', false); empty(); f.dispose()
})
test('a persimmon from below brings a friendly monkey down to eat, and a wave is waved back', () => {
  const f = make(), [player] = places(f), taken = {}
  let a; for (let i = 0; i < 2000 && !a; i++) { f.update(.05, player, 1, dry, 'day', false, taken); a = f.monkeys.find(m => m.i !== 4 && m.air?.name && m.air.name !== 'nap' && !m.cd) }
  assert.ok(a); player.n.copy(a.air.tree.n).addScaledVector(a.air.lane.dir, .7 / R).normalize() // she walks up to its tree
  assert.ok(f.greet(a, false)); f.update(.05, player, 1, dry, 'day', false, taken); assert.equal(a.air.steps[0].name, 'wave')
  let ate = false, called = false
  for (let i = 0; i < 4000 && !ate; i++) { f.update(.05, player, 1, dry, 'day', false, taken); if (!called && a.air?.name && a.air.name !== 'nap' && !a.cd) called = f.greet(a, true); if (called && !a.air && a.action === 'eat' && a.rest) ate = true }
  assert.ok(called && ate && gap(a.n, player.n) < 3); assert.ok(taken['cap-' + a.i + '-0'] === 1); f.dispose()
})
test('a startled monkey takes to the trees, and the evening troop stays up to sleep', () => {
  const f = make(), [player] = places(f); let ran = 0
  for (const m of f.monkeys) { if (m.i === 4) continue; actors.clear(); f.hide()
    for (let i = 0; i < 1600 && !ran; i++) { f.update(.05, player, 1, dry, 'day', false); if (m.active && !m.air && m.rest && !m.cd && !m.bark) { const by = { n: m.n.clone().addScaledVector(m.f, .3 / R).normalize(), move: 1 }; f.update(.05, by, 1, dry, 'day', false); if (m.ascending) { for (let k = 0; k < 400 && !ran; k++) { f.update(.05, by, 1, dry, 'day', false); if (m.air || m.bark) ran = 1 } } } } }
  assert.ok(ran)
  for (let i = 0; i < 600; i++) f.update(.05, player, 1, dry, 'evening', false)
  for (const m of f.monkeys) if (m.air) assert.equal(m.mayLand, false); f.dispose()
})
test('feet stay on the ground on every path', () => {
  const f = monkeyFamily(trees, null, null, { aloft: false }), a = f.monkeys[2]; actors.clear()
  for (let i = 0; i < 1500; i++) { f.update(.05, { n: a.points[3], move: 0 }, 1, dry, 'day', false); if (!a.active || a.bark) continue
    const h = a.pos.length() - R - height(a.n); assert.ok(h > .02 && h < .14, `body ${h.toFixed(3)} above the ground in ${a.action}`) }
  f.dispose()
})
test('the 35-day gathering works with or without room for the two newest, from the trees or the ground', () => {
  for (const crowded of [false, true]) { const f = make(), lane = northWalks[0], taken = {}, player = { n: lane.getPointAt(.9).normalize(), move: 0 }
    // she fills the ends of the horseshoe, or the troop is already up in its trees
    if (!crowded) for (let i = 0; i < 400; i++) f.update(.05, player, 18, dry, 'day', false, taken)
    let met = 0; for (let i = 0; i < 700; i++) { f.update(.05, player, 18, dry, 'evening', false, taken); if (f.gathering) met = Math.max(met, f.monkeys.filter(m => m.active && !m.air).length) }
    assert.ok(met >= 4, `${met} came`); assert.equal(taken['silver-visit'], 18); f.dispose() }
  const few = monkeyFamily(trees, life, null, { camphors, places: 5 }), player = { n: northWalks[0].getPointAt(.9).normalize(), move: 0 }
  for (let i = 0; i < 700; i++) few.update(.05, player, 18, dry, 'evening', false, {})
  assert.ok(few.monkeys.every(m => m.pos.toArray().every(Number.isFinite))); few.dispose()
})
test('fruit offered while the way down is blocked is not taken, and is not remembered', () => {
  const f = make(), [player] = places(f); let a, tries = 0
  for (let i = 0; i < 6000 && tries < 3; i++) { f.update(.05, player, 1, dry, 'day', false, {}); a = f.monkeys.find(m => m.i !== 4 && m.air?.name && m.air.name !== 'nap' && !m.cd); if (!a) continue
    const tree = a.air.lane.tree, had = tree.climber; tree.climber = 'somebody'; const left = a.air.left; tries++
    assert.equal(f.greet(a, true), false); assert.ok(!a.air.called && a.air.left === left); tree.climber = had }
  assert.ok(tries > 0); f.dispose()
})
test('journeys: monkeys travel through whole threes and fours, end to end, and never two on one vine', t => {
  const f = make(), trips = {}, moves = {}; let worst = [-9]
  const groups = [...new Set(f.canopy.trees.filter(q => q.size > 2).map(q => q.group))]; assert.ok(groups.length >= 3)
  for (const g of groups) for (const day of [1, 4, 7, 10]) { const player = spotBy(f, g), seen = {}; f.hide(); actors.clear()
    for (let i = 0; i < 3000; i++) { f.update(1 / 20, player, day, dry, 'day', false)
      for (const m of f.monkeys) { if (!m.air) { delete seen[m.i]; continue } const at = m.air.tree; if (at.group !== g) continue; (seen[m.i] ||= new Set()).add(at.i); if (seen[m.i].size === at.size) trips[g] = (trips[g] || 0) + 1
        if (m.air.steps[0]?.k === 'vine') moves[g] = (moves[g] || 0) + 1
        if (i % 11 === m.i) { const d = sunk(f, m); if (d > worst[0]) worst = [d, m.i, m.air?.steps[0]?.k, g, day, i] } }
      for (const v of f.canopy.vines) assert.ok(f.monkeys.filter(m => m.air?.steps[0]?.k === 'vine' && m.air.lane.link.vine === v).length < 2) } }
  t.diagnostic(`whole trips ${JSON.stringify(trips)}, vine frames ${JSON.stringify(moves)}, deepest ${worst}`)
  for (const g of groups) assert.ok(trips[g] > 0, `nobody went all the way through group ${g}`)
  assert.ok(worst[0] < .012, `${worst}`); f.dispose()
})
test('some of them live south of the road part of the time, and every group has its days', t => {
  const f = make(), groups = [...new Set(f.canopy.trees.map(q => q.group))], met = {}
  for (const g of groups) for (const day of [0, 1, 3, 4, 6]) for (const period of ['morning', 'day']) met[g] = Math.max(met[g] || 0, crewOf(f, spotBy(f, g), day, period))
  t.diagnostic(JSON.stringify(met)); for (const g of groups) assert.ok(met[g] > 0, `never anybody near group ${g}`); f.dispose()
})
test('songbirds share every bough with the monkeys and are gone before one gets there', t => {
  const f = make(); life.share(f.canopy); let left = 0, near = 9; const modes = {}, both = new Vector3()
  for (const bird of life.visitors.filter(v => !v.a.rabbit)) for (const day of [1, 2, 4]) { f.hide(); life.hide(); actors.clear(); const player = { n: bird.homes[0].end.clone(), move: 0 }; let on = null
    for (let i = 0; i < 5000; i++) { f.update(.05, player, day, dry, 'day', false); life.update(.05, i * .05, player.n, null, null, day, 'dry', 'day')
      if (i === 0) player.n.copy(bird.a.n)
      modes[bird.mode] = (modes[bird.mode] || 0) + 1; const lane = bird.mode === 'perch' ? bird.site.lane : null
      if (!lane && on && f.canopy.register.busy(on)) left++; on = lane
      if (lane || bird.mode === 'ground') for (const m of f.monkeys) if (m.active) near = Math.min(near, m.pos.distanceTo(both.copy(bird.a.model.position)))
      const seats = life.visitors.map(v => v.site?.lane && v.mode === 'perch' ? v.site.lane.id : null).filter(x => x !== null); assert.equal(new Set(seats).size, seats.length, 'one bird to a bough') } }
  t.diagnostic(`left for a monkey ${left}, closest while perched or feeding ${near.toFixed(2)}, ${JSON.stringify(modes)}`)
  assert.ok(left > 5); assert.ok(near > .14, `${near}`); assert.ok(modes.perch > 20 * (modes.crown || 0) && modes.ground > 500, JSON.stringify(modes))
  f.hide(); life.hide(); assert.equal(f.canopy.register.guests.size, 0); life.share(null); f.dispose()
})

// node --test tests/unit — shorelines traced from the drawn ground, the sea coves, signed distance to shore
import test from 'node:test'; import assert from 'node:assert/strict'
import { budget } from './timing.mjs'
import { R, zv, ZONES, dir, height, SEA_W, waterAt, seaDepth, streamDir, streamHalf } from '../../src/world.js'
import { railOff } from '../../src/world/railway.js'
import { VILLAGE } from '../../src/world/village.js'
import { SHORE_FINE } from '../../src/world/shoreSetting.js'
import { SHORE_RUNS, COVES, inCove, shoreDist, visualGround } from '../../src/world/shore.js'

const kinds = new Set(SHORE_RUNS.map(r => r.kind))
const all = SHORE_RUNS.flatMap(r => r.pts.filter(p => !p.channel).map(p => ({ ...p, kind: r.kind }))) // not the lake's contour up the river channels

test('runs cover every water body', () => {
  for (const k of ['river', 'lake', 'pool', 'sea']) assert.ok(kinds.has(k), `no ${k} run`)
  assert.ok(SHORE_RUNS.filter(r => r.kind === 'river').length >= 2, 'both river banks')
  assert.ok(all.some(p => p.kind === 'sea' && p.harbour), 'harbour stretch on the sea run')
  const pool = SHORE_RUNS.filter(r => r.kind === 'pool').reduce((a, r) => a + r.pts.length, 0); assert.ok(pool * 0.05 >= 0.75 * 2 * Math.PI * 0.55, 'the plunge pool ring mostly traced') // open where the river leaves
  const seaPts = all.filter(p => p.kind === 'sea').length, lakePts = all.filter(p => p.kind === 'lake').length
  assert.ok(seaPts * 0.05 > 40, `sea coast too short (${seaPts} pts)`); assert.ok(lakePts * 0.05 > 6, `lake shore too short (${lakePts})`)
})

test('points sit on the waterline, water on the inside', () => {
  let bad = 0
  for (const p of all) {
    if (Math.abs(visualGround(p.n) - p.level) > 0.03) bad++
    const w = p.n.clone().addScaledVector(p.out, -0.15 / R).normalize() // a step to the water side
    if (p.kind !== 'pool' && !(waterAt(w) || seaDepth(w) > 0 || visualGround(w) < p.level)) bad++
  }
  assert.ok(bad < all.length * 0.02, `${bad} of ${all.length} points off the waterline`)
})

test('spacing ≤ 0.05 world units', () => {
  for (const r of SHORE_RUNS) for (let i = 1; i < r.pts.length; i++) assert.ok(r.pts[i].n.angleTo(r.pts[i - 1].n) * R <= 0.0501, `${r.kind} gap at ${i}`)
})

test('the river has a bank on both sides, from the plunge pool to the lake and from the lake to the railway bridge', () => {
  for (const side of [1, -1]) for (const [from, to] of [[.17, .372], [.655, .82]]) for (let u = from; u < to; u += .004) {
    const t = u * Math.PI * 2, c = streamDir(t).normalize(), tan = streamDir(t + .002).normalize().sub(c).normalize()
    const n = c.clone().addScaledVector(tan.cross(c).normalize(), side * streamHalf(t) / R).normalize()
    const gap = Math.min(...all.map(p => p.n.angleTo(n))) * R
    assert.ok(gap < .13, /* up to .12 out where the lake's water lies over the channel */ `no bank at station ${u.toFixed(3)}, side ${side}: nearest shoreline ${gap.toFixed(2)} away`)
  }
})

test('no shoreline crosses the open river where it enters or leaves the lake', () => {
  for (const u of [.36, .37, .65, .66, .67]) { const c = streamDir(u * Math.PI * 2).normalize()
    assert.ok(Math.min(...all.map(p => p.n.angleTo(c))) * R > .25, `shoreline in mid river at station ${u}`) }
})

test('coves: three to five, on the sea coast, clear of the railway', () => {
  assert.ok(COVES.length >= 3 && COVES.length <= 5, `${COVES.length} coves`)
  const sea = all.filter(p => p.kind === 'sea')
  for (const c of COVES) {
    assert.ok(sea.some(p => p.n.angleTo(c.n) * R < 0.05), 'cove off the coast')
    assert.ok(Math.abs(railOff(c.n)) * R >= 0.6, 'cove on the railway')
    assert.ok(inCove(c.n) && !inCove(zv(ZONES.lake)))
  }
})

test('shoreDist: negative in water, positive on land, ~0 on the line', () => {
  assert.ok(shoreDist(zv(ZONES.lake)) < 0); assert.ok(shoreDist(VILLAGE) > 0)
  for (let i = 0; i < all.length; i += 37) assert.ok(Math.abs(shoreDist(all[i].n)) < 0.03)
})

test('setting: carved banks on by default', () => { assert.equal(SHORE_FINE, true) })


// final review: tracing the shorelines runs when look A's chunk loads (before idle slots), so it must be quick
import { execFileSync } from 'node:child_process'
test('shorelines trace quickly when the module loads', () => {
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', "await import('./src/world.js'); const t0 = performance.now(); await import('./src/world/shore.js'); console.log(performance.now() - t0)"], { encoding: 'utf8' })
  const ms = +out.trim(); assert.ok(ms < budget(450), `shore.js takes ${ms.toFixed(0)} ms to load`) // ~150 ms alone; headroom for the parallel suite (was 924 ms)
})

test('the whole sea coast stands as high as the lighthouse, except at the coves', () => {
  const rise = (p, d) => height(p.n.clone().addScaledVector(p.out, d / R).normalize()) - SEA_W
  const sea = SHORE_RUNS.filter(r => r.kind === 'sea').flatMap(r => r.pts).filter(p => { const lon = Math.atan2(p.n.x, p.n.z); return (lon < .78 || lon > 2.56) && p.n.y < -.71 && !inCove(p.n, .7) }) // the harbour's own ground, shoulders included, keeps its shape
  assert.ok(sea.length > 200, `${sea.length} points`)
  for (const p of sea) assert.ok(rise(p, .1) > .12 && rise(p, .25) > .17, `${rise(p, .1).toFixed(3)} at longitude ${Math.atan2(p.n.x, p.n.z).toFixed(2)}`)
  for (const c of COVES.filter(c => c.n.y > -.75)) assert.ok(height(dir(Math.asin(c.n.y) + .1 / R, Math.atan2(c.n.x, c.n.z))) - SEA_W < .1, 'a cove is still low')
})

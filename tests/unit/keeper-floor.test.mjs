// node --test tests/unit — Keeper's Peak: she stands on the drawn rock, and the carved steps are the only way up.
import test from 'node:test'; import assert from 'node:assert/strict'
import { keeperGrid, keeperBlocked, keeperLift, keeperSlide, fromMap, toMap, KEEPER_GRID as G, STEP } from '../../src/world/keeperFloor.js'
import { stations } from '../../src/world/keeperTrail.js'
import { height, waterAt } from '../../src/world.js'

const { floor, face, descent } = keeperGrid(), { NX, NZ, X0, Z0, CELL } = G
const cell = (x, z) => Math.floor((z - Z0) / CELL) * NX + Math.floor((x - X0) / CELL)
const toXZ = n => toMap(n)
const cx = i => X0 + (i + .5) * CELL, cz = j => Z0 + (j + .5) * CELL
const wet = new Uint8Array(NX * NZ)
for (let k = 0; k < NX * NZ; k++) wet[k] = waterAt(fromMap(cx(k % NX), cz((k / NX) | 0)), -.055) ? 1 : 0
const onSteps = (k) => { const x = cx(k % NX), z = cz((k / NX) | 0)
  if (descent[k] !== G.NONE) return true // exact rear stair footprint, including the landing
  if (z > stations[0].z + .05 || z < stations.at(-1).z) return false
  const i = stations.findIndex(s => s.z <= z), a = stations[Math.max(0, i - 1)], b = stations[i] ?? a, t = a === b ? 0 : (z - a.z) / (b.z - a.z)
  return Math.abs(x - (a.x + (b.x - a.x) * t)) < a.w + (b.w - a.w) * t + .5 } // .5: the treads and their stone edging
// every cell she can walk to from start, by the same rule as keeperBlocked
function reach(start, skip = () => false) {
  const seen = new Uint8Array(NX * NZ), todo = [start]; seen[start] = 1
  while (todo.length) { const k = todo.pop(), i = k % NX, j = (k / NX) | 0
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj
      if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue
      const m = nj * NX + ni; if (seen[m] || wet[m] || skip(m)) continue
      if (face[k] ? floor[m] - floor[k] <= STEP : !face[m] && Math.abs(floor[m] - floor[k]) <= STEP) { seen[m] = 1; todo.push(m) } } }
  return seen }
const court = cell(0, -.1), hillside = cell(-4, -2), bottom = cell(stations[0].x, stations[0].z + .15)

test('the shrine court is a raised shelf: without the carved steps it is sealed from the hillside', () => {
  const shelf = reach(court, onSteps)
  assert.equal(shelf[hillside], 0)
  for (let j = 0; j < NZ; j++) for (const i of [0, NX - 1]) assert.equal(shelf[j * NX + i], 0, 'reaches the grid edge')
  for (let i = 0; i < NX; i++) for (const j of [0, NZ - 1]) assert.equal(shelf[j * NX + i], 0, 'reaches the grid edge')
})
test('the carved steps climb from the hillside to the court', () => {
  const up = reach(bottom)
  assert.equal(up[court], 1)
  assert.equal(up[hillside], 1)
})
test('walking up the steps: never blocked, standing on each tread', () => {
  let prev = fromMap(stations[0].x, stations[0].z + .1)
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .02)
    for (let k = 1; k <= n; k++) {
      const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n, next = fromMap(x, z)
      assert.equal(keeperBlocked(prev, next), false, `blocked on the steps at z=${z.toFixed(2)}`)
      const stand = height(next) + keeperLift(next)
      assert.ok(Math.abs(stand - b.h) < .12 || Math.abs(stand - a.h) < .12, `floats or sinks at z=${z.toFixed(2)}: ${stand.toFixed(3)}`)
      prev = next
    }
  }
})
test('walking straight at the court from any side of the hillside stops at the rock', () => {
  const open = reach(hillside, onSteps), centre = fromMap(0, -.1)
  let tried = 0
  for (let a = 0; a < 360; a += 10) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180)
    let prev = fromMap(3.4 * c, -.1 + 3.4 * s), steps = false
    if (!open[cell(3.4 * c, -.1 + 3.4 * s)]) continue
    tried++
    for (let i = 0; i < 400; i++) { // head for the court, sliding along whatever stops her
      const want = prev.clone().lerp(centre, .02 / (prev.angleTo(centre) * 12.35 + 1e-6)).normalize()
      if (waterAt(want, -.055)) break // the river stops her on its own (playerWater.js)
      const next = keeperBlocked(prev, want) ? keeperSlide(prev, want) : want
      if (!next) break
      if (onSteps(cell(...toXZ(next)))) steps = true
      prev = next
      if (prev.angleTo(centre) * 12.35 < .3) break
    }
    assert.ok(prev.angleTo(centre) * 12.35 > .3 || steps, `walked onto the court from ${a}° without the steps`)
  }
  assert.ok(tried >= 15, `only ${tried} approaches started on the open hillside`)
})
test('she stands on the court slabs, not in them', () => {
  const n = fromMap(0, -.6)
  assert.ok(keeperLift(n) > .1)
  assert.ok(Math.abs(height(n) + keeperLift(n) - floor[cell(0, -.6)]) < .02)
})
test('the arch: rock stands over the steps at its middle, and she still walks under it', async () => {
  const { courtShelf } = await import('../../src/world/keeperShelf.js')
  const { ARCH } = await import('../../src/world/keeperSteps.js')
  const { rasterise, newGrid, sample } = await import('../../src/world/keeperMap.js')
  const top = newGrid(); rasterise(top, courtShelf().bed, courtShelf().toWorld)
  const s = stations.find(s => s.z < ARCH.from - .1 && s.z > ARCH.to + .1)
  assert.ok(sample(top, s.x, s.z) > s.h + ARCH.clear, 'no roof over the arch')
  assert.ok(Math.abs(height(fromMap(s.x, s.z)) + keeperLift(fromMap(s.x, s.z)) - s.h) < .08, 'she stands on the roof, not the step')
})

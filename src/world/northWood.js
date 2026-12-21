// MOCK-UP (not approved, not for commit): the camphor forest grown up the north lawn toward Keepers' Peak, behind
// ?northwood=1|2|3. Each step reaches 3 more units past today's oval. Own seeds, appended after every approved pass,
// so nothing already in the forest moves. An open glade runs from the giant toward the shrine in every step.
import { Vector3 } from 'three'
import { R, height, waterAt, pathDir, distToCurve, zv, ZONES } from '../world.js'
import { region } from './regions.js'
import { outsideGrove } from './peakLayout.js'
import { nearTrail, summit } from './keeperTrail.js'
import { HOUSES } from './village.js'
import { mulberry32 } from './scatter.js'

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
export const NORTH_STEP = Math.max(0, Math.min(3, +(q.get('northwood') || 0) | 0))
const DEPTH = 3 * NORTH_STEP // units past the oval's north edge

const { x, y, z } = region('forest')
const centre = new Vector3(x, y, z), east = new Vector3(0, 1, 0).cross(centre).normalize(), north = centre.clone().cross(east)
// surface distance map (forestPoint's projection is only defined within R of the centre, and the lobe reaches past it)
const at = (u, v) => { const d = Math.hypot(u, v) / R; return d < 1e-9 ? centre.clone() : centre.clone().multiplyScalar(Math.cos(d)).addScaledVector(east, Math.sin(d) * u / (d * R)).addScaledVector(north, Math.sin(d) * v / (d * R)).normalize() }
const uvOf = n => { const d = Math.acos(Math.min(1, centre.dot(n))) * R, x = east.dot(n), y = north.dot(n), l = Math.hypot(x, y) || 1; return [d * x / l, d * y / l] }
const giant = zv(ZONES.giant)
const [gu, gv] = uvOf(giant), [su, sv] = uvOf(summit)
// the glade: distance (units) from the line giant -> shrine, for points north of the giant
const gladeDist = (u, v) => { const dx = su - gu, dy = sv - gv, l = Math.hypot(dx, dy); return Math.abs((u - gu) * dy - (v - gv) * dx) / l }
// the new woodland: a rounded lobe over the oval's north half, from v = 2 up to 4.2 + DEPTH (the oval reaches v 4.2)
const UC = -1.2, VC = 2, HW = 5 + .25 * DEPTH, MAX = 9, HWMAX = 5 + .25 * MAX
const lobe = (n, depth, hw) => { const [u, v] = uvOf(n); return v < VC ? 2 : ((u - UC) / hw) ** 2 + ((v - VC) / (2.2 + depth)) ** 2 }
export function northEdge(n) {
  if (!NORTH_STEP || centre.dot(n) < .6) return 2
  return lobe(n, DEPTH, HW)
}
const slope = n => { const [u, v] = uvOf(n), e = .25, h = (a, b) => height(at(a, b))
  return Math.hypot(h(u + e, v) - h(u - e, v), h(u, v + e) - h(u, v - e)) / (2 * e) }
const peakR = ['peak', 'cliff', 'terraces'].map(id => { const g = region(id); return { c: new Vector3(g.x, g.y, g.z), r: g.r + .6 / R } })
export const WHY = {}
const no = k => { WHY[k] = (WHY[k] || 0) + 1; return false }
// tested against the deepest step, so every step is a subset of the next
function open(n, o) {
  const [u, v] = uvOf(n)
  if (lobe(n, MAX, HWMAX) >= 1 || v < 3.6) return no('outside lobe')
  if (waterAt(n)) return no('water')
  if (slope(n) > .33) return no('steep')
  if (!outsideGrove(n)) return no('lookout grove')
  if (nearTrail(n, o.trail)) return no('keeper steps')
  if (distToCurve(n, pathDir, 300) * R < o.road) return no('path')
  if (!HOUSES.every(h => h.angleTo(n) * R > 1.2)) return no('house')
  if (!peakR.every(p => p.c.angleTo(n) > p.r)) return no('peak/cliff/terraces')
  if (v > gv + 1 && gladeDist(u, v) < o.glade) return no('glade')
  return true
}
const inStep = n => lobe(n, DEPTH, HW) < 1

// big camphors and saplings, [{ n, s, spin, role }] in the shape denseTrees returns
export function northTrees(wild) {
  if (!NORTH_STEP) return []
  const rng = mulberry32(20261230), out = []
  const others = wild.map(t => t.n)
  const spaced = (n, d) => others.every(o => o.angleTo(n) * R > Math.min(d, .75)) && out.every(t => t.n.angleTo(n) * R > (t.role === 'sapling' ? .6 : d))
  for (let i = 0; i < 6000; i++) {
    const n = at(UC - HWMAX + rng() * 2 * HWMAX, 3.4 + rng() * (MAX + 2))
    const s = .9 + rng() * .32, spin = rng() * 6.283
    if (!open(n, { road: .7, trail: .5, glade: 1.35 })) continue
    if (!spaced(n, .88)) { no('spacing'); continue }
    out.push({ n, s, spin, role: 'edge' })
  }
  for (let i = 0; i < 3000; i++) {
    const n = at(UC - HWMAX + rng() * 2 * HWMAX, 3.4 + rng() * (MAX + 2))
    const s = .4 + rng() * .16, spin = rng() * 6.283
    if (!open(n, { road: .55, trail: .4, glade: 1.0 }) || !spaced(n, .62) || rng() > .3) continue
    out.push({ n, s, spin, role: 'sapling' })
  }
  return out.filter(t => inStep(t.n))
}

// understory clumps round the new trunks, [{ id, n, s }] in the shape denseUnderstory returns
export function northUnderstory(trees) {
  if (!NORTH_STEP) return []
  const rng = mulberry32(20261231), out = []
  for (const t of trees) {
    if (t.role === 'sapling') continue
    const k = 2 + Math.floor(rng() * 4), [u0, v0] = uvOf(t.n)
    for (let j = 0; j < k; j++) {
      const a = rng() * 6.283, d = .45 + rng() * .55, n = at(u0 + Math.cos(a) * d, v0 + Math.sin(a) * d)
      const roll = rng()
      if (!open(n, { road: .45, trail: .35, glade: .9 }) || !inStep(n)) continue
      const id = roll < .3 ? 'vegBush' : roll < .7 ? 'vegFern' : 'vegTallGrass'
      out.push({ id, n, s: id === 'vegBush' ? 1.3 + rng() * .5 : 1.05 + rng() * .4 })
    }
  }
  return out
}

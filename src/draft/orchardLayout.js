// THROWAWAY DRAFT (?orchard=a|b): plot B orchard layout. Not for commit.
import * as THREE from 'three'
import { R, dir } from '../world.js'
import { OPEN_PLOTS } from '../world/regions.js'
export const DRAFT = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('orchard') : null
const B = OPEN_PLOTS[1]
export const C = dir(B.lat, B.lon)
const N = new THREE.Vector3(0, 1, 0).projectOnPlane(C).normalize(), E = new THREE.Vector3(Math.cos(B.lon), 0, -Math.sin(B.lon))
// x east (toward her house), y north (uphill), world units
export const pt = (x, y) => { const d = Math.hypot(x, y) / R; return d < 1e-6 ? C.clone() : C.clone().multiplyScalar(Math.cos(d)).addScaledVector(E.clone().multiplyScalar(x).addScaledVector(N, y).normalize(), Math.sin(d)).normalize() }
export const xy = (n) => { const d = n.angleTo(C) * R, x = n.dot(E), y = n.dot(N), l = Math.hypot(x, y) || 1; return [d * x / l, d * y / l] }
export const TRAIL = [[4.75, -3.05], [4.2, -2.35], [3.4, -1.65], [2.5, -1.0], [1.5, -.5], [.5, -.18], [-.5, 0], [-1.5, .18], [-2.4, .33], [-3.2, .45], [-3.85, .78]]
const curve = new THREE.CatmullRomCurve3(TRAIL.map(([x, y]) => new THREE.Vector3(x, 0, y))), P = curve.getSpacedPoints(120)
export const trailDist = (x, y) => { let b = 1e9; for (const p of P) b = Math.min(b, (p.x - x) ** 2 + (p.z - y) ** 2); return Math.sqrt(b) }
export const trailAt = (u) => { const p = curve.getPointAt(u), t = curve.getTangentAt(u); return { x: p.x, y: p.z, tx: t.x, ty: t.z } }
const ss = THREE.MathUtils.smoothstep
const wob = (x, y) => .32 * Math.sin(y * 2.1 + 1) + .2 * Math.sin(y * 4.7 + x * 1.3)
/** 1 in the meadow, easing to 0 just past the middle of the orchard */
export const wild = (x, y) => (1 - ss(x + wob(x, y), -2.0, 1.0)) * (1 - ss(Math.abs(y - .1), 2.0, 3.3))
export const near = (n) => n.dot(C) > .82
/** ground tint: worn earth by her gate easing into the mown meadow track; field colour easing across the orchard */
const cEarth = new THREE.Color('#d7af77'), cField = new THREE.Color('#a3c264')
export function tint(n, col) {
  if (!DRAFT || !near(n)) return
  const [x, y] = xy(n); if (x < -4.4 || x > 5.4 || Math.abs(y) > 3.6) return
  if (x > -3.6) col.lerp(cField, .72 * wild(x, y))
  const d = trailDist(x, y); if (d < .4) col.lerp(cEarth, (.3 + .6 * ss(x, -2.2, 2.2)) * (1 - ss(d, .1, .3)))
}
export const TREES = [
  { id: 'treePersimmon', x: -.92, y: -1.58, s: 1.08, r: 1.9, nest: [.3, .3], ladder: [.42, .2, .66, 1] }, // the big honey tree
  { id: 'treePersimmon', x: 2.5, y: -.1, s: .84, r: 1.3, nest: [-.27, -.14], ladder: [-.38, .2, .52, .92] },
  { id: 'treePersimmon', x: 1.95, y: -2.02, s: .74, r: 2.9, nest: [-.06, .27] }, { id: 'treePersimmon', x: 3.2, y: .2, s: .72, r: 4.1 },
  { id: 'treeSakura', x: 3.6, y: -.62, s: .74, r: .8 },
]
export const HOUSE = { x: .32, y: 1.22 }
// the bee yard: six painted hives in two loose rows on the open lawn (kind: beeProps HIVE_KINDS)
export const HIVES = [{ x: -.2, y: -.86, k: 3 }, { x: .36, y: -.8, k: 5 }, { x: .92, y: -.86, k: 1 }, { x: .02, y: -1.42, k: 0 }, { x: .56, y: -1.46, k: 4 }, { x: 1.1, y: -1.42, k: 2 }]
// garden borders all round the farm: x, y, half-length, half-depth, turn, palette, edged (neat pebbles near her side, none toward the meadow)
export const BORDERS = [
  [.84, .7, .3, .12, .05, 'pink', 1], [-.3, 1.12, .13, .36, 0, 'white', 1], [1.72, .98, .13, .26, .1, 'gold', 1], // round the cottage
  [.45, -1.92, .85, .13, -.02, 'lavender', 1], [1.58, -1.12, .13, .36, .1, 'white', 1], [-.62, -.62, .12, .24, .5, 'pink', 0], [.62, -.45, .3, .07, -.18, 'gold', 0], // round the bee yard
  [3.0, -1.98, .42, .13, -.68, 'gold', 1], [3.92, -1.55, .3, .12, -.66, 'lavender', 1], [3.05, -.72, .3, .13, -.6, 'pink', 1], [2.05, .42, .24, .11, -.3, 'lavender', 1], // the way in from her house
  [-1.28, -.62, .24, .1, .3, 'wild', 0], [-1.1, .98, .14, .2, .4, 'wild', 0], [1.35, .2, .22, .09, -.3, 'white', 0], // loosening toward the meadow
]
export const inBorder = (b, x, y, grow = 0) => { const c = Math.cos(b[4]), s = Math.sin(b[4]), u = (x - b[0]) * c + (y - b[1]) * s, v = -(x - b[0]) * s + (y - b[1]) * c; return Math.hypot(u / (b[2] + grow), v / (b[3] + grow)) }
export const BENCH = { x: -1.12, y: .5 }, CRATE = { x: 1.3, y: .52 }, SIGN = { x: 3.42, y: -1.24 }
const SOLID = [...TREES.map(t => ({ ...t, r: .2 })), ...HIVES.map(h => ({ ...h, r: .22 })), { ...HOUSE, r: .62 }, { x: 1.0, y: 1.2, r: .4 }, { ...BENCH, r: .32 }, { ...CRATE, r: .26 }, { ...SIGN, r: .1 }]
/** how much grass may stand here (0 bare .. 1) */
export const room = (x, y) => { let k = ss(trailDist(x, y), .13, .36); for (const s of SOLID) k = Math.min(k, ss(Math.hypot(x - s.x, y - s.y), s.r * .75, s.r + .22)); for (const b of BORDERS) if (inBorder(b, x, y, .05) < 1) return 0; return k }
// the six trees that crowd the lone bell tree step back behind the honey cottage; nothing else on the planet moves
const LONE = [-3.2, 1.13], GROVE = [[.2, 2.32], [.74, 2.48], [1.26, 2.28], [.42, 3.0], [1.02, 3.06], [1.8, 2.72]]
export function moveGrove(trees) {
  const near = trees.filter(t => { const [x, y] = xy(t.n); return t.n.dot(C) > .5 && Math.hypot(x - LONE[0], y - LONE[1]) < 2.4 })
  near.slice(0, GROVE.length).forEach((t, i) => t.n.copy(pt(...GROVE[i])))
}

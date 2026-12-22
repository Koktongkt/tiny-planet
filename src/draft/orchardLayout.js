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
export const wild = (x, y) => (1 - ss(x + wob(x, y), -2.1, -.55)) * (1 - ss(Math.abs(y - .1), 2.0, 3.3))
export const near = (n) => n.dot(C) > .82
/** ground tint: worn earth by her gate easing into the mown meadow track; field colour easing across the orchard */
const cEarth = new THREE.Color('#d7af77'), cField = new THREE.Color('#a3c264')
export function tint(n, col) {
  if (!DRAFT || !near(n)) return
  const [x, y] = xy(n); if (x < -4.4 || x > 5.4 || Math.abs(y) > 3.6) return
  if (x > -3.6) col.lerp(cField, .72 * wild(x, y))
  const d = trailDist(x, y); if (d < .4) col.lerp(cEarth, (.3 + .6 * ss(x, -2.2, 2.2)) * (1 - ss(d, .1, .3)))
}
// four honey-nest trees: two close the bee yard on its meadow side, one shades the bench, one leans over the way in
export const TREES = [
  { id: 'treePersimmon', x: -.72, y: -1.86, s: 1.06, r: 1.9, nest: [.3, .28], ladder: [.5, .1, .66, 1] },
  { id: 'treePersimmon', x: -.72, y: -.7, s: .84, r: .6, nest: [.29, -.1], ladder: [.12, .42, .52, .92] },
  { id: 'treePersimmon', x: 1.98, y: -2.04, s: .8, r: 2.9, nest: [-.25, .12] },
  { id: 'treePersimmon', x: 2.5, y: -.1, s: .84, r: 1.3, nest: [-.27, -.14], ladder: [-.38, .2, .52, .92] },
  { id: 'treeSakura', x: 3.62, y: -.6, s: .74, r: .8 },
]
export const HOUSE = { x: .32, y: 1.22 }
export const HIVES = [{ x: .2, y: -.72, k: 0 }, { x: -.02, y: -1.2, k: 1 }, { x: .2, y: -1.68, k: 2 }] // an arc facing the bench and the way in
// Flower borders: ribbons along a line of [x, y, half-width]. One long border runs from her gate, under the bench tree, along
// the path side of the bee yard, and up round both nest trees. `back` = which side the tall lavender stands (+1 left of travel).
export const BEDS = [
  { back: 1, start: 0, pts: [[3.8, -2.42, .1], [3.25, -1.98, .15], [2.65, -1.72, .16], [2.0, -2.05, .25], [1.3, -2.2, .17], [.6, -2.2, .16], [-.1, -2.2, .18], [-.74, -1.9, .27], [-1.02, -1.3, .2], [-.76, -.7, .26], [-.3, -.36, .12]] },
  { back: 1, start: 2, low: true, pts: [[.06, -2.0, .07], [-.24, -1.62, .1], [-.34, -1.2, .11], [-.24, -.8, .1], [.06, -.42, .07]] }, // low crescent hugging the backs of the hives
  { back: -1, start: 1, pts: [[4.0, -1.42, .09], [3.55, -.72, .2], [3.05, -.52, .14], [2.52, -.16, .26], [2.0, -.06, .15], [1.62, .04, .08]] }, // the far side of the trail, under the sakura and the ladder tree
  { back: 1, start: 3, pts: [[1.0, .7, .07], [.8, .7, .11], [.52, .73, .09]] }, { back: 1, start: 0, pts: [[-.27, .8, .08], [-.36, 1.2, .13], [-.3, 1.62, .08]] }, // the cottage's own beds
].map(b => { const c = new THREE.CatmullRomCurve3(b.pts.map(([x, y, w]) => new THREE.Vector3(x, w, y)), false, 'centripetal'), len = c.getLength(), n = Math.ceil(len / .05), at = []
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), l = Math.hypot(t.x, t.z); at.push({ x: p.x, y: p.z, w: Math.max(.03, p.y) * Math.min(1, .35 + Math.min(i, n - i) * .16), nx: -t.z / l, ny: t.x / l, s: i / n * len }) }
  return { ...b, len, at } })
const bedGap = (x, y) => { let k = 9; for (const b of BEDS) for (const p of b.at) k = Math.min(k, Math.hypot(p.x - x, p.y - y) - p.w); return k }
export const BENCH = { x: 1.42, y: -1.64 }, CRATE = { x: 1.34, y: .56 }, SIGN = { x: 3.42, y: -1.2 }
const SOLID = [...TREES.map(t => ({ ...t, r: .2 })), ...HIVES.map(h => ({ ...h, r: .22 })), { ...HOUSE, r: .62 }, { x: 1.0, y: 1.2, r: .4 }, { ...BENCH, r: .32 }, { ...CRATE, r: .26 }, { ...SIGN, r: .1 }]
/** how much grass may stand here (0 bare .. 1) */
export const room = (x, y) => { let k = ss(trailDist(x, y), .13, .36); for (const s of SOLID) k = Math.min(k, ss(Math.hypot(x - s.x, y - s.y), s.r * .75, s.r + .22)); return k < .1 ? k : bedGap(x, y) < .03 ? 0 : k }
// the six trees that crowd the lone bell tree step back behind the honey cottage; nothing else on the planet moves
const LONE = [-3.2, 1.13], GROVE = [[.2, 2.32], [.74, 2.48], [1.26, 2.28], [.42, 3.0], [1.02, 3.06], [1.8, 2.72]]
export function moveGrove(trees) {
  const near = trees.filter(t => { const [x, y] = xy(t.n); return t.n.dot(C) > .5 && Math.hypot(x - LONE[0], y - LONE[1]) < 2.4 })
  near.slice(0, GROVE.length).forEach((t, i) => t.n.copy(pt(...GROVE[i])))
}

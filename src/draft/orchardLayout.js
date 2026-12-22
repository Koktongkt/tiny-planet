// DRAFT (?orchard=1): the bee farm on plot B. KT chose the flower sea (C) on 22 Dec 2026; the rest is still under review.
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
/** 1 in the meadow, ending before the nest trees: no meadow grass on the bee farm */
export const wild = (x, y) => (1 - ss(x + .7 * wob(x, y), -2.25, -1.35)) * (1 - ss(Math.abs(y - .1), 2.0, 3.3))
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
  { id: 'treePersimmon', x: .66, y: -2.08, s: .66, r: 3.6, nest: [.1, .23] }, // on the path side, midway between the honey tree and the bench tree
  { id: 'treeSakura', x: 3.62, y: -.6, s: .74, r: .8, nest: [-.2, -.17] },
]
// nests hung in the two nearest trees of the grove that already stands there, so the farm gets busier without more trunks
export const GROVE_NESTS = [{ x: 2.07, y: .93, s: .7, nest: [-.12, -.22] }, { x: 2.87, y: .84, s: .8, nest: [-.04, -.27] }]
export const HOUSE = { x: .32, y: 1.22 }
export const HIVES = [{ x: .2, y: -.72, k: 0 }, { x: -.02, y: -1.2, k: 1 }, { x: .2, y: -1.68, k: 2 }] // an arc facing the bench and the way in
export const BENCH = { x: 1.3, y: -1.14 }, CRATE = { x: 1.34, y: .56 } // the bench stands clear of the branches, looking straight at the hives
export const ARCH = { x: 3.7, y: -1.93, tx: -.776, ty: .631 } // over the trail where the flowers begin, facing her house
// Bare feet round solid things: [x, y, bare radius, radius where the planting is back to full height]. The hives stand IN the flowers.
const FEET = [...TREES.map(t => [t.x, t.y, .1, .2]), ...HIVES.map(h => [h.x, h.y, .16, .22]), [BENCH.x, BENCH.y - .16, .13, .22], [BENCH.x, BENCH.y + .16, .13, .22], [CRATE.x, CRATE.y, .2, .36], [ARCH.x + .463 * ARCH.ty, ARCH.y - .463 * ARCH.tx, .06, .12], [ARCH.x - .463 * ARCH.ty, ARCH.y + .463 * ARCH.tx, .06, .12], [1.0, .32, .14, .24]]
// a trodden way from the trail, past the front of each hive, to the bench
const walk = new THREE.CatmullRomCurve3([[.98, -.34], [.86, -.7], [.88, -1.12], [.86, -1.45]].map(([x, y]) => new THREE.Vector3(x, 0, y))).getSpacedPoints(40)
const walkDist = (x, y) => { let b = 9; for (const p of walk) b = Math.min(b, Math.hypot(p.x - x, p.z - y)); return b }
/** how tall plants may stand here (0 bare .. 1): paths are trodden with a ragged edge, the cottage and its door stay clear */
export const room = (x, y) => {
  const rag = .05 * Math.sin(x * 9 + y * 4) + .04 * Math.sin(y * 13 - x * 5)
  let k = Math.min(ss(trailDist(x, y) + rag, .14, .34), ss(walkDist(x, y) + rag, .08, .24)); for (const [u, v, r0, r1] of FEET) k = Math.min(k, ss(Math.hypot(x - u, y - v), r0, r1))
  const h = Math.max(Math.abs(x - HOUSE.x) - .56, Math.abs(y - HOUSE.y) - .47), lean = Math.max(Math.abs(x - 1.08) - .36, Math.abs(y - 1.2) - .42), door = Math.max(Math.abs(x - .14) - .2, Math.abs(y - .45) - .4)
  return Math.min(k, ss(Math.min(h, lean), .02, .14), ss(door, 0, .16))
}
const n2 = (x, y) => .5 * Math.sin(x * 1.9 + 1.3 * Math.sin(y * 1.1 + .6)) + .35 * Math.sin(y * 2.7 - x * .9 + 2.1) + .15 * Math.sin(x * 5.3 + y * 4.1)
/** where the flower sea grows, 0..1: the whole bee yard, both sides of the trail and up to the cottage. It fades out just past
 *  the nest trees, so the open meadow keeps only its own sparse flowers. */
export function bloom(x, y) {
  const n = n2(x, y)
  return (1 - ss(x + .28 * n, 3.45, 4.15)) * ss(x + .16 * n, -1.62, -1.0) * ss(y, -2.75, -2.35) * (1 - ss(y + .25 * n + .32 * Math.max(0, x - 1.4), 1.15, 1.95))
}
// the six trees that crowd the lone bell tree step back behind the honey cottage; nothing else on the planet moves
const LONE = [-3.2, 1.13], GROVE = [[.2, 2.32], [.74, 2.48], [1.26, 2.28], [.42, 3.0], [1.02, 3.06], [1.8, 2.72]]
export function moveGrove(trees) {
  const near = trees.filter(t => { const [x, y] = xy(t.n); return t.n.dot(C) > .5 && Math.hypot(x - LONE[0], y - LONE[1]) < 2.4 })
  near.slice(0, GROVE.length).forEach((t, i) => t.n.copy(pt(...GROVE[i])))
}

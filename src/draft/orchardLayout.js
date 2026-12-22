// THROWAWAY DRAFT (?orchard=a|b|c): the bee farm on plot B. a = wild islands, b = loose drifts, c = flower sea.
import * as THREE from 'three'
import { R, dir } from '../world.js'
import { OPEN_PLOTS } from '../world/regions.js'
export const DRAFT = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('orchard') : null
export const LOOK = ['a', 'b', 'c'].includes(DRAFT) ? DRAFT : 'b'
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
  { id: 'treeSakura', x: 3.62, y: -.6, s: .74, r: .8 },
]
export const HOUSE = { x: .32, y: 1.22 }
export const HIVES = [{ x: .2, y: -.72, k: 0 }, { x: -.02, y: -1.2, k: 1 }, { x: .2, y: -1.68, k: 2 }] // an arc facing the bench and the way in
export const BENCH = { x: 1.42, y: -1.64 }, CRATE = { x: 1.34, y: .56 }, SIGN = { x: 3.42, y: -1.2 }
// Bare feet round solid things: [x, y, bare radius, radius where the planting is back to full height]. The hives stand IN the flowers.
const FEET = [...TREES.map(t => [t.x, t.y, .1, .2]), ...HIVES.map(h => [h.x, h.y, .16, .22]), [BENCH.x, BENCH.y, .24, .36], [CRATE.x, CRATE.y, .2, .36], [SIGN.x, SIGN.y, .05, .12], [1.0, .32, .14, .24]]
// a trodden way from the trail, past the front of each hive, to the bench
const walk = new THREE.CatmullRomCurve3([[1.16, -.38], [1.0, -.74], [.93, -1.2], [.98, -1.58], [1.14, -1.66]].map(([x, y]) => new THREE.Vector3(x, 0, y))).getSpacedPoints(40)
const walkDist = (x, y) => { let b = 9; for (const p of walk) b = Math.min(b, Math.hypot(p.x - x, p.z - y)); return b }
/** how tall plants may stand here (0 bare .. 1): paths are trodden with a ragged edge, the cottage and its door stay clear */
export const room = (x, y) => {
  const rag = .05 * Math.sin(x * 9 + y * 4) + .04 * Math.sin(y * 13 - x * 5)
  let k = Math.min(ss(trailDist(x, y) + rag, .14, .34), ss(walkDist(x, y) + rag, .08, .24)); for (const [u, v, r0, r1] of FEET) k = Math.min(k, ss(Math.hypot(x - u, y - v), r0, r1))
  const h = Math.max(Math.abs(x - HOUSE.x) - .56, Math.abs(y - HOUSE.y) - .47), lean = Math.max(Math.abs(x - 1.08) - .36, Math.abs(y - 1.2) - .42), door = Math.max(Math.abs(x - .14) - .2, Math.abs(y - .45) - .4)
  return Math.min(k, ss(Math.min(h, lean), .02, .14), ss(door, 0, .16))
}
const n2 = (x, y) => .5 * Math.sin(x * 1.9 + 1.3 * Math.sin(y * 1.1 + .6)) + .35 * Math.sin(y * 2.7 - x * .9 + 2.1) + .15 * Math.sin(x * 5.3 + y * 4.1)
const ISLANDS = [[-.02, -1.2, .74, .98], [-.78, -1.9, .5, .42], [-.74, -.62, .42, .36], [.55, -2.1, .72, .2], [1.98, -1.98, .62, .36], [2.5, -.12, .62, .34], [3.55, -.72, .42, .34], [3.05, -2.0, .46, .22], [-.42, 1.1, .24, .55], [.86, .66, .36, .14], [1.95, .66, .3, .24]]
/** where the bee garden grows, 0..1, for each draft */
export function bloom(x, y) {
  const n = n2(x, y)
  if (LOOK === 'a') { let k = 0; for (const [u, v, a, b] of ISLANDS) k = Math.max(k, 1 - ss(Math.hypot((x - u) / a, (y - v) / b) + .2 * n, .72, 1.12)); return k }
  const east = LOOK === 'b' ? 2.6 : 4.15, side = trailAt2(x) - y // side > 0: the bee yard's side of the trail
  const inX = (1 - ss(x + .28 * n, east - .7, east)) * ss(x, -3.6, -2.6), south = ss(y, -2.75, -2.35)
  if (LOOK === 'b') return inX * south * Math.max(ss(side + .12 * n, .02, .2), 1 - ss(-side + .2 * n, .3, .72), 1 - ss(x + .3 * n, -.95, -.2))
  return inX * south * (1 - ss(y + .25 * n + .32 * Math.max(0, x - 1.4), 1.15, 1.95))
}
const trailAt2 = (x) => { let b = P[0]; for (const p of P) if (Math.abs(p.x - x) < Math.abs(b.x - x)) b = p; return b.z }
// the six trees that crowd the lone bell tree step back behind the honey cottage; nothing else on the planet moves
const LONE = [-3.2, 1.13], GROVE = [[.2, 2.32], [.74, 2.48], [1.26, 2.28], [.42, 3.0], [1.02, 3.06], [1.8, 2.72]]
export function moveGrove(trees) {
  const near = trees.filter(t => { const [x, y] = xy(t.n); return t.n.dot(C) > .5 && Math.hypot(x - LONE[0], y - LONE[1]) < 2.4 })
  near.slice(0, GROVE.length).forEach((t, i) => t.n.copy(pt(...GROVE[i])))
}

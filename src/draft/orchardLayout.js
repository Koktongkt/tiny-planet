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
export const wild = (x, y) => (1 - ss(x + wob(x, y), -2.5, .95)) * (1 - ss(Math.abs(y - .1), 2.0, 3.3))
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
  { id: 'treePersimmon', x: -.95, y: -1.1, s: 1.08, r: 1.9, honey: true }, // the big honey tree: a trunk hive and a ladder
  { id: 'treePersimmon', x: 2.5, y: -.1, s: .8, r: 1.3, hang: [-.27, -.14] }, { id: 'treePersimmon', x: -.12, y: -1.86, s: .74, r: 2.9 },
  { id: 'treePersimmon', x: -1.72, y: -1.86, s: .7, r: 4.1 },
  { id: 'treePuffy', x: -2.4, y: -1.1, s: .7, r: 1.1 }, { id: 'treeSakura', x: 3.6, y: -.62, s: .74, r: .8 },
]
export const HOUSE = { x: .18, y: 1.2 }
export const HIVES = [{ x: -.98, y: 1.0, k: 0 }, { x: -1.36, y: .84, k: 1 }, { x: -1.72, y: .6, k: 2 }]
export const BEDS = [[1.62, -1.4, 0], [2.4, -1.62, 1], [1.62, -1.96, 2], [2.4, -2.16, 3]]
export const BENCH = { x: .3, y: -.78 }, CRATE = { x: 1.12, y: .52 }, SIGN = { x: 3.42, y: -1.24 }
const SOLID = [...TREES.map(t => ({ ...t, r: .2 })), ...HIVES.map(h => ({ ...h, r: .24 })), ...BEDS.map(([x, y]) => ({ x, y, r: .36 })), { ...HOUSE, r: .78 }, { ...BENCH, r: .36 }, { ...CRATE, r: .28 }, { ...SIGN, r: .1 }]
/** how much grass may stand here (0 bare .. 1) */
export const room = (x, y) => { let k = ss(trailDist(x, y), .13, .36); for (const s of SOLID) k = Math.min(k, ss(Math.hypot(x - s.x, y - s.y), s.r * .75, s.r + .22)); return k }

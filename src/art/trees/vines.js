// Hanging vines (KT, 23 December 2026: the light look, redesigned to cost less). Each leaf is one thin blade, and the
// shader inks it just inside its own edge (`rim`, climbers.js), so the vines need no outline pass.
import * as THREE from 'three'
import { Sheet } from './bark.js'
import { mulberry32 } from '../../world/scatter.js'

const { sin, cos, PI, min, max, floor, round } = Math
const lerp = THREE.MathUtils.lerp, C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z)
const HEART = [[0, -1.3], [.66, -.3], [.52, .52], [0, .3], [-.52, .52], [-.66, -.3]]
const GREENS = ['#4f8c49', '#5d9a4d', '#6fa853', '#82b45b'].map(C), LIGHT = C('#98c465'), STEM = C('#5f7441')
const _q = new THREE.Quaternion(), _e = new THREE.Euler()

export function blade(g, p, yaw, pitch, roll, s, c, hang) {
  s *= 1.06; _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'))
  const at = (x, y, z) => V(x * s, (y - .35) * s, z * s).applyQuaternion(_q).add(p), bright = c.clone().lerp(LIGHT, .24)
  const mid = g.vertex(at(0, -.12, .13), V(0, 0, 1).applyQuaternion(_q), c.clone().lerp(LIGHT, .05), 1, hang, .44 * s)
  for (const [x, y] of HEART) g.vertex(at(x, y, 0), V(x * .5, y * .35, 1).normalize().applyQuaternion(_q), y < -1 ? bright : c, 1, hang, 0)
  for (let i = 0; i < 6; i++) g.i.push(mid, mid + 1 + i, mid + 1 + (i + 1) % 6)
}

// every strand and leaf once, as a list each tier picks from
function plan(under, hang) {
  const rng = mulberry32(5102), pool = under.filter(t => t.p.y > .98 && t.p.y < 1.55 && Math.hypot(t.p.x, t.p.z) > .3), total = pool.reduce((s, x) => s + x.area, 0), anchors = [], stems = [], leaves = []
  const pick = () => { let t = rng() * total; for (const x of pool) if ((t -= x.area) <= 0) return x.p; return pool[0].p }
  for (let i = 0; i < 900 && anchors.length < hang; i++) { const p = pick(); if (anchors.every(a => a.distanceTo(p) > .34)) anchors.push(p.clone()) }
  const strand = (a, L, turn) => {
    const bx = (rng() - .5) * .2, bz = (rng() - .5) * .2, curl = V(rng() - .5, 0, rng() - .5).normalize().multiplyScalar(.035)
    const pts = Array.from({ length: 8 }, (_, i) => { const u = i / 7; return V(a.x + bx * sin(u * 2.6) * .6 + curl.x * u ** 4, a.y - L * (u - .045 * u ** 6) + .03, a.z + bz * u * u + curl.z * u ** 4) })
    const curve = new THREE.CatmullRomCurve3(pts), low = q => max(0, (a.y - q.y) / .9)
    stems.push({ pts, r: u => lerp(.0085, .003, u), low })
    for (let k = 0; k < 3; k++) { const t = k * 2.1 + turn; leaves.push([V(a.x + cos(t) * .03, a.y - .012, a.z + sin(t) * .03), PI / 2 - t, -.75, 0, .052, GREENS[k % 2], 0]) }
    let d = .035, k = 0
    while (d < L - .006) { const u = d / L, p = curve.getPointAt(min(1, u)), s = lerp(.052, .024, u ** .8) * (.88 + rng() * .24), pair = u < .62 ? 2 : 1
      for (let j = 0; j < pair; j++) leaves.push([p, turn + k * 2.5 + j * PI, -.62 - .2 * rng(), (rng() - .5) * .5, s, GREENS[min(3, floor(u * 2.4 + rng() * 1.6))], low(p)])
      d += .052 * lerp(.9, 1.15, u); k++ }
  }
  anchors.forEach((a, i) => strand(a, .3 + .5 * rng() + (i % 3 === 0 ? .2 : 0), rng() * 6))
  // one loop slung between the pair of anchors nearest .6 apart: tied at both ends, so its middle sways most
  let best = null
  for (let i = 0; i < anchors.length; i++) for (let j = i + 1; j < anchors.length; j++) { const d = anchors[i].distanceTo(anchors[j]); if (d > .36 && d < .95 && (!best || Math.abs(d - .6) < Math.abs(best.d - .6))) best = { a: anchors[i], b: anchors[j], d } }
  if (best) {
    const { a, b, d } = best, dip = .17 + .22 * d, pts = Array.from({ length: 9 }, (_, k) => { const u = k / 8; return a.clone().lerp(b, u).add(V(0, -4 * dip * u * (1 - u) + .02, 0)) }), curve = new THREE.CatmullRomCurve3(pts), low = q => max(0, ((a.y + b.y) / 2 - q.y) / 1.1)
    stems.push({ pts, r: () => .0085, low }); const n = round(curve.getLength() / .052)
    for (let k = 1; k < n; k++) { const u = k / n, p = curve.getPointAt(u); leaves.push([p, k * 2.4, -.35 - .3 * rng(), (rng() - .5) * .5, .037 + .011 * Math.abs(2 * u - 1) + .007 * rng(), GREENS[k % 4], low(p)]) }
    strand(curve.getPointAt(.46).add(V(0, -.03, 0)), .17 + .1 * rng(), 1)
  }
  return { stems, leaves }
}
const TIER = [{ every: 1, grow: 1, skip: 1 }, { every: 2, grow: 1.3, skip: 2 }, { every: 5, grow: 1.8, skip: 4 }]
/** [close, medium, far] */
export function vineTiers({ under }, touch = false) {
  const { stems, leaves } = plan(under, touch ? 4 : 5)
  return TIER.map(({ every, grow, skip }) => {
    const g = new Sheet()
    for (const { pts, r, low } of stems) g.tube(pts.filter((_, i) => i % skip === 0 || i === pts.length - 1), r, STEM, low, 3)
    leaves.forEach(([p, yaw, pitch, roll, s, c, h], i) => { if (i % every === 0) blade(g, p, yaw, pitch, roll, s * grow, c, h) })
    return g.geometry()
  })
}
/** the strong vine the monkeys swing on: two twisted strands with a leafy top, hanging down from y = 0 */
export function swingVineGeo(length) {
  const g = new Sheet()
  for (const s of [0, 1]) { const pts = Array.from({ length: 20 }, (_, i) => { const u = i / 19, a = u * 12 + s * PI; return V(cos(a) * .0075, -length * u, sin(a) * .0075) }); g.tube(pts, u => lerp(.0105, .0065, u), C(s ? '#6f7a3f' : '#8a7a45'), () => 0, 4) }
  for (let i = 0; i < 7; i++) blade(g, V(cos(i * 2.4) * .02, -.012 * i, sin(i * 2.4) * .02), PI / 2 - i * 2.4, -.7, 0, .05 - .002 * i, GREENS[i % 3], 0)
  for (const u of [.28, .46, .97]) for (const s of [0, 1]) blade(g, V(0, -length * u, 0), s * PI + u * 9, -.6, 0, .03, GREENS[2], 0)
  return g.geometry()
}

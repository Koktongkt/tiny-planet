// What grows and washes up along the sea coast (KT, 25 December 2026): irregular pockets of tall grass, wildflowers and pink
// thrift on the bank with greenery spilling over its edge, clean grass between them, and the sights of coastFinds.js.
// The grass and wildflowers join the vegetation layer's instanced sets (VegLayer.jsx). The rest is baked per stretch of
// coast (CoastLife.jsx), so only the near ones draw. Own seeds. Placement is pure (node-testable).
import * as THREE from 'three'
import { R, SEA_W, height } from '../world.js'
import { mulberry32 } from './scatter.js'
import { SHORE_RUNS, WATER_DROP } from './shore.js'
import { KEEP_CLEAR } from './shoreKit.js'
import { drawnGround, RIVER_ENDS } from './groundGeo.js'
import { deckLevel } from './harbourPlan.js'
import { footRocks } from './coastRocks.js'
import { postLines, beached, driftwood, beachThings } from './coastFinds.js'
import { boat, oar, driftLog } from './beachProps.js'
import { beach, sandWidth, sandAt } from './sandyCoast.js'
import { harbourThrift } from './harbourFlora.js'
import { duneFlora } from './duneFlora.js'
import '../props/items/dunes.js'

export const COAST_WATER = R + SEA_W - WATER_DROP
const _p = new THREE.Vector3(), solid = [beached, ...driftwood]
const open = (n) => deckLevel(n, -.36) === null && RIVER_ENDS.every(e => e.angleTo(n) * R > .5) && solid.every(b => b.n.angleTo(n) * R > Math.hypot(b.hw, b.hd) + .04) &&
  KEEP_CLEAR.every(([a, b, r]) => { for (let t = 0; t <= 1; t += .1) if (_p.copy(a).lerp(b, t).normalize().angleTo(n) * R < r + .06) return false; return true })

// { plants: [{ id, n, s, lift }] for the vegetation layer, cushions and trails: [{ n, sea (unit, towards the water), s, seed }] }
let pockets
export function coastPockets() {
  if (pockets) return pockets
  const rng = mulberry32(2512), plants = [], cushions = [], trails = []
  const runs = SHORE_RUNS.filter(r => r.kind === 'sea')
  for (const { pts } of runs) {
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + pts[i].n.angleTo(pts[i - 1].n) * R)
    for (let from = .4; from < at.at(-1);) {
      const long = .35 + .75 * rng() ** 1.4
      let k = 0
      const spot = (x, w) => { while (k > 0 && at[k] > from + x * long) k--; while (k < pts.length - 1 && at[k] < from + x * long) k++
        const p = pts[k], lon = Math.atan2(p.n.x, p.n.z), n = p.n.clone().addScaledVector(p.out, (w + Math.max(0, sandWidth(lon) - .06)) / R).normalize()
        // The lay of the harbour edge is separate. Leave room for shell and
        // driftwood pickups where the sand pinches shut either side of it.
        if (lon > .81 && lon < 2.44 || lon > -1.285 && lon < -1.2) return null
        return !p.harbour && !beach(lon) && sandAt(n) < .91 && open(n) ? { n, sea: p.out.clone().negate() } : null }
      for (let i = 0, count = Math.round(long * 30); i < count; i++) {
        const x = (i + rng()) / count, mid = Math.sin(Math.PI * x), w = .085 + .33 * mid * rng() ** 1.6, roll = rng(), s = (.72 + .3 * rng()) * (.75 + .4 * mid), o = spot(x, w)
        // The grasses on the inland half grow tallest. A low fringe joins
        // the beach grass and thins out toward either tip of the bend.
        if (o) {
          const id = mid > .44 && w > .151 && roll < .78 ? 'vegTallGrass' : roll < .88 ? 'vegGrass' : 'vegFlower'
          plants.push({ id, n: o.n, s, lift: drawnGround(o.n) - height(o.n) - .008, planted: true })
        }
      }
      for (let i = 0, count = Math.round(long * 7); i < count; i++) {
        const x = (i + rng()) / count, mid = Math.sin(Math.PI * x), spill = rng() < .55, o = spot(x, spill ? .045 : .1 + .24 * mid * rng()), seed = Math.floor(rng() * 1e6), s = rng()
        if (o && !spill) cushions.push({ ...o, seed, s: .036 + .02 * s * mid })
      }
      from += long + .45 + 1.5 * rng() ** 1.3
    }
  }
  // Three breaks in the cliff grass. Trail over the lip itself, clear of
  // the keeper's shore find, the market shells and the granite below.
  const edge = runs.flatMap(r => r.pts).map(p => ({ ...p, lon: Math.atan2(p.n.x, p.n.z) }))
    .filter(p => p.lon > 1.2 && p.lon < 2.3)
  for (const lon of [1.278,1.295,1.309, 1.348,1.36,1.373, 2.19,2.203]) {
    const d = p => Math.abs(p.lon - lon)
    const p = edge.reduce((a, b) => d(a) < d(b) ? a : b)
    const n = p.n.clone().addScaledVector(p.out, .046 / R).normalize()
    if (open(n)) trails.push({ n, sea: p.out.clone().negate(), seed: Math.round(lon * 1e6), s: .093 + .026 * Math.sin(lon * 78) })
  }
  cushions.push(...duneFlora().thrift)
  return pockets = { plants, cushions, trails }
}

// ---- drawing, into a static prop batch ----
const frame = (n, fwd, r, turn = 0) => { const f = fwd.clone().projectOnPlane(n).normalize().applyAxisAngle(n, turn); return new THREE.Matrix4().makeBasis(n.clone().cross(f), n, f).setPosition(n.clone().multiplyScalar(r)) }
// the same, lying on the slope of the bank
const laid = (n, fwd, s = 1) => {
  const f = fwd.clone().projectOnPlane(n).normalize(), side = n.clone().cross(f), at = (d, by) => { const q = n.clone().addScaledVector(d, by / R).normalize(); return q.multiplyScalar(R + drawnGround(q)) }
  const z = at(f, .16).sub(at(f, -.16)).normalize(), y = z.clone().cross(at(side, .12).sub(at(side, -.12))).normalize()
  return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(n.clone().multiplyScalar(R + drawnGround(n))).scale(new THREE.Vector3(s, s, s))
}
const LEAF = ['#5f9a50', '#7db45a', '#94c266'], PINK = ['#f0a0b8', '#f6bccb', '#e989a8'], LOW = { lo: [6, 4] }, SOFT = { lo: [7, 5] }, TINY = { lo: [5, 3] }

// greenery spilling over the edge, in three overlapping strands
function trail(k, { s, seed }) {
  const rng = mulberry32(seed)
  k.ball([.085, .024, .035], [0, .026, 0], '#6ea653', LOW)
  for (let j = -1; j <= 1; j++) {
    const x = j * .052 + (rng() - .5) * .02, long = s * (j ? .45 + .45 * rng() : 1)
    for (let i = 0, last = j ? 2 : 3; i <= last; i++) { const t = i / last
      k.ball([.029 * (1 - .3 * t), .037 * (1 - .25 * t), .014], [x + (i % 2 ? .009 : -.009), .034 - long * t, .028 + .03 * Math.min(1, t * 2)], LEAF[(i + j + 1) % 3], { ...SOFT, rot: [-.5 + .75 * t, 0, i % 2 ? -.35 : .35] }) }
  }
}
// thrift: a round green cushion with little pink heads
function cushion(k, { s, seed }) {
  const rng = mulberry32(seed), heads = 4 + Math.floor(rng() * 4)
  k.ball([s, s * .5, s * .85], [0, 0, 0], '#6fa052', LOW); k.ball([s * .6, s * .38, s * .6], [s * .75, 0, s * .2], '#82b25a', LOW)
  for (let i = 0; i < heads; i++) {
    const a = i * 2.4, d = s * .8 * Math.sqrt((i + .5) / heads), h = s * (.95 + .35 * rng()), x = Math.sin(a) * d + s * .2, z = Math.cos(a) * d
    k.add(new THREE.CylinderGeometry(.003, .004, h, 3, 1, true), [x, h / 2, z], '#7d9a50', { out: false }); k.ball([s * .17, s * .135, s * .17], [x, h, z], PINK[i % 3], TINY)
  }
}
function starfish(k, s, colour) {
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; k.ball([s * .27, s * .17, s * .56], [Math.sin(a) * s * .46, 0, Math.cos(a) * s * .46], colour, { ...LOW, rot: [0, a, 0] }) }
  k.ball([s * .33, s * .21, s * .33], [0, .002, 0], colour, LOW)
}
function log(k, starred) {
  driftLog(k)
  if (starred) k.within(new THREE.Matrix4().makeTranslation(-.17, .012, .12), () => starfish(k, .03, '#f08a5d'))
}
function boatSite(k) {
  k.within(new THREE.Matrix4().makeRotationZ(.16).setPosition(0, .012, 0), () => boat(k))
  // an oar against the side, a float and its line
  k.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.2, .2, 0)).setPosition(.235, .075, .06), () => oar(k))
  k.ball(.045, [-.27, .04, .2], '#e8654c'); k.ring(.045, .009, [-.27, .04, .2], '#fff1d6', { rot: [1.4, 0, 0] }); k.ring(.045, .008, [-.25, .008, .29], '#d9c08c', { rot: [Math.PI / 2, 0, 0] })
}
function posts(k, line) {
  line.forEach(({ n, fwd, h }, i) => k.within(frame(n, fwd, COAST_WATER), () => {
    const rot = [.04 * (i % 2 ? 1 : -1), 0, 0], o = { seg: 9, rot }
    k.pill([.036, h + .1], [0, (h - .1) / 2, 0], '#9a7350', o); k.pill([.039, .03], [0, h - .012, 0], '#e9d9b4', o)
  }))
  const tops = line.map(({ n, h }) => n.clone().multiplyScalar(COAST_WATER + h - .05))
  for (let i = 1; i < tops.length; i++) { const mid = tops[i - 1].clone().lerp(tops[i], .5); mid.addScaledVector(line[i].n, -.09)
    k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(tops[i - 1], mid, tops[i]), 10, .008, 5), [0, 0, 0], '#d9c08c') }
}

// One { n (centre), at (its place), draw(k) } per eighth of the coast. Each is drawn around its own centre: ink fades by the
// distance to a mesh's origin (hull.js), so a mesh centred on the planet loses its outline even up close.
export function coastStretches() {
  const { cushions, trails } = coastPockets(), by = new Map()
  const put = (n, draw) => { const key = Math.floor((Math.atan2(n.x, n.z) + Math.PI) / (Math.PI / 4)); if (!by.has(key)) by.set(key, []); by.get(key).push({ n, draw }) }
  for (const o of trails) put(o.n, k => k.within(frame(o.n, o.sea, R + drawnGround(o.n)), () => trail(k, o)))
  for (const o of [...cushions, ...harbourThrift()]) put(o.n, k => k.within(frame(o.n, o.sea, R + drawnGround(o.n), o.seed % 6), () => cushion(k, o)))
  footRocks.forEach((r, i) => { if (r.s > .11 && i % 3 === 0) put(r.n, k => k.within(frame(r.n, new THREE.Vector3(0, -1, 0), COAST_WATER).multiply(new THREE.Matrix4().makeRotationX(1.05).setPosition(0, r.s * .42, r.s * .72)), () => starfish(k, .036, i % 2 ? '#e8697d' : '#f08a5d'))) })
  for (const line of postLines) put(line[0].n, k => posts(k, line))
  put(beached.n, k => k.within(laid(beached.n, beached.fwd).multiply(new THREE.Matrix4().makeTranslation(0, -.02, 0)), () => boatSite(k)))
  driftwood.forEach((d, i) => put(d.n, k => k.within(laid(d.n, d.fwd, d.s), () => log(k, i % 2 === 0))))
  beachThings.forEach(({ id, n, fwd, s }, i) => id !== 'sandcastle' && put(n, k => k.use(id, frame(n, fwd, R + drawnGround(n) - (id === 'duneFence' ? .02 : 0)).scale(new THREE.Vector3(s, s, s)), id === 'duneFence' ? { seed: i * 3 } : {})))
  return [...by.values()].map(list => {
    const n = list.reduce((sum, o) => sum.add(o.n), new THREE.Vector3()).normalize(), at = n.clone().multiplyScalar(R)
    return { n, at, draw: k => k.within(new THREE.Matrix4().makeTranslation(...at.clone().negate()), () => list.forEach(o => o.draw(k))) }
  })
}

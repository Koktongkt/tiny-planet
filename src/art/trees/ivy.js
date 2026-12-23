// Trunk ivy (KT, 23 December 2026: fullness B, tied into the tree with step 2). Woody stems climb from the roots, lobed
// leaves lie shingled along them, moss tints the bark between, and a few leaves creep out over the ground.
// Each leaf carries a thin ink leaf just beneath it, so the ivy needs no outline pass.
import * as THREE from 'three'
import { treeGeo } from './kit.js'
import { barkAt, Sheet } from './bark.js'
import { mulberry32 } from '../../world/scatter.js'

const { sin, cos, PI, max, round, floor } = Math
const lerp = THREE.MathUtils.lerp, step = THREE.MathUtils.smoothstep, C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z)
const HALF = [[0, -1.15], [.46, -.52], [.95, -.22], [.68, .5], [0, .34]] // tip down, right half
const LOBED = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])], N = LOBED.length
const OLD = ['#4c7d42', '#5a8b49', '#6a9950'].map(C), YOUNG = ['#84ab59', '#9dbd6c'].map(C), DEEP = C('#335a3a'), MOSS = C('#7f9a48'), INK = C('#4a3a35'), STEM = C('#8a6844')
const TOPS = [.62, .98, .5, .82], TRUNK = .155
// close, medium, far: which leaves stay, how much they grow, and whether the moss is drawn
const TIER = [{ every: 1, grow: 1, moss: true, sides: 4 }, { every: 2, grow: 1.32, moss: false, sides: 3 }, { every: 5, grow: 1.85, moss: false, sides: 0 }]

function plan(wood) {
  const rng = mulberry32(5101), leaves = [], stems = [], moss = []
  const put = (y, a, s, age, layer) => { const h = barkAt(wood, y, a); if (h && h.p.y > .01 && Math.hypot(h.p.x, h.p.z) < .5) leaves.push({ p: h.p, n: h.n, s, age, layer, spin: (rng() - .5) * 1.7, shade: rng() }) }
  for (let k = 0; k < 4; k++) {
    const a0 = .5 + (k - 1.5) * .5 + (rng() - .5) * .25, top = TOPS[k], ph = rng() * 6, at = y => a0 + 1.1 * y * (k % 2 ? -.5 : 1) + .16 * sin(y * 8 + ph)
    let line = []
    const cut = () => { if (line.length > 2) stems.push(line); line = [] }
    for (let y = .012; y <= top; y += .04) { const h = barkAt(wood, y, at(y)); if (!h) continue
      const q = h.p.addScaledVector(h.n, .003); if (line.length && line[line.length - 1].distanceTo(q) > .11) cut(); line.push(q) }
    cut()
    for (let y = .05; y < top * .9; y += .165) moss.push({ y, a: at(y) + (rng() - .5) * .9, w: lerp(.17, .085, y / top), wob: Array.from({ length: 16 }, rng) })
    for (let y = .02; y < top; y += .031) {
      const u = y / top, w = .125 * (1 - u) ** .7 + .014, n = max(1, round(3 * (1 - u * .72) - rng() * .5))
      for (let j = 0; j < n; j++) { const side = n === 1 ? (round(y / .031) % 2 ? .75 : -.75) : (j + .5) / n * 2 - 1 + (rng() - .5) * .5
        put(y + (rng() - .5) * .012, at(y) + side * w / TRUNK, lerp(.047, .024, u) * (.78 + rng() * .44), u, rng()) }
      if (rng() < .22) put(y, at(y) + (rng() < .5 ? -1 : 1) * (w + .035 + rng() * .05) / TRUNK, .021 + rng() * .01, 1, 0) // loose young leaves feather the edge
    }
  }
  for (let k = 0; k < 16; k++) put(.02 + rng() * .09, .5 + (rng() - .5) * 4.6, .042 + rng() * .014, .1, rng())
  for (let k = 0; k < 9; k++) { const a = .5 + (rng() - .5) * 4, r = .2 + rng() * .17
    leaves.push({ p: V(cos(a) * r, .024, sin(a) * r), n: V(cos(a) * .25, 1, sin(a) * .25).normalize(), s: .036 + rng() * .014, age: .35, layer: rng() * .4, spin: rng() * 6, shade: rng() }) }
  return { leaves, stems, moss }
}

// a soft patch draped over the bark: moss in the middle, the bark's own colour at the rim, so no edge shows
function mossPatch(g, wood, colourAt, { y, a, w, wob }) {
  const c = barkAt(wood, y, a); if (!c) return
  const base = g.count, lift = (h, k) => g.vertex(h.p.clone().addScaledVector(h.n, .003), h.n, colourAt(h.p).lerp(MOSS, k), 0)
  lift(c, .92)
  for (const [ring, k] of [[.6, .72], [1, 0]]) for (let i = 0; i < 8; i++) {
    const t = i / 4 * PI, q = ring * (.85 + .3 * wob[i + (k ? 0 : 8)]), h = barkAt(wood, max(.012, y + sin(t) * w * 1.45 * q), a + cos(t) * w * q / TRUNK)
    lift(h && h.p.distanceTo(c.p) < w * 2.2 ? h : c, k) }
  for (let i = 0; i < 8; i++) { const p = base + 1 + i, q = base + 1 + (i + 1) % 8; g.i.push(base, q, p, p, q, p + 8, q, q + 8, p + 8) }
}

function leaf(g, { p, n, s, age, layer, spin, shade }, grow) {
  s *= grow
  const X = V(0, 1, 0).cross(n); if (X.lengthSq() < .01) X.set(1, 0, 0); X.normalize()
  const Y = n.clone().cross(X), x = X.clone().multiplyScalar(cos(spin)).addScaledVector(Y, sin(spin)), y = Y.clone().multiplyScalar(cos(spin)).addScaledVector(X, -sin(spin))
  const at = (u, v, h) => p.clone().addScaledVector(x, u).addScaledVector(y, v).addScaledVector(n, h), base = .007 + .009 * layer, pen = 1 + .0052 / s, b = g.count
  for (const [u, v] of LOBED) g.vertex(at(u * s * pen, ((v + .1) * pen - .1) * s, max(.0045, base - .0055)), n, INK, 0)
  for (let i = 1; i < N - 1; i++) g.i.push(b, b + i, b + i + 1)
  const col = OLD[floor(shade * 2.99)].clone().lerp(YOUNG[floor(shade * 1.99)], step(age, .3, 1) * .8 + .14 * layer), tip = col.clone().lerp(YOUNG[1], .32), inner = col.clone().lerp(DEEP, .25 * (1 - age))
  const q = g.vertex(at(0, 0, base + s * .17), n, col.clone().lerp(YOUNG[1], .16))
  LOBED.forEach(([u, v], i) => g.vertex(at(u * s, v * s, base + (v < 0 ? -v * .11 * s : 0) - (i % 2 ? 0 : .04 * s)), n.clone().addScaledVector(x, u * .4).addScaledVector(y, v * .3).normalize(), i === 0 || i === 2 || i === N - 2 ? tip : inner))
  for (let i = 0; i < N; i++) g.i.push(q, q + 1 + i, q + 1 + (i + 1) % N)
}

/** [close, medium, far] from one seeded plan. touch: phones keep three leaves in four up close */
export function ivyTiers({ wood }, touch = false) {
  const { leaves, stems, moss } = plan(wood)
  const src = treeGeo('treeCamphor', 0, { grove: true }).body.attributes, bark = []
  for (let i = 0; i < src.position.count; i++) if (src.leafMask.getX(i) < .5) bark.push(i)
  const v = V(0, 0, 0), colourAt = p => { let b = bark[0], d = 9; for (const i of bark) { const e = v.fromBufferAttribute(src.position, i).distanceToSquared(p); if (e < d) { d = e; b = i } } return new THREE.Color().fromBufferAttribute(src.color, b) }
  return TIER.map(({ every, grow, moss: mossy, sides }, k) => {
    const g = new Sheet()
    if (sides) for (const line of stems) g.tube(k ? line.filter((_, i) => i % 2 === 0 || i === line.length - 1) : line, u => lerp(.0145, .005, u ** .7), STEM, () => 0, sides)
    if (mossy) for (const m of moss) mossPatch(g, wood, colourAt, m)
    leaves.forEach((l, i) => { if (i % every === 0 && !(touch && !k && i % 4 === 3)) leaf(g, l, grow) })
    return g.geometry()
  })
}

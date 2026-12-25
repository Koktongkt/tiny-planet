// buildFishGeometry(id, lod): soft, round toon fish. One non-indexed BufferGeometry per species + LOD, cached.
// Attributes: position, normal, color (back/fin colour), aBelly (vec3), aC2 (pattern colour), aFP (u nose→tail 0..1,
// v height -1..1, s side -1..1, mask 1 = patterned body), aPat (type, scale, seed, amount). geometry.userData.ink = per-vertex
// 1/0 (eyes and whiskers skip the ink hull). Nose +X, up +Y, body length 1.
// 'fine' is the one fish on her line and in the pictures (≤ 2500 triangles); 'hi' ≤ 300 and 'lo' are for the museum tank.
import * as THREE from 'three'
import { FISH_ART } from './art.js'
const LOD = {
  fine: { rings: 20, sides: 16, fin: 36, small: 16, eye: 2, spikes: 12, shells: [1, 0.86, 0.5] },
  hi: { rings: 7, sides: 8, fin: 14, small: 7, eye: 0, spikes: 4, shells: [1] },
  lo: { rings: 5, sides: 6, fin: 8, small: 5, eye: 0, spikes: 0, shells: [1] },
}
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const cache = new Map()
// Round every corner of a closed outline, then walk it in n even steps.
function soften(points, n) {
  let p = points
  for (let k = 0; k < 4; k++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [at(0.25), at(0.75)] })
  const far = [0]
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; far.push(far[i] + Math.hypot(b[0] - a[0], b[1] - a[1])) })
  return Array.from({ length: n }, (_, k) => { const d = k / n * far.at(-1); let i = 0; while (far[i + 1] < d) i++
    const a = p[i], b = p[(i + 1) % p.length], t = (d - far[i]) / (far[i + 1] - far[i] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] })
}
export function buildFishGeometry(id, lod = 'hi') {
  const key = id + ':' + lod; if (cache.has(key)) return cache.get(key)
  const A = FISH_ART[id] || FISH_ART.minnow, Q = LOD[lod] || LOD.hi, flat = !!A.flat, puffer = id === 'pufferfish'
  const seed = A.seed ?? [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 97 / 97, pattern = [A.pattern || 0, A.patScale || 1, seed, A.patAmt ?? 1]
  const colour = h => new THREE.Color(h), back = colour(A.back), belly = colour(A.belly), fin = colour(A.fin), pat = colour(A.pat), tailC = colour(A.tailC || A.fin)
  const P = [], N = [], C = [], B = [], C2 = [], FP = [], PT = [], INK = []
  const e1 = V(), e2 = V(), sum = V()
  function tri(a, b, c, col, ink = 1) { // wound to face its own normals, so front faces are enough
    e1.subVectors(b.p, a.p); e2.subVectors(c.p, a.p); sum.copy(a.n).add(b.n).add(c.n)
    if (e1.cross(e2).dot(sum) < 0) [b, c] = [c, b]
    for (const v of [a, b, c]) { P.push(...v.p); N.push(...v.n); C.push(col.r, col.g, col.b); B.push(belly.r, belly.g, belly.b); C2.push(pat.r, pat.g, pat.b); FP.push(...v.f); PT.push(...pattern); INK.push(ink) }
  }
  // ---- body: a plump egg that narrows to the tail ----
  const D = A.depth, X = u => 0.5 - u
  const prof = u => { const p = A.hump, root = A.tail * 1.25; return u < p ? Math.pow(Math.max(0, 1 - ((p - u) / p) ** 2.3), 0.52) : root + (1 - root) * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * (u - p) / (1 - p)), 0.78) }
  const half = (u, size) => prof(u) * size * 0.5, hh = u => half(u, D), hw = u => half(u, A.width) * (A.flatHead && u < 0.3 ? 1 + (0.3 - u) * 0.8 : 1)
  const rings = Array.from({ length: Q.rings }, (_, i) => { const t = (i + 1) / Q.rings, u = t * t * 0.45 + t * 0.55, h = hh(u), w = hw(u), step = 0.01, slope = (prof(Math.min(1, u + step)) - prof(u - step)) / (2 * step)
    return Array.from({ length: Q.sides }, (_, k) => { const a = k / Q.sides * Math.PI * 2 + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a)
      const n = V(slope / Math.max(prof(u), 1e-3), sa / Math.max(h, 1e-3), ca / Math.max(w, 1e-3)).normalize()
      return { p: V(X(u), sa * h, ca * w), n, f: [u, sa, ca, 1] } }) })
  const nose = { p: V(X(0), 0, 0), n: V(1, 0, 0), f: [0, 0, 0, 1] }, root = { p: V(X(1), 0, 0), n: V(-1, 0, 0), f: [1, 0, 0, 1] }, S = Q.sides
  for (let k = 0; k < S; k++) { const j = (k + 1) % S
    tri(nose, rings[0][j], rings[0][k], back)
    for (let r = 0; r < rings.length - 1; r++) { const a = rings[r][k], b = rings[r][j], c = rings[r + 1][k], d = rings[r + 1][j]; tri(a, b, d, back); tri(a, d, c, back) }
    tri(root, rings.at(-1)[k], rings.at(-1)[j], back) }
  // ---- fins: little cushions, round at the rim and full in the middle ----
  function cushion(outline, [cx, cy], n, thick, col, place = (a, b, o) => V(a, b, o)) {
    const rim = soften(outline, n), zero = place(0, 0, 0)
    const out = (a, b, o) => place(a, b, o).sub(zero).normalize()
    const vert = (a, b, o, s, side) => { const p = place(a, b, o); return { p, n: out((a - cx) * s * 3, (b - cy) * s * 3, side * (1.02 - s * 0.7) * 0.4), f: [Math.min(1.35, Math.max(0, 0.5 - p.x)), 0, 0, 0] } }
    for (const side of [1, -1]) {
      const mid = vert(cx, cy, side * thick, 0, side)
      const shells = Q.shells.map(s => rim.map(([a, b]) => vert(cx + (a - cx) * s, cy + (b - cy) * s, side * thick * Math.sqrt(Math.max(0, 1 - s * s)), s, side)))
      for (let i = 0; i < n; i++) { const j = (i + 1) % n
        for (let k = 0; k < shells.length - 1; k++) { tri(shells[k][i], shells[k][j], shells[k + 1][j], col); tri(shells[k][i], shells[k + 1][j], shells[k + 1][i], col) }
        tri(shells.at(-1)[i], shells.at(-1)[j], mid, col) }
    }
  }
  const lying = (a, b, o) => V(a, o, b), tx = X(1) + 0.045, tH = Math.max(hh(1), 0.03), TD = Math.min(flat ? 0.3 : D * 0.86, 0.46), TL = 0.2 + 0.24 * TD
  const tail = {
    fork: [[tx, tH], [tx - TL * 0.45, TD * 0.44], [tx - TL * 1.05, TD * 0.92], [tx - TL * 1.32, TD * 0.72], [tx - TL * 1.1, TD * 0.3], [tx - TL * 0.62, 0]],
    moon: [[tx, tH], [tx - TL * 0.42, TD * 0.5], [tx - TL * 0.98, TD * 1.0], [tx - TL * 1.28, TD * 0.92], [tx - TL * 1.02, TD * 0.46], [tx - TL * 0.56, 0]],
    round: [[tx, tH], [tx - TL * 0.45, TD * 0.6], [tx - TL * 1.02, TD * 0.6], [tx - TL * 1.16, 0]],
    fan: [[tx, tH], [tx - TL * 0.5, TD * 0.7], [tx - TL * 1.2, TD * 1.08], [tx - TL * 1.6, TD * 0.84], [tx - TL * 1.45, TD * 0.3], [tx - TL * 0.98, 0]],
  }[A.tailFin]
  const mirrored = [...tail, ...tail.slice(0, -1).reverse().map(([a, b]) => [a, -b])]
  cushion(mirrored, [tx - TL * 0.34, 0], Q.fin, 0.03, tailC, flat ? lying : undefined)
  if (!flat && A.dorsal !== 'none') {
    const long = A.dorsal === 'long', u0 = long ? 0.28 : 0.34, u1 = long ? 0.76 : 0.66, ht = { low: 0.1, tall: 0.17, spiny: 0.13, long: 0.12 }[A.dorsal] * (0.6 + D), top = u => hh(u) * 0.86, m = (u0 + u1) / 2
    if (A.dorsal === 'spiny' && lod === 'fine') for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.1, y = top(u), h = ht * [1.25, 1.35, 1.15, 0.9][i]; cushion([[X(u - 0.05), y], [X(u - 0.02), y + h], [X(u + 0.06), y + h * 1.12], [X(u + 0.08), y]], [X(u + 0.015), y + h * 0.4], 10, 0.02, fin) }
    else cushion([[X(u0), top(u0)], [X(u0 + 0.06), top(u0 + 0.06) + ht], [X(m + 0.06), top(m) + ht * 1.15], [X(u1 + 0.03), top(u1) + ht * 0.75], [X(u1), top(u1)]], [X(m), top(m) + ht * 0.35], Q.small, 0.026, fin)
    cushion([[X(0.62), -hh(0.62) * 0.8], [X(0.7), -hh(0.68) - ht * 0.6], [X(0.86), -hh(0.82) - ht * 0.6], [X(0.82), -hh(0.82) * 0.8]], [X(0.75), -hh(0.75) - ht * 0.05], Q.small - 1, 0.022, fin)
  }
  if (flat) for (const side of [1, -1]) { const edge = [0.14, 0.32, 0.5, 0.68, 0.84] // a frill along both edges
    cushion([...edge.map(u => [X(u), side * hw(u) * 0.86]), ...edge.toReversed().map(u => [X(u) - 0.02, side * (hw(u) + 0.075)])], [X(0.48), side * hw(0.48) * 0.95], Q.fin, 0.018, fin, lying) }
  if (lod !== 'lo' && !flat) for (const side of [1, -1]) { // side fins, laid back against the body
    const u = 0.36, l = 0.15 + 0.12 * D, y = -hh(u) * 0.16, z = side * hw(u) * 0.94
    const place = (a, b, o) => V(X(u) - a, y - a * 0.62 + b * 0.8, z + side * (a * 0.24 + 0.01) + o)
    cushion([[0, l * 0.24], [l * 0.6, l * 0.4], [l * 1.16, l * 0.1], [l * 0.8, -l * 0.42], [0, -l * 0.24]], [l * 0.55, 0], Q.small - 1, 0.018, fin, place)
  }
  // ---- eyes: big, dark and shiny; both on top for the flounder ----
  const er = Math.max(0.04, Math.min(0.056, D * 0.13)) * (flat ? 1.15 : puffer ? 1.05 : 1), eu = flat ? 0.17 : 0.17
  const dark = colour('#3b2a24'), shine = colour('#fffaf0')
  function ball(c, r, col, detail, squash = 1) {
    const o = new THREE.IcosahedronGeometry(1, detail), pa = o.attributes.position
    for (let i = 0; i < pa.count; i += 3) tri(...[0, 1, 2].map(j => { const n = V().fromBufferAttribute(pa, i + j).normalize(), p = n.clone().multiplyScalar(r); if (flat) p.y *= squash; else p.z *= squash; return { p: p.add(c), n, f: [eu, 0.3, 0, 0] } }), col, 0)
    o.dispose()
  }
  for (const side of [1, -1]) {
    const u = flat && side < 0 ? eu + 0.1 : eu, c = flat ? V(X(u), hh(u) * 0.8, side * hw(u) * 0.34) : V(X(u), hh(u) * 0.2, side * hw(u) * 0.92)
    ball(c, er, dark, Q.eye, 0.6)
    if (lod === 'fine') ball(c.clone().add(flat ? V(er * 0.3, er * 0.5, er * 0.3) : V(er * 0.32, er * 0.4, side * er * 0.44)), er * 0.32, shine, 1, 0.5)
  }
  // ---- extras ----
  if (A.whiskers) for (const side of [1, -1]) { // soft, drooping barbels
    const l = 0.13 * A.whiskers, steps = lod === 'fine' ? 5 : 1, a = V(X(0.05), -hh(0.05) * 0.45, side * hw(0.05) * 0.7), path = t => a.clone().add(V(l * (0.35 * t - 0.75 * t * t), -l * (0.25 * t + 0.6 * t * t), side * l * 0.7 * t)), r = t => 0.014 * (1 - t * 0.55), col = colour(A.whiskerC || '#6b4a3a')
    for (let i = 0; i < steps; i++) for (let k = 0; k < 3; k++) { const at = (t, q) => { const w = q / 3 * Math.PI * 2, n = V(Math.cos(w), Math.sin(w), 0); return { p: path(t).addScaledVector(n, r(t)), n, f: [0, 0, side, 0] } }
      const t0 = i / steps, t1 = (i + 1) / steps, p = at(t0, k), q = at(t0, k + 1), s = at(t1, k), v = at(t1, k + 1); tri(p, q, v, col, 0); tri(p, v, s, col, 0) } }
  if (A.spikes) for (let i = 0; i < Q.spikes * 2; i++) { // short, blunt puffer spines
    const u = 0.2 + (i % Q.spikes) / Q.spikes * 0.6, a = Math.PI / 2 + (i < Q.spikes ? 1 : -1) * (0.1 + 1.7 * (i * 7 % 5) / 4), sa = Math.sin(a), ca = Math.cos(a), n = V(0, sa / hh(u), ca / hw(u)).normalize(), c = V(X(u), sa * hh(u), ca * hw(u)).addScaledVector(n, -0.004), side = V(1, 0, 0), up = n.clone().cross(side)
    const base = [0, 1, 2].map(k => { const w = k / 3 * Math.PI * 2, o = side.clone().multiplyScalar(Math.cos(w)).addScaledVector(up, Math.sin(w)); return { p: c.clone().addScaledVector(o, 0.016), n: o, f: [u, sa, ca, 0] } }), tip = { p: c.clone().addScaledVector(n, 0.05), n, f: [u, sa, ca, 0] }
    for (let k = 0; k < 3; k++) tri(base[k], base[(k + 1) % 3], tip, colour(A.belly)) }
  const g = new THREE.BufferGeometry(), set = (name, a, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n))
  set('position', P, 3); set('normal', N, 3); set('color', C, 3); set('aBelly', B, 3); set('aC2', C2, 3); set('aFP', FP, 4); set('aPat', PT, 4)
  g.userData = { ink: INK, id, lod, tris: P.length / 9 }
  g.computeBoundingSphere(); cache.set(key, g); return g
}

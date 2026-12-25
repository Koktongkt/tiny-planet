// Her cottage's mats (KT's pick B, "little pictures", 25 December 2026): each one is a small picture. A flower under
// the round table, Mochi's sleepy face in the kitchen and at the front door, the cottage's clover at the desk, clouds by
// the bed and in the bath. Every mat is flat vertex-coloured toon, so it joins the room's static batch without a draw call.
// Room units, lying on y = 0. Nothing stands higher than 0.02, so feet and paws stay on top.
import * as THREE from 'three'
import { defineProp } from '../kit.js'

const TAU = Math.PI * 2, CREAM = '#fff4e2', INK = '#5a3626', FACE = '#fff1dc', MASK = '#a07c68', ROSE = '#f3a3a8'
const LO = [8, 6], V = (x, z) => new THREE.Vector2(x, z)
const round = (count, fn) => Array.from({ length: count }, (_, i) => fn(i / count * TAU, i))

// ---------- outlines, in (x, z) with +z toward the viewer ----------
/** an ellipse (n = 2) or a rounded rectangle (n > 2) */
export const oval = (rx, rz, n = 2, count = 64) => round(count, a => { const c = Math.cos(a), s = Math.sin(a); return V(Math.sign(c) * Math.abs(c) ** (2 / n) * rx, Math.sign(s) * Math.abs(s) ** (2 / n) * rz) })
/** the outside of several overlapping discs [x, z, radius] round the middle (clouds, clovers, ears) */
export const blobs = (discs, count = 96) => round(count, a => { const dx = Math.cos(a), dz = Math.sin(a); let r = 0
  for (const [x, z, q] of discs) { const m = x * dx + z * dz, h = q * q - (x * x + z * z - m * m); if (h > 0) r = Math.max(r, m + Math.sqrt(h)) }
  return V(dx * r, dz * r) })
/** n round petals (or scallops) that dip in by `dip` (0..1) between them */
export const petals = (rx, rz, n, dip, pow = 0.7) => round(n * 10, a => { const r = 1 - dip + dip * Math.abs(Math.cos(a * n / 2)) ** pow; return V(Math.cos(a) * rx * r, Math.sin(a) * rz * r) })
export const heart = (s) => round(28, t => V(s * Math.sin(t) ** 3, -s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16))

/** a flat piece cut to an outline with a softly rounded top edge, from height y to y + h; o.x / o.z move it. Built as a
 *  top face and a two-band rim that share their vertices, with no underside, so it stays small in memory. */
export function flat(k, pts, y, h, name, o = {}) {
  const N = pts.length, b = h * 0.42, pos = [], nor = [], idx = [], inner = [], q = Math.SQRT1_2
  const area = THREE.ShapeUtils.area(pts.map(p => V(p.x, -p.y))), at = i => pts[area < 0 ? i % N : (N - i) % N] // always the same way round
  for (let i = 0; i < N; i++) {
    const p = at(i), t = at(i + 1).clone().sub(at(i + N - 1)).normalize(), nx = t.y, nz = -t.x, tx = p.x - nx * b, tz = p.y - nz * b
    pos.push(p.x, 0, p.y, p.x, h - b, p.y, tx, h, tz); nor.push(nx, 0, nz, nx * q, q, nz * q, 0, 1, 0); inner.push(V(tx, -tz))
    const u = 3 * i, v = 3 * ((i + 1) % N)
    for (const r of [0, 1]) idx.push(u + r, u + r + 1, v + r, v + r, u + r + 1, v + r + 1)
  }
  for (const [A, B, C] of THREE.ShapeUtils.triangulateShape(inner, [])) idx.push(A * 3 + 2, B * 3 + 2, C * 3 + 2)
  const g = new THREE.BufferGeometry().setIndex(idx)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  k.add(g, [o.x || 0, y, o.z || 0], name, { out: !!o.out, hi: 0, shade: 0 })
  g.dispose()
}
const dot = (k, x, z, y, r, c) => k.ball([r, 0.003, r], [x, y, z], c, { out: false, hi: 0, lo: LO })
// a short drawn line on a mat, along (sin a, cos a)
const line = (k, x, z, y, r, len, a, c) => k.ball([r, r * 0.8, len / 2], [x, y, z], c, { rot: [0, a, 0], out: false, hi: 0, lo: LO })

// ---------- the pictures ----------
const PICTURES = {
  flower(k, w, d) {
    const rx = w / 2, rz = d / 2
    flat(k, petals(rx, rz, 10, 0.13), 0, 0.011, CREAM, { out: true })
    flat(k, petals(rx - 0.034, rz - 0.034, 10, 0.13), 0.004, 0.01, '#fbdcd0')
    flat(k, oval(rx * 0.52, rz * 0.52), 0.008, 0.009, '#f9cf6e')
    round(14, a => dot(k, Math.cos(a) * rx * 0.45, Math.sin(a) * rz * 0.45, 0.0165, 0.008, '#f0b04c'))
  },
  cat(k, w, d) {
    const s = d / 0.2, X = w * 0.42, wide = X / 0.185 // s: depth scale, wide: how far the features spread
    for (const q of [-1, 1]) {
      flat(k, blobs([[0, 0, 0.034 * s], [q * 0.012 * s, -0.03 * s, 0.016 * s]], 40), 0, 0.01, MASK, { x: q * X * 0.62, z: -0.066 * s, out: true })
      flat(k, blobs([[0, 0, 0.015 * s], [q * 0.006 * s, -0.018 * s, 0.009 * s]], 24), 0.006, 0.006, ROSE, { x: q * X * 0.62, z: -0.068 * s })
    }
    flat(k, oval(X, 0.085 * s, 2.5), 0, 0.012, FACE, { z: 0.012 * s, out: true })
    flat(k, oval(X * 0.42, 0.036 * s, 2, 40), 0.005, 0.009, '#dcb99c', { z: 0.05 * s })
    for (const q of [-1, 1]) {
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 3 * 1.25; line(k, q * X * 0.46 + Math.sin(a) * 0.02 * s, (0.006 + Math.cos(a) * 0.014) * s, 0.0125, 0.0034 * s, 0.015 * s, Math.PI / 2 + a, INK) } // closed, sleepy eyes
      dot(k, q * X * 0.7, 0.042 * s, 0.0115, 0.013 * s, ROSE)
      line(k, q * 0.008 * s, 0.057 * s, 0.0145, 0.003 * s, 0.018 * s, q * 0.95, INK)
    }
    k.ball([0.009 * s, 0.003, 0.006 * s], [0, 0.0145, 0.042 * s], '#d9655b', { out: false, hi: 0, lo: LO })
    for (const x of [-1, 0, 1]) line(k, x * 0.03 * wide, (x ? -0.046 : -0.042) * s, 0.0125, 0.004 * s, 0.026 * s, 0, MASK)
  },
  clover(k, w, d) {
    const r = Math.min(w, d) * 0.27, leaf = i => i * TAU / 4 + TAU / 8
    const discs = q => [0, 1, 2, 3].flatMap(i => { const x = Math.cos(leaf(i)), z = Math.sin(leaf(i)); return [-1, 1].map(t => [r * (1.02 * x - 0.36 * t * z), r * (1.02 * z + 0.36 * t * x), r * 0.55 * q]) })
    flat(k, blobs(discs(1.16)), 0, 0.011, '#8fc062', { out: true })
    flat(k, blobs(discs(0.88)), 0.004, 0.01, '#b4d983')
    for (let i = 0; i < 4; i++) line(k, Math.cos(leaf(i)) * r * 0.7, Math.sin(leaf(i)) * r * 0.7, 0.014, 0.004, r * 0.9, Math.PI / 2 - leaf(i), '#f2f6d8')
  },
  cloud(k, w, d) {
    const A = Math.max(w, d) / 2, B = Math.min(w, d) / 2
    const discs = q => [[-0.62, 0.1, 0.36], [-0.25, -0.32, 0.5], [0.28, -0.24, 0.56], [0.64, 0.12, 0.34], [0.2, 0.34, 0.46], [-0.28, 0.34, 0.44], [0, 0, 0.7]].map(([a, b, r]) => { const x = a * A, z = b * B * 0.9; return w > d ? [x, z, r * B * q] : [-z, x, r * B * q] })
    flat(k, blobs(discs(1.08)), 0, 0.011, '#9fd0ee', { out: true })
    flat(k, blobs(discs(0.88)), 0.004, 0.011, '#fffaf2')
  },
}
/** a picture mat w x d, built into any prop */
export const pictureMat = (k, { picture, w, d }) => PICTURES[picture](k, w, d)
defineProp('pictureMat', { name: 'Picture mat', size: [0.44, 0.02, 0.22], tags: ['living'], opts: { picture: 'cat', w: 0.44, d: 0.22, shadow: false } }, pictureMat)
defineProp('flowerRug', { name: 'Flower rug', size: [1.06, 0.02, 0.84], tags: ['living'], opts: { picture: 'flower', w: 1.06, d: 0.84, shadow: false } }, pictureMat)

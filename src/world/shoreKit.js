// The shore kit: the sea coast's rounded grass lip, with its own ink outline, and a thin ink waterline wherever the ground's
// material does not draw the bank itself (the coast, the rock under Keeper's Peak; the rest is bankEdge.js).
// Built from SHORE_RUNS; kept clear of bridge decks, piers, the lake dock and jump stones; no lip in the coves. chunkKit()
// merges it into sector chunks (one body, one outline each) so off-screen sectors are culled. Pure (node-testable).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, ZONES, zv, around, onBridgeDeck, JUMPS } from '../world.js'
import { PIERS, LAKE_DOCK_B } from './zoneLayout.js'
import { SHORE_RUNS, inCove, fromCove, visualGround, WATER_DROP } from './shore.js'
import { bankOffset, grassColour, turfBank, RIVER_ENDS } from './groundGeo.js'

const LIP = new THREE.Color('#9fd457'), INK = new THREE.Color('#5a3626')
const LIP_W = .06, LIP_R = .03 // how far inland the lip runs, and its radius
const TAPER = [.4, .9] // it rises out of the ground over this stretch from the end of the river's own bank,
const FROM_COVE = [.1, .42] // and over this one from a cove

// structures the kit keeps clear of: [a, b, radius] segments (a point is a zero-length segment)
export const KEEP_CLEAR = (() => {
  const lake = zv(ZONES.lake), dock = around(lake, ZONES.lake.r * 1.06, LAKE_DOCK_B), dockTip = around(lake, ZONES.lake.r * 1.06 - 1.3 / R, LAKE_DOCK_B)
  return [...PIERS.map(p => [p.root, p.tip, 0.2]), [dock, dockTip, 0.2], ...JUMPS.map(j => [j.c, j.c, 0.3])]
})()
const _s = new THREE.Vector3()
const clear = (n) => !onBridgeDeck(n, 0.12) && KEEP_CLEAR.every(([a, b, r]) => { for (let t = 0; t <= 1; t += 0.1) if (_s.copy(a).lerp(b, t).normalize().angleTo(n) * R < r) return false; return true })

const fromRiver = (n) => Math.min(...RIVER_ENDS.map(e => e.angleTo(n))) * R
const step = (p, w) => p.n.clone().addScaledVector(p.out, w / R).normalize()
// per-vertex colour from f(direction, colour)
const tint = (g, f) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), n = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { f(n.fromBufferAttribute(p, i).normalize(), c); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }

// contiguous stretches of a run where `ok(point)` holds (the lake's contour up a channel is not shoreline)
function stretches(run, ok) { const out = []; let cur = []; for (const p of run.pts) { if (!p.channel && ok(p)) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = [] } } if (cur.length > 1) out.push(cur); return out }

// a half-tube (upper semicircle, `seg` segments) along points `c[i]` with radius r, up = the sphere normal
function halfTube(centres, r, seg = 4) {
  const pos = [], idx = [], ring = seg + 1
  for (let i = 0; i < centres.length; i++) {
    const c = centres[i], up = c.clone().normalize(), a = centres[Math.max(0, i - 1)], b = centres[Math.min(centres.length - 1, i + 1)]
    const tan = b.clone().sub(a).addScaledVector(up, -b.clone().sub(a).dot(up)).normalize(), side = new THREE.Vector3().crossVectors(tan, up).normalize()
    for (let k = 0; k <= seg; k++) { const t = Math.PI * k / seg, q = c.clone().addScaledVector(side, Math.cos(t) * r).addScaledVector(up, Math.sin(t) * r); pos.push(q.x, q.y, q.z) }
    if (i > 0) for (let k = 0; k < seg; k++) { const p0 = (i - 1) * ring + k, p1 = i * ring + k; idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
// a ribbon between two point lists (same length)
function band(A, B, faceUp = false) {
  const pos = [], idx = []
  const along = new THREE.Vector3(), across = new THREE.Vector3()
  for (let i = 0; i < A.length; i++) {
    pos.push(...A[i].toArray(), ...B[i].toArray())
    if (!i) continue
    const k = (i - 1) * 2
    // Both banks are traced downstream, so one waterline needs reversed triangles.
    if (faceUp &&
        along.subVectors(A[i], A[i-1]).cross(across.subVectors(B[i-1], A[i-1])).dot(A[i]) < 0) {
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    } else idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}

export function buildShoreKit() {
  const lips = [], inks = []
  for (const run of SHORE_RUNS) {
        // not in coves, not on structures, not along the harbour quays
    if (run.kind === 'sea') for (const s of stretches(run, p => !inCove(p.n, LIP_W + .031) && !p.harbour && clear(step(p, LIP_W)) && fromRiver(p.n) > TAPER[0]))
      lips.push(tint(halfTube(s.map(p => { // sunk: reads as the ground's rounded edge
        const n = step(p, LIP_W), up = Math.max(0, Math.min(1, (fromRiver(p.n) - TAPER[0]) / (TAPER[1] - TAPER[0]), (fromCove(p.n) - FROM_COVE[0]) / (FROM_COVE[1] - FROM_COVE[0])))
        return n.multiplyScalar(R + visualGround(n) + bankOffset(LIP_W, false) - .018 - (LIP_R + .01) * (1 - up))
      }), LIP_R), (n, c) => grassColour(n, c).lerp(LIP, 0.3)))
    const line = (p, w) => step(p, w).multiplyScalar(R + p.level - WATER_DROP + 0.004)
    for (const s of stretches(run, p => clear(p.n) && !turfBank(p.n))) inks.push(band(s.map(p => line(p, 0.012)), s.map(p => line(p, -0.006)), run.kind === 'river'))
  }
  return { lip: mergeGeometries(lips), ink: tint(mergeGeometries(inks), (n, c) => c.copy(INK)) }
}

// split the parts into sector chunks: body = lip and line, hull = the lip alone (its ink outline), or null; n = the
// chunk's middle (unit direction), for distance culling
export function chunkKit({ lip, ink }, cell = 4.5) {
  const sectors = new Map()
  for (const part of [lip, ink]) {
    const p = part.attributes.position, idx = part.index.array
    for (let t = 0; t < idx.length; t += 3) {
      const i = idx[t], key = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.floor(x / cell)).join()
      if (!sectors.has(key)) sectors.set(key, new Map())
      const parts = sectors.get(key); if (!parts.has(part)) parts.set(part, [])
      parts.get(part).push(idx[t], idx[t + 1], idx[t + 2])
    }
  }
  const cut = (part, list, names) => {
    const g = new THREE.BufferGeometry(), at = new Map(), I = list.map(i => { if (!at.has(i)) at.set(i, at.size); return at.get(i) })
    for (const name of names) {
      const from = part.attributes[name].array, to = new Float32Array(at.size * 3); for (const [i, j] of at) to.set(from.subarray(i * 3, i * 3 + 3), j * 3)
      g.setAttribute(name, new THREE.BufferAttribute(to, 3))
    }
    g.setIndex(I); return g
  }
  return [...sectors.values()].map(parts => {
    const body = mergeGeometries([...parts].map(([part, list]) => cut(part, list, ['position', 'normal', 'color']))); body.computeBoundingSphere()
    return { body, hull: parts.has(lip) ? cut(lip, parts.get(lip), ['position', 'normal']) : null, n: body.boundingSphere.center.clone().normalize() }
  })
}

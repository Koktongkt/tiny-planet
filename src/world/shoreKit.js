// The shore kit: a thin ink waterline where the ground's own material does not draw one (the sandy coves and inlet, and the
// rock under Keeper's Peak). Every other bank draws its turf edge, bare earth and waterline itself (bankEdge.js).
// Built from SHORE_RUNS; kept clear of bridge decks, piers, the lake dock and jump stones. chunkKit() merges it into
// sector chunks so off-screen sectors are culled. Pure (node-testable).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, ZONES, zv, around, onBridgeDeck, JUMPS } from '../world.js'
import { PIERS, LAKE_DOCK_B } from './zoneLayout.js'
import { SHORE_RUNS, WATER_DROP } from './shore.js'
import { turfBank } from './groundGeo.js'

const INK = new THREE.Color('#5a3626')

// structures the kit keeps clear of: [a, b, radius] segments (a point is a zero-length segment)
export const KEEP_CLEAR = (() => {
  const lake = zv(ZONES.lake), dock = around(lake, ZONES.lake.r * 1.06, LAKE_DOCK_B), dockTip = around(lake, ZONES.lake.r * 1.06 - 1.3 / R, LAKE_DOCK_B)
  return [...PIERS.map(p => [p.root, p.tip, 0.2]), [dock, dockTip, 0.2], ...JUMPS.map(j => [j.c, j.c, 0.3])]
})()
const _s = new THREE.Vector3()
const clear = (n) => !onBridgeDeck(n, 0.12) && KEEP_CLEAR.every(([a, b, r]) => { for (let t = 0; t <= 1; t += 0.1) if (_s.copy(a).lerp(b, t).normalize().angleTo(n) * R < r) return false; return true })

const step = (p, w) => p.n.clone().addScaledVector(p.out, w / R).normalize()
const paint = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }

// contiguous stretches of a run where `ok(point)` holds (the lake's contour up a channel is not shoreline)
function stretches(run, ok) { const out = []; let cur = []; for (const p of run.pts) { if (!p.channel && ok(p)) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = [] } } if (cur.length > 1) out.push(cur); return out }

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
  const inks = []
  for (const run of SHORE_RUNS) {
    const line = (p, w) => step(p, w).multiplyScalar(R + p.level - WATER_DROP + 0.004)
    for (const s of stretches(run, p => clear(p.n) && !turfBank(p.n))) inks.push(band(s.map(p => line(p, 0.012)), s.map(p => line(p, -0.006)), run.kind === 'river'))
  }
  return paint(mergeGeometries(inks), INK)
}

// split the line into sector chunks; n = the chunk's middle (unit direction), for distance culling
export function chunkKit(ink, cell = 4.5) {
  const p = ink.attributes.position, idx = ink.index.array, buckets = new Map()
  for (let t = 0; t < idx.length; t += 3) {
    const i = idx[t], key = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.floor(x / cell)).join()
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(idx[t], idx[t + 1], idx[t + 2])
  }
  return [...buckets.values()].map(list => {
    const body = new THREE.BufferGeometry(), at = new Map(), I = list.map(i => { if (!at.has(i)) at.set(i, at.size); return at.get(i) })
    for (const [name, a] of Object.entries(ink.attributes)) {
      const out = new Float32Array(at.size * 3); for (const [i, j] of at) out.set(a.array.subarray(i * 3, i * 3 + 3), j * 3)
      body.setAttribute(name, new THREE.BufferAttribute(out, 3))
    }
    body.setIndex(I); body.computeBoundingSphere()
    return { body, n: body.boundingSphere.center.clone().normalize() }
  })
}

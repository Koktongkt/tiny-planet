import {wearDistance} from './coastWalk.js'
// The planet's ground mesh (look A, "clay diorama"): one welded icosphere so light rolls smoothly over the hills, painted
// in her yard's warm greens; rock (the cliff faces) keeps flat facets. Pure: App.jsx passes the colour rules it owns.
// Spec: docs/superpowers/specs/2026-11-25-ground-water-look-design.md
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, ZONES, zv, pathDir, distToCurve } from '../world.js'
import { OLD_WORLD } from './flag.js'
import { visualGround, shoreDist, inCove, WATER_DROP } from './shore.js'
import { keeperRockiness } from './keeperLayout.js'

const ss = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
const SUN = new THREE.Color('#b8dc62'), GRASS = new THREE.Color('#82c34a'), SHADE = new THREE.Color('#5aa26a')
// slow painted patches (two octaves of sin noise on the unit sphere)
const patch = (v) => Math.sin(v.x * 7.1 + Math.sin(v.z * 5.3) * 1.4) * Math.cos(v.z * 6.7 - v.x * 2.1) * 0.6 + Math.sin(v.y * 13 + v.x * 9) * Math.sin(v.z * 11) * 0.4

// warm grass: sunny yellow-green on tops, cool blue-green in hollows, soft patches between
export function grassColour(v, out, h = visualGround(v)) {
  const p = patch(v)
  return out.copy(SHADE).lerp(GRASS, ss(-0.12, 0.25, h + 0.14 * p)).lerp(SUN, ss(0.3, 1.1, h + 0.18 * p))
}

const TRAIL = new THREE.Color('#dfc58f')
const SOIL = new THREE.Color('#d08f55'), SOIL_LO = new THREE.Color('#a8673a'), SAND = new THREE.Color('#e9d9b0')
// under Keeper's Peak the river cuts through rock, so its bank wall is wet stone rather than orange soil
const STONE = new THREE.Color('#77736a'), STONE_LO = new THREE.Color('#4e4b46'), _stone = new THREE.Color()
// the drawn bank, as an offset from the drawn ground at signed shore distance w (world units, + on land): a rounded lip
// (~0.03) just inland, then a steep rounded wall down past the drawn water; coves slope gently instead. Fades out by
// w = -0.6 (under water) so the band's edge never shows.
export function bankOffset(w, cove) {
  if (w > 0.6 || w < -0.6) return 0
  const fade = ss(-0.6, -0.45, w)
  if (cove) return -(WATER_DROP + 0.03) * ss(0.2, -0.2, w) * fade
  return 0.03 * Math.exp(-(((w - 0.06) / 0.03) ** 2)) - (WATER_DROP + 0.09) * ss(0.035, -0.02, w) * fade
}
export const bankIsSoil = (w, cove) => !cove && w < 0.035 && w > -0.05

// two-pass refinement near water: an edge splits when its midpoint is within 0.6 of a shoreline and it is longer than
// 0.05 world units. The decision is per edge (shared by both its triangles), so the result has no T-junctions.
// sd: signed shore distance per vertex, carried through the passes (computed once per vertex)
// Closely sample the stepped fields as well, so a coarse grass triangle cannot cut across a flooded tread.
const meadowCentre = zv(ZONES.meadow)
const terraceCentre = zv(ZONES.terraces)
const terraceLimit = Math.cos(ZONES.terraces.r + .025)
// Equivalent chord threshold for unit vectors, avoiding an acos for every candidate edge.
const minEdgeSquared = 4 * Math.sin(.05 / (2 * R)) ** 2
function refine([g, sd]) {
  const p = g.attributes.position, idx = g.index.array, P = Array.from(p.array), mids = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), SD = Array.from(sd)
  // An endpoint is shared by several edges. Sample the road once per vertex.
  const trailAt = new Uint8Array(p.count)
  const mid = (i, j) => {
    const key = i < j ? i * 4194304 + j : j * 4194304 + i; if (mids.has(key)) return mids.get(key)
    let m = -1
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, j)
    const onFarm = !OLD_WORLD && a.dot(terraceCentre) > terraceLimit
    if (!trailAt[i]) {
      const meadowPath = !OLD_WORLD && a.dot(meadowCentre) > .71 && distToCurve(a, pathDir, 420) * R < .40
      trailAt[i] = meadowPath || wearDistance(a) < .56 ? 2 : 1
    }
    const trail = trailAt[i] === 2
    if ((trail || onFarm || Math.min(Math.abs(SD[i]), Math.abs(SD[j])) < 0.9) && a.distanceToSquared(b) > minEdgeSquared) { const c = a.add(b).normalize(), d = shoreDist(c); if (trail || onFarm || Math.abs(d) < 0.6) { m = P.length / 3; P.push(c.x, c.y, c.z); SD.push(d) } }
    mids.set(key, m); return m
  }
  const out = []
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]], m = [mid(v[0], v[1]), mid(v[1], v[2]), mid(v[2], v[0])], k = (m[0] >= 0) + (m[1] >= 0) + (m[2] >= 0)
    if (k === 0) { out.push(...v); continue }
    if (k === 3) { out.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]); continue }
    // rotate so the split edges come first
    let r = 0; while (!(m[r] >= 0 && (k === 1 || m[(r + 1) % 3] >= 0))) r++
    const A = v[r], B = v[(r + 1) % 3], Cc = v[(r + 2) % 3], m0 = m[r], m1 = m[(r + 1) % 3]
    if (k === 1) out.push(A, m0, Cc, m0, B, Cc)
    else out.push(A, m0, Cc, m0, B, m1, m0, m1, Cc)
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(out); return [o, SD]
}

// paint(v, colour, drawnHeight): the per-point colour rules (v is the unit direction). isRock(v, faceNormal): rock triangles stay
// faceted. rockPaint(v, faceNormal, colour), optional: recolours rock vertices with the face normal.
let seedGround
export function buildGround({ fine = false, paint, isRock, rockPaint } = {}) {
  if (!seedGround) {
    let g = new THREE.IcosahedronGeometry(1, 64); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-6)
    const sd = new Float32Array(g.attributes.position.count); { const v = new THREE.Vector3(); for (let i = 0; i < sd.length; i++) sd[i] = shoreDist(v.fromBufferAttribute(g.attributes.position, i)) }
    seedGround = [g, sd]
  }
  // Refinement reads the unit mesh. Painting displaces only a private copy.
  const [g, sd] = fine ? refine(refine(seedGround)) : [seedGround[0].clone(), seedGround[1]]
  const p = g.attributes.position, n = new THREE.Vector3(), col = new Float32Array(p.count * 3), c = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize(); const vg = visualGround(n); paint(n, c, vg)
    const w = sd[i], cove = w < 0.7 && inCove(n), off = bankOffset(w, cove)
    // Blend the exposed inlet bank over multiple vertices to avoid a sawtooth soil line.
    if (!cove && n.y > -.68 && n.y < -.45 && n.x > .68 && Math.abs(n.z) < .26 && Math.abs(w) < .17) {
      c.lerp(SAND, .64 * ss(.125, -.012, w)).lerp(SOIL, .42 * ss(.065, -.02, w))
    } else if (bankIsSoil(w, cove)) { const t = ss(-0.03, 0.03, w), k = keeperRockiness(n); c.copy(SOIL_LO).lerp(SOIL, t); if (k > 0) c.lerp(_stone.copy(STONE_LO).lerp(STONE, t), k) }
    else if (!cove && w > 0.03 && w < 0.1) c.lerp(SUN, 0.25 * (1 - Math.abs(w - 0.06) / 0.04)) // the lip catches the light
    else if (cove && w < 0.25 && w > -0.3) c.lerp(SAND, ss(0.25, 0.05, w) * 0.9)
    if(n.y<-.69 && n.x>.47 && Math.abs(w)<.29){
      const lon=Math.atan2(n.x,n.z)
      const beach=Math.max(ss(.113,.043,Math.abs(lon-1.027)),ss(.078,.028,Math.abs(lon-2.156)))
      c.lerp(SAND,beach*ss(.28,.035,w)*.87)
    }
    if (w > .04) {
      const d = wearDistance(n)
      if (d < .26) {
        const grain = Math.sin(n.x*185+n.z*88)*Math.sin(n.y*196-n.z*94)
        c.lerp(TRAIL, (.75+.065*grain)*ss(.229+.017*grain,.06,d)*ss(.04,.19,w))
      }
    }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    n.multiplyScalar(R + vg + off); p.setXYZ(i, n.x, n.y, n.z)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals()
  return facetRock(g, isRock, rockPaint)
}

// rock triangles get their own vertices with the face normal (flat facets), everything else stays shared and smooth
function facetRock(g, isRock, rockPaint) {
  const p = g.attributes.position, nr = g.attributes.normal, cl = g.attributes.color, idx = g.index.array
  const a = new THREE.Vector3(), b = new THREE.Vector3(), cc = new THREE.Vector3(), f = new THREE.Vector3(), mid = new THREE.Vector3(), col = new THREE.Color()
  const P = Array.from(p.array), N = Array.from(nr.array), C = Array.from(cl.array), out = new Uint32Array(idx.length)
  let next = p.count
  for (let t = 0; t < idx.length; t += 3) {
    a.fromBufferAttribute(p, idx[t]); b.fromBufferAttribute(p, idx[t + 1]); cc.fromBufferAttribute(p, idx[t + 2])
    mid.copy(a).add(b).add(cc).normalize(); f.copy(b).sub(a).cross(cc.sub(a)).normalize()
    if (!isRock(mid, f)) { out[t] = idx[t]; out[t + 1] = idx[t + 1]; out[t + 2] = idx[t + 2]; continue }
    for (let k = 0; k < 3; k++) {
      const i = idx[t + k]; P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(f.x, f.y, f.z)
      col.fromBufferAttribute(cl, i); if (rockPaint) rockPaint(a.fromBufferAttribute(p, i).normalize(), f, col); C.push(col.r, col.g, col.b)
      out[t + k] = next++
    }
  }
  const o = new THREE.BufferGeometry()
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3))
  o.setIndex(new THREE.BufferAttribute(out, 1)); return o
}

// Partition the already-painted mesh into spatial sectors so Three.js can frustum-cull
// terrain outside the camera. Copy the original vertex attributes, not recomputed normals:
// shared edges retain identical positions, lighting and procedural paint coordinates.
export function chunkGround(g, subdivide = false) {
  const p = g.attributes.position, idx = g.index.array, buckets = new Map()
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2]
    const x = p.getX(a) + p.getX(b) + p.getX(c), y = p.getY(a) + p.getY(b) + p.getY(c), z = p.getZ(a) + p.getZ(b) + p.getZ(c)
    const v = [x, y, z], axis = v.map(Math.abs).indexOf(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)))
    const u = v[(axis + 1) % 3], w = v[(axis + 2) % 3]
    let key = axis * 8 + (v[axis] < 0 ? 4 : 0) + (u < 0 ? 2 : 0) + (w < 0 ? 1 : 0)
    // Subdivide the high-detail terrain only on desktop for tighter frustum bounds.
    if (subdivide) key = 4 * key + (Math.abs(u) * 2 > Math.abs(v[axis]) ? 2 : 0) + (Math.abs(w) * 2 > Math.abs(v[axis]) ? 1 : 0)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(a, b, c)
  }
  return [...buckets.values()].map(indices => {
    const out = new THREE.BufferGeometry(), remap = new Map(), original = [], local = []
    for (const i of indices) {
      if (!remap.has(i)) { remap.set(i, original.length); original.push(i) }
      local.push(remap.get(i))
    }
    for (const [name, attr] of Object.entries(g.attributes)) {
      const values = new attr.array.constructor(original.length * attr.itemSize)
      original.forEach((i, j) => values.set(attr.array.subarray(i * attr.itemSize, (i + 1) * attr.itemSize), j * attr.itemSize))
      out.setAttribute(name, new THREE.BufferAttribute(values, attr.itemSize, attr.normalized))
    }
    out.setIndex(local); out.computeBoundingSphere()
    return out
  })
}

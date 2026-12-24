// The grove camphor's own surface, sampled: its bark triangles, its crown undersides, and where the bark lies at a
// given height and bearing. The ivy grows on it and the monkeys climb it (world/monkeyMoves.js). Tree space, world units.
import * as THREE from 'three'
import { treeGeo } from './kit.js'
import { memory } from '../../memory/index.js'

const { cos, sin, min, max, floor } = Math
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** { wood: [{ a, b, c, n }], under: [{ p, area }] } from the close tree */
export function camphorSurface() {
  const g = treeGeo('treeCamphor', 0, { grove: true }).body, p = g.attributes.position, lm = g.attributes.leafMask, idx = g.index.array, wood = [], under = []
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => V().fromBufferAttribute(p, idx[i + k])), n = b.clone().sub(a).cross(c.clone().sub(a)), area = n.length() / 2
    if (area < 1e-7) continue
    n.normalize()
    if (lm.getX(idx[i]) < .5) wood.push({ a, b, c, n })
    else if (n.y < -.3) under.push({ p: a.clone().add(b).add(c).divideScalar(3), area })
  }
  return { wood, under }
}

const ray = new THREE.Ray(), hit = V()
/** the bark at a height and bearing (atan2(z, x)), seen from outside: { p, n } or null */
export function barkAt(wood, y, ang) {
  const d = V(cos(ang), 0, sin(ang)); ray.origin.set(0, y, 0).addScaledVector(d, .8); ray.direction.copy(d).negate()
  let best = null, dist = 9
  for (const t of wood) {
    if (min(t.a.y, t.b.y, t.c.y) > y || max(t.a.y, t.b.y, t.c.y) < y || !ray.intersectTriangle(t.a, t.b, t.c, true, hit)) continue
    const e = hit.distanceTo(ray.origin); if (e < dist) { dist = e; best = { p: hit.clone(), n: t.n } }
  }
  return best
}

// The trunk as a table of radii, for movement: smooth, and cheap enough to read every frame.
const TURN = 32, RISE = 22, Y0 = .04, Y1 = .86
export function trunkTable() {
  return memory.resources.acquire(memory.world, 'tree:trunk-table', () => {
    const { wood } = camphorSurface(), r = new Float32Array(TURN * RISE)
    for (let j = 0; j < RISE; j++) for (let i = 0; i < TURN; i++) {
      const h = barkAt(wood, Y0 + (Y1 - Y0) * j / (RISE - 1), i / TURN * 2 * Math.PI)
      r[j * TURN + i] = h ? Math.hypot(h.p.x, h.p.z) : .13
    }
    return r
  }, () => {}) // a plain array: nothing on the GPU to release
}
const RIM=.34,SIDES=24,down=V(0,-1,0)
/** a place to sit on top of the leaves at a bearing (atan2(z, x)): { y, r } in tree space */
export function crownTop(ang) {
  const tops = memory.resources.acquire(memory.world, 'tree:crown-top', () => {
    const g = treeGeo('treeCamphor', 0, { grove: true }).body, p = g.attributes.position, lm = g.attributes.leafMask, idx = g.index.array, y = new Float32Array(SIDES).fill(-1), a = V(), b = V(), c = V()
    for (let i = 0; i < idx.length; i += 3) {
      if (lm.getX(idx[i]) < .5) continue
      a.fromBufferAttribute(p, idx[i]); b.fromBufferAttribute(p, idx[i + 1]); c.fromBufferAttribute(p, idx[i + 2])
      for (let k = 0; k < SIDES; k++) { ray.origin.set(RIM * cos(k / SIDES * 2 * Math.PI), 9, RIM * sin(k / SIDES * 2 * Math.PI)); ray.direction.copy(down)
        if (ray.intersectTriangle(a, b, c, false, hit)) y[k] = max(y[k], hit.y) }
    }
    return y
  }, () => {}) // a plain array: nothing on the GPU to release
  const y = tops[((Math.round(ang / (2 * Math.PI) * SIDES) % SIDES) + SIDES) % SIDES]
  return { y: y > 0 ? y : 1.5, r: RIM }
}
/** distance from the tree's axis to its bark, height and bearing in tree space */
export function trunkRadius(table, y, ang) {
  const v = max(0, min(RISE - 1.001, (y - Y0) / (Y1 - Y0) * (RISE - 1))), u = ((ang / (2 * Math.PI)) % 1 + 1) % 1 * TURN
  const j = floor(v), i = floor(u) % TURN, k = (i + 1) % TURN, fv = v - j, fu = u - floor(u), at = (a, b) => table[a * TURN + b]
  return (at(j, i) * (1 - fu) + at(j, k) * fu) * (1 - fv) + (at(j + 1, i) * (1 - fu) + at(j + 1, k) * fu) * fv
}

/** A painted sheet of triangles with everything the climber material reads: colour, leafMask (season tint), hang (sway
 *  below an anchor) and rim (world distance to a leaf's own edge, for its ink line; 1 = no line). */
export class Sheet {
  constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.h = []; this.r = []; this.i = [] }
  get count() { return this.p.length / 3 }
  vertex(p, n, c, leaf = 1, hang = 0, rim = 1) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.l.push(leaf); this.h.push(hang); this.r.push(rim); return this.count - 1 }
  tube(pts, radius, c, hang = () => 0, sides = 3) {
    const curve = new THREE.CatmullRomCurve3(pts), n = pts.length - 1, fr = curve.computeFrenetFrames(n, false), first = this.count, d = V(), q = V()
    pts.forEach((p, i) => { for (let j = 0; j < sides; j++) { const a = j / sides * 2 * Math.PI
      d.copy(fr.normals[i]).multiplyScalar(cos(a)).addScaledVector(fr.binormals[i], sin(a)); this.vertex(q.copy(p).addScaledVector(d, radius(i / n)), d, c, 0, hang(p)) } })
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = first + i * sides + j, b = first + i * sides + (j + 1) % sides; this.i.push(a, b, a + sides, b, b + sides, a + sides) }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))
    set('position', this.p, 3); set('normal', this.n, 3); set('color', this.c, 3); set('leafMask', this.l, 1); set('hang', this.h, 1); set('rim', this.r, 1)
    g.setIndex(this.i); g.computeBoundingSphere(); return g
  }
}

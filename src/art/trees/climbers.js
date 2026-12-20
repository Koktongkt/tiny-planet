// The camphor forest's climbing plants and crown-only canopy puffs, as instanced geometry in camphor tree space
// (drawn by world/ForestDensity.jsx with each tree's own transform). Ivy and vines are sampled from the grove camphor's
// own mesh, so they sit on its real bark and crown undersides. Three tiers from one seeded list: close (every leaf,
// with ink), medium (every second leaf, larger) and far (every fourth). Leaves are a 12-triangle lens.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RAMP, mkOutline } from '../../props/kit.js'
import { treeGeo, worldTreeMaterials } from './kit.js'
import { memory } from '../../memory/index.js'
import { wind } from '../../world/wind.js'
import { injectCamFade } from '../../world/cameraFade.js'
import { mulberry32 } from '../../world/scatter.js'

// keep only the triangles whose three corners are crown (leafMask 1)
export function crownOnly(geo) {
  const lm = geo.attributes.leafMask, idx = geo.index.array, keep = []
  for (let i = 0; i < idx.length; i += 3) if (lm.getX(idx[i]) > .5 && lm.getX(idx[i + 1]) > .5 && lm.getX(idx[i + 2]) > .5) keep.push(idx[i], idx[i + 1], idx[i + 2])
  // The world owns the crown and the source tree for the same lifetime.
  // Only the triangle selection changes. Bounds still use the entire tree.
  const g = new THREE.BufferGeometry()
  for (const [name, attr] of Object.entries(geo.attributes)) g.setAttribute(name, attr)
  g.setIndex(keep); g.computeBoundingSphere(); return g
}

// the camphor's triangles in tree space, as { c: centroid, n: normal, a: area, leaf }
function tris(tier) {
  const g = treeGeo('treeCamphor', tier, { grove: true }).body, p = g.attributes.position, lm = g.attributes.leafMask, idx = g.index.array, out = []
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3()
  for (let i = 0; i < idx.length; i += 3) {
    A.fromBufferAttribute(p, idx[i]); B.fromBufferAttribute(p, idx[i + 1]); C.fromBufferAttribute(p, idx[i + 2])
    const n = e1.subVectors(B, A).cross(e2.subVectors(C, A)), a = n.length() / 2; if (a < 1e-6) continue
    out.push({ c: A.clone().add(B).add(C).divideScalar(3), n: n.clone().normalize(), a, leaf: lm.getX(idx[i]) > .5 })
  }
  return out
}
const pickByArea = (list, rng) => { let t = rng() * list.reduce((s, x) => s + x.a, 0); for (const x of list) { t -= x.a; if (t <= 0) return x } return list[list.length - 1] }

// A soft lens-shaped leaf: a six-point ring, pointed at the tip, and a raised centre on each face (8 vertices,
// 12 triangles, smooth normals). Faces +z, tip toward +y.
export const LEAF = (() => {
  const ring = [[0, 1.25], [.8, .5], [.8, -.45], [0, -1], [-.8, -.45], [-.8, .5]], pos = [0, 0, 1, 0, 0, -1], idx = []
  for (const [x, y] of ring) pos.push(x, y, 0)
  for (let i = 0; i < 6; i++) { const a = 2 + i, b = 2 + (i + 1) % 6; idx.push(0, b, a, 1, a, b) } // the ring runs clockwise seen from +z
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
})()
const GREENS = ['#4f8f3f', '#5f9f45', '#3f7a3a', '#6fae4c'].map(c => new THREE.Color(c))
// one piece with flat colour; leafMask 1 on leaves (season tint), hang = how far below its anchor (vine sway)
function part(geo, color, leaf, hang, m) {
  const g = geo.clone(); g.applyMatrix4(m); if (g.attributes.uv) g.deleteAttribute('uv'); const n = g.attributes.position.count
  const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) color.toArray(col, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('leafMask', new THREE.BufferAttribute(new Float32Array(n).fill(leaf), 1))
  g.setAttribute('hang', hang instanceof Float32Array ? new THREE.BufferAttribute(hang, 1) : new THREE.BufferAttribute(new Float32Array(n).fill(hang), 1))
  return g
}
const Z = new THREE.Vector3(0, 0, 1), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Vector3()
// tiers from one seeded list: [close, medium, far], as { keep(i), grow }
const TIERS = [{ keep: () => true, grow: 1 }, { keep: i => i % 2 === 0, grow: 1.3 }, { keep: i => i % 4 === 0, grow: 1.7 }]
const merged = (parts) => { const g = mergeGeometries(parts); g.computeBoundingSphere(); return g }

// Ivy: leaves on the bark, climbing in a loose spiral band from the root collar to the first fork.
function ivyLeaves(tier, count) {
  const rng = mulberry32(5101), bark = tris(tier).filter(t => !t.leaf && t.c.y > .1 && t.c.y < 1.02 && Math.abs(t.n.y) < .7 && Math.hypot(t.c.x, t.c.z) < .42), out = []
  for (let i = 0; i < 4000 && out.length < count; i++) {
    const t = pickByArea(bark, rng), ang = Math.atan2(t.c.z, t.c.x)
    if (Math.cos(ang - t.c.y * 4.6 - .6) < .2 - .5 * (t.c.y < .3 ? 1 : 0)) continue // the band, plus a skirt round the collar
    out.push({ t, s: .033 + rng() * .022 + (t.c.y < .3 ? .01 : 0), spin: rng() * 6.283, col: GREENS[Math.floor(rng() * 4)] })
  }
  return out
}
function ivyGeo(leaves, { keep, grow }) {
  return merged(leaves.filter((_, i) => keep(i)).map(({ t, s, spin, col }) => {
    _q.setFromUnitVectors(Z, t.n).multiply(_r.setFromAxisAngle(Z, spin)); s *= grow
    return part(LEAF, col, 1, 0, _m.compose(t.c.clone().addScaledVector(t.n, .012 + .01 * (grow - 1)), _q, _s.set(s * .9, s * .85, s * .3)))
  }))
}

// Vines: strands from crown undersides, a thin stem with alternating leaves, longer toward the outside.
function vineStrands(strands) {
  const rng = mulberry32(5102), under = tris(0).filter(t => t.leaf && t.n.y < -.35 && t.c.y > 1.02 && t.c.y < 1.5 && Math.hypot(t.c.x, t.c.z) > .32), anchors = []
  for (let i = 0; i < 600 && anchors.length < strands; i++) { const t = pickByArea(under, rng); if (anchors.every(a => a.distanceTo(t.c) > .38)) anchors.push(t.c.clone().add(new THREE.Vector3(0, .02, 0))) }
  return anchors.map(a => {
    const L = .42 + rng() * .42 + .2 * Math.min(1, Math.hypot(a.x, a.z) - .3), bend = new THREE.Vector3(rng() - .5, 0, rng() - .5).multiplyScalar(.12)
    const curve = new THREE.CatmullRomCurve3([0, .33, .66, 1].map(u => a.clone().add(new THREE.Vector3(bend.x * u * u, -L * u, bend.z * u * u))))
    const k = Math.round(L / .05), leaves = []
    for (let j = 1; j <= k; j++) leaves.push({ u: j / (k + .5), side: j % 2 ? 1 : -1, yaw: rng() * 6.283, s: .85 + rng() * .3, col: GREENS[(j + (rng() < .3 ? 1 : 0)) % 4] })
    return { a, curve, leaves }
  })
}
const STEM = new THREE.Color('#5c7a3a')
function vineGeo(strands, { keep, grow }, tier) {
  const parts = []
  for (const { a, curve, leaves } of strands) {
    const tube = new THREE.TubeGeometry(curve, tier ? 4 : 7, .006 * (tier ? 1.4 : 1), 3, false), p = tube.attributes.position
    const hang = new Float32Array(p.count); for (let i = 0; i < p.count; i++) hang[i] = (a.y - p.getY(i)) / .9
    parts.push(part(tube, STEM, 0, hang, _m.identity()))
    leaves.forEach((l, j) => { if (!keep(j)) return
      const pt = curve.getPointAt(l.u), s = (.036 - .012 * l.u) * l.s * grow
      _q.setFromEuler(new THREE.Euler(.5 * l.side, l.yaw, .3 * l.side))
      parts.push(part(LEAF, l.col, 1, (a.y - pt.y) / .9, _m.compose(pt.clone().add(new THREE.Vector3(l.side * .018, 0, 0).applyQuaternion(_q)), _q, _s.set(s * .8, s * .8, s * .3)))) })
  }
  return merged(parts)
}

const SWAY = `
  #ifdef USE_INSTANCING
    vec4 vwp = instanceMatrix * vec4(0., 0., 0., 1.);
  #else
    vec4 vwp = vec4(0.);
  #endif
  float vh = hang * hang;
  transformed.x += vh * .06 * sin(uTime * 1.3 + vwp.x * 2.1 + position.z * 3.);
  transformed.z += vh * .045 * cos(uTime * 1.05 + vwp.z * 1.7 + position.x * 3.);`
// key `tree-ever-…`: the season patch treats the leaves (leafMask 1) like the camphor's evergreen crown
function climbMaterial() {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: .18 })
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = wind.time
    sh.vertexShader = 'uniform float uTime;\nattribute float leafMask, hang;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY)
    injectCamFade(sh) }
  m.customProgramCacheKey = () => 'tree-ever-climb-fade'
  return m
}
function climbOutline() {
  const m = mkOutline(.0042, undefined, { wind: SWAY, time: wind.time }); m.vertexShader = 'attribute float hang;\n' + m.vertexShader
  m.onBeforeCompile = injectCamFade; m.customProgramCacheKey = () => 'climbOutline-fade'; return m
}

function disposeClimbers({ ivy, vine, crown, crownInk, mats }) {
  for (const g of new Set([...ivy, ...vine, ...crown, crownInk])) g.dispose()
  // Crown materials belong to the shared tree palette.
  mats.climb.dispose()
  mats.climbInk.dispose()
}

export function buildClimbers(close, touch = false) {
  return memory.resources.acquire(memory.world, `tree:climbers:${close}|${touch}`, () => {
    const ivy = ivyLeaves(close, touch ? 100 : 140), strands = vineStrands(touch ? 4 : 5)
    const tree = tier => treeGeo('treeCamphor', tier, { grove: true })
    const far = crownOnly(tree(2).body)
    const { body, outline } = worldTreeMaterials('treeCamphor')
    return {
      ivy: TIERS.map(t => ivyGeo(ivy, t)), vine: TIERS.map((t, k) => vineGeo(strands, t, k)),
      crown: [crownOnly(tree(close).body), close === 1 ? far : crownOnly(tree(1).body), far],
      crownInk: crownOnly(tree(close).outline),
      mats: { crown: body, crownInk: outline, climb: climbMaterial(), climbInk: climbOutline() },
    }
  }, disposeClimbers)
}

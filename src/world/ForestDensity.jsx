// Review study (?dense=b|c, forestDensity.js): the second tree layer and the new climbing plants. Lazy, forest only.
//   B  saplings (the narrow camphor crown) and an edge ring (the grove's wide crown), crown-only canopy fillers between neighbouring crowns
//   C  hanging vines from crown undersides and ivy up the trunks. Both are sampled from the camphor's own mesh, so
//      one geometry fits every grove tree (drawn with the tree's own transform)
// Everything dithers for the follow camera (cameraFade.js). Vines sway from their anchor on the shared wind clock.
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { place } from '../world.js'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { RAMP, mkOutline } from '../props/kit.js'
import { treeGeo, treeMaterial, treeOutline } from '../art/trees/kit.js'
import { TreeSet } from './TreeSet.jsx'
import { wind } from './wind.js'
import { injectCamFade } from './cameraFade.js'
import { mulberry32 } from './scatter.js'
import { DENSE } from './forestDenseFlag.js'
import { denseTrees, canopyFillers, dressing } from './forestDensity.js'

// keep only the triangles whose three corners are crown (leafMask 1)
function crownOnly(geo) {
  const lm = geo.attributes.leafMask, idx = geo.index.array, keep = []
  for (let i = 0; i < idx.length; i += 3) if (lm.getX(idx[i]) > .5 && lm.getX(idx[i + 1]) > .5 && lm.getX(idx[i + 2]) > .5) keep.push(idx[i], idx[i + 1], idx[i + 2])
  const g = geo.clone(); g.setIndex(keep); g.computeBoundingSphere(); return g
}

// world-space triangles of the camphor (grove crown), as { c: centroid, n: normal, a: area, leaf }
function tris() {
  const g = treeGeo('treeCamphor', 0, { grove: true }).body, p = g.attributes.position, lm = g.attributes.leafMask, idx = g.index.array, out = []
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3()
  for (let i = 0; i < idx.length; i += 3) {
    A.fromBufferAttribute(p, idx[i]); B.fromBufferAttribute(p, idx[i + 1]); C.fromBufferAttribute(p, idx[i + 2])
    const n = e1.subVectors(B, A).cross(e2.subVectors(C, A)), a = n.length() / 2; if (a < 1e-6) continue
    out.push({ c: A.clone().add(B).add(C).divideScalar(3), n: n.clone().normalize(), a, leaf: lm.getX(idx[i]) > .5 })
  }
  return out
}
const pickByArea = (list, rng) => { let t = rng() * list.reduce((s, x) => s + x.a, 0); for (const x of list) { t -= x.a; if (t <= 0) return x } return list[list.length - 1] }

const LEAF = new THREE.SphereGeometry(1, 6, 4)
const GREENS = ['#4f8f3f', '#5f9f45', '#3f7a3a', '#6fae4c'].map(c => new THREE.Color(c))
function part(geo, color, hang, m) { // one piece with flat colour and the hang amount (leafMask) baked in
  const g = geo.clone().applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count
  const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) color.toArray(col, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('leafMask', new THREE.BufferAttribute(new Float32Array(n).fill(hang), 1))
  return g
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0)

// Ivy: leaf pairs on the bark, climbing in a loose spiral band from the root collar to the first fork.
function ivyGeo() {
  const rng = mulberry32(5101), bark = tris().filter(t => !t.leaf && t.c.y > .1 && t.c.y < 1.02 && Math.abs(t.n.y) < .7 && Math.hypot(t.c.x, t.c.z) < .42)
  const parts = []
  for (let i = 0, made = 0; i < 4000 && made < 170; i++) {
    const t = pickByArea(bark, rng), ang = Math.atan2(t.c.z, t.c.x)
    if (Math.cos(ang - t.c.y * 4.6 - .6) < .2 - .5 * (t.c.y < .3 ? 1 : 0)) continue // the band, plus a skirt round the collar
    const s = .028 + rng() * .02 + (t.c.y < .3 ? .01 : 0)
    _q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t.n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rng() * 6.283))
    _m.compose(t.c.clone().addScaledVector(t.n, .012), _q, _s.set(s, s * .72, s * .32))
    parts.push(part(LEAF, GREENS[Math.floor(rng() * 4)], 0, _m)); made++
  }
  const body = mergeGeometries(parts); body.computeVertexNormals(); body.computeBoundingSphere(); return body
}

// Vines: strands hanging from crown undersides, a thin stem with alternating leaves, longer toward the outside.
function vineGeo() {
  const rng = mulberry32(5102), under = tris().filter(t => t.leaf && t.n.y < -.35 && t.c.y > 1.02 && t.c.y < 1.5 && Math.hypot(t.c.x, t.c.z) > .32)
  const anchors = []
  for (let i = 0; i < 600 && anchors.length < 7; i++) { const t = pickByArea(under, rng); if (anchors.every(a => a.distanceTo(t.c) > .32)) anchors.push(t.c.clone().add(new THREE.Vector3(0, .02, 0))) }
  const parts = [], stem = new THREE.Color('#5c7a3a')
  for (const a of anchors) {
    const L = .42 + rng() * .42 + .2 * Math.min(1, Math.hypot(a.x, a.z) - .3), bend = new THREE.Vector3(rng() - .5, 0, rng() - .5).multiplyScalar(.12)
    const curve = new THREE.CatmullRomCurve3([0, .33, .66, 1].map(u => a.clone().add(new THREE.Vector3(bend.x * u * u, -L * u, bend.z * u * u))))
    const tube = new THREE.TubeGeometry(curve, 8, .006, 3, false), n = tube.attributes.position.count, hang = new Float32Array(n)
    for (let i = 0; i < n; i++) hang[i] = (a.y - tube.attributes.position.getY(i)) / .9
    const g = part(tube, stem, 0, _m.identity()); g.setAttribute('leafMask', new THREE.BufferAttribute(hang, 1)); parts.push(g)
    const k = Math.round(L / .045)
    for (let j = 1; j <= k; j++) {
      const u = j / (k + .5), p = curve.getPointAt(u), side = j % 2 ? 1 : -1, s = (.034 - .012 * u) * (.85 + rng() * .3)
      _q.setFromEuler(new THREE.Euler(.5 * side, rng() * 6.283, .3 * side))
      _m.compose(p.clone().add(new THREE.Vector3(side * .018, 0, 0).applyQuaternion(_q)), _q, _s.set(s, s * .62, s * .3))
      parts.push(part(LEAF, GREENS[(j + (rng() < .3 ? 1 : 0)) % 4], (a.y - p.y) / .9, _m))
    }
  }
  const body = mergeGeometries(parts); body.computeBoundingSphere(); return body
}

const SWAY = `
  #ifdef USE_INSTANCING
    vec4 vwp = instanceMatrix * vec4(0., 0., 0., 1.);
  #else
    vec4 vwp = vec4(0.);
  #endif
  float vh = leafMask * leafMask;
  transformed.x += vh * .06 * sin(uTime * 1.3 + vwp.x * 2.1 + position.z * 3.);
  transformed.z += vh * .045 * cos(uTime * 1.05 + vwp.z * 1.7 + position.x * 3.);`
function climbMaterial(sway) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: .18 })
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = wind.time
    sh.vertexShader = 'uniform float uTime;\nattribute float leafMask;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (sway ? SWAY : ''))
    injectCamFade(sh) }
  m.customProgramCacheKey = () => `climb-${sway}-fade`
  return m
}
function climbOutline(sway) { const m = mkOutline(.0042, undefined, { wind: sway ? SWAY : 'leafMask;', time: wind.time }); m.onBeforeCompile = injectCamFade; m.customProgramCacheKey = () => `climbOutline-${sway}-fade`; return m }

export default function ForestDensity({ grove, spots }) {
  const close = TOUCH ? 1 : 0
  const S = useMemo(() => {
    const extra = denseTrees(grove, spots), big = [...grove, ...extra]
    const fill = canopyFillers(big), dressed = DENSE >= 3 ? dressing(big) : []
    const crown = crownOnly(treeGeo('treeCamphor', close, { grove: true }).body), crownInk = crownOnly(treeGeo('treeCamphor', close, { grove: true }).outline)
    const asTree = t => ({ ...place(t.n, -.02, t.spin), s: t.s })
    return {
      trees: extra.filter(t => t.role === 'edge').map(asTree), saplings: extra.filter(t => t.role === 'sapling').map(asTree),
      fill: fill.map(f => ({ ...place(f.n, f.lift, f.spin), s: f.s })), crown, crownInk,
      ivy: dressed.filter(t => t.ivy).map(asTree), vine: dressed.filter(t => t.vine).map(asTree),
      ivyGeo: DENSE >= 3 ? ivyGeo() : null, vineGeo: DENSE >= 3 ? vineGeo() : null,
      mats: { crown: treeMaterial('treeCamphor'), crownInk: treeOutline('treeCamphor'), ivy: climbMaterial(false), ivyInk: climbOutline(false), vine: climbMaterial(true), vineInk: climbOutline(true) },
    }
  }, [])
  return <>
    <TreeSet id="treeCamphor" grove items={S.trees} minCluster={1} />
    <TreeSet id="treeCamphor" items={S.saplings} minCluster={1} />{/* saplings: the narrower crown, so they stay off her at head height */}
    <Instanced shadows items={S.fill} geo={S.crown} mat={S.mats.crown} hull={{ geo: S.crownInk, mat: S.mats.crownInk }} minCluster={Infinity} />
    {S.ivyGeo && <Instanced items={S.ivy} geo={S.ivyGeo} mat={S.mats.ivy} hull={{ geo: S.ivyGeo, mat: S.mats.ivyInk }} minCluster={Infinity} />}
    {S.vineGeo && <Instanced items={S.vine} geo={S.vineGeo} mat={S.mats.vine} hull={{ geo: S.vineGeo, mat: S.mats.vineInk }} minCluster={Infinity} />}
  </>
}

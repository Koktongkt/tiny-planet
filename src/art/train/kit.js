import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
// Tiny merge kit for Stage C train art (art-c): primitives -> ONE vertex-coloured toon geometry + ONE baked ink-hull
// geometry (each part grown by an absolute `ink` margin about its own centre, rendered BackSide). Pure three, no React.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color()
const flat = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n }
function paint(g, color) { const n = g.attributes.position.count, a = new Float32Array(n * 3); _c.set(color); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
export function kit({ ink = 0.006, inkOn = true } = {}) {
  const body = [], hull = [], glow = []
  const put = (g, pos, rot, scl) => { _e.set(rot[0], rot[1], rot[2]); _q.setFromEuler(_e); _m.compose(_p.set(...pos), _q, _s.set(...scl)); g.applyMatrix4(_m); return g }
  const K = {
    vertexCount(){return body.reduce((sum,g)=>sum+g.attributes.position.count,0)},
    // Counter-scale a complete wheel assembly about its axle without moving the chassis.
    axle(z,aspect,build){
      const start=body.length
      build()
      if(aspect!==1)for(let i=start;i<body.length;i++){
        body[i].translate(0,0,-z).scale(1,1,aspect).translate(0,0,z)
      }
    },
    // Flat side details on touch devices, facing out along the local X axis.
    sideDetail(x,y,z,w,h,color,segments=0,tilt=0){
      const shape=segments ? new THREE.CircleGeometry(w/2,segments) : new THREE.PlaneGeometry(w,h)
      body.push(put(paint(flat(shape),color),[x,y,z],[tilt,Math.sign(x)*Math.PI/2,0],[1,1,1]))
    },
    round(w,h,d,pos,color,r){body.push(put(paint(flat(new RoundedBoxGeometry(w,h,d,1,r)),color),pos,[0,0,0],[1,1,1]));return K},
    /** box w×h×d (local axes) at pos, rot (euler xyz), colour; hull: false to skip its ink; glow: true -> glow list */
    box(w, h, d, pos, color, { rot = [0, 0, 0], hull: hl = true, glow: gl = false } = {}) {
      const g = put(paint(flat(new THREE.BoxGeometry(w, h, d)), color), pos, rot, [1, 1, 1])
      ;(gl ? glow : body).push(g)
      if (inkOn && hl && !gl) hull.push(put(paint(flat(new THREE.BoxGeometry(w + ink * 2, h + ink * 2, d + ink * 2)), '#000'), pos, rot, [1, 1, 1]))
      return K
    },
    /** cylinder radius r, length l along local Y (rotate to lay it down), seg radial segments, theta for half-cylinders */
    cyl(r, l, pos, color, { rot = [0, 0, 0], seg = 8, scale = [1, 1, 1], theta = Math.PI * 2, t0 = 0, hull: hl = true, glow: gl = false, r2 } = {}) {
      const mk = (rr, rr2, ll) => paint(flat(new THREE.CylinderGeometry(rr2 ?? rr, rr, ll, seg, 1, false, t0, theta)), color)
      ;(gl ? glow : body).push(put(mk(r, r2, l), pos, rot, scale))
      if (inkOn && hl && !gl) hull.push(put(mk(r + ink / Math.max(0.3, Math.min(...scale)), r2 != null ? r2 + ink : undefined, l + ink * 2), pos, rot, scale))
      return K
    },
    sphere(r, pos, color, { seg = 8, glow: gl = false, hull: hl = true, scale = [1, 1, 1] } = {}) {
      const g = put(paint(flat(new THREE.SphereGeometry(r, seg, Math.max(4, seg * 0.6 | 0))), color), pos, [0, 0, 0], scale)
      ;(gl ? glow : body).push(g)
      if (inkOn && hl && !gl) hull.push(put(paint(flat(new THREE.SphereGeometry(r + ink, seg, Math.max(4, seg * 0.6 | 0))), '#000'), pos, [0, 0, 0], scale))
      return K
    },
    build() {
      const b = body.length ? mergeGeometries(body) : null, h = hull.length ? mergeGeometries(hull) : null, w = glow.length ? mergeGeometries(glow) : null
      for (const g of [b, h, w]) if (g) { g.computeBoundingSphere(); g.computeBoundingBox() }
      if (h) h.deleteAttribute('color')
      return { body: b, hull: h, glow: w, tris: (g) => g ? g.attributes.position.count / 3 : 0 }
    },
  }
  return K
}
export const tris = (g) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0)
/**
 * combine(built, {inkColor, uv, extra}) -> ONE geometry = toon body + ink hull (winding flipped, so a normal FrontSide
 * material shows only its inner faces = the outline, same trick as BackSide) + extra parts (e.g. textured boards).
 * One draw call instead of two/three. uv = [u,v] given to every non-extra vertex (a white texel when the material has a map).
 */
export function combine({ body, hull }, { inkColor = '#2e2420', uv = null, extra = [] } = {}) {
  const parts = []
  const withUV = (g) => { if (uv && !g.attributes.uv) { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = uv[0]; a[i * 2 + 1] = uv[1] } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)) } return g }
  if (body) parts.push(withUV(body.clone()))
  if (hull) { const h = hull.clone(); paint(h, inkColor); for (const k of Object.keys(h.attributes)) { const a = h.attributes[k], s = a.itemSize, arr = a.array; for (let t = 0; t < a.count; t += 3) for (let j = 0; j < s; j++) { const i1 = (t + 1) * s + j, i2 = (t + 2) * s + j, x = arr[i1]; arr[i1] = arr[i2]; arr[i2] = x } }
    const nr = h.attributes.normal.array; for (let i = 0; i < nr.length; i++) nr[i] = -nr[i] // face inward: lit like the far side, stays dark
    parts.push(withUV(h)) }
  for (const e of extra) { const g = e.clone(); if (!g.attributes.color) paint(g, '#ffffff'); parts.push(uv ? g : (g.deleteAttribute('uv'), g)) }
  const m = mergeGeometries(parts); m.computeBoundingSphere(); m.computeBoundingBox(); return m
}

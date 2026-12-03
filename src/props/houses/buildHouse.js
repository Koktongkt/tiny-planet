// The village house framework: buildHouse(style, opts) turns a plain style entry (./styles.js) into ONE baked prop
// (one toon mesh + one outline hull + one merged contact shadow = 3 draw calls), so a new house is a config entry,
// not new geometry code. Each style is also a catalog prop 'house-<id>' (review: /propstudio.html?id=house-<id>&her=0).
// How to add a style or a new extra / archetype: ./README.md.
//
// Budget rules (KT's iPhone): everything bakes per material into the kit's shared toon / outline materials; small
// parts use plain boxes, 4-sided pyramids, 10-sided cylinders and coarse spheres; tiles and small trim skip the outline
// hull (the slab under them carries it). Target 12-15k triangles per house (tests/unit/village-houses.test.mjs).
import * as THREE from 'three'
import { defineProp, makeProp, CATALOG } from '../kit.js'
import '../items/house.js' // bush
import { HOUSE_STYLES, houseStyle, houseDims, roofY } from './styles.js'

const PI = Math.PI
const LO = [6, 4], LO3 = [5, 3] // moss / leaf balls, then flowers: tiny, so a coarse sphere reads the same
const G = new Map(), cache = (k, f) => { if (!G.has(k)) G.set(k, f()); return G.get(k) }
const BOX = new THREE.BoxGeometry(1, 1, 1)
const cyl = (n = 10) => cache('cyl' + n, () => new THREE.CylinderGeometry(1, 1, 1, n))
const ring = (r, t) => cache(`ring${r}|${t}`, () => new THREE.TorusGeometry(r, t, 4, 10))
const pyr = () => cache('pyr', () => new THREE.ConeGeometry(1, 1, 4).rotateY(PI / 4).scale(Math.SQRT1_2, 1, Math.SQRT1_2).translate(0, 0.5, 0)) // unit square base on y = 0
const archShape = (w, hr, f = 0) => { const s = new THREE.Shape(), r = w / 2 + f; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, hr); s.absarc(0, hr, r, 0, PI, false); s.lineTo(-r, 0); return s }
const ext = (s, d) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g }
const archG = (w, hr, d) => cache(`arch${w}|${hr}|${d}`, () => ext(archShape(w, hr), d))
const archFrameG = (w, hr, f, d) => cache(`archf${w}|${hr}|${f}|${d}`, () => { const o = archShape(w, hr, f), h = new THREE.Path(), r = w / 2
  h.moveTo(-r, 0); h.absarc(0, hr, r, PI, 0, true); h.lineTo(r, 0); h.lineTo(-r, 0); o.holes.push(h); return ext(o, d) })
// a flat slab in the x/z plane, w0 wide at z = 0 tapering (or widening) to w1 at z = L, t thick (y 0..t)
const slabG = (w0, w1, L, t) => cache(`slab${w0.toFixed(3)}|${w1.toFixed(3)}|${L.toFixed(3)}|${t}`, () => { const s = new THREE.Shape(), a = Math.max(0.002, w0) / 2, b = w1 / 2
  s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(b, L); s.lineTo(-b, L); s.lineTo(-a, 0); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(PI / 2); g.translate(0, t, 0); g.computeVertexNormals(); return g })
const gableG = (w, h, d) => cache(`gable${w}|${h}|${d}`, () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0); return ext(s, d) })
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const mat = (x, y, z, yaw = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1))
const rotXm = (a) => new THREE.Matrix4().makeRotationX(a)
// shorthands: a plain box (12 triangles), a cylinder, a coarse ball (no outline unless asked)
const bx = (k, s, p, c, o = {}) => k.add(BOX, p, c, { out: false, hi: 0.08, ...o, scale: s })
const cy = (k, [r, h], p, c, o = {}) => k.add(cyl(o.n || 10), p, c, { out: false, ...o, scale: [r, h, r] })
const dot = (k, r, p, c, o = {}) => k.ball(r, p, c, { out: false, lo: LO3, ...o })
// a beam from a to b (plain box of thickness t), for hips and laundry lines
function beam(k, a, b, t, c, o = {}) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.normalize())
  return k.add(BOX, A.add(B).multiplyScalar(0.5).toArray(), c, { out: false, ...o, scale: [t, t, L], rot: new THREE.Euler().setFromQuaternion(q).toArray().slice(0, 3) })
}
const flower = (k, p, r, petal) => { dot(k, [r * 0.62, r * 0.3, r * 0.62], p, petal); dot(k, [r * 0.28, r * 0.2, r * 0.28], [p[0], p[1] + r * 0.16, p[2]], 'eye') }
// a soft moss cushion on a surface (local y up): three flattened blobs
const moss = (k, x, z, s, y) => [[0, 0, 1, 'moss'], [0.55, 0.25, 0.7, 'moss2'], [-0.48, 0.32, 0.66, 'moss2']].forEach(([dx, dz, r, c]) =>
  k.ball([s * r, s * r * 0.32, s * r * 0.9], [x + dx * s, y + s * r * 0.12, z + dz * s], c, { lo: LO, hi: 0.3 }))

// palette defaults every style starts from (a style's colors override them)
export const DEFAULT_COLORS = { wall: '#f4dba8', timber: '#7f4b2b', timberDark: '#5f3821', stone: '#cbb89f', stone2: '#b9a58b', roof: '#4f938b', roof2: '#5aa198', roof3: '#46857e', roofEdge: '#3f7770',
  moss: '#97bd48', moss2: '#86ae3d', door: '#7c4729', doorLine: '#5c3520', knob: '#3f2a20', pane: '#a9d3e2', curtain: '#f4c84c', box: '#94603a', f1: '#f59ab0', f2: '#f7b9c8', eye: '#ffd873',
  leaf: '#6fa547', leaf2: '#86b852', chimney: '#c4ad94', chimney2: '#a99279', urn: '#c9b49b', urnRim: '#b19c83', lamp: '#ffd36a', metal: '#4b4038', brass: '#d9a441',
  wood: '#a0683e', wood2: '#8a5634', soil: '#6b4a32', cloth1: '#f7f1e3', cloth2: '#f2c9c6', cloth3: '#cfe0ea' }
const DEFAULTS = { archetype: 'cottage', roof: { type: 'gable', rows: 5, tile: 0.12, moss: [] }, timber: { frame: true, posts: [], gable: true }, windows: [], extras: [] }

// ---------- the house frame (context handed to every part / extra) ----------
function context(k, st) {
  const d = houseDims(st), { W, D } = d
  // a face's frame: origin on the wall at (u, y), local +z out of the wall, +x along u
  const face = (f, u, y, out = 0) => f === 'front' ? mat(u, y, D / 2 + out, 0) : f === 'back' ? mat(-u, y, -D / 2 - out, PI)
    : f === 'right' ? mat(W / 2 + out, y, -u, PI / 2) : f === 'left' ? mat(-W / 2 - out, y, u, -PI / 2) : (() => { throw new Error('unknown face ' + f) })()
  // the canonical roof frame: ridge along x (rotated a quarter turn for ridge 'z')
  const canon = d.ridge === 'z' ? mat(0, 0, 0, PI / 2) : new THREE.Matrix4()
  const ang = Math.atan2(d.GH, d.S / 2), L = Math.hypot(d.S / 2, d.GH) + 0.13, RL = d.A + 0.16, reach = L * Math.cos(ang)
  return { k, st, ...d, face, canon, ang, L, RL, reach, RLr: Math.max(0.04, RL - 2 * reach), t: 0.045, roofY: (x, z) => roofY(st, x, z) }
}

// ---------- roof ----------
// one slope: M at the ridge point, local +z down the slope on the roof plane, +y out of the roof; w(f) its width at f
// (0 at the ridge .. 1 at the eave). A rounded slab (constant width) or stepped strips (hip), tile rows, moss.
function slope(c, M, w, o = {}) {
  const { k, t, L, st } = c, R = { ...DEFAULTS.roof, ...st.roof }, rows = R.rows, rl = (L - 0.02) / rows, e = 0.03
  k.within(M, () => {
    if (o.constant) k.box([w(1), t, L], [0, t / 2, L / 2 - e], 'roofEdge', { r: 0.018, seg: 1, hi: 0.15 })
    else k.add(slabG(w(0), w(1), L, t), [0, 0, -e], 'roofEdge', { hi: 0.15 }) // a trapezoid / triangle (hip) slab
    if (R.tiles !== false) for (let r = 0; r < rows; r++) {
      const ww = w((r + (o.constant ? 0.6 : 0.25)) / rows) - (o.constant ? 0.03 : 0.05); if (ww < 0.04) continue
      const n = Math.max(1, Math.round(ww / R.tile)), tw = ww / n
      for (let i = 0; i < n + (r % 2); i++) {
        const x = -ww / 2 + tw * (i + (r % 2 ? 0 : 0.5)); if (Math.abs(x) > ww / 2 - 0.005) continue
        bx(k, [tw * 0.86, 0.03, rl * 1.12], [x, t + 0.006 + r * 0.004, -e + 0.01 + rl * (r + 0.55)], (i * 2 + r) % 3 === 0 ? 'roof3' : (i + r) % 3 === 1 ? 'roof2' : 'roof', { rot: [0.12, 0, 0], hi: 0.3, shade: 0.18 })
      }
    }
    for (const [x, down, s] of o.moss || []) moss(k, x, down, s, t + 0.032)
    if (o.barge) for (const sx of [-1, 1]) bx(k, [0.03, 0.035, L - 0.02], [sx * (w(1) / 2 - 0.01), -0.012, L / 2 - 0.04], 'timber')
  })
}
function roof(c) {
  const { k, st, top, GH, A, S, ang, RL, RLr, reach, type } = c, R = { ...DEFAULTS.roof, ...st.roof }, Y = top + GH
  const mossOn = (sd) => R.moss.filter(m => m[0] === sd).map(([, x, down, s]) => [sd > 0 ? x : -x, down, s])
  k.within(c.canon, () => {
    if (type === 'hip') {
      k.add(pyr(), [0, top - 0.002, 0], 'wall', { scale: [A, GH * 0.94, S], out: false, hi: 0, shade: 0 }) // the attic under the hips
      for (const sd of [-1, 1]) slope(c, mat(0, Y, 0, sd > 0 ? 0 : PI).multiply(rotXm(ang)), f => RLr + (RL - RLr) * f, { moss: mossOn(sd) })
      for (const sx of [-1, 1]) slope(c, mat(sx * RLr / 2, Y, 0, sx * PI / 2).multiply(rotXm(ang)), f => 2 * reach * f)
      bx(k, [RLr + 0.05, 0.04, 0.05], [0, Y + 0.045, 0], 'roof3', { out: true, hi: 0.3 }) // ridge
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(k, [sx * RLr / 2, Y + 0.04, 0], [sx * (RL / 2 - 0.03), Y + 0.06 - (c.L - 0.03) * Math.sin(ang), sz * (reach - 0.03)], 0.05, 'roof3', { hi: 0.3, out: true })
    } else {
      k.add(gableG(S, GH, A - 0.01), [0, top - 0.002, 0], 'wall', { rot: [0, PI / 2, 0], hi: 0.04, shade: 0 }) // the gable ends
      for (const sd of [-1, 1]) slope(c, mat(0, Y, 0, sd > 0 ? 0 : PI).multiply(rotXm(ang)), () => RL, { constant: true, barge: true, moss: mossOn(sd) })
      k.stick([0.03, RL + 0.03], [0, Y + 0.035, 0], 'roof3', { rot: [0, 0, PI / 2], hi: 0.3 }) // ridge roll
      if ({ ...DEFAULTS.timber, ...st.timber }.gable) for (const sx of [-1, 1]) { const x = sx * (A / 2 + 0.004)
        bx(k, [0.034, GH * 0.82, 0.04], [x, top + GH * 0.41, 0], 'timber') // king post
        for (const sz of [-1, 1]) bx(k, [0.03, 0.028, S * 0.42], [x, top + GH * 0.22, sz * S * 0.25], 'timber', { rot: [sz * ang * 0.55, 0, 0] }) } // struts
    }
  })
}

// ---------- walls, timber, door, windows, chimney ----------
function walls(c) {
  const { k, st, W, D, B, H, top } = c, T = { ...DEFAULTS.timber, ...st.timber }, tb = 0.045
  k.box([W + 0.06, B, D + 0.06], [0, B / 2, 0], 'stone', { r: Math.min(0.016, B / 2 - 0.002), seg: 1, shade: 0.2 })
  k.box([W, H, D], [0, B + H / 2, 0], 'wall', { r: 0.02, seg: 2, belly: 0.015, hi: 0.05, shade: 0.12 })
  if (T.frame !== false) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(k, [tb, H + 0.01, tb], [sx * (W / 2 - tb / 2 + 0.008), B + H / 2, sz * (D / 2 - tb / 2 + 0.008)], 'timber', { out: true })
    for (const sz of [-1, 1]) { bx(k, [W + 0.03, tb, tb], [0, top - tb / 2, sz * (D / 2 - tb / 2 + 0.012)], 'timber', { out: true }); bx(k, [W + 0.02, 0.03, 0.03], [0, B + 0.015, sz * (D / 2 - 0.01)], 'timberDark') }
    for (const sx of [-1, 1]) { bx(k, [tb, tb, D + 0.03], [sx * (W / 2 - tb / 2 + 0.012), top - tb / 2, 0], 'timber', { out: true }); bx(k, [0.03, 0.03, D + 0.02], [sx * (W / 2 - 0.01), B + 0.015, 0], 'timberDark') }
    if (T.belt != null) { for (const sz of [-1, 1]) bx(k, [W + 0.02, 0.03, 0.03], [0, B + T.belt, sz * (D / 2 + 0.004)], 'timber'); for (const sx of [-1, 1]) bx(k, [0.03, 0.03, D + 0.02], [sx * (W / 2 + 0.004), B + T.belt, 0], 'timber') }
  }
  for (const p of T.posts || []) k.within(c.face(p.face, p.u, B + H / 2, 0.006), () => bx(k, [0.04, H - 0.02, 0.03], [0, 0, 0], 'timber'))
}
function door(c) {
  const { k, st, B } = c, o = st.door; if (!o) return
  const w = o.w ?? 0.2, h = o.h ?? 0.2, shape = o.shape || 'arch', hr = shape === 'square' ? h + w / 2 : h, top = shape === 'square' ? h + w / 2 : h + w / 2
  k.within(c.face(o.face || 'front', o.u ?? 0, B, 0), () => {
    if (shape === 'square') { bx(k, [w, top, 0.03], [0, top / 2, 0.012], 'door', { out: true }); for (const s of [-1, 1]) bx(k, [0.028, top + 0.03, 0.04], [s * (w / 2 + 0.014), (top + 0.03) / 2, 0.016], 'timber', { out: true }); bx(k, [w + 0.085, 0.028, 0.04], [0, top + 0.014, 0.016], 'timber', { out: true }) }
    else { k.add(archG(w, hr, 0.03), [0, 0, 0.012], 'door', { hi: 0.1 }); k.add(archFrameG(w, hr, 0.028, 0.04), [0, 0, 0.016], 'timber', { hi: 0.1 }) }
    const n = o.planks ?? 3; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / (n + 1); bx(k, [0.007, top * 0.9, 0.006], [x, top * 0.45, 0.029], 'doorLine', { hi: 0 }) }
    dot(k, [0.014, 0.014, 0.01], [w * 0.3, h * 0.62, 0.032], 'knob')
    if (o.window) { const y = Math.min(top - 0.045, h + 0.04); k.add(ring(0.026, 0.008), [0, y, 0.03], 'curtain', { out: false }); cy(k, [0.021, 0.006], [0, y, 0.027], 'pane', { rot: [PI / 2, 0, 0] }) }
    const ns = o.steps ?? 2; for (let i = 0; i < ns; i++) { const y = B * (1 - i / ns) - 0.015; k.box([w + 0.1 + i * 0.06, 0.03, 0.1], [0, y - B, 0.07 + i * 0.08], i % 2 ? 'stone2' : 'stone', { r: 0.012, seg: 1 }) }
  })
}
function windowAt(c, wd) {
  const { k, B } = c
  k.within(c.face(wd.face, wd.u ?? 0, B + (wd.y ?? 0.27), 0.008), () => {
    if (wd.shape === 'round') { const r = wd.r ?? 0.04
      k.add(ring(r, r * 0.3), [0, 0, 0.004], 'timber'); cy(k, [r * 0.86, 0.008], [0, 0, -0.002], 'pane', { rot: [PI / 2, 0, 0] })
      bx(k, [0.006, r * 1.7, 0.006], [0, 0, 0.004], 'timberDark', { hi: 0 }); bx(k, [r * 1.7, 0.006, 0.006], [0, 0, 0.004], 'timberDark', { hi: 0 })
      return }
    const w = wd.w ?? 0.18, h = wd.h ?? 0.15
    bx(k, [w, h, 0.01], [0, 0, 0.002], 'pane', { hi: 0 })
    if (wd.curtains) for (const s of [-1, 1]) k.box([w * 0.3, h * 0.92, 0.012], [s * w * 0.33, 0, 0.01], 'curtain', { r: 0.005, seg: 1, out: false, hi: 0.2, belly: 0.25 })
    bx(k, [0.01, h, 0.01], [0, 0, 0.012], 'timberDark', { hi: 0 }); bx(k, [w, 0.01, 0.01], [0, h * 0.1, 0.012], 'timberDark', { hi: 0 })
    for (const s of [-1, 1]) { bx(k, [0.03, h + 0.05, 0.03], [s * (w / 2 + 0.012), 0, 0.012], 'timber', { out: true }); bx(k, [w + 0.07, 0.03, 0.03], [0, s * (h / 2 + 0.012), 0.012], 'timber', { out: true }) }
    if (wd.box) EXTRAS.flowerBox(c, { w: w + 0.08, y: -h / 2 - 0.05 })
  })
}
function chimney(c) {
  const { k, st, top, GH } = c, o = st.chimney; if (!o) return
  const x = o.x, z = o.z, ry = c.roofY(x, z), ct = top + GH + (o.above ?? 0.2), w = o.w ?? 0.13
  k.box([w, ct - ry + 0.04, w], [x, (ry - 0.04 + ct) / 2, z], 'chimney', { r: 0.014, seg: 1, hi: 0.1, shade: 0.2 })
  k.box([w + 0.03, 0.04, w + 0.03], [x, ct, z], 'chimney2', { r: 0.012, seg: 1 })
  bx(k, [w - 0.03, 0.02, w - 0.03], [x, ct + 0.022, z], 'knob')
}

// ---------- extras: pluggable dressing, each (ctx, entry) in house room units ----------
export const EXTRAS = {
  // a flower box under a window (used inside a window's frame: local +z out of the wall)
  flowerBox(c, { w = 0.26, y = -0.13 } = {}) { const { k } = c
    k.box([w, 0.06, 0.07], [0, y, 0.045], 'box', { r: 0.01, seg: 1, hi: 0.1 }); bx(k, [w + 0.01, 0.012, 0.075], [0, y + 0.034, 0.045], 'timberDark')
    for (let i = 0; i < 6; i++) { const x = -w / 2 + 0.03 + i * (w - 0.06) / 5; dot(k, [0.026, 0.02, 0.024], [x, y + 0.045, 0.05 + (i % 2) * 0.012], i % 2 ? 'leaf2' : 'leaf', { lo: LO })
      flower(k, [x + 0.008, y + 0.07 + (i % 2) * 0.008, 0.055 + ((i + 1) % 2) * 0.012], 0.026, i % 3 ? 'f1' : 'f2') } },
  urn(c, { at }) { const { k } = c, [x, z] = at
    k.pill([0.055, 0.1], [x, 0.05, z], 'urn', { bevel: 0.3, seg: 8, belly: 0.18, shade: 0.2 }); k.pill([0.034, 0.05], [x, 0.12, z], 'urnRim', { bevel: 0.25, seg: 8, out: false }); k.pill([0.045, 0.02], [x, 0.15, z], 'urn', { bevel: 0.4, seg: 8 }) },
  bushes(c, { at }) { for (const [x, z, yaw = 0] of at) c.k.use('bush', mat(x, 0, z, yaw), { lo: [7, 4] }) },
  flowers(c, { at }) { for (const [x, z, col = 'f1'] of at) { dot(c.k, [0.03, 0.03, 0.03], [x, 0.02, z], 'leaf', { lo: LO }); flower(c.k, [x, 0.05, z], 0.026, col) } },
  // a lantern hanging from a bracket on a wall (warm pane; `glow: true` adds a 4th draw call for a lit look)
  lantern(c, { face = 'front', u = 0, y = 0.3, glow = false }) { const { k, B } = c
    k.within(c.face(face, u, B + y, 0), () => {
      bx(k, [0.02, 0.05, 0.012], [0, 0.03, 0.006], 'metal'); bx(k, [0.012, 0.012, 0.08], [0, 0.05, 0.04], 'metal'); bx(k, [0.006, 0.03, 0.006], [0, 0.03, 0.075], 'metal')
      k.add(pyr(), [0, 0.005, 0.075], 'metal', { scale: [0.06, 0.03, 0.06], out: true }); bx(k, [0.052, 0.01, 0.052], [0, 0, 0.075], 'metal')
      bx(k, [0.04, 0.05, 0.04], [0, -0.03, 0.075], 'lamp', { out: true, hi: 0.4, shade: 0, glow })
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(k, [0.008, 0.052, 0.008], [sx * 0.022, -0.03, 0.075 + sz * 0.022], 'metal')
      bx(k, [0.05, 0.012, 0.05], [0, -0.06, 0.075], 'metal') }) },
  chest(c, { at, yaw = 0 }) { const { k } = c
    k.within(mat(at[0], 0, at[1], yaw), () => {
      k.box([0.17, 0.09, 0.11], [0, 0.045, 0], 'wood', { r: 0.012, seg: 1, hi: 0.1 }); k.box([0.175, 0.04, 0.115], [0, 0.108, 0], 'wood2', { r: 0.014, seg: 1, hi: 0.2 })
      for (const s of [-1, 1]) bx(k, [0.014, 0.135, 0.118], [s * 0.055, 0.066, 0], 'metal')
      bx(k, [0.024, 0.03, 0.01], [0, 0.088, 0.058], 'brass', { hi: 0.4 }) }) },
  barrel(c, { at, flowers = true }) { const { k } = c, [x, z] = at
    cy(k, [0.075, 0.13], [x, 0.065, z], 'wood', { out: true, belly: 0.12, shade: 0.2, hi: 0.05 })
    for (const y of [0.028, 0.104]) k.add(ring(0.082, 0.007), [x, y, z], 'metal', { rot: [PI / 2, 0, 0] })
    cy(k, [0.07, 0.01], [x, 0.128, z], 'soil')
    for (let i = 0; i < 5; i++) { const a = i * 1.26; dot(k, [0.032, 0.026, 0.03], [x + Math.sin(a) * 0.035, 0.145, z + Math.cos(a) * 0.035], i % 2 ? 'leaf2' : 'leaf', { lo: LO, out: true }) }
    if (flowers) for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; flower(k, [x + Math.sin(a) * 0.03, 0.172, z + Math.cos(a) * 0.03], 0.028, i % 2 ? 'f2' : 'f1') } },
  // a washing line between two posts with cloths pegged on it
  laundry(c, { from, to, h = 0.42, cloths = ['cloth1', 'cloth2', 'cloth3'] }) { const { k } = c
    for (const [x, z] of [from, to]) { bx(k, [0.025, h, 0.025], [x, h / 2, z], 'timber', { out: true }); bx(k, [0.06, 0.018, 0.018], [x, h - 0.02, z], 'timber') }
    beam(k, [from[0], h - 0.03, from[1]], [to[0], h - 0.03, to[1]], 0.006, 'cloth1')
    const dx = to[0] - from[0], dz = to[1] - from[1], yaw = Math.atan2(dx, dz), n = cloths.length
    cloths.forEach((col, i) => { const f = (i + 0.75) / (n + 0.5), w = 0.09 + (i % 2) * 0.03, hh = 0.11 + ((i + 1) % 2) * 0.03
      k.within(mat(from[0] + dx * f, h - 0.035 - hh / 2, from[1] + dz * f, yaw), () => k.box([0.01, hh, w], [0, 0, 0], col, { r: 0.004, seg: 1, belly: 0.1, rot: [0.04 * (i % 2 ? 1 : -1), 0, 0] })) }) },
  // a small gabled dormer with a round window, on a main roof slope (slope 1 / -1 as in roof.moss; x along the ridge)
  dormer(c, { slope: sd = 1, x = 0, w = 0.2, h = 0.11, rise = 0.08, down }) { const { k, S, GH, top } = c, kk = GH / (S / 2)
    const zf = down != null ? down : S / 2 * 0.8, y0 = top + GH - zf * kk + 0.05, dd = zf + 0.02 // the front stands proud of the tiles
    k.within(c.canon.clone().multiply(mat(sd > 0 ? x : -x, 0, 0, sd > 0 ? 0 : PI)), () => {
      k.box([w, h + 0.12, dd], [0, y0 + (h + 0.12) / 2 - 0.12, zf - dd / 2], 'wall', { r: 0.012, seg: 1, hi: 0.05 })
      k.add(gableG(w, rise, 0.02), [0, y0 + h, zf - 0.01], 'wall', { hi: 0.04 })
      const a2 = Math.atan2(rise, w / 2), l2 = Math.hypot(w / 2, rise) + 0.05
      for (const s of [-1, 1]) k.within(mat(0, y0 + h + rise, zf - dd / 2, s * PI / 2).multiply(rotXm(a2)), () => {
        k.box([dd + 0.06, 0.03, l2], [0, 0.015, l2 / 2 - 0.02], 'roofEdge', { r: 0.01, seg: 1, hi: 0.15 })
        for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) bx(k, [(dd + 0.04) / 3 * 0.86, 0.022, l2 / 2 * 1.05], [-(dd + 0.04) / 2 + (dd + 0.04) / 3 * (i + 0.5), 0.038 + r * 0.004, l2 / 4 + r * l2 / 2 - 0.02], (i + r) % 2 ? 'roof2' : 'roof', { rot: [0.1, 0, 0], hi: 0.3 }) })
      for (const s of [-1, 1]) bx(k, [0.025, h + 0.06, 0.025], [s * (w / 2 - 0.004), y0 + h / 2 - 0.03, zf + 0.004], 'timber')
      bx(k, [w + 0.02, 0.025, 0.03], [0, y0 - 0.005, zf + 0.006], 'timber')
      const r = Math.min(w, h) * 0.32; k.within(mat(0, y0 + h * 0.5, zf + 0.012), () => { k.add(ring(r, r * 0.3), [0, 0, 0], 'timber'); cy(k, [r * 0.86, 0.008], [0, 0, -0.004], 'pane', { rot: [PI / 2, 0, 0] }) })
    }) },
  // a weathervane on the ridge (x along the ridge): pole, arrow and a little rooster
  weathervane(c, { x = 0 }) { const { k, top, GH } = c, Y = top + GH + 0.04
    k.within(c.canon, () => { bx(k, [0.012, 0.16, 0.012], [x, Y + 0.08, 0], 'metal'); bx(k, [0.12, 0.008, 0.008], [x, Y + 0.12, 0], 'metal'); k.add(pyr(), [x + 0.06, Y + 0.12, 0], 'metal', { rot: [0, 0, -PI / 2], scale: [0.025, 0.03, 0.012] })
      dot(k, [0.03, 0.025, 0.012], [x, Y + 0.18, 0], 'metal', { lo: LO }); dot(k, [0.014, 0.016, 0.01], [x + 0.025, Y + 0.205, 0], 'metal'); bx(k, [0.02, 0.035, 0.008], [x - 0.03, Y + 0.2, 0], 'metal', { rot: [0, 0, 0.4] }) }) },
}

// ---------- archetypes: how a style's body is put together (add 'aframe', 'roundThatch', 'tower' here) ----------
export const ARCHETYPES = {
  cottage(k, st) { const c = context(k, st)
    walls(c); roof(c); door(c); for (const w of st.windows || []) windowAt(c, w); chimney(c)
    for (const e of st.extras || []) { const f = EXTRAS[e.type]; if (!f) throw new Error('unknown house extra ' + e.type); f(c, e) }
    const [sw, sd] = st.shadow || [c.W + 0.35, c.D + 0.35]; k.shadow(sw, sd)
  },
}

// ---------- registry + builder ----------
const propId = (st) => 'house-' + st.id
export function registerHouseStyle(style) {
  const st = { ...DEFAULTS, ...style, roof: { ...DEFAULTS.roof, ...style.roof }, timber: { ...DEFAULTS.timber, ...style.timber } }
  if (!st.id || !st.body) throw new Error('a house style needs an id and a body')
  if (!ARCHETYPES[st.archetype]) throw new Error('unknown house archetype ' + st.archetype)
  HOUSE_STYLES[st.id] = style
  const d = houseDims(st)
  defineProp(propId(st), { name: st.name || st.id, size: [d.W + 0.18, d.top + d.GH + 0.25, d.D + 0.22], tags: ['outdoor', 'building'], pal: { ...DEFAULT_COLORS, ...st.colors }, opts: { shadow: false } },
    (k) => ARCHETYPES[st.archetype](k, st))
  return propId(st)
}
for (const s of Object.values(HOUSE_STYLES)) registerHouseStyle(s)

// buildHouse(style, opts): style is a registered id ('teal-flowerbox') or a style object (registered on first use).
// opts: { position: [x, y, z], rotation: yaw | [x, y, z], scale: number | [x, y, z], colors: { name: '#hex' } }.
// Returns a THREE.Group (room units unless scaled); the baked geometry is shared between copies of one style + colours.
export function buildHouse(style, opts = {}) {
  const st = houseStyle(style); if (!st) throw new Error('unknown house style ' + style)
  const id = CATALOG[propId(st)] && HOUSE_STYLES[st.id] === st ? propId(st) : registerHouseStyle(st)
  const g = makeProp(id, opts.colors ? { pal: opts.colors } : {})
  if (opts.position) g.position.set(...opts.position)
  if (opts.rotation != null) Array.isArray(opts.rotation) ? g.rotation.set(...opts.rotation) : (g.rotation.y = opts.rotation)
  if (opts.scale != null) Array.isArray(opts.scale) ? g.scale.set(...opts.scale) : g.scale.setScalar(opts.scale)
  g.userData.houseStyle = st.id
  return g
}
// triangle + draw-call count of a built house (for tests / budget notes)
export function houseStats(style) { let tris = 0, calls = 0; buildHouse(style).traverse(o => { if (o.isMesh) { calls++; const gg = o.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3 } }); return { tris, calls } }

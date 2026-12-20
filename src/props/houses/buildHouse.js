// The village house framework: buildHouse(style, opts) turns a plain style entry (./styles.js) into ONE baked prop
// (one toon mesh + one outline hull + one merged contact shadow = 3 draw calls), so a new house is a config entry,
// not new geometry code. Each style is also a catalog prop 'house-<id>' (review: /propstudio.html?id=house-<id>&her=0).
// How to add a style or a new extra / archetype: ./README.md.
//
// Budget rules (KT's iPhone): everything bakes per material into the kit's shared toon / outline materials; small
// parts use plain boxes, 4-sided pyramids, 10-sided cylinders and coarse spheres; tiles and small trim skip the outline
// hull (the slab under them carries it). Target 12-15k triangles per house (tests/unit/village-houses.test.mjs).
import * as THREE from 'three'
import { bakeShape, defineProp, makeProp, CATALOG } from '../kit.js'
import '../items/house.js' // bush
import { HOUSE_STYLES, houseStyle, houseDims, roofY } from './styles.js'

const PI = Math.PI
const LO = [6, 4], LO3 = [5, 3] // moss / leaf balls, then flowers: tiny, so a coarse sphere reads the same
const cache = (k, f) => bakeShape('house:' + k, f)
const BOX = new THREE.BoxGeometry(1, 1, 1)
const cyl = (n = 10) => cache('cyl' + n, () => new THREE.CylinderGeometry(1, 1, 1, n))
const ring = (r, t) => cache(`ring${r}|${t}`, () => new THREE.TorusGeometry(r, t, 4, 10))
const pyr = () => cache('pyr', () => new THREE.ConeGeometry(1, 1, 4).rotateY(PI / 4).scale(Math.SQRT1_2, 1, Math.SQRT1_2).translate(0, 0.5, 0)) // unit square base on y = 0
const archShape = (w, hr, f = 0) => { const s = new THREE.Shape(), r = w / 2 + f; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, hr); s.absarc(0, hr, r, 0, PI, false); s.lineTo(-r, 0); return s }
const ext = (s, d) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g }
const archG = (w, hr, d) => cache(`arch${w}|${hr}|${d}`, () => ext(archShape(w, hr), d))
const archFrameG = (w, hr, f, d) => cache(`archf${w}|${hr}|${f}|${d}`, () => { const o = archShape(w, hr, f), h = new THREE.Path(), r = w / 2
  h.moveTo(-r, 0); h.absarc(0, hr, r, PI, 0, true); h.lineTo(r, 0); h.lineTo(-r, 0); o.holes.push(h); return ext(o, d) })
const gableG = (w, h, d) => cache(`gable${w}|${h}|${d}`, () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0); return ext(s, d) })
// chibi roof pieces. A curved slab: a box split in 3 along the slope, widths lerped w0 -> w1 (a hip slope tapers), the eave end
// kicked up by `kick` (a gentle sweep). A scallop tile: a shingle with a rounded lower end (24 triangles, unit size, centred).
const kickAt = (z, Lr, kick) => kick * Math.pow(Math.min(1, Math.max(0, (z / Lr - 0.4) / 0.6)), 2)
const slabG = (w0, w1, len, t, kick, Lr, z0) => cache(`slab${w0.toFixed(3)}|${w1.toFixed(3)}|${len.toFixed(3)}|${t}|${kick}|${Lr.toFixed(3)}|${z0}`, () => {
  const g = new THREE.BoxGeometry(1, t, len, 1, 1, 3), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const f = (p.getZ(i) + len / 2) / len, z = z0 + f * len; p.setX(i, p.getX(i) * Math.max(0.002, w0 + (w1 - w0) * f)); p.setY(i, p.getY(i) + t / 2 + kickAt(z, Lr, kick)); p.setZ(i, z) }
  g.computeVertexNormals(); return g })
// The apothecary keeps its shingle directly. It must outlive scratch trims.
const shingles = new Map()
export function tileG(profile) {
  if (shingles.has(profile)) return shingles.get(profile)
  const s = new THREE.Shape()
  if (profile === 'rounded-corner') {
    s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 0.87); s.lineTo(0.46, 0.96); s.lineTo(0.36, 1)
    s.lineTo(-0.36, 1); s.lineTo(-0.46, 0.96); s.lineTo(-0.5, 0.87); s.closePath()
  } else if (profile) { s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 0.6); s.lineTo(0.32, 0.9); s.lineTo(0, 1); s.lineTo(-0.32, 0.9); s.lineTo(-0.5, 0.6); s.lineTo(-0.5, 0) } else { s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 1); s.lineTo(-0.5, 1); s.lineTo(-0.5, 0) }
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
  g.rotateX(Math.PI / 2); g.translate(0, 0.5, -0.5); g.computeVertexNormals()
  shingles.set(profile, g)
  return g
}
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const mat = (x, y, z, yaw = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1))
const rotXm = (a) => new THREE.Matrix4().makeRotationX(a)
// shorthands: a plain box (12 triangles), a cylinder, a coarse ball (no outline unless asked)
const bx = (k, s, p, c, o = {}, geo = BOX) => k.add(geo, p, c, { out: false, hi: 0.08, ...o, scale: s })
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

// a little flower tuft on a surface: two leaf blobs and a blossom
const tuft = (k, x, z, s, y, col = 'f1') => { dot(k, [s * 0.9, s * 0.5, s * 0.8], [x - s * 0.4, y + s * 0.25, z], 'leaf', { lo: LO }); dot(k, [s * 0.8, s * 0.5, s * 0.7], [x + s * 0.4, y + s * 0.25, z + s * 0.2], 'leaf2', { lo: LO }); flower(k, [x, y + s * 0.7, z - s * 0.1], s * 0.75, col) }
// palette defaults every style starts from (a style's colors override them)
export const DEFAULT_COLORS = { wall: '#f4dba8', timber: '#7f4b2b', timberDark: '#5f3821', stone: '#cbb89f', stone2: '#b9a58b', roof: '#4f938b', roof2: '#5aa198', roof3: '#46857e', roofEdge: '#3f7770',
  moss: '#97bd48', moss2: '#86ae3d', door: '#7c4729', doorLine: '#5c3520', knob: '#3f2a20', pane: '#a9d3e2', curtain: '#f4c84c', box: '#94603a', f1: '#f59ab0', f2: '#f7b9c8', eye: '#ffd873',
  leaf: '#6fa547', leaf2: '#86b852', chimney: '#c4ad94', chimney2: '#a99279', urn: '#c9b49b', urnRim: '#b19c83', lamp: '#ffd36a', shutter: '#7c4729', metal: '#4b4038', brass: '#d9a441',
  wood: '#a0683e', wood2: '#8a5634', soil: '#6b4a32', cloth1: '#f7f1e3', cloth2: '#f2c9c6', cloth3: '#cfe0ea' }
// chibi look, per style (style.chibi overrides): everything here is a few extra triangles or free vertex colour
//   overhang  how far the roof reaches past the walls (slope length, room units)   thick  roof slab thickness
//   kick      the eave sweeps up by this much (0 = flat roofs)   scallop  rounded shingle ends   caps  ball finials on ridge ends / corners
//   ao        warm baked shadow under the eaves and at the base (0..1)   warm  warm highlight on roof tops   wallR  wall corner rounding
export const CHIBI = { overhang: 0.17, thick: 0.05, kick: 0.045, scallop: true, caps: true, ao: 0.4, warm: 0.07, wallR: 0.035 }
const DEFAULTS = { archetype: 'cottage', roof: { type: 'gable', rows: 5, tile: 0.12, moss: [], tufts: [] }, timber: { frame: true, posts: [], gable: true }, windows: [], extras: [] }

// ---------- the house frame (context handed to every part / extra) ----------
function context(k, st) {
  const d = houseDims(st), { W, D } = d, ch = { ...CHIBI, ...st.chibi }
  // a face's frame: origin on the wall at (u, y), local +z out of the wall, +x along u
  const face = (f, u, y, out = 0) => f === 'front' ? mat(u, y, D / 2 + out, 0) : f === 'back' ? mat(-u, y, -D / 2 - out, PI)
    : f === 'right' ? mat(W / 2 + out, y, -u, PI / 2) : f === 'left' ? mat(-W / 2 - out, y, u, -PI / 2) : (() => { throw new Error('unknown face ' + f) })()
  // the canonical roof frame: ridge along x (rotated a quarter turn for ridge 'z')
  const canon = d.ridge === 'z' ? mat(0, 0, 0, PI / 2) : new THREE.Matrix4()
  const ang = Math.atan2(d.GH, d.S / 2), L = Math.hypot(d.S / 2, d.GH) + ch.overhang, RL = d.A + 2 * ch.overhang * 0.8, reach = L * Math.cos(ang), t = ch.thick
  return { k, st, ch, ...d, face, canon, ang, L, RL, reach, RLr: Math.max(0.04, RL - 2 * reach), t, kickAt: (z) => kickAt(z, L - 0.03, ch.kick), roofY: (x, z) => roofY(st, x, z) }
}

// ---------- roof ----------
// one slope: M at the ridge point, local +z down the slope on the roof plane, +y out of the roof; w(f) its width at f
// (0 at the ridge .. 1 at the eave). A curved slab (constant width, or a hip's taper), rows of scallop tiles that follow the sweep, moss + tufts.
function slope(c, M, w, o = {}) {
  const { k, t, L, st, ch } = c, R = { ...DEFAULTS.roof, ...st.roof }, rows = R.rows, rl = (L - 0.02) / rows, e = 0.03, kk = (z) => c.kickAt(z), dk = (z) => (kk(z + 0.01) - kk(z - 0.01)) / 0.02
  const aframe = st.archetype === 'aframe', tileProfile = aframe ? 'rounded-corner' : ch.scallop
  k.within(M, () => {
    k.add(slabG(w(0), w(1), L, t, ch.kick, L - e, -e), [0, 0, 0], 'roofEdge', { hi: 0.15 }) // z -e .. L - e, widths lerped
    if (R.tiles !== false) for (let r = 0; r < rows; r++) {
      const f0 = (r + (o.constant ? 0.6 : 0.3)) / rows, ww = w(f0) - (o.constant ? 0.03 : 0.05); if (ww < 0.04) continue
      const n = Math.max(1, Math.round(ww / R.tile)), tw = ww / n, z = -e + 0.01 + rl * (r + 0.55)
      for (let i = 0; i < n + (r % 2); i++) {
        const x = -ww / 2 + tw * (i + (r % 2 ? 0 : 0.5)); if (Math.abs(x) > ww / 2 - 0.005) continue
        bx(k, [tw * (aframe ? 0.975 : 0.92), 0.034, rl * 1.2], [x, t + 0.008 + r * 0.004 + kk(z), z], (i * 2 + r) % 3 === 0 ? 'roof3' : (i + r) % 3 === 1 ? 'roof2' : 'roof', { rot: [0.1 - Math.atan(dk(z)), 0, 0], hi: 0.3, shade: 0.18 }, tileG(tileProfile))
      }
    }
    for (const [x, down, s] of o.moss || []) moss(k, x, down, s, t + 0.034 + kk(down))
    for (const [x, down, s, col] of o.tufts || []) tuft(k, x, down, s, t + 0.034 + kk(down), col)
    if (o.barge) for (const sx of [-1, 1]) k.add(slabG(0.035, 0.035, L - 0.02, 0.035, ch.kick, L - e, 0.0), [sx * (w(1) / 2 - 0.012), -0.012, 0], 'timber', { out: false, hi: 0.1 })
  })
}
function roof(c) {
  const { k, st, top, GH, A, S, ang, RL, RLr, reach, type, ch } = c, R = { ...DEFAULTS.roof, ...st.roof }, Y = top + GH, cap = (x, y, z, r = 0.034) => ch.caps && dot(k, [r, r * 0.9, r], [x, y, z], 'roof3', { out: true, hi: 0.3, lo: [6, 4] })
  const mossOn = (sd, list) => (list || []).filter(m => m[0] === sd).map(([, x, down, s, col]) => [sd > 0 ? x : -x, down, s, col])
  k.within(c.canon, () => {
    if (type === 'hip') {
      k.add(pyr(), [0, top - 0.002, 0], 'wall', { scale: [A, GH * 0.94, S], out: false, hi: 0, shade: 0 }) // the attic under the hips
      for (const sd of [-1, 1]) slope(c, mat(0, Y, 0, sd > 0 ? 0 : PI).multiply(rotXm(ang)), f => RLr + (RL - RLr) * f, { moss: mossOn(sd, R.moss), tufts: mossOn(sd, R.tufts) })
      for (const sx of [-1, 1]) slope(c, mat(sx * RLr / 2, Y, 0, sx * PI / 2).multiply(rotXm(ang)), f => 2 * reach * f)
      bx(k, [RLr + 0.06, 0.05, 0.06], [0, Y + 0.05, 0], 'roof3', { out: true, hi: 0.3 }) // ridge
      for (const sx of [-1, 1]) { cap(sx * RLr / 2, Y + 0.05, 0, 0.04)
        for (const sz of [-1, 1]) { const end = [sx * (RL / 2 - 0.03), Y + 0.06 - (c.L - 0.03) * Math.sin(ang) + ch.kick, sz * (reach - 0.03)]
          beam(k, [sx * RLr / 2, Y + 0.045, 0], end, 0.042, 'roof3', { hi: 0.3, out: true }); cap(end[0], end[1] + 0.012, end[2]) } }
    } else {
      k.add(gableG(S, GH, A - 0.01), [0, top - 0.002, 0], 'wall', { rot: [0, PI / 2, 0], hi: 0.04, shade: 0 }) // the gable ends
      for (const sd of [-1, 1]) slope(c, mat(0, Y, 0, sd > 0 ? 0 : PI).multiply(rotXm(ang)), () => RL, { constant: true, barge: st.archetype !== 'aframe', moss: mossOn(sd, R.moss), tufts: mossOn(sd, R.tufts) })
      if (st.archetype === 'aframe') {
        k.box([RL, 0.055, 0.078], [0, Y + 0.045, 0], 'roof3', { r: 0.01, seg: 1, hi: 0.24 })
        for (const sx of [-1, 1]) {
          const x = sx * (RL / 2 - 0.012)
          k.box([0.085, 0.083, 0.096], [x, Y + 0.052, 0], 'roof2', { r: 0.014, seg: 1 })
          const end = sx * (A / 2 + 0.008), belt = st.timber.beltHeight ?? top
          const beltWidth = S * Math.min(1, 1 - (belt - top) / GH)
          bx(k, [0.034, 0.04, beltWidth], [end, belt, 0], 'timber', { out: true })
          bx(k, [0.026, 0.123, 0.032], [end, Y - 0.096, 0], 'timber', { hi: 0.15 })
          for (const sz of [-1, 1]) {
            beam(k, [x, Y + 0.018, sz * 0.011],
              [x, Y - (c.L - 0.025) * Math.sin(ang) + 0.02, sz * (reach - 0.014)],
              0.056, 'timber', { out: true, hi: 0.17 })
          }
        }
        return
      }
      k.stick([0.04, RL + 0.04], [0, Y + 0.04, 0], 'roof3', { rot: [0, 0, PI / 2], hi: 0.3 }) // ridge roll
      for (const sx of [-1, 1]) cap(sx * (RL / 2 + 0.005), Y + 0.04, 0, 0.042)
      if ({ ...DEFAULTS.timber, ...st.timber }.gable) for (const sx of [-1, 1]) { const x = sx * (A / 2 + 0.004)
        bx(k, [0.036, GH * 0.82, 0.04], [x, top + GH * 0.41, 0], 'timber') // king post
        for (const sz of [-1, 1]) bx(k, [0.03, 0.028, S * 0.42], [x, top + GH * 0.22, sz * S * 0.25], 'timber', { rot: [sz * ang * 0.55, 0, 0] }) } // struts
    }
  })
}

// ---------- walls, timber, door, windows, chimney ----------
function walls(c) {
  const { k, st, W, D, B, H, top, ch } = c, T = { ...DEFAULTS.timber, ...st.timber }, tb = 0.05
  k.box([W + 0.07, B, D + 0.07], [0, B / 2, 0], 'stone', { r: Math.min(0.02, B / 2 - 0.002), seg: 1, shade: 0.2 })
  if (st.archetype === 'aframe') {
    for (const sign of [-1, 1]) {
      for (const u of [-0.21, 0, 0.21]) {
        bx(k, [0.006, B * 0.76, 0.004], [u, B / 2, sign * (D / 2 + 0.035)], 'stone2')
        bx(k, [0.004, B * 0.76, 0.006], [sign * (W / 2 + 0.035), B / 2, u], 'stone2')
      }
    }
  }
  k.box([W, H, D], [0, B + H / 2, 0], 'wall', { r: ch.wallR, seg: 2, belly: 0.025, hi: 0.05, shade: 0.12 })
  if (T.frame !== false) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(k, [tb, H + 0.01, tb], [sx * (W / 2 - tb / 2 + 0.01), B + H / 2, sz * (D / 2 - tb / 2 + 0.01)], 'timber', { out: true })
    for (const sz of [-1, 1]) { bx(k, [W + 0.035, tb, tb], [0, top - tb / 2, sz * (D / 2 - tb / 2 + 0.014)], 'timber', { out: true }); bx(k, [W + 0.02, 0.03, 0.03], [0, B + 0.015, sz * (D / 2 - 0.01)], 'timberDark') }
    for (const sx of [-1, 1]) { bx(k, [tb, tb, D + 0.035], [sx * (W / 2 - tb / 2 + 0.014), top - tb / 2, 0], 'timber', { out: true }); bx(k, [0.03, 0.03, D + 0.02], [sx * (W / 2 - 0.01), B + 0.015, 0], 'timberDark') }
    if (T.belt != null) { for (const sz of [-1, 1]) bx(k, [W + 0.02, 0.03, 0.03], [0, B + T.belt, sz * (D / 2 + 0.004)], 'timber'); for (const sx of [-1, 1]) bx(k, [0.03, 0.03, D + 0.02], [sx * (W / 2 + 0.004), B + T.belt, 0], 'timber') }
  }
  for (const p of T.posts || []) k.within(c.face(p.face, p.u, B + H / 2, 0.006), () => bx(k, [0.045, H - 0.02, 0.03], [0, 0, 0], 'timber'))
}
function door(c) {
  const { k, st, B } = c, o = st.door; if (!o) return
  const w = o.w ?? 0.2, h = o.h ?? 0.2, shape = o.shape || 'arch', hr = shape === 'square' ? h + w / 2 : h, top = h + w / 2
  k.within(c.face(o.face || 'front', o.u ?? 0, B, 0), () => {
    if (shape === 'square') { bx(k, [w, top, 0.03], [0, top / 2, 0.012], 'door', { out: true }); for (const s of [-1, 1]) bx(k, [0.034, top + 0.034, 0.045], [s * (w / 2 + 0.017), (top + 0.034) / 2, 0.016], 'timber', { out: true }); bx(k, [w + 0.1, 0.034, 0.045], [0, top + 0.017, 0.016], 'timber', { out: true }) }
    else { k.add(archG(w, hr, 0.03), [0, 0, 0.012], 'door', { hi: 0.1 }); k.add(archFrameG(w, hr, 0.034, 0.045), [0, 0, 0.016], 'timber', { hi: 0.1 }) }
    const n = o.planks ?? 3; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / (n + 1); bx(k, [0.008, top * 0.9, 0.006], [x, top * 0.45, 0.029], 'doorLine', { hi: 0 }) }
    dot(k, [0.02, 0.02, 0.014], [w * 0.3, h * 0.6, 0.034], 'knob', { lo: [6, 4] }) // a big round knob
    if (o.knocker) {
      const y = h + 0.013
      cy(k, [0.028, 0.01], [0, y, 0.032], 'brass', { rot: [PI / 2, 0, 0] })
      k.add(ring(0.017, 0.004), [0, y - 0.006, 0.04], 'wood2', { out: false })
    }
    if (o.window) { const y = Math.min(top - 0.05, h + 0.045); k.add(ring(0.03, 0.01), [0, y, 0.03], 'curtain', { out: false }); cy(k, [0.024, 0.006], [0, y, 0.027], 'pane', { rot: [PI / 2, 0, 0] }) }
    const ns = o.steps ?? 2; for (let i = 0; i < ns; i++) { const y = B * (1 - i / ns) - 0.015; k.box([w + 0.12 + i * 0.07, 0.03, 0.11], [0, y - B, 0.075 + i * 0.09], o.stepColor || (i % 2 ? 'stone2' : 'stone'), { r: 0.014, seg: 1 }) }
  })
}
function windowAt(c, wd) {
  const { k, B } = c
  k.within(c.face(wd.face, wd.u ?? 0, B + (wd.y ?? 0.27), 0.008), () => {
    if (wd.shape === 'arch') {
      const w = wd.w ?? 0.14, h = wd.h ?? 0.12, y = -(h + w / 2) / 2
      k.add(archFrameG(w, h, 0.022, 0.027), [0, y, 0.013], 'timber')
      k.add(archG(w, h, 0.012), [0, y, 0.012], 'pane', { glow:wd.warm, out: false })
      bx(k, [0.009, h + w / 2, 0.012], [0, 0, 0.023], 'timberDark')
      bx(k, [w, 0.009, 0.012], [0, y + h * 0.65, 0.023], 'timberDark')
      return
    }
    if (wd.shape === 'round') { const r = wd.r ?? 0.04
      k.add(ring(r, r * 0.34), [0, 0, 0.004], 'timber'); cy(k, [r * 0.86, 0.008], [0, 0, -0.002], 'pane', { glow:wd.warm, rot: [PI / 2, 0, 0] })
      bx(k, [0.007, r * 1.7, 0.007], [0, 0, 0.004], 'timberDark', { hi: 0 }); bx(k, [r * 1.7, 0.007, 0.007], [0, 0, 0.004], 'timberDark', { hi: 0 })
      return }
    const w = wd.w ?? 0.18, h = wd.h ?? 0.15, f = 0.036
    bx(k, [w, h, 0.01], [0, 0, 0.002], 'pane', { glow:wd.warm, hi: 0 })
    if (wd.curtains) for (const s of [-1, 1]) k.box([w * 0.3, h * 0.92, 0.012], [s * w * 0.33, 0, 0.01], 'curtain', { r: 0.005, seg: 1, out: false, hi: 0.2, belly: 0.25 })
    bx(k, [0.012, h, 0.01], [0, 0, 0.012], 'timberDark', { hi: 0 }); bx(k, [w, 0.012, 0.01], [0, h * 0.1, 0.012], 'timberDark', { hi: 0 })
    for (const s of [-1, 1]) { bx(k, [f, h + f * 1.6, 0.034], [s * (w / 2 + f / 2 - 0.002), 0, 0.012], 'timber', { out: true }); bx(k, [w + f * 1.6, f, 0.034], [0, s * (h / 2 + f / 2 - 0.002), 0.012], 'timber', { out: true }) }
    if (wd.shutters) for (const s of [-1, 1]) { const sw = w * 0.3; k.box([sw, h + 0.03, 0.02], [s * (w / 2 + f + sw / 2 - 0.004), 0, 0.012], wd.shutterColor || 'shutter', { r: 0.006, seg: 1, hi: 0.12 }); bx(k, [sw * 0.5, 0.01, 0.01], [s * (w / 2 + f + sw / 2 - 0.004), h * 0.1, 0.026], 'doorLine', { hi: 0 }) }
    if (wd.box) EXTRAS.flowerBox(c, { w: w + 0.09, y: -h / 2 - 0.05 })
  })
}
function chimney(c) {
  const { k, st, top, GH } = c, o = st.chimney; if (!o) return
  const x = o.x, z = o.z, ry = c.roofY(x, z), ct = top + GH + (o.above ?? 0.2), w = o.w ?? 0.13
  k.box([w, ct - ry + 0.04, w], [x, (ry - 0.04 + ct) / 2, z], 'chimney', { r: 0.016, seg: 1, hi: 0.1, shade: 0.2 })
  if (o.square) {
    const rim = w * 1.35, lip = rim * 0.24, y = ct + 0.013
    for (const sign of [-1, 1]) {
      bx(k, [rim, 0.044, lip], [x, y, z + sign * (rim - lip) / 2], 'chimney2', { out: true })
      bx(k, [lip, 0.044, rim - 2 * lip], [x + sign * (rim - lip) / 2, y, z], 'chimney2', { out: true })
    }
    bx(k, [rim - 2 * lip, 0.009, rim - 2 * lip], [x, ct, z], 'timberDark')
    return
  }
  cy(k, [w * 0.78, 0.045], [x, ct + 0.005, z], 'chimney2', { n: 12, out: true }) // a round cap
  cy(k, [w * 0.5, 0.02], [x, ct + 0.03, z], 'knob', { n: 10 })
}

// ---------- extras: pluggable dressing, each (ctx, entry) in house room units ----------
export const EXTRAS = {
  millWorkshop(c) {
    const { k, W } = c, start = W/2, end = start + .61
    // The lean-to uses the cottage's own shingle profile and colours.
    const pitch = .315, L = .607
    const shed = { ...c, L, st:{...c.st,roof:{...c.st.roof,rows:5,tile:.11}},
      kickAt:z=>kickAt(z,L-.03,c.ch.kick) }
    slope(shed, mat(start+.093,.579,.147,PI/2).multiply(rotXm(pitch)),()=>.53,{constant:true,barge:true})
    bx(k,[.108,.043,.49],[start+.042,.581,.147],'roofEdge',{rot:[0,0,-pitch]})
    for (const z of [-.065,.352]) {
      beam(k,[start,.59,z],[end+.047,.382,z],.042,'#804221',{out:true})
      for (const x of [start+.018,end]) {
        const high = x===end ? .4 : .59
        bx(k,[.045,high+.052,.046],[x,(high-.052)/2,z],'#a4572b',{out:true})
        beam(k,[x,high-.159,z],[x+(x===end?-.12:.115),high+(x===end?.025:-.061),z],.029,'#a4572b')
      }
    }
    for(let j=0;j<5;j++) bx(k,[.579,.082,.032],[start+.306,.02+.083*j,-.06],j%2?'#ab6131':'#ba733e')
    // Fill the wedge beneath the rafters with vertical planks.
    for(let i=0;i<9;i++){
      const h=.196-i*.021
      bx(k,[.065,h,.032],[start+.037+i*.066,.39+h/2,-.06],i%2?'#ab6131':'#ba733e')
    }
    for(const z of [.012,.276]) bx(k,[.038,.39,.033],[end,.188,z],'#a4572b')
    for(const y of [.08,.315]) bx(k,[.037,.042,.425],[end,y,.141],'#804221')
    bx(k,[.656,.093,.452],[start+.305,-.032,.142],'#804221')
    // The little seat and pair of mugs fit under the existing window box.
    bx(k,[.205,.021,.088],[.169,.078,.408],'#a4572b',{out:true})
    for(const x of [.098,.24]) bx(k,[.026,.075,.063],[x,.042,.408],'#804221')
    for(const [x,col] of [[.125,'#ffedbc'],[.214,'#c36c48']]){
      cy(k,[.022,.04],[x,.108,.408],col)
      cy(k,[.018,.002],[x,.128,.408],'#804221')
      k.add(ring(.012,.0038),[x+.021,.11,.408],col,{out:false})
    }
    for(const x of [.316,.373]){
      cy(k,[.024,.073],[x,.049,.404],'#805035')
      cy(k,[.027,.012],[x,.086,.404],'#a4572b')
      cy(k,[.021,.002],[x,.093,.404],'#804221')
      dot(k,[.025,.022,.04],[x,.029,.424],'#71422e',{lo:LO})
    }
    // Individual warm limestone blocks and a low return along the end wall.
    for(const [x,w] of [[-.43,.115],[-.334,.067],[.018,.13],[.146,.115],[.278,.135],[.414,.118]]){
      k.box([w,.077,.064],[x,.043,.374],x<0||x>.2?'#c2b394':'#d6c6a7',{r:.011,seg:1,out:false})
    }
    for(let i=0;i<5;i++)k.box([.121,.092,.054],[.534+.124*i,-.029,.362],i%2?'#c1af90':'#dac5a3',{r:.01,seg:1,out:false})
    // Clusters of pink and buttercream flowers in the existing window box.
    for(let i=0;i<5;i++){
      const x=.122+.058*i,y=.266+.017*Math.sin(2.4*i)
      for(let j=0;j<5;j++){
        const a=j*PI*2/5
        dot(k,[.014,.014,.011],[x+.016*Math.sin(a),y+.016*Math.cos(a),.444],['#fff0bf','#f79c92','#ffd66a','#fff1ce','#f98f87'][i])
      }
      dot(k,[.011,.01,.009],[x,y,.455],'#efae38')
    }
    // Ivy on the corner, with small moss patches following the stone footings.
    let last = [-.457,.018,.379]
    for(let i=0;i<10;i++){
      const x=-.45+.019*Math.sin(i*1.23), y=.055+i*.047, side=i%2?1:-1
      const p=[x,y,.379]
      beam(k,last,p,.009,'#64742f')
      dot(k,[.032,.044,.015],[x+.024*side,y-.012,.392],i%3?'leaf':'leaf2',{lo:LO,rot:[0,0,side*.74]})
      dot(k,[.024,.034,.014],[x-.02*side,y-.026,.41],i%2?'#76953c':'#9cb54c',{lo:LO,rot:[0,0,-side*.66]})
      last=p
    }
    for(const x of [-.46,-.414,-.353,.01,.048,.421,.466,1.055])
      dot(k,[.039,.02+.009*Math.sin(x*47),.032],[x,.032,.378],'#91a647',{lo:LO})
  },
  acornEaves({k,D,top}) {
    // Brackets carry a light extension above the rain stops, without posts in the walk.
    for(const side of [-1,1]){
      const x=side*.349
      beam(k,[x,top-.27,D/2],[x,top-.133,.547],.027,'timber')
      bx(k,[.032,.032,.37],[x,top-.12,.486],'timberDark')
    }
    for(let j=0;j<3;j++)bx(k,[.87,.024,.113],[0,top-.069-j*.011,.444+j*.087],['roof3','roof','roof2'][j],{rot:[.14,0,0]})
    bx(k,[.89,.029,.036],[0,top-.114,.666],'roofEdge')
    for(const [x,y] of [[-.315,.057],[.322,.046]]){
      dot(k,[.039,.048,.039],[x,y,.367],'wood',{lo:LO,out:true})
      dot(k,[.045,.026,.045],[x,y+.031,.367],'timberDark',{lo:LO})
      beam(k,[x,y+.051,.367],[x+.012,y+.074,.367],.01,'timber')
    }
    for(let i=-2;i<=2;i++)k.cone([.029,.047],[i*.096,top-.144,.669],['#e68163','#f6c868','#8bc4bb','#f6c868','#e68163'][i+2],{n:5,rot:[PI,0,0],out:false})
  },
  // a flower box under a window (used inside a window's frame: local +z out of the wall)
  flowerBox(c, { w = 0.26, y = -0.13 } = {}) { const { k } = c
    k.box([w, 0.06, 0.07], [0, y, 0.045], 'box', { r: 0.01, seg: 1, hi: 0.1 }); bx(k, [w + 0.01, 0.012, 0.075], [0, y + 0.034, 0.045], 'timberDark')
    for (let i = 0; i < 6; i++) { const x = -w / 2 + 0.03 + i * (w - 0.06) / 5; dot(k, [0.026, 0.02, 0.024], [x, y + 0.045, 0.05 + (i % 2) * 0.012], i % 2 ? 'leaf2' : 'leaf', { lo: LO })
      flower(k, [x + 0.008, y + 0.07 + (i % 2) * 0.008, 0.055 + ((i + 1) % 2) * 0.012], 0.026, i % 3 ? 'f1' : 'f2') } },
  urn(c, { at }) { const { k } = c, [x, z] = at
    k.pill([0.055, 0.1], [x, 0.05, z], 'urn', { bevel: 0.3, seg: 8, belly: 0.18, shade: 0.2 }); k.pill([0.034, 0.05], [x, 0.12, z], 'urnRim', { bevel: 0.25, seg: 8, out: false }); k.pill([0.045, 0.02], [x, 0.15, z], 'urn', { bevel: 0.4, seg: 8 }) },
  bushes(c, { at }) { for (const [x, z, yaw = 0] of at) c.k.use('bush', mat(x, 0, z, yaw), { lo: [7, 4] }) },
  flowers(c, { at }) {
    const { k, st } = c
    for (const [x, z, col = 'f1'] of at) {
      dot(k, [0.03, 0.03, 0.03], [x, 0.02, z], 'leaf', { lo: LO })
      if (st.archetype === 'aframe') {
        dot(k, [0.023, 0.014, 0.015], [x - 0.022, 0.016, z + 0.009], 'leaf2', { rot: [0.2, 0.62, 0.25] })
        for (let i = 0; i < 5; i++) {
          const a = i * PI * 0.4
          dot(k, [0.009, 0.007, 0.009], [x + 0.011 * Math.cos(a), 0.05, z + 0.011 * Math.sin(a)], col)
        }
        dot(k, [0.008, 0.006, 0.008], [x, 0.056, z], 'eye')
      } else flower(k, [x, 0.05, z], 0.026, col)
    }
  },
  // a little hanging nameplate (a board on two short chains, with a heart-ish dot) beside the door
  nameplate(c, { face = 'front', u = 0, y = 0.3, color = 'wood' }) { const { k, B } = c
    k.within(c.face(face, u, B + y, 0), () => {
      k.box([0.1, 0.05, 0.016], [0, 0, 0.012], color, { r: 0.006, seg: 1, hi: 0.15, out: true }); dot(k, [0.011, 0.011, 0.006], [0, 0, 0.022], 'f1', { lo: [5, 3] })
      for (const sx of [-1, 1]) bx(k, [0.006, 0.03, 0.006], [sx * 0.04, 0.04, 0.008], 'metal') }) },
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
  woodpile(c, { at, yaw = 0 }) {
    const { k } = c
    k.within(mat(at[0], 0, at[1], yaw), () => {
      for (let row = 0; row < 4; row++) {
        const count = [4, 3, 3, 2][row]
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * 0.066 + (row === 2 ? -0.02 : 0)
          const y = 0.039 + row * 0.054, z = ((i + 2 * row) % 3 - 1) * 0.009, r = 0.034 + ((i + row) % 3) * 0.003
          cy(k, [r, 0.16], [x, y, z], (i + row) % 2 ? 'wood2' : 'timberDark', { rot: [PI / 2, 0, 0], n: 8 })
          cy(k, [r * 0.81, 0.006], [x, y, z + 0.082], 'wood', { rot: [PI / 2, 0, 0], n: 8, hi: 0.23 })
          k.add(ring(r * 0.49, 0.0018), [x + 0.003, y, z + 0.086], 'wood2', { out: false })
        }
      }
    })
  },
  stoop(c, { w = 0.35 }) {
    const { k, D } = c
    k.box([w, 0.045, 0.15], [0, 0.069, D / 2 + 0.08], 'wood', { r: 0.01, seg: 1 })
    for (const x of [-w * 0.37, w * 0.37]) bx(k, [0.034, 0.055, 0.041], [x, 0.028, D / 2 + 0.124], 'wood2')
    for (const z of [0.062, 0.111]) bx(k, [w * 0.97, 0.002, 0.004], [0, 0.092, D / 2 + z], 'wood2')
  },
  wallPlanter(c, { u, y, w }) {
    c.k.within(c.face('front', u, c.B, 0), () => EXTRAS.flowerBox(c, { w, y }))
  },
  birdhouse(c, { u, y }) {
    const { k, B } = c
    k.within(c.face('front', u, B + y), () => {
      bx(k, [0.027, 0.105, 0.017], [0, 0.046, 0.008], 'timberDark')
      beam(k, [0, 0.09, 0.017], [0, 0.048, 0.112], 0.018, 'timberDark')
      beam(k, [0, 0.06, 0.11], [0, 0.022, 0.11], 0.009, 'metal')
      k.box([0.105, 0.104, 0.083], [0, -0.062, 0.108], 'wood', { r: 0.008, seg: 1 })
      k.add(gableG(0.105, 0.04, 0.081), [0, -0.011, 0.108], 'wood')
      for (const side of [-1, 1]) {
        bx(k, [0.081, 0.017, 0.108], [side * 0.028, 0.015, 0.11], 'wood2', { rot: [0, 0, -side * 0.6], out: true })
      }
      cy(k, [0.017, 0.005], [0, -0.046, 0.152], 'timberDark', { rot: [PI / 2, 0, 0] })
      cy(k, [0.005, 0.029], [0, -0.079, 0.158], 'timber', { rot: [PI / 2, 0, 0] })
    })
  },
  roofLaundry(c, { side, across, y, from, to, cloths }) {
    const { k, D } = c
    const x = side * across, z0 = from * D, z1 = to * D
    const rope = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9
      return [x, y - 0.028 * 4 * t * (1 - t), THREE.MathUtils.lerp(z0, z1, t)]
    })
    for (let i = 1; i < rope.length; i++) beam(k, rope[i - 1], rope[i], 0.008, 'wood2')
    for (const z of [z0, z1]) cy(k, [0.013, 0.073], [x - side * 0.029, y, z], 'wood', { rot: [0, 0, PI / 2] })
    cloths.forEach((col, i) => {
      const [px, top, z] = rope[1 + i * 3], w = [0.113, 0.16, 0.087][i], h = [0.14, 0.18, 0.114][i]
      const angle = 0.42
      k.box([0.016, h, w], [px + side * h * Math.sin(angle) / 2, top - h * Math.cos(angle) / 2, z + 0.028], col,
        { r: 0.006, seg: 1, belly: 0.14, rot: [0, 0, side * angle] })
      for (const peg of [-1, 1]) bx(k, [0.019, 0.022, 0.009], [px, top + 0.001, z + 0.028 + peg * w * 0.38], 'wood')
    })
  },
  // a washing line between two posts with cloths pegged on it
  laundry(c, { from, to, h = 0.42, cloths = ['cloth1', 'cloth2', 'cloth3'] }) { const { k } = c
    for (const [x, z] of [from, to]) { bx(k, [0.025, h, 0.025], [x, h / 2, z], 'timber', { out: true }); bx(k, [0.06, 0.018, 0.018], [x, h - 0.02, z], 'timber') }
    beam(k, [from[0], h - 0.03, from[1]], [to[0], h - 0.03, to[1]], 0.006, 'cloth1')
    const dx = to[0] - from[0], dz = to[1] - from[1], yaw = Math.atan2(dx, dz), n = cloths.length
    cloths.forEach((col, i) => { const f = (i + 0.75) / (n + 0.5), w = 0.09 + (i % 2) * 0.03, hh = 0.11 + ((i + 1) % 2) * 0.03
      k.within(mat(from[0] + dx * f, h - 0.035 - hh / 2, from[1] + dz * f, yaw), () => k.box([0.01, hh, w], [0, 0, 0], col, { r: 0.004, seg: 1, belly: 0.1, rot: [0.04 * (i % 2 ? 1 : -1), 0, 0] })) }) },
  // a small gabled dormer with a round window, on a main roof slope (slope 1 / -1 as in roof.moss; x along the ridge)
  dormer(c, { slope: sd = 1, x = 0, w = 0.2, h = 0.11, rise = 0.08, down, arch = false }) { const { k, S, GH, top } = c, kk = GH / (S / 2)
    const zf = down != null ? down : S / 2 * 0.8, y0 = top + GH - zf * kk + 0.085, dd = zf + 0.02 // the front stands proud of the tiles
    k.within(c.canon.clone().multiply(mat(sd > 0 ? x : -x, 0, 0, sd > 0 ? 0 : PI)), () => {
      k.box([w, h + 0.12, dd], [0, y0 + (h + 0.12) / 2 - 0.12, zf - dd / 2], 'wall', { r: 0.012, seg: 1, hi: 0.05 })
      k.add(gableG(w, rise, 0.02), [0, y0 + h, zf - 0.01], 'wall', { hi: 0.04 })
      const a2 = Math.atan2(rise, w / 2), l2 = Math.hypot(w / 2, rise) + 0.05
      for (const s of [-1, 1]) k.within(mat(0, y0 + h + rise, zf - dd / 2, s * PI / 2).multiply(rotXm(a2)), () => {
        k.box([dd + 0.07, 0.045, l2], [0, 0.022, l2 / 2 - 0.02], 'roof2', { r: 0.014, seg: 1, hi: 0.3 }) })
      for (const s of [-1, 1]) bx(k, [0.025, h + 0.06, 0.025], [s * (w / 2 - 0.004), y0 + h / 2 - 0.03, zf + 0.004], 'timber')
      bx(k, [w + 0.02, 0.025, 0.03], [0, y0 - 0.005, zf + 0.006], 'timber')
      if (arch) {
        const width = w * 0.48, height = h * 0.47, z = zf + 0.021
        k.add(archFrameG(width, height, 0.012, 0.018), [0, y0 + 0.012, z], 'timber', { out: false })
        k.add(archG(width, height, 0.008), [0, y0 + 0.012, z], 'pane', { out: false })
        bx(k, [0.008, height + width / 2, 0.009], [0, y0 + 0.012 + (height + width / 2) / 2, z + 0.008], 'timberDark')
        bx(k, [width, 0.008, 0.009], [0, y0 + height * 0.75, z + 0.008], 'timberDark')
        return
      }
      const r = Math.min(w, h) * 0.32; k.within(mat(0, y0 + h * 0.5, zf + 0.012), () => { k.add(ring(r, r * 0.3), [0, 0, 0], 'timber'); cy(k, [r * 0.86, 0.008], [0, 0, -0.004], 'pane', { rot: [PI / 2, 0, 0] }) })
    }) },
  // a weathervane on the ridge (x along the ridge): pole, arrow and a little rooster
  weathervane(c, { x = 0 }) { const { k, top, GH } = c, Y = top + GH + 0.04
    k.within(c.canon, () => { bx(k, [0.012, 0.16, 0.012], [x, Y + 0.08, 0], 'metal'); bx(k, [0.12, 0.008, 0.008], [x, Y + 0.12, 0], 'metal'); k.add(pyr(), [x + 0.06, Y + 0.12, 0], 'metal', { rot: [0, 0, -PI / 2], scale: [0.025, 0.03, 0.012] })
      dot(k, [0.03, 0.025, 0.012], [x, Y + 0.18, 0], 'metal', { lo: LO }); dot(k, [0.014, 0.016, 0.01], [x + 0.025, Y + 0.205, 0], 'metal'); bx(k, [0.02, 0.035, 0.008], [x - 0.03, Y + 0.2, 0], 'metal', { rot: [0, 0, 0.4] }) }) },
}

// ---------- vertex-colour finish (free in draw calls): warm AO under the eaves and at the base, warm light on roof tops ----------
// Runs over the parts added so far: a vertex on a non-up-facing surface close under the roof plane, or near the ground, is darkened
// toward a warm brown; up-facing vertices above the walls pick up a warm highlight that grows toward the ridge.
function finish(c, from) {
  const { k, st, top, GH, B, ch } = c, ao = ch.ao, warm = ch.warm
  for (const part of k.parts.slice(from)) { const g = part.geo, p = g.attributes.position, n = g.attributes.normal, col = g.attributes.color
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i); let f = 1, tr = 1, tb = 1
      if (ny < 0.5 && ao) { const d = c.roofY(x, z) - y, e = d > -0.005 && d < 0.17 ? Math.pow(1 - Math.max(0, d) / 0.17, 2) : 0, base = y < B + 0.14 ? Math.pow(1 - Math.max(0, y - B) / 0.14, 2) * 0.7 : 0, a = Math.min(0.7, ao * Math.max(e, base)); f = 1 - a; tr = 1 - a * 0.1; tb = 1 - a * 0.35 }
      else if (ny >= 0.4 && warm && y > top + 0.005) { const u = 0.5 + 0.5 * Math.min(1, (y - top) / GH); f = 1 + warm * u; tr = 1 + warm * u * 0.1; tb = 1 - warm * u * 0.7 }
      col.setXYZ(i, Math.min(0.97, col.getX(i) * f * tr), Math.min(0.94, col.getY(i) * f), Math.min(0.88, col.getZ(i) * f * tb))
    } }
}

// Both timber house archetypes use the same wall, window, and dressing builders.
function buildTimberHouse(k, st) {
  const c = context(k, st), from = k.parts.length
  walls(c)
  roof(c)
  door(c)
  for (const w of st.windows) windowAt(c, w)
  chimney(c)
  for (const e of st.extras) {
    const build = EXTRAS[e.type]
    if (!build) throw new Error('unknown house extra ' + e.type)
    build(c, e)
  }
  finish(c, from)
  const [sw, sd] = st.shadow || [c.W + 0.35, c.D + 0.35]
  k.shadow(sw, sd)
}

export const ARCHETYPES = { cottage: buildTimberHouse, aframe: buildTimberHouse }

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

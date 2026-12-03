// The teal flower-box cottage (KT-approved concept: studio/teal-house-studio-*.jpg, the first house on
// village-houses-hiproof-variations.jpg). A village house of its own shape, in the same chibi language as her round
// cottage and Pip's dog house: a stubby cream-plaster box on a stone plinth, dark timber posts and beams, a chunky
// gabled teal tile roof with moss cushions, a brown arched plank door with stone steps, a porthole, a gable window
// with yellow curtains over a pink flower box, a stone chimney, a little urn and a couple of bushes.
// Room units like every prop (y up, base on y = 0, front door facing +z); outdoors it is placed at HOME_S (1.25).
// Bakes to one toon mesh + one outline hull + one contact shadow (3 draw calls, like any catalog prop).
// Review it alone: /propstudio.html?id=tealHouse&her=0
import * as THREE from 'three'
import { defineProp, makeProp } from '../kit.js'
import './house.js' // bush

const PI = Math.PI
const LO = [6, 4] // moss / flower / leaf balls: tiny, so a coarse sphere reads the same and keeps the house light
// placement matrix: position + yaw
const mat = (x, y, z, yaw = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1))
// a gable end: a triangle (base w, rise h) in the x/y plane, extruded d along z and centred on z
const gableGeo = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g }
// a light ring (the kit's torus is 10 x 28: too fine for a porthole seen from the path)
const BOX = new THREE.BoxGeometry(1, 1, 1)
const ringGeo = new Map(), lowRing = (r, t) => { const k = r + '|' + t; if (!ringGeo.has(k)) ringGeo.set(k, new THREE.TorusGeometry(r, t, 5, 14)); return ringGeo.get(k) }
// a cheap four-petal flower facing up
function flower(k, pos, r, petal, eye = 'eye') {
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + 0.4; k.ball([r * 0.5, r * 0.22, r * 0.36], [pos[0] + Math.sin(a) * r * 0.55, pos[1], pos[2] + Math.cos(a) * r * 0.55], petal, { rot: [0, a, 0], out: false, lo: LO }) }
  k.ball([r * 0.32, r * 0.24, r * 0.32], [pos[0], pos[1] + r * 0.1, pos[2]], eye, { out: false, lo: LO })
}
// a soft moss cushion lying on a surface (local y up): a few flattened blobs
function moss(k, x, z, s, y = 0) {
  ;[[0, 0, 1, 'moss'], [0.55, 0.25, 0.7, 'moss2'], [-0.5, 0.3, 0.65, 'moss2'], [0.1, -0.5, 0.6, 'moss']].forEach(([dx, dz, r, c]) =>
    k.ball([s * r, s * r * 0.32, s * r * 0.9], [x + dx * s, y + s * r * 0.12, z + dz * s], c, { lo: LO, hi: 0.3 }))
}

defineProp('tealHouse', { name: 'Teal flower-box cottage', size: [0.98, 1.12, 0.84], tags: ['outdoor', 'building'],
  pal: { plaster: '#f4dba8', timber: '#7f4b2b', timberDark: '#5f3821', stone: '#cbb89f', stone2: '#b9a58b', roof: '#4f938b', roof2: '#5aa198', roof3: '#46857e', roofEdge: '#3f7770',
    moss: '#97bd48', moss2: '#86ae3d', door: '#7c4729', doorLine: '#5c3520', knob: '#3f2a20', pane: '#a9d3e2', curtain: '#f4c84c', box: '#94603a',
    f1: '#f59ab0', f2: '#f7b9c8', eye: '#ffd873', leaf: '#6fa547', leaf2: '#86b852', chimney: '#c4ad94', chimney2: '#a99279', urn: '#c9b49b', urnRim: '#b19c83' },
  opts: { chimney: true, urn: true, bushes: true, shadow: false } }, (k, o) => {
  const W = 0.8, D = 0.62, B = 0.05, H = 0.46, top = B + H, GH = 0.3, ang = Math.atan2(GH, D / 2) // body, gable rise, roof pitch
  const fz = D / 2, fx = W / 2, tb = 0.045 // front face z, gable face x, timber size
  // stone plinth and the plaster box (a soft drum of a box: slightly bellied, very round edges like her cottage)
  k.box([W + 0.06, B, D + 0.06], [0, B / 2, 0], 'stone', { r: 0.016, seg: 2, shade: 0.2 })
  k.box([W, H, D], [0, B + H / 2, 0], 'plaster', { r: 0.02, seg: 2, belly: 0.015, hi: 0.05, shade: 0.12 })
  k.add(gableGeo(D, GH, W - 0.01), [0, top - 0.002, 0], 'plaster', { rot: [0, PI / 2, 0], hi: 0.04, shade: 0 }) // the attic under the roof, gables at +-x
  // timber frame: corner posts, a top plate and sill round the walls, a mid post on the front and the gable's king post + tie beam
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box([tb, H + 0.01, tb], [sx * (fx - tb / 2 + 0.008), B + H / 2, sz * (fz - tb / 2 + 0.008)], 'timber', { r: 0.008, seg: 1, hi: 0.08 })
  for (const sz of [-1, 1]) { k.box([W + 0.03, tb, tb], [0, top - tb / 2, sz * (fz - tb / 2 + 0.012)], 'timber', { r: 0.008, seg: 1 }); k.box([W + 0.02, 0.03, 0.03], [0, B + 0.015, sz * (fz - 0.01)], 'timberDark', { r: 0.006, seg: 1, out: false }) }
  for (const sx of [-1, 1]) {
    k.box([tb, tb, D + 0.03], [sx * (fx - tb / 2 + 0.012), top - tb / 2, 0], 'timber', { r: 0.008, seg: 1, out: false })
    k.box([0.03, 0.03, D + 0.02], [sx * (fx - 0.01), B + 0.015, 0], 'timberDark', { r: 0.006, seg: 1, out: false })
    k.box([0.034, GH * 0.82, 0.04], [sx * (fx + 0.004), top + GH * 0.41, 0], 'timber', { r: 0.007, seg: 1, out: false }) // king post
    for (const sz of [-1, 1]) k.box([0.03, 0.028, D * 0.42], [sx * (fx + 0.004), top + GH * 0.22, sz * D * 0.25], 'timber', { r: 0.006, seg: 1, out: false, rot: [sz * ang * 0.55, 0, 0] }) // struts
  }
  k.box([0.04, H - 0.02, 0.03], [0.27, B + H / 2, fz + 0.006], 'timber', { r: 0.007, seg: 1, out: false }) // the front's mid post
  // roof: two puffy teal slabs meeting at a rounded ridge, rows of chunky rounded tiles, a darker eave edge, moss cushions
  const L = Math.hypot(D / 2, GH) + 0.13, t = 0.045, RL = W + 0.16
  for (const sd of [-1, 1]) {
    const e = 0.03, cz = sd * (Math.cos(ang) * (L / 2 - e)) + sd * Math.sin(ang) * t / 2, cy = top + GH - Math.sin(ang) * (L / 2 - e) + Math.cos(ang) * t / 2
    k.box([RL, t, L], [0, cy, cz], 'roofEdge', { rot: [sd * ang, 0, 0], r: 0.018, seg: 1, hi: 0.15 })
    k.within(new THREE.Matrix4().makeTranslation(0, cy, cz).multiply(new THREE.Matrix4().makeRotationX(sd * ang)), () => {
      const at = (u, y, x) => [x, y, sd * u], rows = 5, cols = 8, tw = RL / cols, tl = (L - 0.02) / rows
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols + (r % 2); i++) {
        const x = -RL / 2 + tw * (i + (r % 2 ? 0 : 0.5)); if (Math.abs(x) > RL / 2 - 0.02) continue
        k.add(BOX, at(-L / 2 + 0.01 + tl * (r + 0.55), t / 2 + 0.006 + r * 0.004, x), (i * 2 + r) % 3 === 0 ? 'roof3' : (i + r) % 3 === 1 ? 'roof2' : 'roof', { scale: [tw * 0.86, 0.03, tl * 1.12], rot: [sd * 0.12, 0, 0], hi: 0.3, shade: 0.18, out: false })
      }
      const my = t / 2 + 0.032
      if (sd > 0) { moss(k, at(-0.03, 0, -0.22)[0], at(-0.03, 0, 0)[2], 0.075, my); moss(k, at(0.14, 0, 0.12)[0], at(0.14, 0, 0)[2], 0.07, my); moss(k, at(-0.15, 0, 0.3)[0], at(-0.15, 0, 0)[2], 0.05, my); moss(k, at(0.17, 0, -0.38)[0], at(0.17, 0, 0)[2], 0.045, my) }
      else { moss(k, at(0.02, 0, 0.12)[0], at(0.02, 0, 0)[2], 0.07, my); moss(k, at(-0.12, 0, -0.26)[0], at(-0.12, 0, 0)[2], 0.05, my) }
    })
  }
  k.stick([0.03, RL + 0.03], [0, top + GH + 0.035, 0], 'roof3', { rot: [0, 0, PI / 2], hi: 0.3 }) // ridge roll
  for (const sx of [-1, 1]) for (const sd of [-1, 1]) // barge boards along the gable edges
    k.box([0.03, 0.035, L - 0.02], [sx * (RL / 2 - 0.01), top + GH - Math.sin(ang) * (L / 2 - 0.04) - 0.012, sd * Math.cos(ang) * (L / 2 - 0.04)], 'timber', { rot: [sd * ang, 0, 0], r: 0.008, seg: 1, out: false })
  // stone chimney through the back slope, a darker cap
  if (o.chimney) { const cx = -0.22, czc = -0.12, ry = top + GH - Math.abs(czc) * GH / (D / 2)
    k.box([0.13, top + GH + 0.2 - ry + 0.04, 0.13], [cx, (ry - 0.04 + top + GH + 0.2) / 2, czc], 'chimney', { r: 0.014, seg: 1, hi: 0.1, shade: 0.2 })
    k.box([0.16, 0.04, 0.16], [cx, top + GH + 0.2, czc], 'chimney2', { r: 0.012, seg: 1 })
    k.box([0.1, 0.02, 0.1], [cx, top + GH + 0.222, czc], 'knob', { r: 0.006, seg: 1, out: false }) }
  // front door: a brown arched plank door in a timber arch, a knob and a little round window; two stone steps
  const dx = -0.12, dw = 0.2, dh = 0.2
  k.arch(dw, dh, 0.03, [dx, B, fz - 0.004], 'door')
  for (const x of [-0.05, 0, 0.05]) k.box([0.007, dh + 0.06, 0.006], [dx + x, B + (dh + 0.06) / 2, fz + 0.027], 'doorLine', { r: 0.002, seg: 1, out: false, hi: 0 })
  k.archFrame(dw, dh, 0.028, 0.04, [dx, B, fz + 0.004], 'timber')
  k.ball([0.014, 0.014, 0.01], [dx + 0.06, B + 0.13, fz + 0.033], 'knob', { out: false, lo: LO })
  k.add(lowRing(0.026, 0.008), [dx, B + 0.24, fz + 0.03], 'curtain', { out: false })
  k.pill([0.021, 0.006], [dx, B + 0.24, fz + 0.026], 'pane', { rot: [PI / 2, 0, 0], bevel: 0, seg: 10, out: false })
  k.box([0.3, 0.03, 0.1], [dx, B - 0.015, fz + 0.07], 'stone', { r: 0.012, seg: 1 })
  k.box([0.36, 0.028, 0.1], [dx, 0.014, fz + 0.15], 'stone2', { r: 0.012, seg: 1 })
  // porthole on the front, right of the door
  k.add(lowRing(0.042, 0.013), [0.12, B + 0.27, fz + 0.012], 'timber')
  k.pill([0.036, 0.008], [0.12, B + 0.27, fz + 0.006], 'pane', { rot: [PI / 2, 0, 0], bevel: 0, seg: 12, out: false })
  k.box([0.006, 0.07, 0.006], [0.12, B + 0.27, fz + 0.012], 'timberDark', { r: 0.002, seg: 1, out: false, hi: 0 })
  k.box([0.07, 0.006, 0.006], [0.12, B + 0.27, fz + 0.012], 'timberDark', { r: 0.002, seg: 1, out: false, hi: 0 })
  // gable window (+x) with yellow curtains and a pink flower box; a smaller curtained window on the back
  const win = (m, w, h, box) => k.within(m, () => {
    k.box([w, h, 0.01], [0, 0, 0.002], 'pane', { r: 0.003, seg: 1, out: false, hi: 0 })
    for (const s of [-1, 1]) k.box([w * 0.3, h * 0.92, 0.012], [s * w * 0.33, 0, 0.01], 'curtain', { r: 0.008, seg: 1, out: false, hi: 0.2, belly: 0.25 })
    k.box([0.01, h, 0.01], [0, 0, 0.012], 'timberDark', { r: 0.002, seg: 1, out: false, hi: 0 }); k.box([w, 0.01, 0.01], [0, h * 0.1, 0.012], 'timberDark', { r: 0.002, seg: 1, out: false, hi: 0 })
    for (const s of [-1, 1]) { k.box([0.03, h + 0.05, 0.03], [s * (w / 2 + 0.012), 0, 0.012], 'timber', { r: 0.006, seg: 1, out: false }); k.box([w + 0.07, 0.03, 0.03], [0, s * (h / 2 + 0.012), 0.012], 'timber', { r: 0.006, seg: 1, out: false }) }
    if (box) { const bw = w + 0.08, by = -h / 2 - 0.05
      k.box([bw, 0.06, 0.07], [0, by, 0.045], 'box', { r: 0.01, seg: 1, hi: 0.1 })
      k.box([bw + 0.01, 0.012, 0.075], [0, by + 0.034, 0.045], 'timberDark', { r: 0.004, seg: 1, out: false })
      for (let i = 0; i < 6; i++) { const x = -bw / 2 + 0.03 + i * (bw - 0.06) / 5; k.ball([0.024, 0.02, 0.022], [x, by + 0.045, 0.05 + (i % 2) * 0.012], i % 2 ? 'leaf2' : 'leaf', { lo: LO, out: false })
        flower(k, [x + 0.008, by + 0.07 + (i % 2) * 0.008, 0.055 + ((i + 1) % 2) * 0.012], 0.022, i % 3 ? 'f1' : 'f2') } }
  })
  win(mat(fx + 0.008, B + 0.27, 0, PI / 2), 0.2, 0.17, true)
  win(mat(0.1, B + 0.29, -fz - 0.008, PI), 0.14, 0.13, false)
  k.add(lowRing(0.034, 0.012), [-fx - 0.012, B + 0.3, 0], 'timber', { rot: [0, PI / 2, 0] }); k.pill([0.028, 0.008], [-fx - 0.006, B + 0.3, 0], 'pane', { rot: [0, 0, PI / 2], bevel: 0, seg: 12, out: false })
  // a little stone urn by the front corner, bushes at the back corners and by the steps, flowers along the foot
  if (o.urn) { const ux = -fx - 0.07, uz = fz - 0.05
    k.pill([0.055, 0.1], [ux, 0.05, uz], 'urn', { bevel: 0.3, seg: 10, belly: 0.18, shade: 0.2 })
    k.pill([0.034, 0.05], [ux, 0.12, uz], 'urnRim', { bevel: 0.25, seg: 10, out: false })
    k.pill([0.045, 0.02], [ux, 0.15, uz], 'urn', { bevel: 0.4, seg: 10 }) }
  if (o.bushes) {
    k.use('bush', mat(-fx - 0.06, 0, -fz + 0.06, 0.6), { lo: [8, 5] }); k.use('bush', mat(fx + 0.07, 0, -fz + 0.05, -0.8), { lo: [8, 5] })
    k.use('bush', mat(fx + 0.06, 0, fz + 0.02, 0.4), { lo: [8, 5] })
    ;[[0.08, fz + 0.06, 'f1'], [0.17, fz + 0.07, 'f2'], [-0.3, fz + 0.08, 'f1'], [0.33, fz + 0.06, 'f2']].forEach(([x, z, c]) => {
      k.ball([0.03, 0.03, 0.03], [x, 0.02, z], 'leaf', { lo: LO, out: false }); flower(k, [x, 0.05, z], 0.024, c) })
  }
  k.shadow(1.15, 0.95)
})

// The reusable builder: a baked THREE.Group (room units; scale by HOME_S outdoors), shared geometry per option set.
// opts: { chimney, urn, bushes, pal: { roof: '#...' } } — palette overrides make colourways without new code.
export function buildTealHouse(opts = {}) { return makeProp('tealHouse', opts) }

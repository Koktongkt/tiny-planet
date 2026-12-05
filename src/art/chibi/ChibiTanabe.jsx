// Mr. Tanabe, the postman (the game's 'postman' walker). Studio: ?view=charstudio&dev=chibi-drafts&char=tanabe
// Golden reference: docs/characters/ref/tanabe-golden-turnaround.png (KT). A lazy chibi on the shared pipeline:
// the template face (round, big eyes, blush, small smile), dark brown wavy hair puffing out under a navy postman's cap
// (puffy crown, gold badge, black visor, two gold side buttons), round ears, a closed navy uniform jacket (white shirt
// collar, navy tie, four gold buttons down the centre, gold name badge on his left chest, white shirt cuffs), navy
// trousers with thick turn-ups, brown boots and a small brown satchel at his left hip on a strap over his right shoulder.
// About Gonta's height (CAST_SCALE.tanabe).
import * as THREE from 'three'
import React, { useEffect, useRef } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Character, M, Merge, cel, spec } from '../../GhibliPerson.jsx'
import { CHEEK, MIDFACE, makeFace, makeHeadSDF } from './castFace.jsx'
import { tagAW, makeHairMat, makeHairInk } from './castHair.js'
import { makeLife, lifeStep, lifePost } from './life.js'
import { TANABE_MOTION } from './motion.js'
import { tanabeActs } from './tanabeActs.js'
import { q } from '../../common.jsx'

const TOUCH = typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches
const LIFE_OFF = q.has('still') && !q.has('life')
// palette measured off the golden sheet
const SKIN = '#f3c29f', HAIR = '#3e2a20', HAIR_HI = '#5a4031'
const NAVY = '#2e3b63', NAVY_DK = '#26304f', TIE = '#28335a', SHIRT = '#f7f4ee'
const VISOR = '#1f2029', GOLD = '#f0b43c', BOOT = '#7a4a2b'
const BAG = '#9a6233', BAG_FLAP = '#a86b39', STRAP = '#8a5530'

// ---------- head: the template skull and lower face (his sheet face is hers: round, full cheeks, soft chin) ----------
const HEAD_W = 0.93 // a narrower head and face than the template (KT): skull and cheeks narrowed together, so it stays her approved face shape
const TCHEEK = [CHEEK[0], CHEEK[1], CHEEK[2], CHEEK[3] * HEAD_W, ...CHEEK.slice(4)]
// narrow a built mesh by HEAD_W, carrying its smooth normals along (inverse-transpose: x / HEAD_W)
function narrowX(g) { g.scale(HEAD_W, 1, 1); const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) { const x = n.getX(i) / HEAD_W, y = n.getY(i), z = n.getZ(i), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l) } }
const HEAD = { headS: [HEAD_W, 1, 1], cheek: TCHEEK, midface: MIDFACE }
// hair, ears and cap are laid out on the full-width shape, then the whole set is narrowed by HEAD_W with the skull
const headSDF = makeHeadSDF({ cheek: CHEEK, midface: MIDFACE })
const surfZ = (x, y) => { let z = 0.09; while (z > 0 && headSDF(x, y, z) > 0) z -= 0.0003; return z }
// sheet (eye spacing as the ruler, 1 head-frame unit ~ 1720 sheet px): eyes the template's spacing, a touch bigger;
// brows short, thick and low, close over the eyes; a small smile a little lower; blush under the outer eyes
const Face = makeFace({ kind: 'tanabe', shape: HEAD, eyeS: 1.06, blush: 0.9,
  featOff: { mouth: 0.0035, mouthW: 0.9, eyeDy: 0.0025, browDy: -0.0030 /* eyes and brows a touch higher (KT, pass 11) */, brow: { width: 0.0050, color: '#3a2519' } } })

// ---------- hair and ears: one mesh on the shared hair shader + one ink hull ----------
const ball = new THREE.SphereGeometry(1, 20, 14)
const fine = new THREE.SphereGeometry(1, 36, 26)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _down = new THREE.Vector3(0, -1, 0)
function piece(P, pos, rot, scl, skin = 0, parent = null, geo = ball) {
  const g = geo.clone(); _m.compose(new THREE.Vector3(...pos), _q.setFromEuler(_e.set(...rot)), new THREE.Vector3(...scl))
  if (parent) _m.premultiply(parent); g.applyMatrix4(_m)
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(skin), 1)); P.push(g)
}
// a wavy lock: a pointed oval bent along a short curve (root -> tip), thick at the root
function curl(P, root, dir, bend, len, w, d = w * 1.25) {
  const v = new THREE.Vector3(...dir).normalize(), b = new THREE.Vector3(...bend), g = ball.clone(), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = (y + 1) / 2, k = 1.15 - 0.75 * t
    p.setXYZ(i, p.getX(i) * w * k, -t * len, p.getZ(i) * d * k) }
  _q.setFromUnitVectors(_down, v); g.applyQuaternion(_q) // built hanging down: locks point mostly down, so the turn stays small and the flat side stays flat
  for (let i = 0; i < p.count; i++) { const t = Math.max(0, (p.getX(i) * v.x + p.getY(i) * v.y + p.getZ(i) * v.z) / len)
    p.setXYZ(i, p.getX(i) + root[0] + b.x * t * t, p.getY(i) + root[1] + b.y * t * t, p.getZ(i) + root[2] + b.z * t * t) }
  g.computeVertexNormals()
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(0), 1)); P.push(g)
}
export const EAR = { x: 0.0605, y: -0.0170, z: 0.000 }
function hairGeo() {
  const P = [], fineInk = new Set(), softInk = new Set()
  // the hair under the cap: the back of the head down to the nape (sheet back view: one full, rounded mass)
  piece(P, [0, 0.004, -0.010], [0, 0, 0], [0.0600, 0.056, 0.054], 0, null, fine)
  piece(P, [0, -0.022, -0.024], [-0.30, 0, 0], [0.0520, 0.030, 0.034], 0, null, fine)
  // the lower edge at the back: the nape mass drawn down into a few soft points (sheet back view), one smooth piece
  { const g = P[P.length - 1], p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      if (z > -0.004) continue
      const az = Math.atan2(x, -(z + 0.022)), low = Math.min(1, Math.max(0, (-0.030 - y) / 0.020)), sp = Math.pow(Math.max(0, Math.cos(az * 4.5)), 2.5)
      p.setY(i, y - 0.009 * sp * low * Math.max(0, 1 - Math.abs(az) / 1.6)); p.setX(i, x + 0.003 * Math.sin(az * 4.5) * low) }
    g.computeVertexNormals() }
  // wavy locks down the back of the head (sheet back view): one row lying flat on the mass, tips tucked in to make the scalloped nape edge
  for (const a of [-1.05, -0.52, 0, 0.52, 1.05]) {
    const root = [Math.sin(a) * 0.056, 0.004, -0.010 - Math.cos(a) * 0.054]
    softInk.add(P.length)
    curl(P, root, [Math.sin(a) * 0.25, -1, -0.20], [Math.sin(a) * -0.003, 0.003, 0.016], 0.054 - Math.abs(a) * 0.008, 0.0185, 0.0065)
  }
  for (const d of [-1, 1]) {
    // side volume below the cap band, over the temples and above the ears
    piece(P, [d * 0.0560, 0.004, -0.004], [0, 0, d * 0.12], [0.0135, 0.0215, 0.0300])
    // big wavy locks flicking out over the ears (sheet front: the hair stands out past the face at the temples)
    // wavy locks over the temples and behind the ears: they hang and curl back in at the tip (sheet: soft waves, not spikes);
    // rooted low enough that the fat root stays under the cap band (higher, it poked out beside the visor ends)
    softInk.add(P.length); curl(P, [d * 0.0565, 0.005, 0.014], [d * 0.65, -1, 0.20], [d * -0.002, 0.004, 0.002], 0.020, 0.0120, 0.0090)
    softInk.add(P.length); curl(P, [d * 0.0595, 0.004, -0.008], [d * 0.70, -1, -0.10], [d * -0.002, 0.005, 0], 0.022, 0.0135, 0.0095)
    softInk.add(P.length); curl(P, [d * 0.0560, 0.006, -0.030], [d * 0.45, -1, -0.40], [d * -0.004, 0.004, -0.002], 0.024, 0.0135, 0.0095)
    // the flicks (sheet front): just under the cap, at brow height, the hair flares out past the sides of the head in two
    // wavy locks whose tips turn up; full ink, so they read in the silhouette above the sideburns
    curl(P, [d * 0.0540, 0.006, 0.008], [d * 1, -0.45, 0.15], [d * 0.002, 0.0110, 0], 0.031, 0.0145, 0.0080)
    curl(P, [d * 0.0555, 0.000, -0.010], [d * 1, -0.70, -0.25], [d * 0.002, 0.0095, -0.002], 0.027, 0.0130, 0.0075)
    // round ears below the side hair, standing out from the head (sheet front: clear of the face outline), a C-curl inside
    const ear = new THREE.Matrix4().compose(new THREE.Vector3(d * EAR.x, EAR.y, EAR.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, d * -0.55, d * -0.10)), new THREE.Vector3(1, 1, 1))
    piece(P, [0, 0, 0], [0, 0, 0], [0.0064, 0.0150, 0.0114], 1, ear)
    fineInk.add(P.length); fineInk.add(P.length + 1)
    piece(P, [d * 0.0042, -0.0008, 0.0014], [0, 0, 0], [0.0024, 0.0106, 0.0080], 0.97, ear)
    piece(P, [d * 0.0048, -0.0004, -0.0040], [0, 0, 0], [0.0020, 0.0090, 0.0030], 1, ear)
  }
  // fringe under the visor: a soft band over the forehead and broad wavy locks lying down onto it (sheet: the brows stay clear)
  piece(P, [0, 0.0270, surfZ(0, 0.0270) - 0.0015], [-0.30, 0, 0], [0.046, 0.0105, 0.0140])
  // the fringe (sheet front and 3/4): broad wavy locks hanging from under the visor about halfway to the brows, parted
  // left of centre; the left ones sweep left, the big centre lock and the right ones sweep right. Alternate locks sit a
  // touch proud of their neighbours, so each one's ink hull draws a line over the next (the divisions on the sheet).
  // [root x, sweep, tip y, width, proud]
  for (const [x, dx, tipY, w, up] of [[-0.037, -0.40, 0.0085, 0.0130, 0], [-0.025, -0.60, 0.0020, 0.0175, 1], [-0.002, 0.75, -0.0005, 0.0200, 2],
    [0.020, 0.70, 0.0025, 0.0170, 1], [0.034, 0.45, 0.0075, 0.0135, 0]] /* the outer two sweep less, so their tips stay in front of the side hair (KT: not out past the temples) */) {
    const y = 0.033, lift = 0.0011 * up, root = [x, y, surfZ(x, y) + 0.0056 + lift], tx = x + dx * 0.013, tip = [tx, tipY, surfZ(tx, tipY) + 0.0042 + lift]
    const dir = tip.map((v, i) => v - root[i]), len = Math.hypot(...dir)
    curl(P, root, dir, [dx * 0.0055, 0.0035, 0.0012], len, w, 0.0046)
  }
  // a few fine strands over the locks, as the sheet's inner hair lines: thin flat wisps with a light ink
  for (const [x, dx, tipY] of [[-0.030, -0.55, 0.0080], [-0.008, 0.60, 0.0060], [0.012, 0.60, 0.0075], [0.026, 0.55, 0.0090]]) {
    const y = 0.031, root = [x, y, surfZ(x, y) + 0.0090], tx = x + dx * 0.010, tip = [tx, tipY, surfZ(tx, tipY) + 0.0068]
    const dir = tip.map((v, i) => v - root[i]), len = Math.hypot(...dir)
    fineInk.add(P.length); curl(P, root, dir, [dx * 0.004, 0.003, 0.001], len, 0.0040, 0.0022)
  }
  const ink = P.map((g, k) => fineInk.has(k) ? 0.35 : softInk.has(k) ? 0.55 : 1)
  P.forEach((g, k) => g.setAttribute('aInk', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(ink[k]), 1)))
  const g = mergeGeometries(P.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g })); narrowX(g); tagAW(g, () => [0, 0]); g.computeBoundingSphere(); return g
}
const HAIR_OFF = new Float32Array(12)
const HAIR_GEO = hairGeo()
const hairMat = makeHairMat(SKIN, HAIR, HAIR_HI, HAIR_OFF)
const hairInk = (() => { const m = makeHairInk(HAIR_OFF) // per-piece ink weight (aInk): the ears take a fine line
  m.vertexShader = 'attribute float aInk;\n' + m.vertexShader.replace('n*uT*sil*under', 'n*uT*aInk*sil*mix(1., under, aInk)'); return m })()

// ---------- the postman's cap, in its own frame (origin: band centre at its lower edge; +z front) ----------
const lathe = (pts, n = 56) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n)
// a navy band round the head, then a soft puffy crown that flares out wider than the head and rounds over a low dome
const CAP = [[0.0600, 0.0], [0.0640, 0.0006], [0.0648, 0.0030], [0.0650, 0.0070], [0.0668, 0.0095],
  [0.0702, 0.0128], [0.0726, 0.0172], [0.0736, 0.0225], [0.0731, 0.0278], [0.0710, 0.0335], [0.0672, 0.0392],
  [0.0618, 0.0445], [0.0545, 0.0493], [0.0452, 0.0535], [0.0338, 0.0568], [0.0198, 0.0590], [0, 0.0600]]
const CAP_BACK = 0.008 // the crown overhangs at the back (sheet side views)
const CAP_XS = 0.95, CAP_ZS = 0.95, CAP_POS = [0, 0.0200, -0.004], CAP_TILT = -0.26
const capR = (h) => { for (let i = 1; i < CAP.length; i++) { const [r0, h0] = CAP[i - 1], [r1, h1] = CAP[i]; if (h >= Math.min(h0, h1) && h <= Math.max(h0, h1) && h1 !== h0) return r0 + (r1 - r0) * (h - h0) / (h1 - h0) } return 0 }
const capGeo = (() => { const g = lathe(CAP), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const h = p.getY(i), k = Math.min(1, Math.max(0, (h - 0.011) / 0.03)); p.setZ(i, p.getZ(i) - CAP_BACK * k * k * (3 - 2 * k)) }
  g.computeVertexNormals(); return g })()
const seam = new THREE.TorusGeometry(0.0652, 0.0009, 6, 64).rotateX(Math.PI / 2).translate(0, 0.0090, 0)
// the visor: a thin closed profile swept round the front of the band, longest at the front and running out to nothing
// at the sides, dipping down and out
function visorGeo() {
  const A = 1.32, rin = 0.0646
  const prof = [[0, 0.0012], [0.009, -0.0022], [0.018, -0.0082], [0.0245, -0.0140], [0.0285, -0.0182], [0.0278, -0.0202], [0.0200, -0.0130], [0.0100, -0.0055], [0, -0.0012], [0, 0.0012]]
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(rin + r, y)), 48, -A, 2 * A), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z), w = Math.pow(Math.max(0, Math.cos(a * 0.5 * Math.PI / A)), 0.6)
    const r2 = rin + (r - rin) * w; p.setXYZ(i, Math.sin(a) * r2, p.getY(i) * (0.35 + 0.65 * w), Math.cos(a) * r2 * CAP_ZS) }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g
}
const VISOR_GEO = visorGeo()
const capPoint = (a, h, out = 0.0006) => { const r = capR(h) + out, k = Math.min(1, Math.max(0, (h - 0.011) / 0.03)); return [r * Math.sin(a), h, r * Math.cos(a) * CAP_ZS - CAP_BACK * k * k * (3 - 2 * k)] }
function Oval({ color, ...props }) { return <M geo={ball} mat={cel(color)} {...props} /> }
function Cap() {
  return <group scale={[CAP_XS, 1, 1]}><group position={CAP_POS} rotation={[CAP_TILT, 0, 0]}>
    <M geo={capGeo} mat={cel(NAVY)} scale={[1, 1, CAP_ZS]} />
    <M geo={seam} mat={cel(NAVY_DK)} outline={false} scale={[1, 1, CAP_ZS]} />
    <M geo={VISOR_GEO} mat={cel(VISOR)} />
    {/* the round gold badge on the front of the crown */}
    <Oval color={GOLD} position={capPoint(0, 0.0270, 0.0012)} rotation={[-0.20, 0, 0]} scale={[0.0098, 0.0098, 0.0034]} />
    {/* two small gold buttons where the chin cord would fasten, at the visor's ends */}
    {[-1, 1].map(s => <Oval key={s} color={GOLD} position={capPoint(s * 1.30, 0.0060, 0.0008)} rotation={[0, s * 1.30, 0]} scale={[0.0034, 0.0034, 0.0022]} />)}
  </group></group>
}
function TanabeHair({ set }) {
  return <group ref={set('hair')}>
    <mesh geometry={HAIR_GEO} material={hairMat} /><mesh geometry={HAIR_GEO} material={hairInk} />
    <Merge><Cap /></Merge>
  </group>
}

// ---------- satchel: a small soft brown bag with a flap and a gold clasp, at his left hip ----------
const bagBody = new RoundedBoxGeometry(0.040, 0.046, 0.017, 3, 0.0065)
const bagFlap = new RoundedBoxGeometry(0.0425, 0.025, 0.0045, 3, 0.0020)
function Satchel() {
  return <group position={[0.012, -0.046, 0.004]} rotation={[0, 0.55, 0]} scale={1.35}>
    <M geo={bagBody} mat={cel(BAG)} />
    <M geo={bagFlap} mat={cel(BAG_FLAP)} position={[0, 0.0115, 0.0092]} rotation={[-0.08, 0, 0]} />
    <Oval color={GOLD} position={[0, 0.0010, 0.0122]} scale={[0.0030, 0.0030, 0.0018]} />
  </group>
}
// rolled turn-ups at the trouser hems
const CUFF_R = 0.76 // slim turn-ups, just wider than the straight trouser leg (KT)
const CUFF_GEO = (() => { const pr = [[0, -0.0130], [0.0262, -0.0132], [0.0290, -0.0125], [0.0300, -0.0105], [0.0302, -0.0070], [0.0302, 0.0080], [0.0297, 0.0104], [0.0284, 0.0118], [0.0255, 0.0122], [0.02, 0.0122], [0, 0.0120]].map(([r, y]) => [r * CUFF_R, y])
  const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 28); g.deleteAttribute('uv'); g.computeBoundingSphere(); return g })()

// the white shirt collar standing round his neck, dipping to the tie at the front (chest-bone frame)
let COLLAR = null
function Collar() {
  const S = spec(TANABE.body), y0 = S.neckY - 0.010 - (S.bellyY + S.chestY) / 2
  if (!COLLAR) { const g = lathe([[0.0270, -0.004], [0.0318, -0.0030], [0.0326, 0.0085], [0.0306, 0.0108], [0.0280, 0.0102]], 40), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const f = Math.max(0, p.getZ(i) / Math.hypot(p.getX(i), p.getZ(i), 1e-6)); p.setY(i, p.getY(i) - 0.006 * f ** 3 * (p.getY(i) > 0.004 ? 1 : 0.3)) }
    g.computeVertexNormals(); COLLAR = g }
  return <M geo={COLLAR} mat={cel(SHIRT)} position={[0, y0, S.neck[0].z + 0.002]} scale={[1, 1, 0.95]} />
}

export const TANABE = {
  name: 'postman', age: 'adult', motion: TANABE_MOTION,
  body: { H: 0.90, head: 1.45, torso: 1.02, leg: 1.32, arm: 1.20, girth: 1.04, shoulder: 1.0, chestW: 0.96, bellyZ: 0.92, shX: 1.02, armA: 0.42,
    armR: [1.40, 1.46, 1.66], armK: [0.030, 0.012], handL: 1.10, legR: 1.30, legRs: [0.82, 1.04, 1.30] /* straight trousers: about the same width thigh, knee and ankle (KT) */, legX: 1.05, foot: 1.30, bootW: 1.5, bootH: 1.35, bootL: 1.12, hand: 1.30, handMask: 1.6,
    headS: HEAD.headS, cheek: TCHEEK, midface: MIDFACE, headUp: -0.001, neckY: 0.014, shDrop: 0.004, armOcc: false, headStrict: 0.028 /* the big head follows the head bone alone, so the face decal and the face stay together when he looks round; from 0.028 above the shoulders so the whole jaw turns with it */, skirt: 'jacket', jacket: [-0.004, 1.02],
    anY: 0.044, footY: 0.017, soleY: 0.0012, bootShaft: [0.0222, 0.0160, 0.0232, -0.009] },
  hair: { style: 'chibi', c: HAIR },
  // uniform painter: top = the navy jacket (and sleeves), bottom = navy trousers, acc = tie, acc2 = white shirt
  outfit: { type: 'uniform', hemY: 'skirt', skin: SKIN, top: NAVY, bottom: NAVY, acc: TIE, acc2: SHIRT, shoe: BOOT, shoeY: 0.046, cuffs: NAVY, long: true, sleeve: 'none', seams: true, faceFlat: 1 },
  satchel: true,
  // brisk and punctual: short quick steps, upright
  // brisk and upright (KT's walk #1): a postman on his round, steady pace, chest up, a purposeful arm swing, little bob or sway
  walk: { rate: 10, stride: 0.52, knee: 0.7, bounce: 0.007, smooth: true, land: 0.28, arm: 0.6, lean: 0.025, twist: 0.08, sway: 0.04, idle: 'look' }, // not the adult default 'contra': its chest lean and head roll skew the skinned jaw against the face (pass 5)
  ext: {
    life: (B, st, dt, t, R_, mem, state) => { const L = mem.life || (mem.life = makeLife(Math.random, TANABE_MOTION)); st.life = L; L.B = B; L.R = R_; L.hairOff = HAIR_OFF
      if (typeof window !== 'undefined' && q.has('tanabeBreak')) window.__tanabeLife = L // game probes
      if (typeof window !== 'undefined' && q.get('char') === 'tanabe') { window.__herLife = L; window.__tanabeGreet = () => { st.greetN = (st.greetN || 0) + 1 } } // studio captures
      if (!LIFE_OFF) { lifeStep(L, B, st, dt, t, R_, state.camera); tanabeActs(L, B, st, dt) }
      if (st.hk) st.hk(L.watch || 0, L.post || 0) },
    post: (R_, st, dt, t) => { if (!LIFE_OFF) lifePost(st.life, R_, st, dt, t) },
    Face, Hair: TanabeHair, cuffGeo: CUFF_GEO, Coat: Collar,
    // strap [tilt, radius, y, depth, z, x, z-scale]: over his right shoulder, down across the chest to the bag at his left hip
    strap: [0.82, 0.1, -0.02, 0.6, 0, 0.012, 2.4], strapC: STRAP, bag: [-0.012, -0.022, 0.030, 1], Bag: Satchel,
  },
}

// his props in the right-side hand (as Hoshino's notebook, a small vertex-coloured mesh on the forearm bone), scaled from nothing while they
// are out (tanabeActs: L.watch, L.post): a gold pocket watch, and a bundle of letters from the satchel
const tinted = (g, hex) => { g.deleteAttribute('uv'); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g }
function watchGeo() { // the dial faces +y (the palm's up)
  const cas = new THREE.CylinderGeometry(0.0095, 0.0095, 0.0040, 20), face = new THREE.CylinderGeometry(0.0078, 0.0078, 0.0008, 20).translate(0, 0.0022, 0)
  const hand1 = new THREE.BoxGeometry(0.0009, 0.0006, 0.0058).translate(0, 0.0028, -0.0025), hand2 = new THREE.BoxGeometry(0.0038, 0.0006, 0.0009).translate(0.0017, 0.0028, 0)
  const crown = new THREE.CylinderGeometry(0.0018, 0.0018, 0.0030, 8).rotateX(Math.PI / 2).translate(0, 0, -0.0108), ring = new THREE.TorusGeometry(0.0024, 0.0007, 6, 12).translate(0, 0, -0.0140)
  return mergeGeometries([tinted(cas, GOLD), tinted(face, '#fbf6e8'), tinted(hand1, '#3a2a20'), tinted(hand2, '#3a2a20'), tinted(crown, GOLD), tinted(ring, GOLD)])
}
function lettersGeo() { // three envelopes fanned a little, lying in the palm (flat on y)
  const env = (x, z, r, hex) => tinted(new THREE.BoxGeometry(0.034, 0.0016, 0.022).rotateY(r).translate(x, 0, z), hex)
  const flap = (x, z, r, y) => tinted(new THREE.BoxGeometry(0.030, 0.0006, 0.0016).rotateY(r).translate(x, y, z - 0.004), '#c9b79a')
  return mergeGeometries([env(-0.003, 0.002, 0.10, '#efe4cf'), env(0, 0, 0, '#f7f0e2'), flap(0, 0, 0, 0.0011), env(0.003, -0.002, -0.12, '#e9dcc4'), flap(0.003, -0.002, -0.12, -0.0011),
    tinted(new THREE.BoxGeometry(0.006, 0.0006, 0.007).translate(0.010, 0.0011, 0.004), '#c0473f')]) // a red stamp
}
const propMat = (() => { const m = cel('#ffffff').clone(); m.vertexColors = true; m.defines = { KIND: 1 }; return m })()
function attachProps(root, st) { // both props in the R hand: the satchel hangs on that side (his left hip)
  const S = spec(TANABE.body), fo = root.getObjectByName('foR'); if (!fo) return () => {}
  const hand = new THREE.Group(); hand.position.copy(S.hdR.clone().sub(S.elR)); fo.add(hand)
  const mk = (geo, rot, pos, s) => { const m = new THREE.Mesh(geo, propMat); m.rotation.set(...rot); m.position.set(...pos); m.userData.s = s; m.visible = false; m.traverse(o => { o.layers.mask = root.layers.mask }); hand.add(m); return m }
  const watch = mk(watchGeo(), [1.25, 0, 0.35], [-0.004, -0.010, 0.026], 1.35), post = mk(lettersGeo(), [1.1, 0.3, 0], [0, -0.012, 0.026], 1.2)
  const show = (m, v) => { m.visible = v > 0.01; m.scale.setScalar(Math.max(0.001, v) * m.userData.s) }
  st.hk = (w, p) => { show(watch, w); show(post, p) }
  return () => { st.hk = null; hand.removeFromParent() }
}

export function ChibiTanabe({ st, scale = 0.8, res }) {
  const g = useRef()
  useEffect(() => { let off = null, n = 0
    const iv = setInterval(() => { const root = g.current; if (root && root.getObjectByName('foL') && root.getObjectByName('foR')) { off = attachProps(root, st); clearInterval(iv) } else if (++n > 50) clearInterval(iv) }, 80)
    return () => { clearInterval(iv); off && off() } }, [])
  return <group ref={g}><Character cfg={TANABE} st={st} res={res ?? (TOUCH ? 40 : 52)} scale={scale} /></group>
}
export default ChibiTanabe

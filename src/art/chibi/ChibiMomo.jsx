// Momo, the 'toddler' (tiny explorer who loves acorns), in the Cozy Chibi look. DRAFT: studio only until KT approves.
//   ?view=charstudio&dev=chibi-drafts&char=momo        (&acorn: the acorn in his hand, as on the cast sheet)
// Golden reference: docs/characters/ref/momo-golden-turnaround.png. Her template (shared face, rig, overalls painter,
// rolled sleeves and cuffs) with his own palette, an acorn-cap beanie and short messy dark hair. Shorter than Hana.
import * as THREE from 'three'
import React, { useLayoutEffect, useRef } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Character, cel, M, Merge, mkOutline, spec } from '../../GhibliPerson.jsx'
import { CHEEK, MIDFACE, MID_FADE, makeFace, headSDF } from './castFace.jsx'
import { part, tagAW, mergeHair, makeHairMat, makeHairInk, sm, helmetGeo } from './castHair.js'
import { MOMO_MOTION } from './motion.js'
import { makeLife, lifeStep, lifePost } from './life.js'
import { q } from '../../common.jsx'

// palette (sheet swatches: dark brown, acorn brown, yellow, olive, cream)
const SKIN = '#f8cba6', HAIR = '#3a2519', HAIR_HI = '#5a3a28'
const SHIRT = '#f6cd4f', OLIVE = '#6f8a3c', OLIVE_LT = '#a9bd6c', BOOT = '#8a5129'
const CAP = '#a8672f', CAP_RIM = '#b8773a', CAP_LINE = '#87501f', STEM = '#7d4824', BUTTON = '#c88d3c'
const BALL = new THREE.SphereGeometry(1, 20, 14)
const OFF = new Float32Array(12)
// face (sheet): big round eyes, short dark-brown brows, a small nose dot, rosy cheeks, the open happy smile with a tongue
const Face = makeFace({ kind: 'momo', eyeS: 1.14, blush: 1.05, featOff: { mouthW: 1.05, mouthH: 1.05, brow: { color: '#3a2419', width: 0.0050 } } })
const hairMat = makeHairMat(SKIN, HAIR, HAIR_HI, OFF)
const hairInk = makeHairInk(OFF)
const lathe = (rows, n = 48) => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), n)
const curve = (pts, n) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n)

// ---------- hair (sheet): short, messy, dark brown. Under the cap: a fringe of pointed locks to just above the brows,
// parted a little to his right; at the sides the hair flicks out over and behind the ears in pointed tufts; at the back
// it hangs to the nape and ends in soft points. Round ears show below the side tufts.
// [a0, a1, tipY, rise, bulge, slope] (azimuth a: 0 = front, -x = his right / viewer's left)
const LOCKS = [ // pass 2: fewer, bigger pointed clumps (sheet), tips kept above the brows
  [-1.42, -1.00, -.014, .018, .006, .004],   // side lock down in front of the ear
  [-1.04, -.62, .0120, .0150, .007, .0060],
  [-.66, -.26, .0135, .0150, .007, -.0030],
  [-.30, .08, .0140, .0150, .007, .0030],    // the part sits at its right edge
  [.04, .44, .0135, .0150, .007, -.0030],
  [.40, .80, .0130, .0150, .007, .0030],
  [.76, 1.04, .0120, .0150, .007, -.0060],
  [1.00, 1.42, -.014, .018, .006, -.004]]
const baseY = t => { let y = .030 + (-.012 - .030) * sm(.96, 1.30, t); y += (-.046 - y) * sm(1.40, 1.90, t); return y }
const TIP = (() => { // a pointed lock: an egg pinched to a point at its lower end
  const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 + y * .9 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
  g.computeVertexNormals(); return g })()
function hairGeo() {
  const hel = helmetGeo({ headSDF, locks: LOCKS, baseY, RH: [.0690, .0705, .0670], HC: [0, .003, -.005], tuck: .95, fl: .05, flBack: .04, hang: .80, pole: 1.0,
    front: .010, lip: .0015, tipPow: 1.3, tipBand: 8, level: .018, grooves: false, hug: [.75, 1.2, .0060, 1.55, 1.15] })
  const bits = [tagAW(hel, (x, y, z) => [3, sm(.03, -.04, y) * sm(-.01, .035, z)])]
  const S1 = (x, y) => [3, Math.min(1, Math.max(0, (.01 - y) / .04))]
  for (const d of [-1, 1]) {
    // round ears under the side tufts, turned a little forward, with a rosier bowl
    bits.push(tagAW(part(BALL, [d * .0665, -.019, .000], [.0058, .0128, .0092], [0, d * .70, d * .06], 1), () => [3, 0]))
    bits.push(tagAW(part(BALL, [d * .0700, -.019, .0030], [.0020, .0085, .0055], [0, d * .70, d * .06], .95), () => [3, 0]))
    // pointed tufts flicking out over and behind the ear, just under the cap's rim (sheet front and 3/4)
    for (const [x, y, z, rz, ry, sx, sy] of [[.064, -.003, .002, 1.05, .15, .0062, .0150], [.062, -.012, -.024, .70, .65, .0072, .0165]])
      bits.push(tagAW(part(TIP, [d * x, y, z], [sx, sy, sx * .8], [0, d * ry, d * rz]), S1))
  }
  // soft points along the nape (sheet back view)
  for (const [x, rz] of [[-.030, -.35], [-.010, -.08], [.012, .10], [.032, .38]])
    bits.push(tagAW(part(TIP, [x, -.046, -.050], [.0110, .0120, .0090], [-.35, 0, rz]), S1))
  return mergeHair(bits)
}
const HAIR_GEO = hairGeo()

// ---------- acorn cap (sheet): a round domed cap in acorn brown with a scaled diamond pattern, a thick rolled rim in a
// lighter brown, and a little round stem knob on top. In its own frame: y 0 = the rim's lower edge, +y up the crown.
const RIM = curve([[.0690, .0010], [.0760, -.0006], [.0815, .0040], [.0830, .0110], [.0815, .0180], [.0770, .0215], [.0730, .0212]], 18)
const DOME_PTS = [[.0730, .0212], [.0752, .0300], [.0746, .0420], [.0710, .0540], [.0640, .0650], [.0530, .0745], [.0380, .0815], [.0200, .0855], [0, .0866]]
const domeR = h => { for (let i = 1; i < DOME_PTS.length; i++) { const [r0, h0] = DOME_PTS[i - 1], [r1, h1] = DOME_PTS[i]; if (h >= h0 && h <= h1) return r0 + (r1 - r0) * (h - h0) / (h1 - h0) } return 0 }
const rim = lathe(RIM.map(v => [v.x, v.y]), 64)
const dome = lathe(curve(DOME_PTS, 24).map(v => [v.x, v.y]), 64)
function scales() { // the acorn scales: two families of shallow spirals crossing into diamonds, fading toward the crown
  const parts = [], N = 16
  for (const sgn of [-1, 1]) for (let i = 0; i < N; i++) { const pts = []
    for (let h = .0230; h <= .0800; h += .0025) { const a = i * 2 * Math.PI / N + sgn * (h - .023) * 16, r = domeR(h) + .0004
      pts.push(new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a))) }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .00075, 4, false)) }
  return mergeGeometries(parts)
}
const scaleGeo = scales()
const rimSeam = new THREE.TorusGeometry(.0734, .0011, 6, 72).rotateX(Math.PI / 2).translate(0, .0213, 0)
const stemNeck = lathe([[0, .0850], [.0062, .0850], [.0066, .0890], [.0060, .0930], [0, .0935]], 20)
// how the cap sits: tipped back so the fringe shows under the rim in front, the rim down by the ears at the back
const CAP_POS = [0, .0085, -.0060], CAP_TILT = -.27
const NOCAP = q.has('nohat') // dev: review the hair without the cap
function AcornCap() {
  return <group position={CAP_POS} rotation={[CAP_TILT, 0, 0]}>
    <M geo={dome} mat={cel(CAP)} />
    <M geo={scaleGeo} mat={cel(CAP_LINE)} outline={false} />
    <M geo={rim} mat={cel(CAP_RIM)} />
    <M geo={rimSeam} mat={cel(CAP_LINE)} outline={false} />
    <M geo={stemNeck} mat={cel(STEM)} />
    <M geo={BALL} mat={cel(STEM)} position={[0, .0985, -.0010]} scale={[.0118, .0098, .0112]} />
  </group>
}
function MomoHair({ set }) {
  return <group ref={set('hair')}>
    <mesh geometry={HAIR_GEO} material={hairMat} /><mesh geometry={HAIR_GEO} material={hairInk} />
    {!NOCAP && <Merge><AcornCap /></Merge>}
  </group>
}

// ---------- clothes. Rolled shirt sleeves (yellow, a flat rolled band above the elbow), rolled overall cuffs (lighter
// olive), the rest painted by the shared overalls painter: bib with a pocket, straps with two buttons, stitched seams,
// two back pockets on the seat (outfit.backPockets).
const SLEEVE_GEO = (() => {
  const prof = [[0.0, -0.046], [0.019, -0.047], [0.025, -0.044], [0.025, -0.038], [0.0275, -0.026], [0.028, -0.010], [0.025, 0.006], [0.016, 0.014], [0.0, 0.016]]
  const body = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28)
  const band = [[0.0232, -0.0478], [0.0288, -0.0482], [0.0306, -0.0474], [0.0312, -0.0458], [0.0312, -0.0372], [0.0307, -0.0356], [0.0292, -0.0348], [0.0240, -0.0346]]
  const roll = new THREE.LatheGeometry(band.map(([r, y]) => new THREE.Vector2(r, y)), 28)
  const g = mergeGeometries([body.toNonIndexed(), roll.toNonIndexed()]); g.computeBoundingSphere(); return g })()
const CUFF_GEO = (() => { const pr = [[0, -0.0115], [0.0255, -0.0117], [0.0281, -0.0111], [0.0292, -0.0094], [0.0295, -0.0065], [0.0295, 0.0062], [0.0291, 0.0088], [0.0279, 0.0103], [0.0252, 0.0108], [0.02, 0.0108], [0, 0.0106]]
  const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 28); g.deleteAttribute('uv'); g.computeBoundingSphere(); return g })()

const LIFE_OFF = q.has('still') && !q.has('life')
export const MOMO = {
  name: 'toddler', age: 'kid', motion: MOMO_MOTION,
  // a little shorter and rounder than Hana: the same big head on a short soft body, stubby legs, chunky boots
  body: { H: .74, head: 1.45, torso: 1.0, leg: .84, arm: 1.02, girth: 1.16, chestW: 1.08, bellyZ: .88, shX: 1.2, armA: .46,
    armR: [1.08, 1.3, 1.4], legR: 1.24, legX: 1.04, foot: 1.3, hand: 1.18, bootW: 1.42, bootH: 1.35, bootL: 1.02,
    anY: .040, footY: .016, soleY: .0012, bootShaft: [0.0222, 0.016, 0.0232, -0.009], cheek: CHEEK, midface: MIDFACE, midfaceFade: MID_FADE },
  hair: { style: 'chibi', c: HAIR },
  outfit: { type: 'overalls', skin: SKIN, top: SHIRT, bottom: OLIVE, shoe: BOOT, cuffs: OLIVE_LT, sleeve: 'puff', bibW: .040, waistUp: .036, shoeY: .046,
    seams: true, backPockets: true, button: BUTTON, bibDrop: -.012 },
  walk: { rate: 12, stride: .5, knee: .75, bounce: .012, smooth: true, land: .32, arm: .8, sway: .08, twist: .12, idle: 'contra' },
  ext: { Face, Hair: MomoHair, sleeveGeo: SLEEVE_GEO, cuffGeo: CUFF_GEO,
    life: (B, st, dt, t, R, mem, state) => { const L = mem.life || (mem.life = makeLife(Math.random, MOMO_MOTION)); st.life = L; L.B = B; L.R = R; L.hairOff = OFF
      if (typeof window !== 'undefined' && q.get('char') === 'momo') window.__herLife = L
      if (!LIFE_OFF) lifeStep(L, B, st, dt, t, R, state.camera) },
    post: (R, st, dt, t) => { if (!LIFE_OFF) lifePost(st.life, R, st, dt, t) } },
}

const S = spec(MOMO.body)
const ink = mkOutline(false)
const vmat = cel('#ffffff').clone()
vmat.vertexColors = true; vmat.defines = { KIND: 1 }
function colored(g, c) {
  const geo = g.index ? g.toNonIndexed() : g.clone(), col = new THREE.Color(c)
  geo.deleteAttribute('uv')
  const a = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i)
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo
}
function batch(entries) { // one vertex-coloured cel mesh + one ink hull
  const group = new THREE.Group(), colors = [], lines = []
  for (const [g, c, outlined = true] of entries) { const p = colored(g, c); colors.push(p); if (outlined) lines.push(p.clone().deleteAttribute('color')) }
  group.add(new THREE.Mesh(mergeGeometries(colors), vmat))
  if (lines.length) group.add(new THREE.Mesh(mergeGeometries(lines), ink))
  colors.forEach(g => g.dispose()); lines.forEach(g => g.dispose()); return group
}
// shirt collar (sheet): two flat pointed flaps lying on the chest either side of the neck, plus a band round the back
function collar() {
  const y = S.neckY - .0110, z = .0530
  const flap = d => { const sh = new THREE.Shape(); sh.moveTo(0, .004); sh.lineTo(.0150, .0030); sh.quadraticCurveTo(.0150, -.0040, .0090, -.0110); sh.lineTo(.0020, -.0040); sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, { depth: .0016, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 2, curveSegments: 6 })
    g.deleteAttribute('uv'); g.clearGroups(); g.scale(d * 1.45, 1.45, 1); g.computeVertexNormals()
    return g.rotateX(-.70).rotateY(d * .36).translate(d * .0015, y, z) }
  const back = new THREE.TorusGeometry(.0250, .0030, 8, 40, Math.PI * 1.3).rotateZ(-Math.PI * .15).rotateX(-Math.PI / 2).rotateX(.30).translate(0, y + .0085, .010)
  return batch([[flap(-1), '#f2c545', false], [flap(1), '#f2c545', false], [back, SHIRT, false]]) // no ink: the bib and cel shading set it apart (stray hull lines through the chest otherwise)
}
// the acorn he carries (cast sheet), in his right hand; shown with &acorn in the studio
function acorn() {
  const nut = lathe([[0, -.0150], [.0040, -.0140], [.0088, -.0090], [.0105, -.0020], [.0100, .0030], [0, .0030]], 24)
  const cap = lathe([[0, .0010], [.0108, .0010], [.0114, .0040], [.0100, .0075], [.0060, .0095], [0, .0100]], 24)
  const g = batch([[nut, '#b9773c'], [cap, '#7d4c28'], [BALL.clone().scale(.0016, .0040, .0016).translate(0, .0125, 0), '#6a3f20']])
  g.name = 'momoAcorn'; g.visible = q.has('acorn'); g.scale.setScalar(1.6)
  const h = S.hdR.clone().sub(S.elR); g.position.set(h.x, h.y - .020, h.z + .010); g.rotation.set(Math.PI - .25, 0, 0)
  return g
}
function attachLook(root) {
  const made = []
  const add = (bone, group, shift = 0) => { if (!bone) { group.traverse(o => { if (o.isMesh) o.geometry.dispose() }); return } group.position.y += shift; bone.add(group); made.push(group) }
  const chest = root.getObjectByName('chest')
  add(chest, collar(), -(chest?.userData.rest.y ?? 0))
  add(root.getObjectByName('foR'), acorn())
  return () => made.forEach(g => { g.removeFromParent(); g.traverse(o => { if (o.isMesh) o.geometry.dispose() }) })
}
export function ChibiMomo({ st, scale = .8, res = 52 }) {
  const ref = useRef()
  useLayoutEffect(() => attachLook(ref.current), [])
  return <group ref={ref}><Character cfg={MOMO} st={st} scale={scale} res={res} /></group>
}
export default ChibiMomo

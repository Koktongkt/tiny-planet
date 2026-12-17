import {riceCake} from './forestSnack.js'
// Natsu, Momo's big sister (the 'big sister' walker), in the Cozy Chibi look.
//   ?view=charstudio&dev=chibi-drafts&char=natsu        (&cast=natsu: her, Hana, Natsu and Momo side by side)
// Golden reference: docs/characters/ref/natsu-golden-turnaround.png. Her template (shared face and rig) with Hana's kid body, so she stands Hana's height (KT). Brown bob with a full soft fringe, a yellow
// puff-sleeved dress gathered under the chest with a ruffled neckline, white crew socks, dark-brown Mary Janes.
import * as THREE from 'three'
import React, { useLayoutEffect, useRef } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Character, cel, mkOutline, spec } from '../../GhibliPerson.jsx'
import { MIDFACE, MID_FADE, childEyes, makeFace, makeHeadSDF } from '../../art/chibi/castFace.jsx'
import { EYE_X } from '../../art/chibi/headShape.js'
import { part, tagAW, mergeHair, makeHairMat, makeHairInk, sm } from '../../art/chibi/castHair.js'
import { natsuActs } from './natsuActs.js'
import { NATSU_MOTION } from '../motion.js'
import { makeLife, lifeStep, lifePost } from '../../animation/life.js'
import { q } from '../../common.jsx'

// palette (sheet): warm brown hair, sunny yellow dress with a deeper yellow for stitching, white socks, dark-brown shoes
const SKIN = '#f9d0ae', HAIR = '#633a22', HAIR_HI = '#855334'
const YELLOW = '#f6bb35', YELLOW_DK = '#e2a12a', SOCK = '#fbf6ec', SHOE = '#7a4426'
const BALL = new THREE.SphereGeometry(1, 20, 14)
const OFF = new Float32Array(12)
// face, pass 2 (KT: trace the front view; her face is a little longer, the mouth lower under the eyes; smaller eyes).
// Measured on the sheet's front view against the eye spacing E (centre to centre): eyes 0.48 E tall, 0.45 E wide;
// brows 0.5 E above the eye line; mouth centre 0.5 E below it, 0.46 E wide, 0.28 E deep; chin 0.85 E below the eyes;
// face width 1.9 E at the eyes, 1.73 E at the mouth. Pass 1 had the template jaw (chin ~0.72 E down) and the mouth
// 0.42 E down: so a longer jaw that reaches lower to a soft round chin, and the mouth lower and a little wider.
// pass 3 (KT: the face line is not one smooth curve: about half way below the eyes it comes out a little for the
// cheeks, then rounds into the chin). Fitted with tools/face-trace.mjs against the sheet's traced outline (the render
// reads about .02 E wider than the SDF): a slimmer mirrored jaw pair stretched up by jh .008, plus a pair of soft cheek
// pads (lumps) just below the eyes' halfway-to-mouth line. Rendered half-widths in E at 0.2 ... 0.8 E below the eyes:
// see the design doc table (pass 2 tapered into a V; the chin sat .07 E too high).
// pass 4 (KT: from the side and 3/4 the face looked odd; the chin rounder, flowing from the jaw, clearly apart from
// the neck): fitted to the sheet's front outline and its side profile together (tools/face-trace.mjs, side mode). The
// jaw pair sits further forward and higher (cz .019, cy -.034) and is shallower, so the chin comes forward and round and
// the underside runs back nearly flat to the neck instead of sagging lowest by the neck (a jowl).
// pass 6 (KT: from the side, nose to chin looked totally off): pass 4's side targets were read off the sheet by hand
// and had the lower face receding. A pixel scan of the sheet's side shows the cheek, mouth and chin about .1 E in
// front of the eye-line front from .3 to .7 E below the eyes, then a compact chin turning under at ~.95 E. So: the
// mid-face (nose bump) moves down .009 and forward .0024, a centre pad fills the mouth-chin front, and the jaw pair
// sits a little further forward. Side rows now within ~.04 E of the sheet; the front widths are unchanged.
// pass 7 (KT picked ladder step 4: the mouth-chin bulge raised and reduced): the pad up .006 and back .006, the mid-face
// up .0048 and back .0016 from pass 6.
// pass 8 (KT picked chin step 4: the chin's lowest point rounder and higher from the side): a much softer jaw blend
// (k .0038 -> .0158), the jaw up .0024, shorter .0024 and back .0016.
// pass 9 (KT picked step 2 of the nose/mouth ladder): nose .0046, mouth .0072.
// pass 10 (KT picked width step 3): the whole head 7.5% narrower sideways (skull, jaw, cheek and chin pads, hair shell,
// ears, eye spacing); height and depth unchanged.
const WS = .925
// Draw the lower jaw inward under the cheek pads and bring the chin turn forward.
const JAW = [.0055 * WS, -.0284, .0208, .0390 * WS, .0317, .0309, .0158, .0025]
const CHEEKS = [[-.0374, .0155, .0129 * WS, .0180, .0255, .0100, .0340 * WS], // [y, z, rx, ry, rz, k, lx]: a mirrored pair at ±lx
  [-.0460, .0277, .0320 * WS, .0138, .0190, .0100]] // broad chin pad blends into both cheek pads at the jawline
const NMID = MIDFACE.map(([y, z, ...r]) => [y - .0044, z + .0008, ...r])
const HEAD = { headS: [WS, 1, 1], cheek: JAW, lumps: CHEEKS, midface: NMID }
const headSDF = makeHeadSDF(HEAD)
const Face = makeFace({ kind: 'natsu', shape: HEAD, fy0: -.068, eyeS: 1.06, blush: 1.0, blushAt: { dx: .0025, dy: -.0040, dr: 1.08 },
  featOff: { eyeDx: (EYE_X + .0025) * WS - EYE_X, eyeDy: .0012, browDy: .0014, nose: .0046, mouth: .0072, /* pass 8: nose a touch lower, mouth a touch higher (KT) */ mouthW: 1.34, mouthH: 1.45, brow: { color: '#503220' },
    // pass 4 (KT: much smaller white highlight; the liner its own stroke, running a little down the outside, as on the
    // sheet). Pass 5 (KT: not so far down; round the sharp tip; the white touches the liner): no skin gap, round ends
    glint: .48, linerGap: .001, linerDown: .06 } })
const hairMat = makeHairMat(SKIN, HAIR, HAIR_HI, OFF, [.66, .54, .50], false, 22)
// The widened locks expose the inside of the bob beside each ear.
hairMat.side = THREE.DoubleSide
const hairInk = makeHairInk(OFF)
// Keep the pointed fringe legible against the forehead at the stronger silhouette weight.
hairInk.uniforms.uT.value *= .8
const lathe = (rows, n = 48) => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), n)
const curve = (pts, n) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n)

// Signed azimuth of the cut, starting behind her right ear. Each section runs
// from a low tip up the next lock, with the highest opening at the side part.
const fringe = [
  [-1.64, -.020], [-1.37, -.017], [-1.18, -.027], [-1.06, -.007],
  [-.84, -.0005], [-.69, .013], [-.64, .007], [-.40, .010],
  [-.19, .026], [-.14, .011], [.02, .015], [.23, .027],
  [.34, .041], [.45, .030], [.69, .017], [.96, .001],
  [1.18, -.027], [1.38, -.017], [1.64, -.020],
]
const EAR_B = .95

const swept = [
  [-1.64,-.02],[-1.38,-.015],[-1.19,-.026],[-1.055,-.006],
  [-.90,.004],[-.79,.019],[-.75,.010],[-.62,.014],[-.49,.018],
  [-.31,.026],[-.28,.011],[-.14,.014],[.015,.022],[.10,.031],
  [.115,.012],[.22,.02],[.305,.03],[.36,.042],[.48,.027],[.71,.013],
  [1.02,-.004],[1.17,-.026],[1.38,-.017],[1.64,-.02],
]
function bobShell(refine=false) {
  const cutLine=refine?swept:fringe
  const positions = [], tones = [], indices = []
  const columns = refine?252:176, rows = 26, rimRows = 5, stride = rows + rimRows
  // The rear locks wrap continuously across the centre back. Their slightly
  // different widths give the cut a broad central lobe and narrower side tips.
  const joins = [1.55, 1.90, 2.29, 2.76, 3.35, 3.83, 4.25, 2 * Math.PI - 1.55]
  for (let i = 0; i < columns; i++) {
    const az = -Math.PI + 2 * Math.PI * i / columns, side = Math.abs(az)
    const rear = sm(1.57, 1.92, side)
    const sideLock = sm(1.25, 1.82, side) * (1 - sm(2.22, 2.82, side))
    const around = az < 0 ? az + 2 * Math.PI : az
    const sector = Math.max(1, joins.findIndex(v => v >= around))
    const u = THREE.MathUtils.clamp((around - joins[sector - 1]) / (joins[sector] - joins[sector - 1]), 0, 1)
    const lobe = Math.sin(Math.PI * u)
    const cut = THREE.MathUtils.clamp(az, cutLine[0][0], cutLine.at(-1)[0])
    const k = Math.max(1, cutLine.findIndex(([a]) => a >= cut))
    const [a0, h0] = cutLine[k - 1], [a1, h1] = cutLine[k]
    const f=(cut-a0)/(a1-a0)
    const frontEdge = THREE.MathUtils.lerp(h0,h1,refine && h1>h0?f**1.42:f)
    const hem = THREE.MathUtils.lerp(frontEdge, (refine?-.0596:-.062) - (refine?.0092:.0065) * lobe, rear)
    const edgeTheta = Math.acos(THREE.MathUtils.clamp((hem - .003) / .072,-1,1))
    const split = Math.min(...[-1.04, -.69, -.19, .34, 1.12].map(a => Math.abs(az - a)))
    const seam = THREE.MathUtils.lerp(1 - sm(.008, .055, split), 1 - sm(.025, .31, lobe), rear)
    for (let j = 1; j <= stride; j++) {
      const theta = edgeTheta * Math.min(j, rows) / rows
      const y = .003 + .072 * Math.cos(theta)
      const length = sm(.035, -.066, y)
      // The roots lean toward the part. Below ear height the locks bow out,
      // then roll inward at the last few millimetres of the cut.
      const sweep = .40 * (1 - sm(.35, 1.52, theta)) * (1 - sm(.32, 1.65, side))
      const angle = az + sweep + (refine?.082*length**3*sideLock*Math.sign(az):0) + rear * (.16 * Math.sin(theta * 1.7) + .065 * length)
      const dome = theta < Math.PI / 2 ? Math.sin(theta) : 1
      const radius = dome + rear * (.17 * sm(-.005, -.047, y) - .12 * sm(-.050, -.069, y)
        + ((refine?.105:.065) * lobe - (refine?.055:.025)) * length)
      const curl = Math.PI * Math.max(0, j - rows) / rimRows
      const inset = (1 - Math.cos(curl)) * ((refine?.0018:.0012) + rear * .0075)
      // The side locks swell behind each ear and turn back in toward the neckline.
      const fullness = sideLock * sm(.037, -.039, y) * (1 - .52 * sm(-.048, -.070, y))
      let x = Math.sin(angle) * (.070 * WS * radius + (refine?.013:.011) * fullness - inset)
      let z = -.005 + Math.cos(angle) * (.068 * radius - inset)
      const py = y - Math.sin(curl) * (.0013 + .0009 * rear)
      // Lay the lower fringe onto the forehead, keeping the temple clear of the eye.
      const hug = sm(.83, 1.48, theta) * (1 - sm(.95, 1.55, side))
      if (hug > 0) {
        const distance = headSDF(x, py, z)
        x -= Math.sin(angle) * Math.max(0, distance - .004) * hug
        z -= Math.cos(angle) * Math.max(0, distance - .004) * hug
      }
      positions.push(x, py, z)
      tones.push((refine?.445:.40) * seam * sm(.65, 1.8, theta) + (j > rows ? .045 : 0))
    }
  }
  const pole = positions.length / 3
  positions.push(0, .075, -.005)
  tones.push(0)
  for (let i = 0; i < columns; i++) {
    const left = i * stride, right = ((i + 1) % columns) * stride
    indices.push(pole, left, right)
    for (let j = 0; j < stride - 1; j++) {
      indices.push(left + j, left + j + 1, right + j + 1, left + j, right + j + 1, right + j)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('aSkin', new THREE.Float32BufferAttribute(tones, 1))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
function hairGeo(refine=false) {
  const hel = bobShell(refine)
  const bits = [tagAW(hel, (x, y, z) => { const wf = sm(.03, -.04, y) * sm(-.01, .035, z), ws = sm(.05, .085, Math.abs(x)) * sm(-.012, -.05, y); return ws > wf ? [x < 0 ? 0 : 1, ws] : [3, wf] })]
  // A recessed volume fills the space behind the neck inside the rolled ends.
  bits.push(tagAW(part(BALL, [0, -.025, -.033], [.061 * WS, .039, .032]), () => [3, 0]))
  for (const d of [-1, 1]) { // pass 3 (KT: ears joined to the face, a slight C): traced on the sheet, the ear's top is level
    // with the bottom of the eyes and it runs down to the mouth (.49 E tall), standing .35 E out from the face edge. Its
    // inner side sinks into the cheek so it reads as one piece with the face; a rosier bowl inside the C
    // its flat face turned out and forward (EAR_B from straight out), so the front view sees into the ear as on the sheet
    const n = [d * Math.cos(EAR_B), 0, Math.sin(EAR_B)], at = (k) => [d * .0600 * WS + n[0] * k, -.0345, .0005 + n[2] * k]
    bits.push(tagAW(part(BALL, at(0), [.0060, .0128, .0095], [0, -d * EAR_B, d * .10], 1), () => [3, 0]))
    bits.push(tagAW(part(BALL, at(.0036), [.0022, .0088, .0058], [0, -d * EAR_B, d * .10], .95), () => [3, 0]))
  }
  return mergeHair(bits)
}
const HAIR_GEO = hairGeo()
// the C inside each ear (sheet): a fine ink arc opening toward the face. Its own mesh, drawn with the hair shader
// (aSkin .48 = ink) but without the ink hull, which would thicken it into a blob
const EAR_C = (() => { const arcs = []
  for (const d of [-1, 1]) { const g = new THREE.TorusGeometry(.0068, .00090, 5, 20, Math.PI * 1.25)
    g.rotateZ(d < 0 ? Math.PI * .375 : Math.PI * 1.375) /* the gap (opening) toward the face */.scale(.62, 1.25, 1).rotateZ(d * .10).rotateY(d * (Math.PI / 2 - EAR_B)).translate(d * (.0600 * WS + Math.cos(EAR_B) * .0066), -.0345, .0005 + Math.sin(EAR_B) * .0066)
    g.deleteAttribute('uv'); g.deleteAttribute('normal'); arcs.push(g) }
  const g = mergeGeometries(arcs); g.computeVertexNormals()
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(.48), 1))
  g.computeBoundingSphere() // (the merge kept a stale sphere at the origin, so the arcs were culled)
  return tagAW(g, () => [3, 0]) })()
function NatsuHair({set,refine=false}) {
  const locks = React.useMemo(()=>refine?hairGeo(true):HAIR_GEO,[refine])
  return <group ref={set('hair')}><mesh geometry={locks} material={hairMat} /><mesh geometry={locks} material={hairInk} />{!refine && <mesh geometry={EAR_C} material={hairMat} />}</group>
}

// ---------- puff sleeve (sheet): a round puff gathered into a narrow turned band just above the elbow
function puffSleeve() {
  const prof = curve([[0, -.036], [.0205, -.0365], [.0262, -.0352], [.0268, -.0318], [.0258, -.0290], [.0300, -.0215], [.0310, -.0080], [.0250, .0080], [.0125, .0145], [0, .0155]], 32)
  const g = new THREE.LatheGeometry(prof, 40); g.deleteAttribute('uv'); g.computeVertexNormals(); return g
}

const LIFE_OFF = q.has('still') && !q.has('life')
export const NATSU = {
  name: 'big sister', age: 'kid', motion: NATSU_MOTION,
  // pass 2 (KT: her height, so the dress reads longer; thinner legs): Hana's kid body with a longer torso and legs
  body: { headInkScale: .54, neckRadiusScale: .78, chestTopDrop: .011, headS: [WS, 1, 1], H: .79, head: 1.45, torso: 1.19, leg: 1.03, headUp: .016, neckY: -.003, headBlend: .003, /* pass 3-4: a neck shows between the chin and the collar (sheet), with a light head-neck blend so the chin keeps its ink line; the legs give the height back */ arm: 1.30, girth: 1.06, chestW: 1.05, bellyZ: .84, shX: 1.18, armA: .40,
    armAO: .85, armR: [1.06, 1.2, 1.3], legR: .86, legX: 1.0, foot: 1.15, hand: 1.15, bootW: 1.28, bootH: 1.04, bootL: 1.01,
    anY: .036, footY: .015, soleY: .0012, cheek: JAW, lumps: CHEEKS, midface: NMID, midfaceFade: MID_FADE },
  hair: { style: 'chibi', c: HAIR },
  outfit: { type: 'dress', skin: SKIN, top: YELLOW, bottom: YELLOW, shoe: SHOE, shoeY: .028, bare: true, legHem: .18, hemY: .195, sleeve: 'short' },
  walk: { rate: 10.5, stride: .52, knee: .72, bounce: .009, smooth: true, land: .30, arm: .74, sway: .07, twist: .10, idle: 'contra' },
  ext: { Face, Hair: NatsuHair, sleeveGeo: puffSleeve(),
    life: (B, st, dt, t, R, mem, state) => { const L = mem.life || (mem.life = makeLife(Math.random, NATSU_MOTION)); st.life = L; L.B = B; L.R = R; L.hairOff = OFF
      if (typeof window !== 'undefined' && q.get('char') === 'natsu') window.__herLife = L
      if (!LIFE_OFF) {
        if (st.sisterAct) { L.fid = null; L.idle = 0 }
        lifeStep(L, B, st, dt, t, R, state.camera)
        natsuActs(L, B, st)
      } },
    post: (R, st, dt, t) => { if (!LIFE_OFF) lifePost(st.life, R, st, dt, t) } },
}

const S = spec(NATSU.body)
const ink = mkOutline(false)
const mat = cel('#ffffff').clone()
mat.vertexColors = true; mat.defines = { KIND: 1 }
function colored(g, c) {
  const geo = g.index ? g.toNonIndexed() : g.clone(), col = new THREE.Color(c)
  if (geo.attributes.uv) geo.deleteAttribute('uv')
  const a = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i)
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo
}
export function batch(entries) { // one vertex-coloured cel mesh + one ink hull
  const group = new THREE.Group(), colors = [], lines = []
  for (const [g, c, outlined = true] of entries) { const p = colored(g, c); colors.push(p); if (outlined) lines.push(p.clone().deleteAttribute('color')) }
  group.add(new THREE.Mesh(mergeGeometries(colors), mat))
  if (lines.length) group.add(new THREE.Mesh(mergeGeometries(lines), ink))
  colors.forEach(g => g.dispose()); lines.forEach(g => g.dispose()); return group
}

// ---------- skirt (sheet): gathered just under the chest, a full A-line with soft folds to the knee, a stitched hem
const skirtTop = S.bellyY + .006, skirtBottom = S.knY + .010 // the hem just above the knee (sheet: legs show between hem and socks)
function skirtPoint(a, t, offset = 0, folds = 11) {
  const r = .066 + .036 * Math.min(t, 1.1) ** .85 + .0030 * Math.cos(a * folds) * t ** 1.3
  const y = THREE.MathUtils.lerp(skirtTop, skirtBottom, t) + .0016 * Math.cos(a * folds) * t ** 5
  return new THREE.Vector3((r + offset) * Math.sin(a), y, (r * .86 + offset) * Math.cos(a) + .004)
}
export function skirtSurface(lo, hi, off = 0, m = 14, folds = 11) {
  const p = [], ind = [], n = 110
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const v = skirtPoint(i * 2 * Math.PI / n, THREE.MathUtils.lerp(lo, hi, j / m), off, folds); p.push(v.x, v.y, v.z)
    if (j < m && i < n) { const k = j * (n + 1) + i; ind.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ind); g.computeVertexNormals(); return g
}
function dress() {
  const entries = [[skirtSurface(0, 1), YELLOW], [skirtSurface(.925, .945, .0010), YELLOW_DK, false],
    // The open skirt has no back face at the cut edge. Ink the hem in the existing colour batch.
    [skirtSurface(.982, 1, .00045, 1), '#50362a', false]]
  // the gathered seam under the chest: a narrow band, with small gather tucks hanging from it
  const band = lathe([[.0670, skirtTop - .0045], [.0688, skirtTop - .0035], [.0690, skirtTop + .0020], [.0672, skirtTop + .0032]], 64).scale(1, 1, .86).translate(0, 0, .004)
  entries.push([band, YELLOW])
  for (let i = 0; i < 22; i++) { const a = i * 2 * Math.PI / 22, v = skirtPoint(a, .04, .0004)
    entries.push([BALL.clone().scale(.0009, .0050, .0006).rotateY(a).translate(v.x, v.y - .002, v.z), YELLOW_DK, false]) }
  const g = batch(entries); g.position.y = -S.hipY; return g
}
// ruffled neckline (sheet): a little frill of round scallops running round the neck, front dipping lower than the back,
// a deeper yellow so it reads against the bodice; no ink (KT: no ink lines on collars)
function neckFrill() {
  const y = S.neckY - .0030, e = [] // pass 4: on the neckline itself
  const N = 26
  for (let i = 0; i < N; i++) { const a = i * 2 * Math.PI / N, f = Math.cos(a) // 1 = front
    const rx = .0300, rz = .0300, x = rx * Math.sin(a), z = rz * Math.cos(a) + .010, yy = y - .0040 * Math.max(0, f) ** 1.5 + .0030 * Math.max(0, -f)
    e.push([BALL.clone().scale(.0046, .0040, .0018).rotateX(-.55 * f).rotateY(a).translate(x, yy, z), YELLOW_DK, false]) }
  e.push([new THREE.TorusGeometry(1, .09, 6, 48).scale(.0296, .0296, .0296).rotateX(Math.PI / 2).rotateX(.30).translate(0, y + .0012, .010), YELLOW, false])
  return batch(e)
}
// white crew socks (sheet): up the shin about half way to the knee, with a turned cuff
export function sock(d) {
  const k = d < 0 ? 'L' : 'R', ankle = S['an' + k], knee = S['kn' + k], rr = S.lr[1] * .96
  const g = lathe([[rr * .83, -.008], [rr * .99, -.005], [rr, .006], [rr * 1.01, .024], [rr * 1.05, .028], [rr * 1.06, .036], [rr * 1.03, .040], [rr * .99, .041]], 28).translate(ankle.x - knee.x, ankle.y - knee.y, ankle.z - knee.z)
  return batch([[g, SOCK, false]])
}
// Mary Janes (sheet): a dark strap over the instep with a small button on the outer side
function maryJane(d) {
  return batch([[BALL.clone().scale(.0215, .0034, .0062).translate(0, -.0035, .0105), '#3f2416', false],
    [BALL.clone().scale(.0026, .0026, .0020).translate(d * .0175, -.0035, .0128), '#7a4a2e', false]])
}
function attachLook(root) {
  const made = []
  const add = (bone, group, shift = 0) => { if (!bone) { group.traverse(o => { if (o.isMesh) o.geometry.dispose() }); return } group.position.y += shift; bone.add(group); made.push(group) }
  add(root.getObjectByName('foR'),riceCake(batch,BALL,S))
  const hips = root.getObjectByName('hips'), chest = root.getObjectByName('chest')
  const dr = dress(); dr.name = 'natsuDress'; add(hips, dr, S.hipY - (hips?.userData.rest.y ?? S.hipY))
  add(chest, neckFrill(), -(chest?.userData.rest.y ?? 0))
  for (const d of [-1, 1]) { const k = d < 0 ? 'L' : 'R'; add(root.getObjectByName('sh' + k + 'n'), sock(d)); add(root.getObjectByName('ft' + k), maryJane(d)) }
  return () => made.forEach(g => { g.removeFromParent(); g.traverse(o => { if (o.isMesh) o.geometry.dispose() }) })
}

const shape={...HEAD, cheek:[.004,-.0274,.0208,.0376,.0306,.031,.0158,.0025],
  lumps:[[-.035,.015,.012,.017,.025,.010,.032],[-.044,.028,.028,.014,.019,.010]]}
const refined={...NATSU,body:{...NATSU.body,...shape,armA:.375,arm:1.345},
  outfit:{...NATSU.outfit,separateSleeves:true},
  ext:{...NATSU.ext,Hair:props=><NatsuHair {...props} refine/>,Face:makeFace({
    kind:'natsu',shape,fy0:-.066,eyeS:1.065,blush:.63,blushAt:{dx:.0026,dy:-.0028,dr:1.15},
    featOff:{...childEyes,eyeDx:.0020,eyeDy:.001,browDy:.0001,nose:.0042,mouth:.0072,mouthW:1.31,mouthH:1.39,
      brow:{color:'#51301e',span:1.04},glint:.52,linerGap:.00075,linerDown:.062,irisWidth:.74,irisHeight:.935}
  })}}
export function ChibiNatsu({ st, scale = .8, res = 52 }) {
  const ref = useRef()
  useLayoutEffect(() => attachLook(ref.current), [])
  return <group ref={ref}><Character cfg={st.batch?.refine?refined:NATSU} st={st} scale={scale} res={st.batch?.refine && res===44?54:res} /></group>
}
export default ChibiNatsu

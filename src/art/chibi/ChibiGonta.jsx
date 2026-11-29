// Character Studio draft. Gonta uses the shared face, skeleton and cel/ink batching.
import React from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Character, M, Merge, cel, spec } from '../../GhibliPerson.jsx'
import { MIDFACE, makeFace, makeHeadSDF } from './castFace.jsx'
import { tagAW, makeHairMat, makeHairInk } from './castHair.js'

// Head pass 1, traced off the concept sheet (docs/characters/ref/gonta-concept.jpg) with the eye spacing as the ruler
// (head frame: 1 unit ~ 1880 sheet px). The skull is the template's; the lower face is his own: a broad jaw that stays
// wide to below the mouth (jowls), then a full flat-bottomed chin that reaches nearly as far forward as the nose.
// His features are bigger for his head than hers: the head frame is scaled up by 1 / K and the skull narrowed
// (sheet: face edge 0.0475 beside the eyes, against her 0.058).
const K = 0.9
const HEAD_S = [0.84, 0.92, 0.92]
const UPPER = [-0.026, 0.012, 0.042, 0.0295, 0.035, 0.016] // the template's round cheeks (as a centred lump), narrowed
// pass 2 (KT picked A, raise 3 from a ladder): pass 1's fullness lifted 0.009 up the face, its lower edge 0.0054,
// so the fullness sits on the lower cheeks rather than down on the jaw line
const JOWL = [0.021, -0.034, 0.018, 0.0245, 0.0186, 0.032, 0.012] // a mirrored pair: the lower face stays wide to below the mouth
const MUZZLE = [-0.034, 0.038, 0.026, 0.0196, 0.022, 0.012] // mouth and chin full and forward
const MID = [[MIDFACE[0][0] - 0.0026, ...MIDFACE[0].slice(1)], MIDFACE[1]] // the nose step follows his lower nose
const HEAD = { headS: HEAD_S, lumps: [UPPER], chin: MUZZLE, cheek: JOWL, midface: MID }
// stubble band (sheet): from the sideburns along the jaw to a short goatee patch under the lower lip; a jagged top edge
const GONTA_STUBBLE = { top: [-0.0475, -0.0520, -0.0370], color: '#9c7349', flat: true }
const skin = '#f3bf98', hair = '#694329', hairHi = '#80563a', tan = '#c69a66', rib = '#a77a4b', pom = '#6c4427'
const yellow = '#f4bc43'
const ball = new THREE.SphereGeometry(1, 20, 14)
const lathe = points => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 48)
// raincoat body (chest-bone frame, y 0 = 0.217 up the body): a bell from a narrow neck and sloping shoulders out to a wide hem
const coat = lathe([[0, -.097], [.103, -.097], [.108, -.093], [.104, -.065], [.094, -.025], [.082, .016], [.070, .046], [.054, .066], [.034, .080], [.026, .086], [0, .086]])
const pocket = new THREE.BoxGeometry(.032, .031, .004)
// beanie, in its own frame (ring centre at the cuff's lower edge, +y up the tilted crown): a thick rolled cuff,
// a round dome, knit ribs running from the cuff up to the crown, and a fluffy pom-pom
const BEANIE = [[.0560, .0000], [.0610, -.0010], [.0640, .0020], [.0648, .0095], [.0648, .0185], [.0636, .0245], [.0612, .0264],
  [.0596, .0262], [.0604, .0285], [.0612, .0345], [.0602, .0425], [.0572, .0505], [.0510, .0585], [.0415, .0648],
  [.0296, .0700], [.0156, .0730], [0, .0738]]
const beanieR = h => { for (let i = 1; i < BEANIE.length; i++) { const [r0, h0] = BEANIE[i - 1], [r1, h1] = BEANIE[i]; if (h >= Math.min(h0, h1) && h <= Math.max(h0, h1) && h1 !== h0) return r0 + (r1 - r0) * (h - h0) / (h1 - h0) } return 0 }
const shell = lathe(BEANIE)
function ribs() {
  const parts = []
  const tube = (pts, r) => parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, r, 4, false))
  for (let i = 0; i < 24; i++) { // dome ribs, converging on the crown
    const a = i * Math.PI / 12, pts = []
    for (let h = .0290; h <= .0690; h += .0034) { const r = beanieR(h) + .0003; pts.push(new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a))) }
    tube(pts, .00072)
  }
  for (let i = 0; i < 36; i++) { // cuff ribs
    const a = (i + .5) * Math.PI / 18, pts = []
    for (let h = .0035; h <= .0240; h += .0023) { const r = beanieR(h) + .0002; pts.push(new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a))) }
    tube(pts, .00062)
  }
  return mergeGeometries(parts)
}
const ribGeo = ribs()
const groove = new THREE.TorusGeometry(.0598, .0010, 6, 64).rotateX(Math.PI / 2).translate(0, .0266, 0)
// pom-pom: a ring of puffs round a core, so its ink outline reads as the sheet's scalloped edge
const POM = [[0, 0, 0, .0165], ...Array.from({ length: 9 }, (_, i) => { const a = i * Math.PI * 2 / 9; return [.0128 * Math.cos(a), .0030 + .0040 * Math.sin(a * 2), .0128 * Math.sin(a), .0084] }),
  ...Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 2 / 5 + .3; return [.0072 * Math.cos(a), .0125, .0072 * Math.sin(a), .0080] })]
// the beanie sits back on the head: the cuff's front edge just above the fringe (y .016), the back down by the nape
const HAT_POS = [0, -.0055, .005], HAT_TILT = -.376
function Oval({ color, ...props }) {
  return <M geo={ball} mat={cel(color)} {...props} />
}
function Beanie() {
  return <group position={HAT_POS} rotation={[HAT_TILT, 0, 0]}>
    <group scale={[1, 1, .92]}>
      <M geo={shell} mat={cel(tan)} />
      <M geo={ribGeo} mat={cel(rib)} outline={false} />
      <M geo={groove} mat={cel('#a2744a')} outline={false} />
    </group>
    <group position={[0, .0875, .011]}>
      {POM.map(([x, y, z, r], i) => <Oval key={i} color={i ? pom : '#6a4226'} position={[x, y, z]} scale={r} />)}
    </group>
  </group>
}
// hair and ears: one mesh on the shared hair shader (warm shadows; aSkin 1 = skin, 0.7 = the darker inside of the ear)
// + one ink hull. The beanie stays on the cel batch.
const GONTA_HAIR_OFF = new Float32Array(12)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler()
const fine = new THREE.SphereGeometry(1, 40, 28) // the big back-of-head piece: fine enough that the cuff's lower edge cuts it cleanly
function piece(parts, pos, rot, scl, skin = 0, parent = null, geo = ball) {
  const g = geo.clone(); _m.compose(new THREE.Vector3(...pos), _q.setFromEuler(_e.set(...rot)), new THREE.Vector3(...[scl].flat().length === 1 ? [scl, scl, scl] : scl))
  if (parent) _m.premultiply(parent); g.applyMatrix4(_m)
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(skin), 1)); parts.push(g)
}
const _up = new THREE.Vector3(0, 1, 0)
function lock(parts, pos, dir, len, w) { // a pointed oval along dir, its root at pos
  const v = new THREE.Vector3(...dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(_up, v), g = ball.clone()
  _m.compose(new THREE.Vector3(...pos).addScaledVector(v, len * .6), q, new THREE.Vector3(w, len, w * 1.3)); g.applyMatrix4(_m)
  g.setAttribute('aSkin', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(0), 1)); parts.push(g)
}
function hairGeo() {
  const P = [], fineInk = new Set()
  piece(P, [0, .002, -.010], [0, 0, 0], [.0560, .049, .0435], 0, null, fine) // the back of the head, inside the cuff
  piece(P, [0, -.027, -.019], [-.30, 0, 0], [.0490, .0285, .0320], 0, null, fine) // the hair showing under the back of the cuff, rounded down to the nape (sheet back view)
  piece(P, [0, .0135, .042], [0, 0, 0], [.030, .0058, .0150]) // fringe peeking out under the front of the cuff
  piece(P, [.005, .0092, .0530], [0, 0, -.55], [.0085, .0036, .0036]) // a short tuft curling down
  piece(P, [-.013, .0105, .0520], [0, 0, .35], [.0072, .0030, .0032])
  for (const d of [-1, 1]) {
    piece(P, [d * .0470, -.0150, .0090], [0, d * .30, d * -.06], [.0040, .0140, .0064]) // slim sideburns down in front of the ears to meet the stubble
    piece(P, [d * .0470, -.0035, -.0010], [0, d * -.10, 0], [.0060, .0055, .0150]) // a thin strip of hair over the temple under the cuff
    // big round ears, low and set back (sheet: centre between nose and mouth height, behind the sideburn), the bowl facing forward
    const ear = new THREE.Matrix4().compose(new THREE.Vector3(d * .0530, -.0285, -.0120), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, d * -.30, d * -.08)), new THREE.Vector3(1, 1, 1))
    piece(P, [0, 0, 0], [0, 0, 0], [.0064, .0150, .0124], 1, ear) // a round ear (sheet: about 0.8 as wide as tall)
    fineInk.add(P.length); fineInk.add(P.length + 1)
    piece(P, [d * .0040, -.0010, .0016], [0, 0, 0], [.0026, .0110, .0086], .97, ear) // the rosy bowl, opening toward the face (the sheet's C)
    piece(P, [d * .0047, -.0006, -.0042], [0, 0, 0], [.0020, .0090, .0030], 1, ear) // the rim curling round the back of the bowl
  }
  const nHair = P.length, ink = P.map((g, k) => fineInk.has(k) ? .35 : 1) // ear bowl and rim: a fine line
  // knob nose (sheet: a round button between the lower eyelids): a skin ball standing on the face surface
  const sdfH = makeHeadSDF(HEAD), NY = -0.0263
  let z = .09; for (; z > 0; z -= .0004) if (sdfH(0, NY, z) < 0) break
  piece(P, [0, NY, z + .0004], [0, 0, 0], [.0062, .0048, .0040], .93) // a light flush
  P.forEach((g, k) => g.setAttribute('aInk', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k < nHair ? ink[k] : .3), 1))) // the nose takes a fine line
  const g = mergeGeometries(P); tagAW(g, () => [0, 0]); g.computeBoundingSphere(); return g
}
const HAIR_GEO = hairGeo()
const hairMat = makeHairMat(skin, hair, hairHi, GONTA_HAIR_OFF)
const hairInk = (() => { const m = makeHairInk(GONTA_HAIR_OFF) // per-piece ink weight (aInk), as on Ishi
  m.vertexShader = 'attribute float aInk;\n' + m.vertexShader.replace('n*uT*sil*under', 'n*uT*aInk*sil*mix(1., under, aInk)'); return m })()
function GontaHair({ set }) {
  return <group ref={set('hair')}>
    <mesh geometry={HAIR_GEO} material={hairMat} /><mesh geometry={HAIR_GEO} material={hairInk} />
    <Merge><Beanie /></Merge>
  </group>
}
// coat surface helpers (chest frame): radius of the bell at height y, and a point on it at x
const COAT_PTS = [[.103, -.097], [.108, -.093], [.104, -.065], [.094, -.025], [.082, .016], [.070, .046], [.054, .066], [.034, .080]]
const coatR = y => { for (let i = 1; i < COAT_PTS.length; i++) { const [r0, y0] = COAT_PTS[i - 1], [r1, y1] = COAT_PTS[i]; if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0) } return .03 }
const COAT_Z = .004, COAT_ZS = .97
const onCoat = (x, y, out = .0008) => { const r = coatR(y) + out; return [x, y, COAT_Z + COAT_ZS * Math.sqrt(Math.max(r * r - x * x, 0))] }
const coatYaw = (x, y) => Math.asin(Math.max(-.95, Math.min(.95, x / coatR(y))))
// hood (chest frame): one continuous padded shell. Round the neck, each cross-section rises from inside the collar
// to a soft rolled top edge, then falls down the outside onto the coat: a short fall at the front and sides (the
// padded collar framing the face, sheet front view, down to a V on the chest) and a long, fuller one at the back,
// where the hood drapes over the upper back to a rounded point (sheet back and side views).
const INK = '#3b2621'
const HOOD_A0 = .36
function hoodSection(a) {
  const f = Math.max(0, Math.cos(a)), w = (1 - Math.cos(a)) / 2, end = Math.min(1, (Math.min(a, Math.PI * 2 - a) - HOOD_A0) / .5)
  // pass 3 (KT): the collar sits lower, below the jaw (sides 0.094, front 0.062), stands out less, and the back is smaller
  const ht = .094 - .032 * f ** 1.5, rt = .084 - .020 * f ** 2 - .006 * w ** 2
  const hb = ht - (.016 + .008 * end + .058 * w ** 3), rb = coatR(hb) + .0020
  const bulge = .004 + .004 * end + .010 * w ** 2, rm = Math.max(rt, rb) + bulge * .55 + .0015
  return [[rt - .014, ht - .022], [rt - .010, ht - .005], [rt - .003, ht + .002], [rt + .005, ht - .002],
    [rm, ht - .30 * (ht - hb)], [Math.max(rb + bulge * .35, rb + .004), hb + .32 * (ht - hb)], [rb, hb]]
}
function hoodShell() {
  const NA = 76, NT = 30, pos = [], idx = []
  for (let i = 0; i <= NA; i++) {
    const a = HOOD_A0 + (Math.PI * 2 - 2 * HOOD_A0) * i / NA
    const curve = new THREE.CatmullRomCurve3(hoodSection(a).map(([r, h]) => new THREE.Vector3(r, h, 0)), false, 'centripetal')
    for (let j = 0; j <= NT; j++) { const p = curve.getPoint(j / NT); pos.push(p.x * Math.sin(a), p.y, COAT_Z + COAT_ZS * p.x * Math.cos(a)) }
  }
  for (let i = 0; i < NA; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
const hood = hoodShell()
// the ink line along the hood's lower edge, where it lies on the coat (the sheet's outline of the hood)
const hoodEdge = (() => { const pts = []
  for (let i = 0; i <= 60; i++) { const a = HOOD_A0 + (Math.PI * 2 - 2 * HOOD_A0) * i / 60, sec = hoodSection(a), [r, h] = sec[sec.length - 2], [rb, hb] = sec[sec.length - 1]
    const rr = rb + .0012, hh = hb + .0015; pts.push(new THREE.Vector3(rr * Math.sin(a), hh, COAT_Z + COAT_ZS * rr * Math.cos(a))) }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .0011, 5, false) })()
// the seam down the middle of the hood's back
const hoodSeam = (() => { const c = new THREE.CatmullRomCurve3(hoodSection(Math.PI).slice(3).map(([r, h]) => new THREE.Vector3(0, h, COAT_Z - COAT_ZS * (r + .0012))))
  return new THREE.TubeGeometry(c, 24, .0009, 4, false) })()
// the storm flap down the front, slightly left of centre (sheet): a strip that follows the bell
const FLAP_X = -.004
const flap = new THREE.BufferGeometry()
const flapYs = [-.096, -.088, -.070, -.050, -.030, -.010, .010, .030, .046, .058]
flap.setAttribute('position', new THREE.Float32BufferAttribute(flapYs.flatMap(y => [...onCoat(FLAP_X - .006, y, .0012), ...onCoat(FLAP_X + .006, y, .0012)]), 3))
flap.setIndex(flapYs.slice(1).flatMap((_, i) => { const n = 2 * i; return [n, n + 1, n + 2, n + 1, n + 3, n + 2] }))
flap.computeVertexNormals()
const hem = lathe([[.104,-.096],[.1085,-.093],[.108,-.089]])
const cuff = lathe([[.024,-.001],[.0285,0],[.0295,.002],[.0295,.015],[.0285,.017],[.024,.017]]) // a flat turned-back band (KT: flatter, not rounded out)
const shaft = lathe([[.022,-.025],[.026,-.019],[.025,-.005],[.029,.024],[.030,.034],[.026,.034]])
const bootRim = lathe([[.030,.027],[.031,.028],[.031,.034],[.029,.036],[.025,.035]])
const outsole = lathe([[0,-.043],[.033,-.043],[.035,-.040],[.035,-.035],[.033,-.033],[0,-.033]])
function Boot() { // big wellies (sheet: shaft 0.039 across, a long round-toed foot)
  return <group scale={[1.42, 1.08, 1.32]}>
    <M geo={shaft} mat={cel('#57683e')} scale={[1,1,.97]} />
    <M geo={bootRim} mat={cel('#435332')} outline={false} />
    <Oval color="#586940" position={[0,-.026,.012]} scale={[.034,.018,.044]} />
    <M geo={outsole} mat={cel('#353f2d')} position={[0,0,.011]} scale={[1,1,1.32]} />
  </group>
}
function Wrist() {
  return <M geo={cuff} mat={cel('#e6a934')} />
}
// a patch lying on the coat (x0..x1, y0..y1 in the chest frame), standing `out` off it, and its border as a thin ink line
function coatPatch(x0, x1, y0, y1, out, N = 8) {
  const pos = [], idx = []
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(...onCoat(x0 + (x1 - x0) * i / N, y0 + (y1 - y0) * j / N, out))
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
function coatBorder(x0, x1, y0, y1, out, r = .00085, open = false) {
  const c = [[x0, y1], [x0, y0], [x1, y0], [x1, y1]], pts = []
  if (!open) c.push([x0, y1])
  for (let k = 0; k < c.length - 1; k++) for (let t = 0; t < 1; t += .125) { const [ax, ay] = c[k], [bx, by] = c[k + 1]; pts.push(new THREE.Vector3(...onCoat(ax + (bx - ax) * t, ay + (by - ay) * t, out))) }
  pts.push(new THREE.Vector3(...onCoat(...c[c.length - 1], out)))
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .05), 64, r, 4, false)
}
const pockets = [-1, 1].map(d => { const x0 = d < 0 ? -.087 : .033, x1 = x0 + .054
  return { body: coatPatch(x0, x1, -.072, -.028, .0012), seam: coatBorder(x0, x1, -.072, -.028, .0013, .0010, true),
    flap: coatPatch(x0 - .002, x1 + .002, -.030, -.012, .0030), flapLine: coatBorder(x0 - .002, x1 + .002, -.030, -.012, .0031, .0011), bx: (x0 + x1) / 2 } })
const coatLine = '#d9992c', coatDark = '#e2a636', coatLite = '#ffcd55'
function Raincoat() {
  return <>
    <M geo={coat} mat={cel(yellow)} position={[0, 0, COAT_Z]} scale={[1, 1, COAT_ZS]} />
    <M geo={hood} mat={cel(coatLite)} />
    <M geo={hoodSeam} mat={cel(coatLine)} outline={false} />
    <M geo={hoodEdge} mat={cel(INK)} outline={false} />
    <M geo={hem} mat={cel(coatLine)} position={[0, 0, COAT_Z]} scale={[1, 1, COAT_ZS]} outline={false} />
    {/* big patch pockets low on the front, each under a buttoned flap (sheet) */}
    {pockets.map((p, k) => <React.Fragment key={k}>
      <M geo={p.body} mat={cel('#f0b53d')} outline={false} /><M geo={p.seam} mat={cel(INK)} outline={false} />
      <M geo={p.flap} mat={cel(coatLite)} outline={false} /><M geo={p.flapLine} mat={cel(INK)} outline={false} />
      <Oval color="#c98f2c" position={onCoat(p.bx, -.022, .0045)} scale={[.0040, .0040, .0016]} outline={false} />
    </React.Fragment>)}
    {/* snaps down the storm flap */}
    {[.040, -.012, -.088].map(y => <Oval key={y} color="#c98f2c" position={onCoat(FLAP_X, y, .0035)} scale={[.0042, .0042, .0018]} outline={false} />)}
    <M geo={flap} mat={cel(coatLine)} outline={false} />
    {/* the grey striped shirt showing in the V under the chin */}
    <group position={[0, .075, .047]} rotation={[-.5, 0, 0]}>{[0, 1, 2, 3].map(k =>
      <Oval key={k} color={k % 2 ? '#8e8a84' : '#bdb8ae'} outline={false} position={[0, -.0042 * k, .0004 * k]} scale={[.024 - .005 * k, .0024, .010]} />)}</group>
  </>
}
const cfg = {
  name: 'fisherman', age: 'adult',
  body: { H: .89, head: 1.45 / K, headS: HEAD_S, torso: 1.13, leg: .96, girth: 1.25, chestW: 1.12, bellyZ: .86,
    arm: 1.40, armR: [1.45, 1.65, 1.8], armA: .40, shX: 1.26, hand: 1.2,
    legR: 1.75, legX: 1.40, foot: 1.26, bootW: 1.9, bootH: 1.45, bootL: 1.4,
    headUp: .006, anY: .044, soleY: .0012, bootShaft: [.025, .032, .026, .012], cheek: JOWL, lumps: [UPPER], chin: MUZZLE, midface: MID },
  outfit: { type: 'jacket', sleeve: 'none', skin, faceFlat: 1, top: yellow, acc: yellow, bottom: '#785435', shoe: '#52603a', shoeY: .079, long: true },
  hair: { style: 'chibi', c: hair }, face: {}, walk: { smooth: true },
  ext: { Face: makeFace({ kind: 'gonta', fy0: -.055, shape: HEAD, stubble: GONTA_STUBBLE, blush: .72 }), Hair: GontaHair, Coat: Raincoat, Boot, Wrist },
}
// his jaw dips below the painter's neck line, which tinted the lower face towards the coat: keep the whole head skin
{ const S = spec(cfg.body), r = S.headR; cfg.outfit.skinEll = [S.headC.x, S.headC.y, S.headC.z, r.x * 1.2, r.y * 1.3, r.z * 1.3] }
export function ChibiGonta({ st, scale = .8, res = 52 }) {
  return <Character cfg={cfg} st={st} scale={scale} res={res} />
}

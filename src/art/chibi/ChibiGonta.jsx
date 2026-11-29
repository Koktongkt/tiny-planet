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
const coat = lathe([[0, -.086], [.082, -.086], [.086, -.082], [.084, -.052], [.081, -.018], [.077, .017], [.069, .043], [.044, .062], [.024, .068], [0, .068]])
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
// Each rib runs from the neck seam to the rolled lip and back into the lining.
function hoodShell() {
  const vertices = [], indices = []
  const rings = [[.034,.035,.062,0], [.063,.050,.063,.062], [.070,.058,.082,.066],
    [.069,.057,.086,.065], [.064,.052,.083,.064], [.042,.039,.064,.025], [.034,.035,.062,0]]
  for (const [rx, rz, height, drop] of rings) {
    for (let i = 0; i < 64; i++) {
      const a = i * Math.PI / 32, front = Math.cos(a), back = (1 - front) / 2
      vertices.push(rx * Math.sin(a), height - drop * back ** 1.8 - .028 * Math.max(0, front) ** 6, rz * front - .017 * back)
    }
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < 64; i++) {
    const v = j * 64 + i, next = j * 64 + (i + 1) % 64
    indices.push(v, next, v + 64, next, next + 64, v + 64)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
const hood = hoodShell()
// Follow the coat surface so the storm flap and snaps stay visible down the front.
const flapRows = [[-.082,.071],[-.052,.070],[-.018,.0675],[.017,.064],[.043,.058],[.055,.047]]
const flap = new THREE.BufferGeometry()
flap.setAttribute('position', new THREE.Float32BufferAttribute(
  flapRows.flatMap(([y,z]) => [-.005,y,z,.005,y,z]), 3))
flap.setIndex(flapRows.slice(1).flatMap((_, i) => {
  const n = 2*i
  return [n,n+1,n+2,n+1,n+3,n+2]
}))
flap.computeVertexNormals()
const hem = lathe([[.082,-.084],[.0865,-.081],[.086,-.078]])
const cuff = lathe([[.016,-.001],[.021,0],[.022,.009],[.020,.011]])
const shaft = lathe([[.022,-.025],[.026,-.019],[.025,-.005],[.029,.024],[.030,.034],[.026,.034]])
const bootRim = lathe([[.030,.027],[.031,.028],[.031,.034],[.029,.036],[.025,.035]])
const outsole = lathe([[0,-.043],[.033,-.043],[.035,-.040],[.035,-.035],[.033,-.033],[0,-.033]])
function Boot() {
  return <>
    <M geo={shaft} mat={cel('#57683e')} scale={[1,1,.97]} />
    <M geo={bootRim} mat={cel('#435332')} outline={false} />
    <Oval color="#586940" position={[0,-.026,.012]} scale={[.034,.018,.044]} />
    <M geo={outsole} mat={cel('#353f2d')} position={[0,0,.011]} scale={[1,1,1.32]} />
  </>
}
function Wrist() {
  return <M geo={cuff} mat={cel('#e6a934')} />
}
function Raincoat() {
  return <>
    <M geo={coat} mat={cel(yellow)} scale={[1, 1, .82]} />
    <M geo={hood} mat={cel('#ffca51')} />
    <M geo={hem} mat={cel('#dfa134')} scale={[1,1,.82]} outline={false} />
    {[-1, 1].map(d => <group key={d}>
      <Oval outline={false} color="#ffcb53" position={[d * .026, .056, .021]} rotation={[.16, 0, d * .47]} scale={[.041, .013, .023]} />
      <group position={[d * .042, -.055, .063]} rotation={[0, d * .45, 0]}>
        <M outline={false} geo={pocket} mat={cel('#edb43e')} />
        <Oval outline={false} color="#ffcb53" position={[0, .014, .002]} scale={[.019, .007, .004]} />
        <Oval color="#bc8934" position={[0, .013, .005]} scale={[.0024, .0024, .0012]} outline={false} />
      </group>
    </group>)}
    {[[.043,.058],[.017,.064],[-.018,.0675],[-.052,.070],[-.082,.071]].map(([y,z]) =>
      <Oval key={y} color="#b67f2d" position={[0,y,z+.003]} scale={[.0031,.0031,.0019]} outline={false} />)}
    <M geo={flap} mat={cel('#e7aa39')} outline={false} />
  </>
}
const cfg = {
  name: 'fisherman', age: 'adult',
  body: { H: .89, head: 1.45 / K, headS: HEAD_S, torso: 1.13, leg: .96, girth: 1.25, chestW: 1.12, bellyZ: .86,
    arm: .96, armR: [1.12, 1.4, 1.5], armA: .42, shX: 1.26, hand: 1.2,
    legR: 1.28, legX: 1.06, foot: 1.26, bootW: 1.34, bootH: 1.45, bootL: 1.04,
    headUp: .006, anY: .044, soleY: .0012, bootShaft: [.025, .032, .026, .012], cheek: JOWL, lumps: [UPPER], chin: MUZZLE, midface: MID },
  outfit: { type: 'jacket', skin, faceFlat: 1, top: yellow, acc: yellow, bottom: '#785435', shoe: '#52603a', shoeY: .074, long: true },
  hair: { style: 'chibi', c: hair }, face: {}, walk: { smooth: true },
  ext: { Face: makeFace({ kind: 'gonta', fy0: -.055, shape: HEAD, stubble: GONTA_STUBBLE, blush: .72 }), Hair: GontaHair, Coat: Raincoat, Boot, Wrist },
}
// his jaw dips below the painter's neck line, which tinted the lower face towards the coat: keep the whole head skin
{ const S = spec(cfg.body), r = S.headR; cfg.outfit.skinEll = [S.headC.x, S.headC.y, S.headC.z, r.x * 1.2, r.y * 1.3, r.z * 1.3] }
export function ChibiGonta({ st, scale = .8, res = 52 }) {
  return <Character cfg={cfg} st={st} scale={scale} res={res} />
}

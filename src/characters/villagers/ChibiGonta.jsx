import {FishProp,catchHands} from '../../art/chibi/CatchBasket.jsx'
// Gonta the fisherman (in the game in place of the old fisherman; studio: ?view=charstudio&dev=chibi-drafts&char=gonta).
// Uses the shared face, skeleton and cel/ink batching.
import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setDown } from '../rig/setDown.js'
import { accessoryBall } from '../rig/costume.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Character, M, Merge, cel, spec } from '../../GhibliPerson.jsx'
import { MIDFACE, makeFace, makeHeadSDF } from '../../art/chibi/castFace.jsx'
import { tagAW, makeHairMat, makeHairInk } from '../../art/chibi/castHair.js'
import { makeLife, lifeStep, lifePost } from '../../animation/life.js'
import { envelope, approach } from '../../animation/lifeCore.js'
import { GONTA_MOTION, between } from '../motion.js'
import { q, planetRef } from '../../common.jsx'
import { R as PLANET_R, HARB_W } from '../../world.js'
import { WATER_DROP } from '../../world/shoreSetting.js'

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
const ball = accessoryBall()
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

// ================= motion =================
// Walk: heavy and unhurried (cfg.walk). Each time he sets off he either carries the rod over his right shoulder or
// walks empty-handed (GONTA_MOTION.carryChance). Fishing (the game's 'fish' act): he stands, or sits on his folding
// chair (sitChance), with the chair, bait box and bucket set on the ground; he waits, now and then reels in, sometimes
// lands a fish (holds it up, pleased, drops it in the bucket) and casts again. Idle: scratches his stubble, stretches his
// back. Reactions: a nod to villagers, a pleased hum when given a gift (st.gift = true, or window.__gontaGift()).
// Studio hooks: ?act=fish&dur=999 (fishing), &gsit=0|1, &gphase=wait|reel|catch|cast, &greact=nod|gift (loops),
// &gcarry=0|1, &gfid=stubble|backstretch.
const LIFE_OFF = q.has('still') && !q.has('life')
const QS = k => (q.has(k) ? q.get(k) : null)
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const PH = { wait: 0, reel: 2.4, catch: 3.0, cast: 1.5 } // phase lengths (wait is rolled)
const REACT = { nod: 1.3, gift: 3.4 }
function newG() { return { carry: 0, carryOn: false, moving: false, fishing: false, sit: false, sitW: 0, ph: 'wait', pu: 0, pd: 4, react: null, ru: 0, nodCD: 6, fishOut: 0 } }
const mixTo = (o, k, v, w) => { o.rotation[k] += (v - o.rotation[k]) * w }

// the fishing pose (base rig, called from Character's act hook): rod held out over the water in both hands
function fishPose(B, st, w) {
  const G = st.g || (st.g = newG()), sw = G.sitW, ph = G.ph, k = G.pd > 0 ? Math.min(1, G.pu / G.pd) : 0
  if (sw > 0) { B.root.position.y += (CHAIR_POSE_Y - B.root.position.y) * sw * w; for (const s of ['L', 'R']) { mixTo(B['th' + s], 'x', -.95, sw * w); mixTo(B['th' + s], 'z', s === 'L' ? -.12 : .12, sw * w); mixTo(B['sh' + s + 'n'], 'x', .85, sw * w); mixTo(B['ft' + s], 'x', .1, sw * w) } } // knees lower and a little apart: the boots come out under the coat hem
  let uR = -.55, fR = -.95, uL = -.85, fL = -.85, lean = .04, head = .10
  if (ph === 'reel') { const crank = Math.sin(G.pu * 12), heave = sst(0, .25, k) * (1 - sst(.85, 1, k))
    uR = -.95 - .25 * heave; fR = -.75 + .28 * crank * heave; uL = -1.15 - .3 * heave; fL = -.7; lean = -.12 * heave; head = .02; st.actMood = 'strain' }
  else if (ph === 'catch') { const up = sst(0, .2, k) * (1 - sst(.82, 1, k)), look = sst(.15, .3, k) * (1 - sst(.7, .85, k))
    uR = -.55 - .45 * up; fR = -.95 - .2 * up; uL = -.85 - .35 * up; fL = -.85 - .3 * up; lean = -.08 * up; head = .10 - .12 * look; st.actMood = look > .3 ? 'wow' : null }
  else if (ph === 'cast') { const back = sst(0, .35, k) * (1 - sst(.38, .62, k))
    uR = -.80 - 1.5 * back; fR = -.55 - .9 * back; uL = -.95 - .5 * back; lean = .04 - .1 * back + .08 * sst(.4, .6, k) * (1 - sst(.75, 1, k)); st.actMood = null }
  else { const bob = Math.sin(G.pu * .9) * .03; uR += bob; uL += bob; st.actMood = 'calm' }
  mixTo(B.upR, 'x', uR, w); mixTo(B.upR, 'z', -.22, w); mixTo(B.foR, 'x', fR, w)
  mixTo(B.upL, 'x', uL, w); mixTo(B.upL, 'z', .30, w); mixTo(B.foL, 'x', fL, w)
  mixTo(B.chest, 'x', lean + .1 * sw, w); mixTo(B.head, 'x', head, w)
  return true
}

// his own idle fidgets and reactions, on top of the shared life layer (which times the fidgets: L.fid, L.fu)
function gontaActs(L, B, st, dt) {
  const G = st.g || (st.g = newG()), FID = L.P.fidgets, still = (st.move || 0) < .2 && !st.act
  // rod over the shoulder: rolled at each walk start; the arm lifts to hold the rod's butt in front of the shoulder
  const mv = (st.move || 0) > .1
  if (mv && !G.moving) G.carryOn = QS('gcarry') != null ? QS('gcarry') === '1' : L.rnd() < L.P.carryChance
  if (!mv && !G.moving && QS('gcarry') != null) G.carryOn = QS('gcarry') === '1'
  G.moving = mv
  G.carry = approach(G.carry, G.carryOn && !st.act ? 1 : 0, G.carryOn ? 4 : 6, dt)
  if (G.carry > 0) { const c = G.carry, sw = Math.sin(st.phase || 0) * .05 * (st.move || 0)
    mixTo(B.upR, 'x', -.62 + sw, c); mixTo(B.upR, 'z', .05, c); mixTo(B.upR, 'y', .25, c); mixTo(B.foR, 'x', -1.95, c); mixTo(B.foR, 'y', -.25, c) }
  // fidgets (the rod arm stays on the rod: with the rod he scratches with the other hand and skips the back stretch)
  if (QS('gfid') && !L.fid && still) { L.fid = QS('gfid'); L.fu = 0 }
  if (L.fid === 'backstretch' && G.carry > .3) L.fid = 'stubble'
  if (L.fid === 'stubble' && still) { const d = FID.stubble, k = L.fu / d, e = envelope(L.fu, d, .5), sc = Math.sin(L.fu * 15) * sst(.22, .3, k) * (1 - sst(.72, .8, k))
    B.upL.rotation.x -= 1.0 * e; B.upL.rotation.z -= .55 * e; B.foL.rotation.x -= 2.1 * e; B.foL.rotation.y += .35 * e + .12 * sc * e
    B.head.rotation.x -= .16 * e; B.head.rotation.z -= .06 * e; L.squint = Math.max(L.squint, .35 * e); L.gy = .3 * e }
  if (L.fid === 'backstretch' && still) { const d = FID.backstretch, k = L.fu / d, e = envelope(L.fu, d, .55), arch = sst(.25, .5, k) * (1 - sst(.75, .95, k))
    for (const [s, sd] of [['L', -1], ['R', 1]]) { B['up' + s].rotation.x += .55 * e; B['up' + s].rotation.z += sd * .22 * e; B['fo' + s].rotation.x -= .55 * e }
    B.chest.rotation.x -= .22 * arch * e; B.root.rotation.x -= .05 * arch * e; B.head.rotation.x -= .14 * arch * e; B.chest.rotation.y += .1 * Math.sin(k * Math.PI * 2) * arch
    L.open = Math.min(L.open, 1 - .9 * arch); B.chest.scale.y *= 1 + .03 * arch }
  if (st.act !== 'wave') G.waved = false
  // reactions: a nod to a villager nearby (cooldown), a pleased hum for a gift; both also loop in the studio (?greact)
  G.nodCD -= dt
  if (!G.react && L.near > .3 && L.tk === 1 && G.nodCD <= 0 && (st.move || 0) < .85) { G.react = 'nod'; G.ru = 0; G.nodCD = between(L.rnd, L.P.nodEvery) }
  if (st.gift || (typeof window !== 'undefined' && window.__gontaGiftT > (G.giftSeen || 0))) { st.gift = false; G.giftSeen = window.__gontaGiftT || 0; G.react = 'gift'; G.ru = 0 }
  if (!G.react && QS('greact')) { G.react = QS('greact'); G.ru = -.6 }
  if (G.react) { const d = REACT[G.react]; G.ru += dt; const u = Math.max(0, G.ru), k = u / d
    if (G.react === 'nod') { const n = Math.sin(Math.min(1, k * 1.25) * Math.PI) ** 1.5
      B.head.rotation.x += .30 * n; B.chest.rotation.x += .05 * n; L.squint = Math.max(L.squint, .3 * n) }
    else { const e = envelope(u, d, .45), sway = Math.sin(u * 4.2) * e // gift: hands clasped in front, a little hum and sway, eyes happily shut
      if (!st.act) { B.upL.rotation.x -= .38 * e; B.upR.rotation.x -= .38 * e * (1 - G.carry); B.upL.rotation.z += .30 * e; B.upR.rotation.z -= .30 * e * (1 - G.carry); B.foL.rotation.x -= .95 * e; B.foR.rotation.x -= .95 * e * (1 - G.carry) }
      B.head.rotation.z += .10 * sway; B.chest.rotation.z -= .03 * sway; B.head.rotation.x += .06 * e; B.root.position.y += .002 * Math.abs(sway)
      L.open = Math.min(L.open, 1 - .95 * e); L.blush = Math.max(L.blush, e); L.mood = 'happy' }
    if (u >= d) G.react = null }
}

// fishing phases: wait -> reel -> (catch) -> cast -> wait
function fishStep(L, st, dt) {
  const G = st.g || (st.g = newG()), on = st.act === 'fish'
  if (on && !G.fishing) { G.sit = QS('gsit') != null ? QS('gsit') === '1' : L.rnd() < L.P.sitChance; G.ph = 'wait'; G.pu = 0; G.pd = between(L.rnd, L.P.fishWait) }
  G.fishing = on; G.sitW = approach(G.sitW, on && G.sit ? 1 : 0, 3, dt)
  if (!on) return
  const force = QS('gphase')
  G.pu += dt
  if (G.pu >= G.pd) { G.pu = 0
    if (force) { G.ph = force; G.pd = force === 'wait' ? 4 : PH[force] + .6 }
    else if (G.ph === 'wait') { G.ph = 'reel'; G.pd = PH.reel }
    else if (G.ph === 'reel') { G.ph = L.rnd() < L.P.catchChance ? 'catch' : 'cast'; G.pd = PH[G.ph] }
    else if (G.ph === 'catch') { G.ph = 'cast'; G.pd = PH.cast }
    else { G.ph = 'wait'; G.pd = between(L.rnd, L.P.fishWait) } }
  else if (force && G.ph !== force) { G.ph = force; G.pu = 0; G.pd = force === 'wait' ? 4 : PH[force] + .6 }
}

// ---- props: the rod (in his right fist), the line and bobber, the fish on the line, his gear on the ground ----
const ROD_L = .30
const rodGeo = lathe([[.0016, 0], [.0014, ROD_L * .5], [.0007, ROD_L], [0, ROD_L + .001]])
const gripGeo = lathe([[0, -.030], [.0038, -.030], [.0042, -.024], [.0040, .014], [.0030, .018], [0, .018]])
const reelGeo = new THREE.CylinderGeometry(.0072, .0072, .006, 16).rotateZ(Math.PI / 2)
function Rod({ st }) {
  const ref = useRef()
  return <group ref={r => { ref.current = r; if (st) st.gRod = r }} visible={false}>
    <Merge>
      <M geo={gripGeo} mat={cel('#6b4a30')} />
      <M geo={rodGeo} mat={cel('#33322f')} position={[0, .018, 0]} />
      <M geo={reelGeo} mat={cel('#9aa0a6')} position={[0, .004, -.009]} />
      <Oval color="#cfd3d6" position={[0, .004, -.0125]} scale={[.0015, .0015, .0015]} outline={false} />
    </Merge>
  </group>
}
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _d = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), _tip = new THREE.Vector3()
const DIRS = { carry: [.18, .55, -.82], wait: [-.34, .50, .80], reelUp: [-.26, .80, .54], catch: [-.30, .72, .62], back: [-.05, .85, -.52], low: [-.25, .25, .94] } // fishing: the rod angled across the body, over the left fist
const dirOf = (n, out) => out.set(...DIRS[n]).normalize()
function rodDir(G, out) {
  const k = G.pd > 0 ? Math.min(1, G.pu / G.pd) : 0, a = new THREE.Vector3(), b = new THREE.Vector3()
  if (!G.fishing) return dirOf('carry', out)
  if (G.ph === 'reel') { const h = sst(0, .25, k) * (1 - sst(.85, 1, k)); return out.copy(dirOf('wait', a).lerp(dirOf('reelUp', b), h)).normalize() }
  if (G.ph === 'catch') { const h = sst(0, .2, k) * (1 - sst(.82, 1, k)); return out.copy(dirOf('wait', a).lerp(dirOf('catch', b), h)).normalize() }
  if (G.ph === 'cast') { const bk = sst(0, .35, k) * (1 - sst(.38, .55, k)), fw = sst(.4, .55, k) * (1 - sst(.7, 1, k))
    return out.copy(dirOf('wait', a).lerp(dirOf('back', b), bk).lerp(dirOf('low', b), fw)).normalize() }
  return dirOf('wait', out).add(_tip.set(0, Math.sin(G.pu * .9) * .03, 0)).normalize()
}
// gear (body units, in his root frame on the ground): a folding camp chair, a tackle box, a bucket with fish
const SEAT_Y = .072, SEAT_THICKNESS = .010
// a big folding camp chair: wider than his coat, with armrests and a tall backrest behind him, so it reads round him
// when he sits (KT: the chair shows, the coat stays as it is)
const CH = { w: .19, d: .16, back: -.118, armY: .135, backTop: .235 }
function Chair() {
  const leg = new THREE.CylinderGeometry(.0042, .0042, SEAT_Y / Math.cos(.5), 6), post = new THREE.CylinderGeometry(.0040, .0040, CH.backTop - SEAT_Y, 6)
  const arm = new THREE.BoxGeometry(.016, .007, CH.d * .95), armPost = new THREE.CylinderGeometry(.0036, .0036, CH.armY - SEAT_Y, 6)
  const seat = new THREE.BoxGeometry(CH.w, SEAT_THICKNESS, CH.d), back = new THREE.BoxGeometry(CH.w * .94, .085, .006)
  const hw = CH.w / 2 - .006, z0 = CH.back + .014
  return <>
    {[-1, 1].map(s => <React.Fragment key={s}>
      <M geo={leg} mat={cel('#6f757a')} position={[s * hw, SEAT_Y / 2, z0 + CH.d / 2]} rotation={[.5, 0, 0]} />
      <M geo={leg} mat={cel('#6f757a')} position={[s * hw, SEAT_Y / 2, z0 + CH.d / 2]} rotation={[-.5, 0, 0]} />
      <M geo={post} mat={cel('#6f757a')} position={[s * hw, (SEAT_Y + CH.backTop) / 2, CH.back]} rotation={[-.08, 0, 0]} />
      <M geo={armPost} mat={cel('#6f757a')} position={[s * (hw + .004), (SEAT_Y + CH.armY) / 2, z0 + CH.d * .9]} />
      <M geo={arm} mat={cel('#3f6c7a')} position={[s * (hw + .004), CH.armY, z0 + CH.d / 2]} />
    </React.Fragment>)}
    <M geo={seat} mat={cel('#3f6c7a')} position={[0, SEAT_Y, z0 + CH.d / 2]} />
    <M geo={back} mat={cel('#3f6c7a')} position={[0, CH.backTop - .05, CH.back]} rotation={[-.08, 0, 0]} />
  </>
}
function BaitBox() {
  return <>
    <M geo={new THREE.BoxGeometry(.050, .026, .032)} mat={cel('#4d7a4a')} position={[0, .013, 0]} />
    <M geo={new THREE.BoxGeometry(.052, .007, .034)} mat={cel('#3e6a3c')} position={[0, .0295, 0]} />
    <M geo={new THREE.TorusGeometry(.009, .0016, 6, 14, Math.PI)} mat={cel('#c9a13a')} position={[0, .033, 0]} />
    <Oval color="#d8b25a" position={[0, .016, .0165]} scale={[.004, .003, .0015]} outline={false} />
  </>
}
function FishMesh({ c = '#e08a4a' }) {
  return <>
    <Oval color={c} scale={[.006, .010, .0036]} />
    <M geo={new THREE.ConeGeometry(.0055, .008, 3)} mat={cel(c)} position={[0, -.012, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 1, .4]} />
    <Oval color="#2a1a12" position={[.0025, .005, .0028]} scale={.0011} outline={false} />
  </>
}
function Bucket() {
  return <>
    <M geo={lathe([[0, 0], [.022, 0], [.026, .040], [.024, .040], [.021, .004], [0, .004]])} mat={cel('#7f97a8')} />
    <Oval color="#5a87a6" outline={false} position={[0, .034, 0]} scale={[.023, .001, .023]} />
    <M geo={new THREE.TorusGeometry(.025, .0013, 5, 24, Math.PI)} mat={cel('#5d6b75')} position={[0, .040, 0]} rotation={[0, 0, 0]} />
    <group position={[-.007, .040, .002]} rotation={[.3, 0, .4]}><FishMesh c="#d98a4c" /></group>
    <group position={[.008, .038, -.004]} rotation={[-.2, 0, -.5]}><FishMesh c="#8fa7b8" /></group>
  </>
}
const bobberGeo = new THREE.SphereGeometry(.0085, 12, 8)
// world objects for his fishing (in the character's ground frame): gear, the line, the bobber, the fish on the line
// where the bobber floats: in the game, on the harbour water ahead of him (his pier stands above it); in the studio, on the ground
const _w = new THREE.Vector3(), _c = new THREE.Vector3(), _m4 = new THREE.Matrix4()
function waterAhead(root, out) {
  out.set(.02, .004, .36)
  const P = planetRef.current; if (!P || q.has('view')) return out
  root.localToWorld(_w.copy(out)); _m4.copy(P.matrixWorld).invert(); _w.applyMatrix4(_m4)
  _w.normalize().multiplyScalar(PLANET_R + HARB_W - WATER_DROP + .004).applyMatrix4(P.matrixWorld)
  return root.worldToLocal(out.copy(_w))
}
function GontaGear({ st, k }) {
  const stay = React.useMemo(() => ({ keep: setDown(), from: null }), [])
  const tgt0 = React.useMemo(() => new THREE.Vector3(), [])
  const gear = useRef(), chair = useRef(), line = useRef(), bob = useRef(), fish = useRef(), me = useRef()
  const lineGeo = React.useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 12), 3)); return g }, [])
  useFrame((_, dt) => {
    const G = st.g, R = st.gRod, root = me.current; if (!root) return
    const on = !!(G && G.fishing), sit = G ? G.sit : false
    gear.current.visible = on
    // he turns round to show something: the chair and the bucket stay on the boards until he has turned back
    const down = on && (!!st.hobby || !!stay.from && root.quaternion.w ** 2 < .998)
    if (down) stay.from ||= { space: root.parent, local: new THREE.Matrix4().makeScale(k, k, k) }
    if (stay.keep(root, down, stay.from)) st.gearAt = root
    else if (stay.from) { stay.from = null; root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(k) }
    stay.up = approach(stay.up || 0, on && st.hobby ? 1 : 0, 3, dt) // up from the chair, and it goes to one side
    const side = sit ? sst(0, 1, stay.up) : 1
    chair.current.position.set(-.24 * side, 0, -.08 * side); chair.current.rotation.y = .6 * side
    if (st.hobby && on) { line.current.visible = bob.current.visible = fish.current.visible = false; return }
    if (!on || !R) { line.current.visible = bob.current.visible = fish.current.visible = false; return }
    R.updateWorldMatrix(true, false); root.worldToLocal(R.localToWorld(_tip.set(0, ROD_L + .018, 0)))
    const kk = G.pd > 0 ? Math.min(1, G.pu / G.pd) : 0
    waterAhead(root, tgt0); const bobAt = tgt0.clone()
    let end = bobAt, sag = .25, showBob = G.ph === 'wait' || G.ph === 'reel' || (G.ph === 'cast' && kk > .55)
    if (G.ph === 'reel') { bobAt.z -= .22 * sst(.2, 1, kk); bobAt.y += .004 * Math.abs(Math.sin(G.pu * 9)) }
    if (G.ph === 'wait') bobAt.y += .003 * Math.sin(G.pu * 2.1)
    if (G.ph === 'cast' && kk <= .55) { showBob = false; end = _tip.clone().add(new THREE.Vector3(0, -.03, 0)); sag = 0 }
    if (G.ph === 'cast' && kk > .55) { const f = sst(.55, .8, kk); bobAt.lerpVectors(_tip, tgt0, f); bobAt.y += Math.sin(f * Math.PI) * .05 }
    const catching = G.ph === 'catch'
    if (catching) { const drop = sst(.8, .95, kk), hang = _tip.clone().add(new THREE.Vector3(0, -.075, 0)), bucket = new THREE.Vector3(-.18, .045, .10)
      end = hang.clone().lerp(bucket, drop); sag = 0; showBob = false
      fish.current.visible = kk < .95; fish.current.position.copy(end).add(new THREE.Vector3(0, -.020, 0)); fish.current.rotation.set(0, G.pu * 1.5, Math.sin(G.pu * 14) * .4 * (1 - drop)) }
    else fish.current.visible = false
    bob.current.visible = showBob; if (showBob) { bob.current.position.copy(bobAt); end = bobAt }
    // the line: a gentle sag from the tip to its end
    const a = lineGeo.attributes.position
    for (let i = 0; i < 12; i++) { const t = i / 11; _d.lerpVectors(_tip, end, t); _d.y -= Math.sin(t * Math.PI) * sag * .06 * _tip.distanceTo(end); a.setXYZ(i, _d.x, _d.y, _d.z) }
    a.needsUpdate = true; lineGeo.computeBoundingSphere(); line.current.visible = !(catching && kk > .95)
  })
  return <group ref={me} scale={k}>
    <group ref={gear} visible={false}>
      <group ref={chair}><Merge><Chair /></Merge></group>
      <group position={[.19, 0, .07]} rotation={[0, -.4, 0]}><Merge><BaitBox /></Merge></group>
      <group position={[-.18, 0, .10]}><Merge><Bucket /></Merge></group>
    </group>
    <line ref={line} geometry={lineGeo} visible={false}><lineBasicMaterial color="#5f5a52" transparent opacity={.7} /></line>
    <group ref={bob} visible={false}><mesh geometry={bobberGeo} material={cel('#e2523f')} /><mesh geometry={bobberGeo} material={cel('#f6f1e6')} position={[0, .004, 0]} scale={[.8, .6, .8]} /></group>
    <group ref={fish} visible={false}><group scale={1.9}><Merge><FishMesh /></Merge></group></group>
  </group>
}
// rod orientation each frame in his root frame (not the arm's), so the rod's motion stays clean whatever the arm does
const rodRest = new THREE.Matrix4().compose(new THREE.Vector3(.27, .012, -.16), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - .06, 0, -.12)), new THREE.Vector3(1, 1, 1))
function rodPost(st) {
  const G = st.g, R = st.gRod, L = st.life; if (!G || !R || !L || !L.B) return
  const show = G.fishing || G.carry > .5; R.visible = show && !st.fetching; if (!show) return
  if (st.hobby && G.fishing && st.gearAt) { G.rest ||= setDown(); G.resting = G.rest(R, true, G.restAt ||= { space: st.gearAt, local: rodRest }, sst(0, .5, st.hobby.t)); return } // laid down beside the bait box
  if (G.resting) { G.rest(R); G.resting = false; R.position.set(0, 0, 0); R.scale.setScalar(1) }
  rodDir(G, _d); _q1.setFromUnitVectors(_Y, _d)
  L.B.root.getWorldQuaternion(_q2); _q1.premultiply(_q2)
  R.parent.getWorldQuaternion(_q2); R.quaternion.copy(_q2.invert().multiply(_q1))
}

const cfg = {
  name: 'fisherman', age: 'adult',
  body: { H: .89, head: 1.45 / K, headS: HEAD_S, torso: 1.13, leg: .96, girth: 1.25, chestW: 1.12, bellyZ: .86,
    arm: 1.40, armR: [1.45, 1.65, 1.8], armA: .40, shX: 1.26, hand: 1.2,
    legR: 1.75, legX: 1.40, foot: 1.26, bootW: 1.9, bootH: 1.45, bootL: 1.4,
    headUp: .006, anY: .044, soleY: .0012, bootShaft: [.025, .032, .026, .012], cheek: JOWL, lumps: [UPPER], chin: MUZZLE, midface: MID },
  outfit: { type: 'jacket', sleeve: 'none', skin, faceFlat: 1, top: yellow, acc: yellow, bottom: '#785435', shoe: '#52603a', shoeY: .079, long: true },
  hair: { style: 'chibi', c: hair }, face: {}, motion: GONTA_MOTION,
  // heavy and unhurried: a shorter, slower stride, a low bob, a rolling side-to-side sway from the big boots
  walk: { rate: 6.4, stride: .40, knee: .5, bounce: .007, smooth: true, land: .35, arm: .30, lean: .05, twist: .07, sway: .085, idle: 'look' },
  ext: {
    act: (a, B, mix, st, t, w) => a === 'fish' ? fishPose(B, st, w) : a === 'wave' ? (st.g && !st.g.waved && !st.g.react && (st.g.react = 'nod', st.g.ru = 0, st.g.waved = true), true) : false, // the game's greeting wave: a nod instead
    life: (B, st, dt, t, R_, mem, state) => { const L = mem.life || (mem.life = makeLife(Math.random, GONTA_MOTION)); st.life = L; L.B = B; L.R = R_
      if (typeof window !== 'undefined' && q.get('char') === 'gonta') { window.__herLife = L; window.__gontaG = st.g || (st.g = newG()) } // studio captures drive the life layer through this
      fishStep(L, st, dt)
      if (!LIFE_OFF) { lifeStep(L, B, st, dt, t, R_, state.camera); gontaActs(L, B, st, dt) }
      if(st.fetching){catchHands(B,chairRig,st,true); if(st.fishAction==='fishGive')B.head.rotation.x+=.15*Math.sin(Math.PI*THREE.MathUtils.smoothstep(st.fishTime,2.7,3.8))} },
    post: (R_, st, dt, t) => { if (!LIFE_OFF) lifePost(st.life, R_, st, dt, t); rodPost(st) },
    HandR: Rod, Face: makeFace({ kind: 'gonta', fy0: -.055, shape: HEAD, stubble: GONTA_STUBBLE, blush: .72 }), Hair: GontaHair, Coat: Raincoat, Boot, Wrist },
}
// his jaw dips below the painter's neck line, which tinted the lower face towards the coat: keep the whole head skin
{ const S = spec(cfg.body), r = S.headR; cfg.outfit.skinEll = [S.headC.x, S.headC.y, S.headC.z, r.x * 1.2, r.y * 1.3, r.z * 1.3] }
const chairRig = spec(cfg.body)
const CHAIR_POSE_Y = SEAT_Y + SEAT_THICKNESS / 2 - (chairRig.hipY - chairRig.lr[0])
export function ChibiGonta({ st, scale = .8, res = 52 }) {
  if (typeof window !== 'undefined' && !window.__gontaGift) window.__gontaGift = () => { window.__gontaGiftT = performance.now() }
  return <group><Character cfg={cfg} st={st} scale={scale} res={res} /><group scale={scale}><FishProp st={st} giver/></group><GontaGear st={st} k={.89 * scale} /></group>
}

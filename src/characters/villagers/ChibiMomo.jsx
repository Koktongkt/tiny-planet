import {riceCake} from './forestSnack.js'
// Momo, the 'toddler' (tiny explorer who loves acorns), in the Cozy Chibi look. Approved by KT: drawn in the game for the toddler walker (App.jsx).
//   ?view=charstudio&dev=chibi-drafts&char=momo        (&acorn: the acorn in his hand, as on the cast sheet)
// Golden reference: docs/characters/ref/momo-golden-turnaround.png. Her template (shared face, rig, overalls painter,
// rolled sleeves and cuffs) with his own palette, an acorn-cap beanie and short messy dark hair. Shorter than Hana.
import * as THREE from 'three'
import React, { useLayoutEffect, useRef, useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Character, cel, M, Merge, mkOutline, spec } from '../../GhibliPerson.jsx'
import { MIDFACE, MID_FADE, childEyes, makeFace, makeHeadSDF } from '../../art/chibi/castFace.jsx'
import { part, tagAW, mergeHair, makeHairMat, makeHairInk, sm, helmetGeo } from '../../art/chibi/castHair.js'
import { MOMO_MOTION } from '../motion.js'
import { makeLife, lifeStep, lifePost } from '../../animation/life.js'
import { momoActs } from './momoActs.js'
import { q } from '../../common.jsx'

// palette (sheet swatches: dark brown, acorn brown, yellow, olive, cream)
const SKIN = '#f8cba6', HAIR = '#3a2519', HAIR_HI = '#5a3a28'
const SHIRT = '#f6cd4f', OLIVE = '#6f8a3c', OLIVE_LT = '#a9bd6c', BOOT = '#8a5129'
const CAP = '#a8672f', CAP_RIM = '#b8773a', CAP_LINE = '#87501f', STEM = '#7d4824', BUTTON = '#c88d3c'
const BALL = new THREE.SphereGeometry(1, 20, 14)
const OFF = new Float32Array(12)
// face, pass 2 (KT: trace his face shape). Measured on the sheet's front view against the eye spacing E (centre to
// centre): face width 2.05 E at the eyes, 1.92 E at the mouth, 1.35 E at 0.64 E below the eyes; chin 0.75 E below the eye
// line, mouth 0.45 E, brows 0.51 E above. Pass 1 had the template's widths but the eyes 18% too close together, the
// mouth and chin too high. So: the eyes wider apart and bigger, brows up, the mouth lower and wider, and a rounder jaw
// that reaches lower (a broad round chin instead of the template's U).
const JAW = [0, -.0290, .0120, .0520, .0330, .0360, .018]
const HEAD = { cheek: JAW, midface: MIDFACE }
const headSDF = makeHeadSDF(HEAD)
const Face = makeFace({ kind: 'momo', shape: HEAD, fy0: -.058, eyeS: 1.14, blush: 1.05, blushAt: { dx: .0040, dy: -.0020, dr: 1.15 },
  featOff: { eyeDx: .0040, browDy: .0015, nose: .0015, mouth: .0060, mouthW: 1.42, mouthH: 1.40, brow: { color: '#3a2419', width: 0.0052 } } })
const hairMat = makeHairMat(SKIN, HAIR, HAIR_HI, OFF)
const hairInk = makeHairInk(OFF)
const lathe = (rows, n = 48) => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), n)
const curve = (pts, n) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n)

// ---------- hair (sheet): short, messy, dark brown. Under the cap: a fringe of pointed locks to just above the brows,
// parted a little to his right; at the sides the hair flicks out over and behind the ears in pointed tufts; at the back
// it hangs to the nape and ends in soft points. Round ears show below the side tufts.
// [a0, a1, tipY, rise, bulge, slope] (azimuth a: 0 = front, -x = his right / viewer's left)
const LOCKS = [ // pass 3 (KT: fix the fringe): the sheet's big swooping clumps. The centre clump falls lowest, between the
  // brows; the clumps either side end at the brows; the temple locks sweep down past the outer brows toward the cheeks.
  [-1.36, -.86, -.0100, .0200, .008, .0060],  // temple lock (his right), down beside the eye
  [-.92, -.50, .0085, .0170, .009, .0045],
  [-.54, -.16, .0095, .0170, .010, -.0030],
  [-.20, .22, .0030, .0200, .011, .0040],     // centre clump, between the brows; the part at its left edge
  [.18, .58, .0090, .0170, .010, -.0040],
  [.54, .92, .0085, .0170, .009, -.0030],
  [.86, 1.36, -.0100, .0200, .008, -.0060]]
const baseY = t => { let y = .030 + (-.012 - .030) * sm(.96, 1.30, t); y += (-.046 - y) * sm(1.40, 1.90, t); return y }
const TIP = (() => { // a pointed lock: an egg pinched to a point at its lower end
  const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 + y * .9 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
  g.computeVertexNormals(); return g })()
const swept = [
  [-1.40,-.83,-.016,.024,.006,.004],
  [-1.04,-.28,.012,.018,.009,.012],
  [-.40,.17,.0075,.016,.009,-.004],
  [-.03,.49,.007,.019,.008,.012],
  [.32,1.04,.012,.018,.008,-.011],
  [.83,1.40,-.016,.024,.006,-.004],
]
function hairGeo(refine=false) {
  const hel = helmetGeo({ headSDF, locks: refine?swept:LOCKS, baseY, RH: [.0655, .0640, .0650], HC: [0, .003, -.005], tuck: .95, fl: .09, flBack: .05, hang: .80, pole: 1.0,
    front: .016, lip: .0015, tipPow: refine?1.48:.85, tipBand: 8, level: .018, grooves: false, hug: [.75, 1.2, .0060, 1.55, 1.15] })
  const bits = [tagAW(hel, (x, y, z) => [3, sm(.03, -.04, y) * sm(-.01, .035, z)])]
  const S1 = (x, y) => [3, Math.min(1, Math.max(0, (.01 - y) / .04))]
  for (const d of [-1, 1]) {
    // round ears under the side tufts, turned a little forward, with a rosier bowl
    bits.push(tagAW(part(BALL, [d * .0665, refine?-.025:-.019, .000], [.0058, .0128, .0092], [0, d * .70, d * .06], 1), () => [3, 0]))
    bits.push(tagAW(part(BALL, [d * .0700, refine?-.025:-.019, .0030], [.0020, .0085, .0055], [0, d * .70, d * .06], .95), () => [3, 0]))
    // pointed tufts flicking out over and behind the ear, just under the cap's rim (sheet front and 3/4)
    for (const [x, y, z, rz, ry, sx, sy] of [[.071, -.006, -.004, 1.25, .10, .0068, .0150], [.068, -.012, -.022, .95, .60, .0074, .0160]])
      bits.push(tagAW(part(refine?BALL:TIP, [d * x, refine?y-.002:y, z], [sx, refine?sy*.74:sy, sx * .8], [0, d * ry, d * rz]), S1))
  }
  if(refine) for (const d of [-1,1]){
    const flick=BALL.clone(), p=flick.attributes.position
    for(let i=0;i<p.count;i++){
      const t=(1+p.getY(i))*.5
      p.setXYZ(i,d*(.056+.025*t+.008*p.getX(i)*(1-t*t)),.011-.064*t+.046*t*t+.008*p.getX(i),.012+.010*p.getZ(i)*(1-t*t))
    }
    if(d>0) flick.scale(1,1,-1).translate(0,0,.024)
    bits.push(tagAW(part(flick,[0,0,0],[1,1,1]),S1))
  }
  // soft points along the nape (sheet back view)
  for (const [x, rz] of [[-.030, -.35], [-.010, -.08], [.012, .10], [.032, .38]])
    bits.push(tagAW(part(TIP, [x, -.046, -.050], [.0110, .0120, .0090], [-.35, 0, rz]), S1))
  return mergeHair(bits)
}
const HAIR_GEO = hairGeo()

// ---------- acorn cap (sheet): a round domed cap in acorn brown with a scaled diamond pattern, a thick rolled rim in a
// lighter brown, and a little round stem knob on top. In its own frame: y 0 = the rim's lower edge, +y up the crown.
// pass 2 (KT: too big, covers too much of the head): about 10% smaller, a shallower dome, and it sits higher and further back
// pass 4 (KT: the cap doesn't wrap the head): a beanie, not a lid. The dome rises nearly straight up from the rim, as
// wide as the rim's top, before it rounds over, so the cap reads as one piece pulled down over the head (pass 2-3: the
// dome narrowed straight away above a wider rim, a ledge that looked like a lid resting on the hair).
// pass 6 (KT: the cuff slightly thicker than the cap): the rolled band stands about .0055 proud of the dome, with a
// rounded shoulder stepping in to the dome's base
const RIM = curve([[.0640, .0010], [.0722, -.0010], [.0778, .0030], [.0795, .0095], [.0789, .0156], [.0764, .0188], [.0738, .0192]], 18)
// pass 3 (KT: shorter, not so tall): the dome is 0.060 tall (pass 2 0.0726), a flatter crown
// pass 5 (KT: pass 4 looked like a cylinder; the sheet's dome is less than a semicircle): a slice of a sphere. Base
// radius .0738 on the rim, .052 tall, so the sphere's radius is (R^2 + H^2) / 2H = .0784 and its centre sits below the
// rim: the sides already lean in where they leave the rim and curve evenly over the crown.
const DOME_R = .0738, DOME_H = .052, DOME_B = .0182, SPH = (DOME_R ** 2 + DOME_H ** 2) / (2 * DOME_H), SPH_C = DOME_B + DOME_H - SPH
const DOME_PTS = Array.from({ length: 13 }, (_, i) => { const h = DOME_B + DOME_H * i / 12; return [i === 12 ? 0 : Math.sqrt(Math.max(0, SPH ** 2 - (h - SPH_C) ** 2)), h] })
const domeR = h => { for (let i = 1; i < DOME_PTS.length; i++) { const [r0, h0] = DOME_PTS[i - 1], [r1, h1] = DOME_PTS[i]; if (h >= h0 && h <= h1) return r0 + (r1 - r0) * (h - h0) / (h1 - h0) } return 0 }
const rim = lathe(RIM.map(v => [v.x, v.y]), 64)
const dome = lathe(DOME_PTS, 64)
function scales() { // the acorn scales: two families of shallow spirals crossing into diamonds, fading toward the crown
  const parts = [], N = 16
  for (const sgn of [-1, 1]) for (let i = 0; i < N; i++) { const pts = []
    for (let h = .0195; h <= .0670; h += .0020) { const a = i * 2 * Math.PI / N + sgn * (h - .0195) * 19, r = domeR(h) + .0004
      pts.push(new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a))) }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .00075, 4, false)) }
  return mergeGeometries(parts)
}
const scaleGeo = scales()
const rimSeam = new THREE.TorusGeometry(.0741, .0010, 6, 72).rotateX(Math.PI / 2).translate(0, .0191, 0)
const stemNeck = lathe([[0, .0698], [.0056, .0698], [.0060, .0734], [.0054, .0770], [0, .0775]], 20)
// how the cap sits: tipped back so the fringe shows under the rim in front, the rim down by the ears at the back
const CAP_POS = [0, .0105, -.0060], CAP_TILT = -.40
const NOCAP = q.has('nohat') // dev: review the hair without the cap
const CAP_W = .94 // narrower than pass 3, about the width of his head (sheet)
function AcornCap({refine}) {
  return <group position={refine?[0,.006,-.005]:CAP_POS} rotation={[refine?-.38:CAP_TILT, 0, 0]} scale={refine?[1.028,1.02,1.025]:[CAP_W, 1, CAP_W]}>
    <M geo={dome} mat={cel(CAP)} />
    <M geo={scaleGeo} mat={cel(refine?"#995d31":CAP_LINE)} outline={false} />
    <M geo={rim} mat={cel(CAP_RIM)} />
    <M geo={rimSeam} mat={cel(CAP_LINE)} outline={false} />
    <M geo={stemNeck} mat={cel(STEM)} />
    <M geo={BALL} mat={cel(STEM)} position={[0, .0816, -.0010]} scale={[.0106, .0088, .0100]} />
  </group>
}
function MomoHair({ set, secondary, refine=false }) {
  const locks = useMemo(()=>refine?hairGeo(true):HAIR_GEO,[refine])
  return <group ref={set('hair')}>
    <mesh geometry={locks} material={hairMat} /><mesh geometry={locks} material={hairInk} />
    {!NOCAP && <group ref={secondary?set('cap'):undefined}><Merge><AcornCap refine={refine} /></Merge></group>}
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
// pass 3 (KT: thinner in width, not in height): pass 1's band height back, standing out only a little past the leg
const CUFF_GEO = (() => { const pr = [[0, -0.0115], [0.0250, -0.0117], [0.0260, -0.0113], [0.0266, -0.0100], [0.0268, -0.0075], [0.0268, 0.0072], [0.0266, 0.0096], [0.0260, 0.0106], [0.0248, 0.0108], [0.02, 0.0108], [0, 0.0106]]
  const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 28); g.deleteAttribute('uv'); g.computeBoundingSphere(); return g })()

const LIFE_OFF = q.has('still') && !q.has('life')
export const MOMO = {
  name: 'toddler', age: 'kid', motion: MOMO_MOTION,
  // a little shorter and rounder than Hana: the same big head on a short soft body, stubby legs, chunky boots
  // pass 2 (KT): arms a little longer and hanging closer to the body
  body: { H: .74, head: 1.45, torso: 1.0, leg: .84, arm: 1.13, girth: 1.16, chestW: 1.08, bellyZ: .88, shX: 1.2, armA: .34,
    armR: [1.08, 1.3, 1.4], legR: 1.24, legX: 1.04, foot: 1.3, hand: 1.22, bootW: 1.42, bootH: 1.35, bootL: 1.02,
    anY: .040, footY: .016, soleY: .0012, bootShaft: [0.0222, 0.016, 0.0232, -0.009], cheek: JAW, midface: MIDFACE, midfaceFade: MID_FADE },
  hair: { style: 'chibi', c: HAIR },
  outfit: { type: 'overalls', skin: SKIN, top: SHIRT, bottom: OLIVE, shoe: BOOT, cuffs: OLIVE_LT, sleeve: 'puff', bibW: .040, waistUp: .036, shoeY: .046,
    seams: true, backPockets: true, button: BUTTON, bibDrop: -.012 },
  walk: { rate: 12, stride: .5, knee: .75, bounce: .012, smooth: true, land: .32, arm: .8, sway: .08, twist: .12, idle: 'contra' },
  ext: { Face, Hair: MomoHair, sleeveGeo: SLEEVE_GEO, cuffGeo: CUFF_GEO,
    act: (a) => a === 'play', // his play spells are his own playful moves (momoActs), not the base hop and flap
    life: (B, st, dt, t, R, mem, state) => { const L = mem.life || (mem.life = makeLife(Math.random, MOMO_MOTION)); st.life = L; L.B = B; L.R = R; L.hairOff = OFF
      L.keepAcorn = q.has('acorn')
      if (typeof window !== 'undefined' && q.get('char') === 'momo') { window.__herLife = L // studio captures: __momoGreet('show' | 'boo'), __momoDo('toss', fumble)
        window.__momoGreet = (kind) => { st.greetN = (st.greetN || 0) + 1; L.greetForce = kind }
        window.__momoDo = (f, fumble) => { L.idle = Math.max(L.idle, 5); L.fid = f; L.fu = 0; L.fidPrev = f; L.fidN = 6; L.seenFid = f; L.spell = {}; if (f === 'toss') L.fumble = !!fumble } }
      if (!LIFE_OFF) { lifeStep(L, B, st, dt, t, R, state.camera); momoActs(L, B, st, dt) } },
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
// the bug he watches (bug fidget): a little ladybird crawling across the grass in front of him (momoActs moves it)
function ladybug() {
  const shell = BALL.clone().scale(.0058, .0034, .0068).translate(0, .0030, 0)
  const head = BALL.clone().scale(.0030, .0024, .0026).translate(0, .0024, .0066)
  const spots = [[-.0030, .0020], [.0030, .0020], [-.0034, -.0024], [.0034, -.0024]].map(([x, z]) => BALL.clone().scale(.0013, .0006, .0013).translate(x, .0060, z))
  const line = BALL.clone().scale(.0004, .0006, .0064).translate(0, .0062, 0)
  const g = batch([[shell, '#d8432f'], [head, '#2b2220'], ...spots.map(s => [s, '#2b2220', false]), [line, '#2b2220', false]])
  g.name = 'momoBug'; g.visible = false; g.scale.setScalar(1.3); return g
}
function attachLook(root) {
  const made = []
  const add = (bone, group, shift = 0) => { if (!bone) { group.traverse(o => { if (o.isMesh) o.geometry.dispose() }); return } group.position.y += shift; bone.add(group); made.push(group) }
  add(root.getObjectByName('foR'),riceCake(batch,BALL,S))
  const chest = root.getObjectByName('chest')
  add(chest, collar(), -(chest?.userData.rest.y ?? 0))
  add(root.getObjectByName('foR'), acorn())
  const rb = root.getObjectByName('root')
  if (rb?.parent) { const fly = acorn(); fly.name = 'momoAcornFly'; fly.position.set(0, 0, 0); fly.rotation.set(0, 0, 0); fly.scale.setScalar(1.0); /* the hand one sits under his scaled arm bones */ fly.visible = false; add(rb.parent, fly); add(rb.parent, ladybug()) }
  return () => made.forEach(g => { g.removeFromParent(); g.traverse(o => { if (o.isMesh) o.geometry.dispose() }) })
}

const jaw = [0,-.028,.015,.0578,.031,.036,.017]
const shape = {cheek:jaw,midface:MIDFACE}
const refined = { ...MOMO, body:{...MOMO.body,...shape,armA:.36,arm:1.18,legR:1.16,armR:[1.12,1.26,1.35]},
  outfit:{...MOMO.outfit,separateSleeves:true,bibDrop:-.009,button:"#edae38"},
  ext:{...MOMO.ext,Hair:props=><MomoHair {...props} refine/>,Face:makeFace({
    kind:'momo',shape,fy0:-.065,eyeS:1.19,blush:.75,blushAt:{dx:.005,dy:-.002,dr:1.08},
    featOff:{...childEyes,eyeDx:.0041,eyeDy:-.0005,browDy:-.0006,nose:.002,mouth:.0058,mouthW:1.44,mouthH:1.53,
      brow:{color:'#41281b',width:.0053,extra:.0006},irisWidth:.749,irisHeight:.91,linerDown:.038}
  })}}
export function ChibiMomo({ st, scale = .8, res = 52 }) {
  const ref = useRef()
  useLayoutEffect(() => attachLook(ref.current), [])
  return <group ref={ref}><Character cfg={st.batch?.refine?refined:MOMO} st={st} scale={scale} res={st.batch?.refine && res===44?54:res} /></group>
}
export default ChibiMomo

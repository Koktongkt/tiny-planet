// DRAFT Kiko, the baker. The same skinned body, painted face and cel/ink pipeline as her.
// ?view=charstudio&dev=chibi-drafts&char=kiko&still
import * as THREE from 'three'
import React, { useLayoutEffect, useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Character, CEL_U, cel, mkOutline, spec, sdf } from '../../GhibliPerson.jsx'
import { makeFace, MIDFACE } from '../../art/chibi/castFace.jsx'
import { part, tagAW, mergeHair, makeHairMat, makeHairInk } from '../../art/chibi/castHair.js'
import { KIKO_MOTION } from '../motion.js'
import { makeLife, lifeStep, lifePost } from '../../animation/life.js'
import { q } from '../../common.jsx'
import { knead, sell, chat, greet, call, wave2 } from './kikoActs.js'
import { envelope } from '../../animation/lifeCore.js'
import { TABLE_TOP, TABLE_GAP, BAKER_SIZE } from '../../world/bakeryTables.js'

const SKIN = '#f5c49c', HAIR = '#483023', DRESS = '#bc8a6b', CREAM = '#fff1d9', SHOE = '#63452e'
const HEAD_S = [0.975, 1.015, 1.02]
const JAW = [0.018, -0.0270, 0.009, 0.029, 0.024, 0.033, 0.025]
const CHIN = [-0.0430, 0.013, 0.025, 0.014, 0.030, 0.018] // broad flat pad between the jaw corners
// her own copy of the template profile: [0] is the nose (y, z, rx, ry, rz, blend, edge), [1] the mouth/chin box
const NOSE_Z = 0.005
const MIDFACE_K = [[MIDFACE[0][0] - 0.0015, MIDFACE[0][1] + NOSE_Z, ...MIDFACE[0].slice(2)], MIDFACE[1]]
// her sheet: warm brown brows a little higher, eyes a touch higher with a second catchlight, a soft button nose, the
// mouth lower and a little wider; happy is the closed smile, the open mouth is for excited moments (calling, waving)
const Face = makeFace({ kind: 'kiko', shape: { headS: HEAD_S, cheek: JAW, chin: CHIN, midface: MIDFACE_K }, eyeS: 1.00, blush: 0.91, fy0: -0.058,
  featOff: { brow: { color: '#3d2619', width: 0.0050 }, browDy: 0.0018, eyeDy: 0.0015, hl2: 0.95, button: true, nose: 0.0015, mouth: 0.0040, mouthW: 1.11, mouthH: 1.12 } })
const OFF = new Float32Array(12)
const STILL = q.has('still') && !q.has('life')
const lerp = THREE.MathUtils.lerp
const clamp = THREE.MathUtils.clamp

// Indexed, smooth parametric panel. u runs left-to-right (or around the head), v goes down.
function panel(nx, ny, point, color, wrap = false) {
  const pos = [], col = [], idx = [], count = wrap ? nx : nx + 1
  for (let j = 0; j <= ny; j++) for (let i = 0; i < count; i++) {
    const u = i / nx, v = j / ny
    pos.push(...point(u, v))
    const c = new THREE.Color(color(u, v)); col.push(c.r, c.g, c.b)
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * count + i, b = j * count + (i + 1) % count, c = a + count, d = b + count
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx); g.computeVertexNormals(); return g
}
function tint(g, hex) {
  const c = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i)
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g
}
function merge(parts) {
  const g = mergeGeometries(parts.map(p => {
    const n = p.index ? p.toNonIndexed() : p
    n.deleteAttribute('uv'); return n
  })); g.computeBoundingSphere(); return g
}
const clothMat = cel('#ffffff').clone()
clothMat.uniforms = { ...clothMat.uniforms, ...CEL_U }
clothMat.vertexColors = true
const clothInk = mkOutline(false) // the shared outline width, as her and Gonta (KT)

const ball = new THREE.SphereGeometry(1, 18, 12)
const ellipsoid = (at, radii, color, rot = 0) => {
  const g = ball.clone(); g.scale(...radii); g.rotateZ(rot); g.translate(...at); return tint(g, color)
}
// A single swept cap with a soft off-centre part, long side locks, and low curled pigtails.
function hairGeo() {
  const cap = panel(120, 20, (u, v) => {
    const a = u * Math.PI * 2, t = Math.atan2(Math.sin(a), Math.cos(a)), d = Math.abs(t)
    // soft rounded bangs over the upper forehead (tips stop well above the brows), a small off-centre part,
    // and the hairline sweeping down the temples into the side locks
    const base = lerp(1.40, 2.04, THREE.MathUtils.smoothstep(d, 0.50, 1.25)) // side hair comes partway down towards the ears
    const bangs = d < 1.15 ? (0.10 * Math.abs(Math.cos(t * 4.6 + 0.5)) ** 0.8 - 0.10) * (1 - d / 1.15) ** 0.5 : 0
    const fringe = bangs - 0.16 * Math.exp(-(((t - 0.30) / 0.11) ** 2))
    const phi = Math.max(0.001, (base + fringe) * v)
    return [0.066 * Math.sin(phi) * Math.sin(a), 0.006 + 0.058 * Math.cos(phi), -0.003 + 0.064 * Math.sin(phi) * Math.cos(a)]
  }, () => HAIR, true)
  cap.deleteAttribute('color')
  cap.setAttribute('aSkin', new THREE.Float32BufferAttribute(new Float32Array(cap.attributes.position.count), 1))
  const parts = [tagAW(cap, () => [3, 0]), tagAW(part(ball, [0, -0.041, -0.040], [0.048, 0.025, 0.028]), () => [3, 0])]
  for (const d of [-1, 1]) {
    const shapes = [
      [[d * 0.056, -0.030, -0.020], [0.026, 0.029, 0.027], 0],
      [[d * 0.067, -0.036, -0.027], [0.022, 0.024, 0.025], 0],
      [[d * 0.050, -0.044, -0.035], [0.025, 0.020, 0.026], 0],
      [[d * 0.058, -0.024, 0.015], [0.008, 0.0125, 0.010], 1],
      [[d * 0.063, -0.024, 0.019], [0.004, 0.007, 0.005], 0.75],
    ]
    for (const [at, scale, skin] of shapes) parts.push(tagAW(part(ball, at, scale, [0, d * 0.48, 0], skin), () => [d < 0 ? 0 : 1, skin ? 0 : 0.17]))
  }
  return mergeHair(parts)
}
const HAIR_GEO = hairGeo(), HAIR_MAT = makeHairMat(SKIN, HAIR, '#76523a', OFF), HAIR_INK = makeHairInk(OFF)

// Kerchief covers the crown and nape: a rolled front band, triangular side corners that flare past the hair,
// gathers towards the back and a tied knot (two loops and two short tails) at the nape.
const CORNER = d => Math.exp(-(((d - 1.52) / 0.30) ** 2))
function kerchief() {
  const scarf = panel(96, 24, (u, v) => {
    const a = u * Math.PI * 2, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
    const edge = 0.80 + 1.45 * (1 - Math.cos(d)) / 2 + 0.20 * Math.sin(d) ** 2 - 0.10 * CORNER(d)
    const phi = Math.max(0.001, v * edge), s = Math.sin(phi)
    const band = d < 1.1 ? 0.060 * clamp((v - 0.88) / 0.12, 0, 1) ** 0.6 * (1 - d / 1.1) : 0 // rolled front hem
    const point = 1 + 0.05 * CORNER(d) * v ** 4 + band
    const fold = 1 + 0.022 * Math.sin(a * 7) * v ** 3 * clamp(d - 1.6, 0, 1)
    // fitted shell: the hair cap's own ellipsoid plus a thin cloth layer, a little fuller over the back crown
    // (the fabric gathers there) and tucking in at the hem so the edge hugs the hair instead of floating
    const back = THREE.MathUtils.smoothstep(d, 1.5, 2.7)
    const t = 0.0042 + 0.0045 * Math.max(0, -Math.cos(a)) * Math.sin(phi) - 0.0018 * v ** 3 * (1 - back)
      // the back panel hangs down and out over the hair (not tucked under the skull), so it shows above the curls
      + 0.010 * back * THREE.MathUtils.smoothstep(phi, 1.1, 2.1)
      // and ends in the kerchief's soft point behind the head
      + 0.020 * Math.exp(-Math.abs(d - Math.PI) / 0.22 - Math.abs(phi - 1.45) / 0.26)
    return [(0.066 + t) * s * Math.sin(a) * point * fold, 0.006 + (0.058 + t) * Math.cos(phi), -0.003 + (0.064 + t) * s * Math.cos(a) * point * fold]
  }, (u, v) => {
    const a = u * Math.PI * 2, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
    if (v > 0.965) return '#dcc8a8'
    if (d < 1.1 && v > 0.865 && v < 0.895) return '#e6d4b6' // crease above the rolled band
    // gathers pulling towards the nape knot: soft shaded creases on the back, fading out towards the crown
    const crease = d > 2.0 && v > 0.55 ? clamp(-Math.sin(a * 7) - 0.55, 0, 0.45) / 0.45 * clamp((v - 0.55) / 0.3, 0, 1) : 0
    return crease > 0 ? new THREE.Color(CREAM).lerp(new THREE.Color('#e4d0b2'), crease * 0.8).getHex() : CREAM
  }, true)
  const knot = [0, -0.041, -0.072]
  const parts = [scarf, ellipsoid(knot, [0.011, 0.010, 0.010], CREAM)]
  for (const d of [-1, 1]) {
    // side corner: a soft flattened point that pokes out past the hair just above the ear
    const tip = new THREE.ConeGeometry(0.019, 0.032, 18, 1); tip.scale(1, 1, 0.55)
    tip.rotateZ(-d * 2.25); tip.rotateY(d * 0.30); tip.translate(d * 0.0715, -0.007, -0.014)
    parts.push(tint(tip, CREAM))
    parts.push(ellipsoid([d * 0.020, -0.035, -0.071], [0.017, 0.010, 0.008], CREAM, d * 0.38)) // loops, splayed up and out
    parts.push(ellipsoid([d * 0.010, -0.056, -0.070], [0.007, 0.016, 0.0045], CREAM, d * 0.42)) // short tails
  }
  return merge(parts)
}
const SCARF = kerchief()
function KikoHair({ set, secondary }) {
  return <group ref={set('hair')}>
    <mesh geometry={HAIR_GEO} material={HAIR_MAT} /><mesh geometry={HAIR_GEO} material={HAIR_INK} />
    <group ref={secondary?set('kerchief'):undefined}><mesh geometry={SCARF} material={clothMat} /><mesh geometry={SCARF} material={clothInk} /></group>
  </group>
}

// Fitted sleeve over the upper arm with a broad turned-up cuff, leaving the forearm and mitt visible.
const SLEEVE = new THREE.LatheGeometry([[0, -0.060], [0.022, -0.060], [0.026, -0.059], [0.027, -0.055], [0.027, -0.047], [0.025, -0.045], [0.023, -0.043], [0.022, -0.020], [0.023, 0], [0.017, 0.009], [0, 0.013]].map(p => new THREE.Vector2(...p)), 28)
const sleeveColor = new Float32Array(SLEEVE.attributes.position.count * 3)
for (let i = 0; i < SLEEVE.attributes.position.count; i++) {
  const y = SLEEVE.attributes.position.getY(i)
  const c = new THREE.Color(y < -0.0585 ? '#b98a6c' : y < -0.044 ? '#d2a080' : DRESS)
  sleeveColor.set([c.r, c.g, c.b], i * 3)
}
SLEEVE.setAttribute('color', new THREE.BufferAttribute(sleeveColor, 3))
function KikoSleeve() {
  return <><mesh geometry={SLEEVE} material={clothMat} /><mesh geometry={SLEEVE} material={clothInk} /></>
}
const BODY = { H: 0.89, head: 1.39, headS: HEAD_S, cheek: JAW, chin: CHIN, midface: MIDFACE_K, headUp: -0.003,
    torso: 1.12, leg: 0.83, girth: 1.34, chestW: 1.12, bellyZ: 0.94,
    arm: 1.32, armR: [1.06, 1.23, 1.45], armA: 0.44, shX: 1.35, hand: 1.02,
    legR: 1.16, legX: 0.90, foot: 1.30, bootW: 1.27, bootH: 1.35, bootL: 1.02,
    anY: 0.039, footY: 0.016, soleY: 0.0012, bootShaft: [0.022, 0.016, 0.022, -0.006] }
// the jaw pads and chin dip below the painter's neck line: keep them skin (the painter's skinEll, a little inflated),
// otherwise the underside of the jaw is painted dress where it meets the shoulders
const JAW_ELL = (() => {
  const S0 = spec(BODY), c = S0.ck[1], r = S0.ck[2]
  return [0, c.y - r.y * 0.15, c.z, c.x + r.x * 1.05, r.y * 1.3, r.z * 1.15]
})()
export const KIKO = {
  name: 'baker', age: 'adult', motion: KIKO_MOTION,
  body: BODY,
  hair: { style: 'chibi', c: HAIR },
  outfit: { type: 'shirt', skinEll: JAW_ELL, skin: SKIN, top: DRESS, bottom: SHOE, shoe: SHOE, shoeY: 0.052, hemY: 0.035, sleeve: 'short', seams: true },
  walk: { rate: 9.5, stride: 0.38, knee: 0.57, bounce: 0.008, smooth: true, land: 0.30, arm: 0.48, lean: 0.05, twist: 0.08, sway: 0.06, idle: 'sway' },
  ext: {
    Face, Hair: KikoHair, Sleeve: KikoSleeve, HandR: KikoBun,
    life(B, st, dt, t, R, mem, state) {
      const L = mem.life || (mem.life = makeLife(Math.random, KIKO_MOTION))
      st.life = L; L.B = B; L.R = R; L.hairOff = OFF
      if (!STILL) lifeStep(L, B, st, dt, t, R, state.camera)
      if (STILL) return
      L.arc = 0 // happy ^ ^ eyes: only while she waves (castFace reads L.arc)
      // her own idle fidgets (call customers over, the happy wave), timed by the life layer like the shared ones
      if ((L.fid === 'call' || L.fid === 'wave2') && (st.move || 0) < 0.2) {
        const d = L.P.fidgets[L.fid], e = envelope(L.fu, d, 0.45), r = (L.fid === 'call' ? call : wave2)(B, (o, k, v) => { o.rotation[k] += (v - o.rotation[k]) * e }, L.fu)
        B.root.position.y += r.lift || 0; L.mood = r.mood; if (L.fid === 'wave2') L.arc = Math.max(L.arc, e)
      }
      // her work moods: eyes on the dough, a happy face selling and chatting, excited calling and waving
      const aw = st.actW || 0
      if (aw > 0.3 && st.act === 'greet' && st.kPart === 'wave') L.arc = Math.max(L.arc, aw)
    },
    // her own work poses (kikoActs.js) instead of the shared villager ones; true = handled
    act(a, B, mix, st, t0) {
      const t = st.actT ?? t0 // the studio loops an act on its own clock; in the game routines run on the world clock
      // moods go through the life layer's act mood: strain = the focus face, wow = the open-mouth smile, none = the closed smile
      const face = r => { st.actMood = r.mood === 'focus' ? 'strain' : r.mood === 'excited' ? 'wow' : null; return r }
      if (a === 'knead') { st.kneadPush = face(knead(B, mix, t)).push; return true }
      if (a === 'sell') { st.bun = face(sell(B, mix, t)).bun; return true }
      if (a === 'chat') { face(chat(B, mix, t)); return true }
      if (a === 'greet') { const r = face(greet(B, mix, t)); st.kPart = r.part; B.root.position.y += (r.lift || 0) * (st.actW || 0); return true }
      return false
    },
    post(R, st, dt, t) { if (!STILL) lifePost(st.life, R, st, dt, t) },
  },
}

// Real flared skirt and wrapped apron, not a flat sheet. Two merged cloth groups follow the
// shared chest and hips bones separately; folds stay modest and the hem clears the boots.
function outfitGeo(fitted=false) {
  const S = spec(KIKO.body), waist = S.bellyY + 0.013, hem = S.anY + 0.018
  const hipY = (S.hipY + S.bellyY) / 2, chestY = (S.bellyY + S.chestY) / 2
  const radius = v => [lerp(0.089, 0.111, v), lerp(0.068, 0.080, v)]
  const skirtPoint = (a, v, extra = 0) => {
    const [rx, rz] = radius(v), fold = 0.002 * Math.cos(a * 8) * v
    return [(rx + fold + extra) * Math.sin(a), lerp(waist, hem, v) - 0.003 * v * Math.cos(a * 2) - hipY, (rz + fold + extra) * Math.cos(a) + 0.007]
  }
  const skirt = panel(56, 20, (u, v) => skirtPoint(u * Math.PI * 2, v), (_, v) => v > 0.97 ? '#a8755a' : DRESS, true)
  const apron = panel(56, 40, (u, v) => {
    const a = (u - 0.5) * lerp(1.90, 2.30, v)
    // soft gathers under the waistband that relax into two gentle folds near the hem
    const gather = 0.0022 * Math.cos(u * Math.PI * 10) * (1 - v) ** 2 + 0.0016 * Math.cos(u * Math.PI * 4) * v
    return skirtPoint(a, v * 0.90, 0.0035 + gather)
  }, (u, v) => {
    const pocket = u > 0.27 && u < 0.73 && v > 0.22 && v < 0.52
    const stitch = pocket && (u < 0.29 || u > 0.71 || v > (fitted?.47:.50) || (v < 0.245 && Math.floor(u * 40) % 2 === 0))
    if (u < 0.022 || u > 0.978 || v > 0.965) return fitted?'#be916c':'#e2cdb0'
    return stitch ? (fitted?'#b88159':'#e6d3b8') : fitted?'#f9e8cb':CREAM
  })
  const sash = panel(56, 8, (u, v) => {
    const a = u * Math.PI * 2
    return [0.0925 * Math.sin(a), waist + 0.011 - v * 0.019 - hipY, 0.0735 * Math.cos(a) + 0.007]
  }, (_, v) => v < 0.10 || v > 0.90 ? (fitted?'#be916c':'#e0ccb0') : CREAM, true)
  const bowY = waist - 0.001 - hipY, bowZ = -0.0705
  const hips = [skirt, apron, sash, ellipsoid([0, bowY, bowZ - 0.002], [0.0095, 0.0105, 0.0065], CREAM)]
  for (const d of [-1, 1]) {
    // loop: a flattened ring-like puff tilted up and out
    hips.push(ellipsoid([d * 0.024, bowY + 0.004, bowZ + 0.001], [0.024, 0.0135, 0.0075], CREAM, d * 0.24))
    hips.push(ellipsoid([d * 0.029, bowY + 0.005, bowZ - 0.004], [0.012, 0.0065, 0.004], '#e9d6ba', d * 0.24)) // shaded loop opening
    // tail: tapering ribbon with a notched end, leaning back with the skirt flare
    const sh = new THREE.Shape()
    sh.moveTo(-0.0065, 0); sh.lineTo(0.0065, 0); sh.quadraticCurveTo(0.0095, -0.045, 0.0105, -0.080)
    sh.lineTo(0, -0.073); sh.lineTo(-0.0105, -0.080); sh.quadraticCurveTo(-0.0095, -0.045, -0.0065, 0)
    const tail = new THREE.ExtrudeGeometry(sh, { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0009, bevelSize: 0.0009, bevelSegments: 2, curveSegments: 8 })
    tail.rotateX(0.13); tail.rotateZ(d * 0.17); tail.translate(d * 0.006, bowY - 0.004, bowZ + 0.001)
    hips.push(tint(tail, CREAM))
  }
  // Find the skin/clothing surface for the bib and its shoulder straps (same SDF as the body).
  const p = new THREE.Vector3()
  const surf = (x, y, d = 1) => {
    let z = 0.14
    for (; z > 0; z -= 0.001) if (sdf(S, p.set(x, y, d * z)) < 0) break
    return d * (z + 0.009)
  }
  const bibTop = S.chestY + 0.006
  const bib = panel(32, 20, (u, v) => {
    const x = (u - 0.5) * lerp(0.108, 0.132, v), y = lerp(bibTop, waist - 0.002, v)
    return [x, y - chestY, surf(x, y)]
  }, (u, v) => u < 0.03 || u > 0.97 || v < 0.05 || (v > 0.09 && v < 0.11) ? '#e4d1b7' : CREAM)
  const chest = [bib]
  for (const d of [-1, 1]) {
    chest.push(panel(8, 20, (u, v) => {
      const x = d * lerp(0.050, 0.038, v) - (u - 0.5) * 0.016, y = lerp(bibTop - 0.004, S.shY + 0.015, v)
      return [x, y - chestY, surf(x, y)]
    }, () => CREAM))
  }
  return { hips: merge(hips), chest: merge(chest) }
}
const CLOTH = outfitGeo()
let bakeryCloth
function attachClothes(root, fitted) {
  const pieces = Object.entries(fitted ? (bakeryCloth ??= outfitGeo(true)) : CLOTH).flatMap(([name, geometry]) => {
    const bone = root.getObjectByName(name)
    return [clothMat, clothInk].map(material => {
      const m = new THREE.Mesh(geometry, material); m.layers.mask = root.layers.mask; bone.add(m); return m
    })
  })
  return () => pieces.forEach(m => m.removeFromParent())
}

// A bun from the basket, in her right hand while she offers it (sell); hidden the rest of the time.
const BUN_GEO = new THREE.SphereGeometry(0.016, 14, 10).scale(1, 0.72, 1), BUN_TOP = new THREE.SphereGeometry(0.0105, 12, 8).scale(1, 0.4, 1).translate(0, 0.009, 0)
const BUN_MAT = cel('#d9984f'), BUN_TOP_MAT = cel('#eab673'), BUN_INK = mkOutline(false); BUN_INK.uniforms.uT.value = 0.0012
function KikoBun({ st }) {
  const g = useRef()
  useFrame(() => { const b = st.act === 'sell' ? (st.bun || 0) * Math.min(1, (st.actW || 0) * 1.5) : 0; g.current.visible = b > 0.02; g.current.scale.setScalar(Math.max(b, 0.001)) })
  return <group ref={g} position={[0, -0.006, 0.012]} visible={false}><mesh geometry={BUN_GEO} material={BUN_MAT} /><mesh geometry={BUN_TOP} material={BUN_TOP_MAT} /><mesh geometry={BUN_GEO} material={BUN_INK} /></group>
}

// The dough she kneads, on the table in front of her (the table is at game scale: characters are 0.8 there). It squashes
// flat and wide on each press and rounds up through the fold; on every fourth press a little puff of flour rises.
const DOUGH_R = 0.016, DOUGH_GEO = new THREE.SphereGeometry(DOUGH_R, 18, 12)
const DOUGH_MAT = cel('#f3e2c0'), DOUGH_INK = mkOutline(false); DOUGH_INK.uniforms.uT.value = 0.0015
const PUFF_GEO = mergeGeometries([[0, 0, 0, 0.006], [0.008, 0.002, 0.003, 0.0045], [-0.007, 0.003, -0.002, 0.005], [0.003, 0.006, -0.006, 0.004], [-0.003, 0.007, 0.006, 0.0035]]
  .map(([x, y, z, r]) => new THREE.SphereGeometry(r, 8, 6).translate(x, y, z)))
const PUFF_MAT = new THREE.MeshLambertMaterial({ color: '#fbf7ee', transparent: true, depthWrite: false }) // lit: no glow at dusk
function Dough({ st, s }) {
  const g = useRef(), d = useRef(), puff = useRef(), m = useMemo(() => ({ n: 0, up: false, pu: 9 }), [])
  useFrame((_, dt) => {
    // only once she stands at the table (not while she walks up or away, turning): the dough stays on the table
    const on = st.act === 'knead' && (st.move || 0) < 0.05 ? Math.min(1, Math.max(0, (st.actW || 0) - 0.4) * 2.5) : 0, p = st.kneadPush || 0
    g.current.visible = on > 0.02
    if (!g.current.visible) { m.pu = 9; return }
    d.current.scale.set((1 + 0.38 * p) * on, (1 - 0.42 * p) * on, (1 + 0.28 * p) * on)
    d.current.position.y = DOUGH_R * (1 - 0.42 * p) * on
    if (p > 0.92 && !m.up) { m.up = true; if (++m.n % 4 === 0) m.pu = 0 } else if (p < 0.5) m.up = false
    m.pu += Math.min(dt, 0.05); const k = m.pu / 0.9
    puff.current.visible = k < 1
    if (k < 1) { puff.current.position.y = 0.012 + 0.03 * k; puff.current.scale.setScalar(0.6 + 1.4 * k); PUFF_MAT.opacity = 0.75 * (1 - k) * (1 - k) }
  })
  return <group ref={g} position={[0, TABLE_TOP * s, (TABLE_GAP - 0.055 * BAKER_SIZE) * s]} scale={s * BAKER_SIZE}>
    <group ref={d}><mesh geometry={DOUGH_GEO} material={DOUGH_MAT} /><mesh geometry={DOUGH_GEO} material={DOUGH_INK} /></group>
    <mesh ref={puff} geometry={PUFF_GEO} material={PUFF_MAT} visible={false} />
  </group>
}

export function ChibiKiko({ st, scale = 0.8, res }) {
  const root = useRef()
  useLayoutEffect(() => {
    if (root.current?.getObjectByName('hips') && root.current?.getObjectByName('chest')) return attachClothes(root.current,st.batch?.third)
  }, [st])
  return <group ref={root}><Character cfg={KIKO} st={st} scale={scale * BAKER_SIZE} res={res ?? (matchMedia('(pointer: coarse)').matches ? 40 : 52)} />
    <Dough st={st} s={scale / 0.8} /></group>
}
export default ChibiKiko

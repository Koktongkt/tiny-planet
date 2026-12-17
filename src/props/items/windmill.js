// The meadow's windmill (KT's pick, Dec 2026: draft A, a Dutch smock mill after her reference photo, made thicker with a
// sharper roof). Room units like the rest of the outdoor set: she is ~0.41 tall, front = +z (the sails' side), y = 0 at
// the base; placed outdoors at HOME_S (1.25). Review: /propstudio.html?id=windmillDutch (&spin=0 to hold still).
// The body is one baked prop (2-3 draws); its sails are a second prop (windmillSails, same style options) so the game
// can turn them (world/MeadowField.jsx). With opts.sails (the default here) the sails bake into the body for review.
import * as THREE from 'three'
import { defineProp } from '../kit.js'

const PI = Math.PI
const tr = (x, y, z, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(1, 1, 1))
const yaw = (x, y, z, a) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(1, 1, 1))
const octa = (rt, rb, h) => new THREE.CylinderGeometry(rt, rb, h, 8)

// ---------- sails: four arms in an X round the hub (at the origin, facing +z) ----------
//   style 'lattice' (open wooden grid, like the reference), 'cloth' (grid with a cream sheet), 'paddle' (chunky boards)
export function sails(k, o) {
  const L = o.L ?? 0.5, W = o.W ?? 0.11, y0 = L * 0.2
  for (let i = 0; i < 4; i++) k.within(tr(0, 0, 0, i * PI / 2 + PI / 4), () => {
    k.box([0.028, L + 0.02, 0.028], [0, L / 2, 0.004], 'spar', { r: 0.009, seg: 2 })
    if (o.style === 'paddle') {
      k.box([W * 1.15, L - y0 + 0.02, 0.022], [0.016 + W * 0.55, (L + y0) / 2, 0], 'blade', { r: 0.03, seg: 3 })
      k.box([W * 1.1, 0.014, 0.03], [0.016 + W * 0.55, y0 + (L - y0) * 0.35, 0.012], 'spar', { r: 0.005, seg: 2, out: false })
      k.box([W * 1.1, 0.014, 0.03], [0.016 + W * 0.55, y0 + (L - y0) * 0.75, 0.012], 'spar', { r: 0.005, seg: 2, out: false })
      return
    }
    const x0 = 0.016, x1 = x0 + W, len = L - y0
    k.box([0.016, len, 0.016], [x1, y0 + len / 2, 0], 'frame', { r: 0.006, seg: 2 })
    const bars = o.bars ?? 7
    for (let b = 0; b <= bars; b++) k.box([W + 0.004, 0.012, 0.014], [(x0 + x1) / 2, y0 + len * b / bars, 0], 'frame', { r: 0.005, seg: 2, out: b === 0 || b === bars })
    for (let s = 1; s <= 2; s++) k.box([0.008, len, 0.01], [x0 + W * s / 3, y0 + len / 2, -0.002], 'frame', { r: 0.003, seg: 1, out: false })
    if (o.lead) k.box([W * o.lead, len * 0.96, 0.01], [-0.014 - W * o.lead / 2, y0 + len * 0.52, 0], 'frame', { r: 0.004, seg: 1 }) // the leading board on the far side of the whip
    if (o.style === 'cloth') k.box([W * 0.94, len * (o.reef ?? 0.72), 0.006], [(x0 + x1) / 2, L - len * (o.reef ?? 0.72) / 2 - 0.01, 0.011], 'cloth', { r: 0.003, seg: 1, hi: 0.08 })
  })
  k.ball(0.042, [0, 0, 0.02], 'hub', { lo: true })
  k.pill([0.033, 0.014], [0, 0, 0.055], '#cd9858', { rot: [PI / 2, 0, 0] })
}
const SAIL_PAL = { spar: '#7a4c32', frame: '#8a5a3a', cloth: '#fbf0dc', blade: '#d8955a', hub: '#6b4434' }
defineProp('windmillSails', { name: 'Windmill sails', size: [1, 1, 0.1], tags: ['outdoor'], pal: SAIL_PAL, opts: { style: 'lattice', L: 0.62, W: 0.13, bars: 11, lead: 0.3, shadow: false } }, (k, o) => sails(k, o))

// an arched window with a glowing pane on a wall facing +z (local), frame colour f
function window_(k, w, hr, f) {
  k.arch(w, hr, 0.01, [0, 0, 0.004], 'pane', { glow: true, bevel: 0 })
  k.archFrame(w, hr, 0.018, 0.03, [0, 0, 0.01], f)
}
// the hub at (0, y, z); o.sail.tilt leans the sails back at the top (a mill's windshaft rises toward the front)
const hubAt = (k, o, y, z) => { if (o.sails !== false) k.within(tr(0, y, z).multiply(new THREE.Matrix4().makeRotationX(-(o.sail.tilt || 0))), () => sails(k, o.sail)) }
// an octagon with a flat face toward +z (faces centred at 0, 45, 90... degrees)
const octaF = (rt, rb, h) => octa(rt, rb, h).rotateY(PI / 8)
const FACE = Math.cos(PI / 8) // a face's distance from the axis, as a share of the corner radius

// ---------- A: Dutch smock mill, after KT's reference photo: a teal base with white-framed windows and green
// shutters, a flared skirt of warm-brown thatch tapering to a hooded thatch cap with a dark front, and long dark-teal
// lattice sails with a leading board, leaning back. o.s scales the whole mill (1.15: KT asked for it a little bigger);
// o.g widens it (1.3) and o.capH is the pointed roof's height (0.36): KT's picks from a three-step ladder.
defineProp('windmillDutch', { name: 'Windmill A: Dutch smock', size: [1.2, 1.35, 0.8], tags: ['outdoor', 'building'],
  pal: { ...SAIL_PAL, base: '#4f8a80', baseDark: '#4a7269', shutter: '#478375', pane: '#ffcf75', brass: '#dc9a47', stone: '#aa9480', stoneHi: '#c6b29a', stoneLo: '#948574', moss: '#91a75b', thatch: '#86644c', thatch2: '#9a7758', thatch3: '#735441', cap: '#7a5a44', capFront: '#5a4034', trim: '#fff4e2', door: '#3f7269', step: '#efe2d0', spar: '#5e3f30', frame: '#3f645c', hub: '#5a4034' },
  opts: { s: 1.15, g: 1.3, capH: 0.36, sails: true, sail: { style: 'lattice', L: 0.62, W: 0.13, bars: 11, lead: 0.3, tilt: 0.12 } } }, (k, o) => k.within(new THREE.Matrix4().makeScale(o.s, o.s, o.s), () => {
  const g = o.g // girth: widens base, skirt and tower (KT: thicker)
  // Teal walls on a staggered stone plinth. Keep the original footprint.
  const BR = 0.29 * g, BH = 0.27
  k.add(octaF(BR - 0.02, BR, BH), [0, BH / 2, 0], 'base', { shade: 0.22 })
  for (let f = 0; f < 8; f++) k.within(yaw(0, 0, 0, f * PI / 4), () => {
    const z = BR * FACE
    k.box([.019, .18, .016], [.137, .153, z-.01], 'baseDark', { r:.003, seg:1, out:false })
    for (let row=0; row<2; row++) {
      const count = row ? 3 : 4, span = .286/count
      for (let i=0; i<count; i++) {
        const x=(i-(count-1)/2)*span
        if (!f && Math.abs(x)<.08) continue
        k.add(new THREE.BoxGeometry(span-.002,.033,.031), [x,.017+row*.034,z-.003], ['stone','stoneHi','stoneLo'][(i+row+f)%3], {out:false})
      }
    }
    if (f % 3 === 1) k.ball([.037,.014,.015],[.087,.066,z+.01],'moss',{lo:[7,4],out:false})
  })
  k.add(octaF(BR-.009,BR-.006,.025),[0,.233,0],'baseDark',{out:false,seg:1})
  const front=BR*FACE
  k.box([.184,.024,.085],[0,.011,front+.039],'stone',{r:.009,seg:2})
  k.box([.16,.022,.058],[0,.03,front+.026],'step',{r:.007,seg:1})
  k.within(yaw(0,.039,front,0),()=>{
    k.arch(.112,.105,.026,[0,0,.004],'door')
    k.archFrame(.112,.105,.013,.032,[0,0,.009],'capFront')
    for(const side of [-1,1]) k.box([.004,.129,.006],[side*.023,.065,.018],'baseDark',{out:false,seg:1})
    k.ball(.01,[.032,.064,.024],'brass',{lo:true})
    k.pill([.023,.009],[0,.118,.019],'trim',{rot:[PI/2,0,0]})
    k.pill([.016,.01],[0,.118,.024],'pane',{rot:[PI/2,0,0],glow:true})
  })
  for (const f of [-1, 1, 4]) k.within(yaw(Math.sin(f * PI / 4) * (BR - 0.01) * FACE, 0.14, Math.cos(f * PI / 4) * (BR - 0.01) * FACE, f * PI / 4), () => {
    k.box([0.07, 0.06, 0.01], [0, 0, 0.014], 'pane', { glow: true, r: 0.004, seg: 1 })
    k.box([0.085, 0.075, 0.02], [0, 0, 0.002], 'trim', { r: 0.006, seg: 2 })
    k.box([0.012, 0.06, 0.012], [0, 0, 0.021], 'trim', { r: 0.004, seg: 1, out: false })
    for (const sd of [-1, 1]) k.box([0.04, 0.075, 0.012], [sd * 0.066, 0, 0.01], 'shutter', { r: 0.006, seg: 2, rot: [0, sd * 0.35, 0] })
  })
  // the thatch: a flared skirt over the base, then the tapering body with corner ribs and a few courses
  const Y0 = BH + 0.01, TH = 0.66, RB = 0.32 * g, RT = 0.15 * g // (dutchHub repeats Y0, TH and RT)
  k.add(octaF(RB, RB + 0.03, 0.06), [0, Y0, 0], 'thatch3', { shade: 0.05 })
  k.add(octaF(RT, RB, TH), [0, Y0 + 0.03 + TH / 2, 0], 'thatch', { belly: 0.035, hi: 0.08, shade: 0.1 })
  const lean = Math.atan2(RB - RT, TH)
  for (let c = 0; c < 8; c++) { const phi = c * PI / 4 + PI / 8, rm = (RB + RT) / 2 + 0.006
    k.stick([0.011, TH / Math.cos(lean)], [Math.sin(phi) * rm, Y0 + 0.03 + TH / 2, Math.cos(phi) * rm], 'thatch2', { rot: [-lean, phi, 0], order: 'YXZ' }) }
  for (const t of [0.3, 0.6]) { const r = RB + (RT - RB) * t + 0.004; k.add(octaF(r, r, 0.014), [0, Y0 + 0.03 + TH * t, 0], 'thatch3', { out: false }) }
  // Sloped dormers follow the taper, including the face seen from the lookout.
  for(const face of [0,2,4,6]){
    const t=face === 4 ? .59 : .45, r=(RB+(RT-RB)*t)*FACE+.008
    const m=yaw(0,Y0+.03+TH*t,0,face*PI/4).multiply(tr(0,0,r)).multiply(new THREE.Matrix4().makeRotationX(-lean))
    k.within(m,()=>{
      k.box([.112,.129,.032],[0,0,.003],'capFront',{r:.014,seg:2})
      k.box([.089,.106,.016],[0,0,.022],'trim',{r:.009,seg:1,out:false})
      k.box([.068,.082,.009],[0,0,.032],'pane',{glow:true,r:.004,seg:1})
      for(const [w,h] of [[.008,.089],[.074,.008]]) k.add(new THREE.BoxGeometry(w,h,.006),[0,0,.039],'capFront',{out:false})
      k.box([.133,.016,.048],[0,-.062,.02],'baseDark',{r:.005,seg:1})
      k.box([.142,.021,.058],[0,.064,.017],'baseDark',{r:.006,seg:1})
    })
  }
  // the cap: a pointed thatched roof (an octagonal cone, a touch of belly) over a dark front board, the windshaft
  // coming out toward the hub
  const CY = Y0 + 0.03 + TH, CR = RT + 0.045
  k.add(octaF(CR-.004, CR + 0.02, 0.038), [0, CY + 0.012, 0], 'thatch3') // the cap's eave
  k.add(octaF(0.01, CR, o.capH), [0, CY + 0.03 + o.capH / 2, 0], 'cap', { belly: 0.05, hi: 0.14 })
  k.ball(0.022, [0, CY + 0.03 + o.capH, 0], 'capFront', { lo: true })
  k.box([0.16 * g, 0.1, 0.05], [0, CY + 0.04, CR - 0.01], 'capFront', { r: 0.025 })
  k.stick([0.028, 0.12], [0, CY + 0.05, CR + 0.05], 'spar', { rot: [PI / 2 - 0.12, 0, 0] })
  const hub = dutchHub(o); hubAt(k, o, hub.y, hub.z)
}))
/** windmillDutch's sail hub in its own room units, before o.s (y up, z forward) and the sails' backward tilt */
export function dutchHub(o) { const CY = 0.27 + 0.01 + 0.03 + 0.66, CR = 0.15 * o.g + 0.045; return { y: CY + 0.06, z: CR + 0.11, tilt: o.sail.tilt || 0 } }

// The bee farm's props (placed by src/beefarm/BeeFarm.jsx): painted hives, wild honey nests, ladder, rose arch, honey lantern, honey
// table, fruit basket and the bee. KT approved the look on 22 Dec 2026 (docs/bee-farm.md).
// Room units, +z front. Thin selective ink: silhouettes only, trim and grain carry none (as the market bench and apothecary).
import * as THREE from 'three'
import { defineProp, mkOutline } from '../kit.js'
import { tileG } from '../houses/buildHouse.js'
import { block, rod, cylinder } from './market.js'
import { LEAF } from '../../art/trees/climbers.js' // the camphor forest's ivy leaf

const PI = Math.PI
const INK = mkOutline(.0034, '#4a3a35')
const OAK = '#a56b41', LIGHT = '#cf9a5f', PALE = '#e2b67c', DARK = '#6f4630', HOLE = '#4b2f24', CREAM = '#fff0cf'
const CORD = '#f3cf7d', BIND = '#b87f3a', HONEY = '#eda12c', TEAL = '#6fa597', ROSE = '#dc8e86', GOLD = '#efbf55'
const N = { out: false }, FINE = { lo: [7, 5], out: false }
const M = (x, y, z, yaw = 0, pitch = 0, roll = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z)
const tag = { tags: ['outdoor', 'garden'], opts: { outlineMaterial: INK } }

// ---- shared details ----
const grain = (k, x, y, z, w, seed, c = OAK) => { for (let i = 0; i < 3; i++) { const a = seed * 3.7 + i * 2.1; k.add(new THREE.BoxGeometry(), [x + w * .3 * Math.sin(a), y + .0045 * (i - 1) * 1.6, z], c, { scale: [w * (.18 + .1 * Math.cos(a)), .0022, .002], ...N }) } }
function flowerDot(k, x, y, z, r, c, eye = '#ffd873', FINE = { lo: [7, 5], out: false }) { for (let i = 0; i < 5; i++) { const a = i * PI * .4; k.ball([r * .52, r * .52, r * .22], [x + Math.sin(a) * r * .66, y + Math.cos(a) * r * .66, z], c, FINE) } k.ball([r * .36, r * .36, r * .26], [x, y, z + r * .1], eye, FINE) }
/** a hive bench: three planks on splayed legs with a stretcher */
function stool(k, w = .27, d = .23, h = .1) {
  for (let i = -1; i <= 1; i++) { block(k, [w, .02, d / 3 - .004], [0, h, i * d / 3], i ? LIGHT : PALE, { r: .005 }); grain(k, 0, h, i * d / 3 + d / 6 + .0005, w, i + 2) }
  for (const x of [-1, 1]) { for (const z of [-1, 1]) rod(k, [x * w * .44, 0, z * d * .42], [x * w * .35, h, z * d * .33], .026, OAK, true); rod(k, [x * w * .4, h * .42, -d * .37], [x * w * .4, h * .42, d * .37], .014, DARK) }
}
function shingleRoof(k, w, d, rise, y, cols, rows = 3, n = 4) { // small gable roof along z; layered shingles over an inked slab
  const half = w / 2, L = Math.hypot(half, rise), ang = Math.atan2(rise, half)
  for (const s of [-1, 1]) k.within(M(0, y + rise, 0, s * PI / 2).multiply(new THREE.Matrix4().makeRotationX(ang)), () => {
    k.box([d, .015, L + .012], [0, 0, L / 2], cols[3], { r: .005, seg: 1 })
    for (let r = 0; r < rows; r++) for (let i = 0; i < n + (r % 2); i++) { const x = (i - (n - 1 + (r % 2)) / 2) * d / n; if (Math.abs(x) > d / 2 + .001) continue; const edge = Math.abs(x) > d / 2 - d / n * .4 ? .5 : 1
      k.add(tileG(true), [x - (edge < 1 ? Math.sign(x) * d / n * .25 : 0), .0105 + r * .0008, L / rows * (r + .56)], cols[(i * 2 + r) % 3], { scale: [d / n * .94 * edge, .012, L / rows * 1.18], rot: [.07, 0, 0], hi: .22, ...N }) } })
  k.stick([.011, d + .014], [0, y + rise + .012, 0], cols[2], { rot: [PI / 2, 0, 0], hi: .3 })
}
const AMBER = ['#d98a3d', '#e6a052', '#c97a33', '#9c5a2a'], TERRA = ['#d4733d', '#e2895a', '#bf612f', '#9c4d29'], GREEN = ['#5f9384', '#73a596', '#528576', '#3f6b60']

export const jar = (k, x, y, z, s = 1, c = HONEY) => { cylinder(k, [.0225 * s, .043 * s], [x, y + .0215 * s, z], c, { hi: .4, out: true }); cylinder(k, [.0245 * s, .012 * s], [x, y + .048 * s, z], CREAM); k.add(new THREE.BoxGeometry(), [x, y + .022 * s, z + .0222 * s], '#fff7e4', { scale: [.022 * s, .017 * s, .002], ...N }) }

// painted hives: KT's classic shape in the three original colour pairs
export const HIVE_KINDS = [{ c: TEAL, c2: CREAM, roof: TERRA, petal: '#fff6e2' }, { c: GOLD, c2: CREAM, roof: GREEN, petal: ROSE }, { c: ROSE, c2: CREAM, roof: AMBER, petal: '#fff6e2' }]
defineProp('bee-hive-box', { name: 'Painted hive', size: [.32, .42, .28], ...tag, opts: { ...tag.opts, kind: 0 } }, (k, o) => {
  const H = HIVE_KINDS[o.kind], w = .194, d = .176, y0 = .112; let y = y0
  stool(k, .278, .24)
  for (let b = 0; b < 2; b++) { const h = b ? .068 : .092, z = d / 2 - b * .003
    block(k, [w - b * .006, h, d - b * .006], [0, y + h / 2, 0], b ? H.c2 : H.c, { r: .007 })
    for (const j of [-1, 1]) k.add(new THREE.BoxGeometry(), [0, y + h * (.5 + j * .2), z + .0006], b ? H.c : DARK, { scale: [w - .014, .0022, .002], ...N, hi: 0 })
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) if ((j + b) % 2) k.add(new THREE.BoxGeometry(), [s * (w / 2 - .009 - b * .003), y + h * (j + .5) / 4, z + .001], PALE, { scale: [.011, h / 4.3, .0035], ...N })
    if (b) cylinder(k, [.0095, .044], [0, y + h * .52, z], OAK, { rot: [0, 0, PI / 2] })
    y += h; block(k, [w + .012, .009, d + .012], [0, y, 0], OAK, { r: .003, ...N }); y += .004 }
  k.add(new THREE.BoxGeometry(), [0, y0 + .014, d / 2 + .001], HOLE, { scale: [.078, .015, .006], ...N }); flowerDot(k, 0, y0 + .06, d / 2 + .004, .021, H.petal)
  block(k, [.13, .009, .05], [0, y0 + .002, d / 2 + .02], PALE, { r: .003 })
  k.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2 + .004, 0), new THREE.Vector2(w / 2 - .004, 0), new THREE.Vector2(0, .05)]), { depth: d - .01, bevelEnabled: false }).translate(0, 0, -d / 2 + .005), [0, y, 0], H.c, N)
  shingleRoof(k, w + .066, d + .062, .068, y - .012, H.roof)
})
defineProp('bee-tree-wild', { name: 'Wild honey nest', size: [.22, .3, .2], tags: tag.tags, opts: { ...tag.opts, shadow: false } }, k => { // hangs from a bough
  const L = [[.034, 0], [.06, -.026], [.079, -.056], [.089, -.09], [.086, -.125], [.072, -.158], [.05, -.186]]
  k.ball([.055, .02, .045], [0, .006, 0], '#c08a4c', { lo: [9, 5] })
  L.forEach(([r, y], i) => { k.add(new THREE.TorusGeometry(r * .8, .0205, 5, 11), [0, y, 0], ['#e0a44c', '#ecba66', '#d59640'][i % 3], { rot: [PI / 2 + .05 * Math.sin(i * 2), 0, 0], scale: [1, .94, 1.05], hi: .3, shade: .2 }); k.ball([r * .84, .02, r * .8], [0, y, 0], '#c98c3b', FINE) })
  k.within(M(.012, -.1, .083, .1, -.04), () => { for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]]) { const s = .0165; k.add(new THREE.CylinderGeometry(1, 1, 1, 6), [x * s * 1.72, y * s * 1.72, .002], '#f6d58a', { scale: [s, .012, s], rot: [PI / 2, 0, 0], ...N }); k.add(new THREE.CylinderGeometry(1, 1, 1, 6), [x * s * 1.72, y * s * 1.72, .006], x || y ? HONEY : HOLE, { scale: [s * .72, .009, s * .72], rot: [PI / 2, 0, 0], ...N }) } })
  for (const [x, z, l] of [[-.018, .03, .05], [.02, .012, .032], [.002, -.02, .04]]) { cylinder(k, [.0085, l], [x, -.2 - l * .4, z], HONEY, { hi: .45, out: true }); k.ball([.0125, .015, .0125], [x, -.2 - l * .85, z], '#f6b23c', { lo: [7, 5], hi: .5 }) }
})
const rope = (k, a, b, r = .008) => { rod(k, a, b, r, BIND); const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(2, Math.round(A.distanceTo(B) / .02)); for (let i = 0; i < n; i++) k.ball([r * .72, r * .5, r * .72], A.clone().lerp(B, (i + .5) / n).toArray(), CORD, { lo: [5, 3], ...N }) }
defineProp('bee-ladder', { name: 'Orchard ladder', size: [.24, .62, .1], tags: tag.tags, opts: { ...tag.opts, shadow: false, h: .6 } }, (k, o) => { // upright; lean it at placement
  const h = o.h, n = Math.round(h / .1); const X = y => .092 - .036 * y / h
  for (const s of [-1, 1]) { rod(k, [s * X(0), 0, 0], [s * X(h), h, 0], .023, LIGHT, true); for (let i = 0; i < 6; i++) k.add(new THREE.BoxGeometry(), [s * (X(h * (i + .5) / 6) + .004 * Math.sin(i * 2)), h * (i + .5) / 6, .0122], OAK, { scale: [.0024, .04 + .02 * Math.sin(i * 3), .0016], ...N }) }
  for (let i = 0; i < n; i++) { const y = .055 + i * (h - .09) / (n - 1); cylinder(k, [.0098, X(y) * 2 + .034], [0, y, .004], i % 2 ? PALE : LIGHT, { rot: [0, 0, PI / 2], hi: .25, out: true }); for (const s of [-1, 1]) for (const j of [-1, 1]) k.add(new THREE.BoxGeometry(), [s * X(y), y, .0138], BIND, { scale: [.0052, .031, .004], rot: [0, 0, j * .72], ...N }) }
})

defineProp('honey-bee', { name: 'Honey bee', size: [.05, .04, .05], ...tag, opts: { ...tag.opts, shadow: false } }, k => {
  k.ball([.0125, .0122, .0172], [0, 0, 0], '#ffc83d', { lo: [8, 6] }); for (const [z, r] of [[.0052, .0122], [-.0045, .0126]]) k.ball([r, r, .0034], [0, 0, z], '#5a3a26', { lo: [8, 4], out: false })
  k.ball([.0092, .009, .008], [0, .001, .0165], '#6b4630', { lo: [6, 4], out: false }); for (const sx of [-1, 1]) k.ball([.0125, .0024, .0082], [sx * .0125, .0128, -.001], '#fffaf0', { lo: [6, 4], rot: [0, 0, sx * .55], out: false })
})
// a little honey lantern: hangs from its top ring; the glass lights up at dusk (BeeLife.jsx)
export const LANTERN_GLASS = [.044, .052, .044], LANTERN_DROP = .062
function lantern(k, x, y, z) { k.within(M(x, y, z), () => { k.add(new THREE.TorusGeometry(.011, .003, 4, 10), [0, -.008, 0], '#4b4038', N); k.add(new THREE.ConeGeometry(.044, .026, 4).rotateY(PI / 4), [0, -.026, 0], '#5a4c42', {})
  k.add(new THREE.BoxGeometry(), [0, -LANTERN_DROP, 0], '#f6cf83', { scale: LANTERN_GLASS, hi: .3, shade: 0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(new THREE.BoxGeometry(), [a * .0225, -LANTERN_DROP, b * .0225], '#4b4038', { scale: [.006, .056, .006], ...N }); block(k, [.056, .01, .056], [0, -.092, 0], '#5a4c42', { r: .002, ...N }) }) }
defineProp('bee-lantern', { name: 'Honey lantern', size: [.08, .11, .08], ...tag, opts: { ...tag.opts, shadow: false } }, k => lantern(k, 0, 0, 0))
export const ARCH_LAMPS = [[-.235, .665, .0], [.235, .665, .0]]
defineProp('bee-arch', { name: 'Bee farm arch', size: [.92, .96, .2], ...tag }, k => { // rough posts, a bent double beam, the hanging bee sign, climbing roses and two lanterns
  const top = x => .74 + .105 * (1 - (x / .47) ** 2), W = .37
  for (const s of [-1, 1]) {
    cylinder(k, [.031, .76], [s * W, .375, 0], OAK, { shade: .25, out: true }); for (let i = 0; i < 5; i++) k.add(new THREE.BoxGeometry(), [s * W + .012 * Math.sin(i * 2.4), .13 + i * .125, .0275], i % 2 ? DARK : LIGHT, { scale: [.0034, .06 + .02 * Math.sin(i * 3), .003], ...N })
    rod(k, [s * W, .56, 0], [s * (W - .13), top(W - .13) - .012, 0], .021, OAK, true)
    for (const [x, z, r, c] of [[-.035, .03, .042, '#d7c3bd'], [.036, .02, .036, '#c8b2ab'], [.0, -.036, .04, '#dccdc0']]) k.ball([r, r * .62, r * .9], [s * W + x, r * .3, z], c, { lo: [8, 6], hi: .22 })
  }
  for (const z of [-.026, .026]) for (let i = 0; i < 10; i++) { const x0 = -.47 + i * .094, x1 = x0 + .094; rod(k, [x0 - .003, top(x0), z], [x1 + .003, top(x1), z], .03, i % 3 === 1 ? LIGHT : '#b67a4b', true) }
  for (let i = 0; i < 7; i++) { const x = -.36 + i * .12; block(k, [.026, .018, .115], [x, top(x) + .021, 0], PALE, { r: .004, rot: [0, 0, -Math.atan(.21 * x / .22)] }) }
  // the bee sign on two ropes
  for (const x of [-.052, .052]) rope(k, [x, top(x) - .012, 0], [x, .735, 0], .0055)
  const g = new THREE.CylinderGeometry(1, 1, 1, 6); k.add(g, [0, .662, 0], OAK, { scale: [.094, .026, .094], rot: [PI / 2, 0, 0] })
  for (const z of [-1, 1]) k.within(M(0, .662, 0, z > 0 ? 0 : PI), () => { k.add(g, [0, 0, .0135], CREAM, { scale: [.077, .006, .077], rot: [PI / 2, 0, 0], ...N }); k.ball([.035, .025, .008], [0, -.008, .018], GOLD, FINE); for (const x of [-.011, .009]) k.ball([.005, .0245, .0088], [x, -.008, .0185], '#5a3a26', FINE); for (const x of [-1, 1]) k.ball([.014, .021, .005], [x * .013, .025, .018], '#d5e6e6', { ...FINE, rot: [0, 0, -x * .5] }) })
  for (const [x, y, z] of ARCH_LAMPS) { rod(k, [x, top(x) - .01, z], [x, y - .004, z], .006, '#4b4038'); lantern(k, x, y, z) }
  // roses climb both posts and meet along the beam
  const rose = (x, y, z, i) => flowerDot(k, x, y, z, .021 + .004 * Math.sin(i * 2), ['#f7a8c0', '#fff6e6', '#f9c3d2'][i % 3], '#ffd873', { lo: [5, 3], out: false })
  const GREENS = ['#5f9f45', '#6fae4c', '#7fb552'] // ivy greens, a step lighter in the open sun
  const leafy = (x, y, z, i, s = 1, a = i * 1.35) => k.add(LEAF, [x, y, z], GREENS[i % 3], { scale: [.024 * s, .031 * s, .007], rot: [-.45 + .3 * Math.sin(i * 1.9), a, .8 * Math.sin(i * 2.3)], order: 'YXZ', hi: .25, shade: .1, out: i % 3 === 0 })
  for (const s of [-1, 1]) for (let i = 0; i < 64; i++) { const a = i * 1.35 + (s > 0 ? 1 : 0), y = .025 + i * .0112, r = .036 + .008 * Math.sin(i * 2); leafy(s * W + Math.sin(a) * r * .8, y, Math.cos(a) * r * .8, i, 1.15 - i * .003, a); if (i % 11 === 1) { rose(s * W + Math.sin(a) * r * 1.2, y + .012, .046, i) } if (i % 13 === 6) k.within(M(s * W, y + .02, -.046, PI), () => rose(0, 0, 0, i)) }
  for (let i = 0; i < 58; i++) { const x = -.435 + i * .0153, y = top(x) + .03 + .01 * Math.sin(i * 2.7); leafy(x, y - .01, .042 * Math.sin(i * 2.1), i + 3, 1.05); if (i % 6 === 2) { rose(x + .012, y + .008, .047, i); k.within(M(x, y + .006, -.047, PI), () => rose(0, 0, 0, i + 1)) } }
})
defineProp('honey-table', { name: 'Honey table', size: [.42, .26, .24], ...tag }, (k,o) => {
  stool(k, .4, .22, .15); jar(k, -.13, .16, .02, 1.15); jar(k, -.07, .16, -.04, 1.15); if(!o.working)jar(k, -.01, .16, .03, 1.15)
  k.box([.1, .022, .1], [.12, .172, 0], CREAM, { r: .006, seg: 1, ...N }); const g = new THREE.CylinderGeometry(1, 1, 1, 6); for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]]) { k.add(g, [.12 + x * .029, .19, z * .029], '#f6d58a', { scale: [.0168, .018, .0168], ...N }); k.add(g, [.12 + x * .029, .1935, z * .029], HONEY, { scale: [.0118, .015, .0118], ...N, hi: .4 }) }
})
const FRUIT = ['#dc6728', '#e47b34'], CAP = '#556e33' // the persimmon tree's own fruit colours
function persimmon(k, x, y, z, r = .034, i = 0) {
  k.ball([r, r * .8, r], [x, y, z], FRUIT[i % 3 ? 0 : 1], { hi: .2, lo: [9, 6] })
  for (let j = 0; j < 4; j++) k.ball([r * .45, r * .1, r * .2], [x + Math.sin(j * 1.57 + i) * r * .3, y + r * .78, z + Math.cos(j * 1.57 + i) * r * .3], CAP, { rot: [0, j * 1.57 + i - 1.57, 0], out: false, lo: [5, 3] })
}
defineProp('fallen-persimmon', { name: 'Fallen persimmon', size: [.07, .06, .07], ...tag, opts: { ...tag.opts, i: 0 } }, (k, o) => persimmon(k, 0, .024, 0, .034, o.i))
defineProp('fruit-basket', { name: 'Persimmon basket', size: [.22, .16, .22], ...tag }, k => {
  k.pill([.1, .09], [0, .046, 0], '#c18a4c', { bevel: .12, taper: .14, seg: 16 }); for (const y of [.03, .062]) k.add(new THREE.TorusGeometry(.1 + y * .1, .006, 5, 18), [0, y, 0], '#e0ae6c', { rot: [PI / 2, 0, 0], ...N })
  k.add(new THREE.TorusGeometry(.107, .011, 6, 18), [0, .094, 0], '#a87340', { rot: [PI / 2, 0, 0] })
  for (let i = 0; i < 8; i++) { const a = i * 2.4, r = i ? .058 : 0; persimmon(k, Math.sin(a) * r, .1 + (i ? 0 : .026), Math.cos(a) * r, .034, i) }
})
// the yard's stepping stone (items/exterior.js) with half the sides: there are fifteen of them along the trail
defineProp('farm-step-stone', { name: 'Trail stone', size: [.2, .02, .17], tags: ['outdoor', 'path'], pal: { stone: '#e5cdc4' }, opts: { r: .1, shadow: false } }, (k, o) => k.pill([o.r, .022], [0, .004, 0], 'stone', { bevel: .45, seg: 12, scale: [o.r, .022, o.r * .84], hi: .12 }))
// the day's work: a jar waiting at a full hive or left on the table, and the coins it sold for
defineProp('honey-jar', { name: 'Jar of honey', size: [.05, .06, .05], ...tag, opts: { ...tag.opts, shadow: false } }, k => jar(k, 0, 0, 0, 1.15))
defineProp('honey-coins', { name: 'Honey coins', size: [.07, .03, .06], ...tag, opts: { ...tag.opts, shadow: false } }, k => {
  for (const [x, y, z, a] of [[0, .004, 0, .1], [.031, .004, .012, -.2], [.014, .013, .008, .25]]) { cylinder(k, [.017, .008], [x, y, z], '#e8b84a', { out: true, hi: .4 }); k.add(new THREE.BoxGeometry(), [x, y + .0044, z], '#c9963a', { scale: [.009, .0012, .009], rot: [0, a, 0], ...N }) }
})

// Four lidded honey jars in a shallow woven carrying basket.
defineProp('honey-delivery',{name:'Honey delivery',size:[.144,.108,.144],...tag,opts:{...tag.opts,shadow:false}},k=>{
  k.pill([.064,.047],[0,.024,0],'#b87b40',{bevel:.1,taper:.12,seg:20})
  for(const y of [.012,.024,.036,.048]){
    k.add(new THREE.TorusGeometry(.059+.15*y,.004,5,20),[0,y,0],y===.048?'#93552c':'#eeb869',{rot:[PI/2,0,0],...N})
  }
  for(const x of [-.024,.024])for(const z of [-.024,.024])jar(k,x,.035,z,.96)
})

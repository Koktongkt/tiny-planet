// DRAFT for KT's review (not approved): hives, tree hives, ladder and bee houses in the approved prop / house language.
// Room units, +z front. Thin selective ink: silhouettes only, trim and grain carry none (as the market bench and apothecary).
import * as THREE from 'three'
import { defineProp, mkOutline, CATALOG } from '../props/kit.js'
import { registerHouseStyle, EXTRAS, tileG } from '../props/houses/buildHouse.js'
import { block, rod, cylinder, frame } from '../props/items/market.js'

const PI = Math.PI
export const INK = mkOutline(.0034, '#4a3a35'), HOUSE_INK = mkOutline(.0048, '#4a3a35')
const OAK = '#a56b41', LIGHT = '#cf9a5f', PALE = '#e2b67c', DARK = '#6f4630', HOLE = '#4b2f24', CREAM = '#fff0cf', BRASS = '#dca347'
const STRAW = ['#e9bd62', '#f3cf7d', '#dcab4e'], BIND = '#b87f3a', HONEY = '#eda12c', TEAL = '#6fa597', ROSE = '#dc8e86', SAGE = '#9cb179', BLUE = '#7f9fbe', GOLD = '#efbf55'
const LITE = { lo: [8, 5] }, N = { out: false }, FINE = { lo: [7, 5], out: false }
const M = (x, y, z, yaw = 0, pitch = 0, roll = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z)
const at = (m, s) => m.scale(new THREE.Vector3(s, s, s))
const tag = { tags: ['outdoor', 'garden'], opts: { outlineMaterial: INK } }

// ---- shared details ----
const grain = (k, x, y, z, w, seed, c = OAK) => { for (let i = 0; i < 3; i++) { const a = seed * 3.7 + i * 2.1; k.add(new THREE.BoxGeometry(), [x + w * .3 * Math.sin(a), y + .0045 * (i - 1) * 1.6, z], c, { scale: [w * (.18 + .1 * Math.cos(a)), .0022, .002], ...N }) } }
export function flowerDot(k, x, y, z, r, c, eye = '#ffd873') { for (let i = 0; i < 5; i++) { const a = i * PI * .4; k.ball([r * .52, r * .52, r * .22], [x + Math.sin(a) * r * .66, y + Math.cos(a) * r * .66, z], c, FINE) } k.ball([r * .36, r * .36, r * .26], [x, y, z + r * .1], eye, FINE) }
export function bee(k, m, s = 1) {
  k.within(at(m, s), () => {
    k.ball([.0125, .0122, .0172], [0, 0, 0], '#ffc83d', { lo: [8, 6] }); for (const [z, r] of [[.0052, .0122], [-.0045, .0126]]) k.ball([r, r, .0034], [0, 0, z], '#5a3a26', { lo: [10, 5], out: false })
    k.ball([.0092, .009, .008], [0, .001, .0165], '#6b4630', { lo: [6, 4], out: false }); for (const sx of [-1, 1]) { k.ball([.0125, .0024, .0082], [sx * .0125, .0128, -.001], '#fffaf0', { lo: [6, 4], rot: [0, 0, sx * .55], out: false }) } })
}
/** a small painted emblem: 0 flower, 1 sun, 2 heart, 3 bee, 4 leaf sprig, 5 moon, 6 drop */
export function motif(k, q, x, y, z, m, s = 1) { k.within(at(M(x, y, z), s), () => {
  if (q === 0) flowerDot(k, 0, 0, 0, .024, m)
  else if (q === 1) { k.ball([.017, .017, .004], [0, 0, 0], m, FINE); for (let j = 0; j < 8; j++) k.box([.005, .013, .004], [Math.sin(j * PI / 4) * .028, Math.cos(j * PI / 4) * .028, 0], m, { rot: [0, 0, -j * PI / 4], r: 0, seg: 1, ...N }) }
  else if (q === 2) { for (const s of [-1, 1]) k.ball([.0155, .0155, .004], [s * .0105, .008, 0], m, FINE); k.box([.0225, .0225, .0045], [0, -.003, 0], m, { rot: [0, 0, PI / 4], r: .003, seg: 1, ...N }) }
  else if (q === 3) { k.ball([.026, .017, .005], [0, -.004, 0], GOLD, FINE); for (const s of [-.008, .008]) k.ball([.004, .0165, .0056], [s, -.004, 0], '#5a3a26', FINE); for (const s of [-1, 1]) k.ball([.01, .014, .004], [s * .009, .018, 0], '#fffaf0', { ...FINE, rot: [0, 0, -s * .5] }) }
  else if (q === 4) { k.box([.005, .05, .004], [0, 0, 0], m, { r: 0, seg: 1, ...N }); for (const [s, h] of [[-1, -.012], [1, -.003], [-1, .008], [1, .017]]) k.ball([.0125, .0062, .004], [s * .011, h, 0], m, { ...FINE, rot: [0, 0, s * .5] }) }
  else if (q === 5) { k.add(new THREE.TorusGeometry(.016, .006, 4, 10, PI * 1.25), [0, 0, 0], m, { rot: [0, 0, PI * .87], ...N }); k.ball([.004, .004, .003], [.016, .012, 0], m, FINE) }
  else { k.ball([.014, .015, .004], [0, -.006, 0], HONEY, FINE); k.cone([.011, .024], [0, .012, 0], HONEY, { n: 6, ...N }) } }) }
/** a hive bench: three planks on splayed legs with a stretcher */
function stool(k, w = .27, d = .23, h = .1) {
  for (let i = -1; i <= 1; i++) { block(k, [w, .02, d / 3 - .004], [0, h, i * d / 3], i ? LIGHT : PALE, { r: .005 }); grain(k, 0, h, i * d / 3 + d / 6 + .0005, w, i + 2) }
  for (const x of [-1, 1]) { for (const z of [-1, 1]) rod(k, [x * w * .44, 0, z * d * .42], [x * w * .35, h, z * d * .33], .026, OAK, true); rod(k, [x * w * .4, h * .42, -d * .37], [x * w * .4, h * .42, d * .37], .014, DARK) }
}
// a straw skep: ONE continuous coiled rope up a dome, sewn with cane stitches
const profile = (t, R, H) => [R * Math.sqrt(Math.max(.012, 1 - Math.pow(t, 2.25))) * (1 + .055 * Math.sin(Math.min(1, t * 1.6) * PI)), H * t]
function coil(k, R, H, turns, r, seg = 26, stitch = 11, gap = .34) { // gap: half-angle kept free of stitches round the door
  const pts = [], n = turns * 12
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * 2 * PI, [q, y] = profile(t, R, H); pts.push(new THREE.Vector3(Math.sin(a) * q, y + r, Math.cos(a) * q)) }
  const c = new THREE.CatmullRomCurve3(pts), core = new THREE.LatheGeometry(Array.from({ length: 11 }, (_, i) => { const [q, y] = profile(i / 10, R, H); return new THREE.Vector2(Math.max(.001, q - r * .1), y + r * .6) }), 20)
  k.add(core, [0, 0, 0], STRAW[2], { ...N, shade: .2 }); k.add(new THREE.TubeGeometry(c, turns * seg, r, 7), [0, 0, 0], STRAW[0], { hi: .3, shade: .28 })
  for (let i = 3; i < turns * stitch - 2; i++) { const t = i / (turns * stitch), a = t * turns * 2 * PI, [q, y] = profile(t, R, H); if (q < .02 || (y < H * .46 && Math.cos(a) > Math.cos(gap))) continue
    k.add(new THREE.BoxGeometry(), [Math.sin(a) * (q + r * .9), y + r, Math.cos(a) * (q + r * .9)], i % 3 ? BIND : STRAW[1], { scale: [r * .24, r * 1.75, r * .3], rot: [0, a, .42], order: 'YXZ', ...N }) }
}
function mouth(k, y, z, r, tilt = -.12) { // arched bee door, wooden rim, landing lip
  k.within(M(0, y, z, 0, tilt), () => { k.ball([r, r * 1.08, r * .35], [0, 0, 0], HOLE, { lo: [12, 8], ...N }); k.add(new THREE.TorusGeometry(r * 1.04, r * .24, 6, 18), [0, 0, r * .12], LIGHT, { ...N }) })
}
function skep(k, R = .118, H = .2, turns = 8) {
  coil(k, R, H, turns, H / turns * .56); mouth(k, .048 * R / .118, R * 1.055, R * .25)
  k.add(new THREE.TorusGeometry(R * .15, R * .055, 6, 14), [0, H + R * .27, 0], BIND, { hi: .2 }); k.pill([R * .16, R * .14], [0, H + R * .12, 0], STRAW[1], { seg: 10 })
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

const jar = (k, x, y, z, s = 1, c = HONEY) => { cylinder(k, [.0225 * s, .043 * s], [x, y + .0215 * s, z], c, { hi: .4, out: true }); cylinder(k, [.0245 * s, .012 * s], [x, y + .048 * s, z], CREAM); k.add(new THREE.BoxGeometry(), [x, y + .022 * s, z + .0222 * s], '#fff7e4', { scale: [.022 * s, .017 * s, .002], ...N }) }

// ---- ground hives ----
defineProp('bee-hive-skep', { name: 'Straw skep', size: [.32, .4, .28], ...tag }, k => {
  stool(k); k.within(M(0, .108, 0), () => skep(k)); block(k, [.085, .009, .05], [0, .113, .135], PALE, { r: .003 })
  bee(k, M(.128, .31, .07, .8, .1, .1)); bee(k, M(-.02, .128, .152, 2.5), .85)
})
// painted hives: one family, six kinds. boxes = tiers, twin = two doors under one long roof, lid = a sloping plank lid held by a stone
export const HIVE_KINDS = [
  { name: 'Classic', c: TEAL, c2: CREAM, roof: TERRA, boxes: 2, motif: 0 }, { name: 'Little', c: GOLD, c2: CREAM, roof: GREEN, boxes: 1, motif: 1 },
  { name: 'Rosy', c: ROSE, c2: CREAM, roof: AMBER, boxes: 2, motif: 2 }, { name: 'Tall', c: SAGE, c2: CREAM, roof: TERRA, boxes: 3, motif: 4 },
  { name: 'Stone-top', c: BLUE, c2: CREAM, boxes: 2, motif: 3, lid: true }, { name: 'Twin', c: '#b7a0cf', c2: CREAM, roof: GREEN, boxes: 1, motif: 0, twin: true },
]
defineProp('bee-hive-box', { name: 'Painted hive', size: [.32, .42, .28], ...tag, opts: { ...tag.opts, kind: 0 } }, (k, o) => {
  const H = HIVE_KINDS[o.kind], w = H.twin ? .34 : .194, d = .176, legs = H.boxes === 3 ? .07 : H.boxes === 1 ? .12 : .1, m = H.c === CREAM ? ROSE : '#fff6e2'; let y = legs + .012
  stool(k, w + .084, .24, legs)
  for (let b = 0; b < H.boxes; b++) { const h = b === 0 ? .092 : .064, z = d / 2 - b * .003, c = b % 2 ? H.c2 : H.c
    block(k, [w - b * .006, h, d - b * .006], [0, y + h / 2, 0], c, { r: .007 })
    for (const j of [-1, 1]) k.add(new THREE.BoxGeometry(), [0, y + h * (.5 + j * .2), z + .0006], b % 2 ? H.c : DARK, { scale: [w - .014, .0022, .002], ...N, hi: 0 })
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) if ((j + b) % 2) k.add(new THREE.BoxGeometry(), [s * (w / 2 - .009 - b * .003), y + h * (j + .5) / 4, z + .001], PALE, { scale: [.011, h / 4.3, .0035], ...N })
    if (b) cylinder(k, [.0095, .044], [0, y + h * .52, z], OAK, { rot: [0, 0, PI / 2] })
    y += h; block(k, [w + .012, .009, d + .012], [0, y, 0], OAK, { r: .003, ...N }); y += .004 }
  const y0 = legs + .012
  for (const x of H.twin ? [-.083, .083] : [0]) { k.add(new THREE.BoxGeometry(), [x, y0 + .014, d / 2 + .001], HOLE, { scale: [.078, .015, .006], ...N }); motif(k, H.motif, x, y0 + .058, d / 2 + .003, m, .82) }
  block(k, [w * .68, .009, .05], [0, y0 + .002, d / 2 + .02], PALE, { r: .003 })
  if (H.twin) for (const s of [0]) k.add(new THREE.BoxGeometry(), [s, y0 + .046, d / 2 + .001], PALE, { scale: [.014, .09, .005], ...N })
  if (H.lid) { k.within(M(0, y + .016, 0, 0, .13), () => { for (let i = -1; i <= 1; i++) block(k, [(w + .07) / 3 - .003, .016, d + .075], [i * (w + .07) / 3, 0, 0], i ? '#b9774a' : '#cb8a58', { r: .004 }); for (const z of [-.07, .07]) block(k, [w + .05, .012, .02], [0, .012, z], OAK, { r: .003, ...N }) })
    k.ball([.05, .03, .042], [.022, y + .048, -.012], '#cbbcaa', { lo: [9, 6], hi: .25 }); k.ball([.026, .009, .024], [.03, y + .074, -.016], '#97bd48', { ...FINE, hi: .3 }) }
  else { const tri = (W, D) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, .05)]), { depth: D, bevelEnabled: false }).translate(0, 0, -D / 2)
    if (H.twin) k.within(M(0, 0, 0, PI / 2), () => { k.add(tri(d - .008, w - .01), [0, y, 0], H.c, N); shingleRoof(k, d + .07, w + .062, .066, y - .012, H.roof, 3, 7) })
    else { k.add(tri(w - .008, d - .01), [0, y, 0], H.c, N); shingleRoof(k, w + .066, d + .062, .068, y - .012, H.roof) } }
  bee(k, M(w / 2 + .05, y0 + .06 + .055 * H.boxes, .1, .9, 0, .15)); bee(k, M(-.045, y0 + .02, .13, 2.7), .85)
})
defineProp('bee-hive-log', { name: 'Hollow-log hive', size: [.3, .42, .28], ...tag }, k => {
  const bark = new THREE.LatheGeometry([[.118, 0], [.112, .03], [.101, .1], [.099, .17], [.104, .245], [.09, .25], [.0, .25]].map(p => new THREE.Vector2(...p)), 16)
  for (const [x, z, a] of [[-.07, .02, .1], [.075, .03, -.2], [0, -.07, .3]]) k.ball([.052, .026, .046], [x, .014, z], '#c9b8a3', { lo: [9, 6], rot: [0, a, 0] })
  k.within(M(0, .028, 0), () => {
    k.add(bark, [0, 0, 0], '#a87248', { shade: .3 })
    for (let i = 0; i < 17; i++) { const a = i * 2 * PI / 17 + .09, q = .1045, h = .05 + .05 * Math.abs(Math.sin(i * 2.3)); if (Math.abs(Math.sin(a / 2)) < .2) continue; for (const y of [.05 + .02 * Math.sin(i), .165 + .02 * Math.cos(i * 1.7)]) k.add(new THREE.BoxGeometry(), [Math.sin(a) * q, y, Math.cos(a) * q], i % 3 ? '#84553a' : '#c18c5b', { scale: [.0042, h, .004], rot: [0, a, .05 * Math.sin(i)], order: 'YXZ', ...N }) }
    for (const y of [.036, .206]) { k.add(new THREE.TorusGeometry(.1065 - (y > .1 ? .003 : 0), .0062, 6, 24), [0, y, 0], BIND, { rot: [PI / 2, 0, 0], ...N }); k.add(new THREE.TorusGeometry(.1065 - (y > .1 ? .003 : 0), .0055, 6, 24), [0, y + .011, 0], STRAW[0], { rot: [PI / 2, 0, 0], ...N }) }
    mouth(k, .108, .101, .027, 0); block(k, [.075, .009, .045], [0, .067, .112], PALE, { r: .003 })
    // cone of layered shingles
    k.cone([.158, .125], [0, .306, 0], TERRA[3], { n: 16 })
    for (let r = 0; r < 4; r++) { const n = [14, 11, 8, 5][r], t = (r + .5) / 4, rad = .158 * (1 - t) + .006, sl = Math.atan2(.125, .158); for (let i = 0; i < n; i++) { const a = (i + (r % 2) / 2) * 2 * PI / n; k.within(M(Math.sin(a) * rad, .2435 + .125 * t + .006, Math.cos(a) * rad, a).multiply(new THREE.Matrix4().makeRotationX(sl)), () => k.add(tileG(true), [0, r * .0015, 0], TERRA[r % 2 ? (i % 3 ? 0 : 1) : (i % 4 ? 0 : 2)], { scale: [2 * PI * (rad + .012) / n * .93, .007, .058], hi: .2, ...N })) } }
    k.ball([.017, .019, .017], [0, .372, 0], TERRA[2], { lo: [9, 6] }); for (const [a, s] of [[1.1, .02], [1.35, .014], [-2, .018]]) k.ball([s, s * .5, s], [Math.sin(a) * .115, .287, Math.cos(a) * .115], '#97bd48', { ...FINE, hi: .3 })
  })
  k.leaves([.112, .02, .06], 5, .07, '#7fa94a', { out: false }); flowerDot(k, -.105, .05, .075, .018, '#f7a8b8'); k.stick([.003, .05], [-.105, .025, .072], '#71963e', N)
  bee(k, M(.12, .225, .1, .7, 0, .1)); bee(k, M(.012, .112, .132, 2.8), .85)
})

// ---- tree hives (origin: the hanging or seating point; the tree itself is the approved asset) ----
const rope = (k, a, b, r = .008) => { rod(k, a, b, r, BIND) ; const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(2, Math.round(A.distanceTo(B) / .02)); for (let i = 0; i < n; i++) { const p = A.clone().lerp(B, (i + .5) / n); k.ball([r * .72, r * .5, r * .72], p.toArray(), STRAW[1], { lo: [6, 4], ...N, rot: [0, 0, .5] }) } }
defineProp('bee-tree-skep', { name: 'Hanging skep', size: [.22, .4, .2], tags: tag.tags, opts: { ...tag.opts, shadow: false, drop: .12 } }, (k, o) => {
  rope(k, [0, 0, 0], [0, -o.drop, 0], .011); k.add(new THREE.TorusGeometry(.022, .008, 6, 12), [0, .004, 0], BIND, N)
  k.within(M(0, -o.drop - .19, 0), () => { cylinder(k, [.098, .013], [0, -.004, 0], LIGHT, { out: true }); cylinder(k, [.104, .006], [0, -.012, 0], OAK); skep(k, .086, .148, 7); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; rope(k, [Math.sin(a) * .094, 0, Math.cos(a) * .094], [Math.sin(a) * .012, .186, Math.cos(a) * .012], .0065) } })
  bee(k, M(.1, -o.drop - .06, .07, .7, 0, .1), .9)
})
defineProp('bee-tree-box', { name: 'Trunk hive house', size: [.24, .32, .2], tags: tag.tags, opts: { ...tag.opts, shadow: false, tone: 0 } }, (k, o) => { // sits against a trunk behind it (-z)
  const [c, roof] = [[TEAL, TERRA], [GOLD, GREEN], [ROSE, AMBER]][o.tone]
  for (let i = -1; i <= 1; i++) block(k, [.066, .015, .19], [i * .068, 0, .01], i ? LIGHT : PALE, { r: .004 })
  for (const s of [-1, 1]) rod(k, [s * .062, -.006, .075], [s * .03, -.105, -.07], .02, OAK, true)
  block(k, [.142, .13, .124], [0, .073, .012], c, { r: .007 }); for (const y of [.045, .09]) k.box([.132, .0024, .002], [0, y, .0745], DARK, { r: 0, seg: 1, ...N, hi: 0 })
  for (const s of [-1, 1]) block(k, [.014, .13, .008], [s * .064, .073, .073], CREAM, { r: .002, ...N })
  k.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.068, 0), new THREE.Vector2(.068, 0), new THREE.Vector2(0, .05)]), { depth: .118, bevelEnabled: false }).translate(0, 0, -.047), [0, .137, 0], c, N)
  shingleRoof(k, .2, .18, .07, .124, roof, 3, 4); mouth(k, .066, .076, .02, 0); block(k, [.055, .008, .036], [0, .036, .088], PALE, { r: .003, ...N }); flowerDot(k, 0, .15, .0775, .015, '#fff6e2')
  for (const y of [.02, .105]) rope(k, [-.085, y, -.03], [.085, y, -.03], .009)
  bee(k, M(.11, .1, .09, .8, 0, .1), .9)
})
defineProp('bee-tree-wild', { name: 'Wild honey nest', size: [.22, .3, .2], tags: tag.tags, opts: { ...tag.opts, shadow: false } }, k => { // hangs from a bough
  const L = [[.034, 0], [.06, -.026], [.079, -.056], [.089, -.09], [.086, -.125], [.072, -.158], [.05, -.186]]
  k.ball([.055, .02, .045], [0, .006, 0], '#c08a4c', { lo: [9, 5] })
  L.forEach(([r, y], i) => { k.add(new THREE.TorusGeometry(r * .8, .0205, 6, 16), [0, y, 0], ['#e0a44c', '#ecba66', '#d59640'][i % 3], { rot: [PI / 2 + .05 * Math.sin(i * 2), 0, 0], scale: [1, .94, 1.05], hi: .3, shade: .2 }); k.ball([r * .84, .02, r * .8], [0, y, 0], '#c98c3b', FINE) })
  k.within(M(.012, -.1, .083, .1, -.04), () => { for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]]) { const s = .0165; k.add(new THREE.CylinderGeometry(1, 1, 1, 6), [x * s * 1.72, y * s * 1.72, .002], '#f6d58a', { scale: [s, .012, s], rot: [PI / 2, 0, 0], ...N }); k.add(new THREE.CylinderGeometry(1, 1, 1, 6), [x * s * 1.72, y * s * 1.72, .006], x || y ? HONEY : HOLE, { scale: [s * .72, .009, s * .72], rot: [PI / 2, 0, 0], ...N }) } })
  for (const [x, z, l] of [[-.018, .03, .05], [.02, .012, .032], [.002, -.02, .04]]) { cylinder(k, [.0085, l], [x, -.2 - l * .4, z], HONEY, { hi: .45, out: true }); k.ball([.0125, .015, .0125], [x, -.2 - l * .85, z], '#f6b23c', { lo: [9, 7], hi: .5 }) }
  bee(k, M(.11, -.07, .075, .9, 0, .12), .95); bee(k, M(-.115, -.13, .055, -.7, .1, -.1), .9)
})
defineProp('bee-ladder', { name: 'Orchard ladder', size: [.24, .62, .1], tags: tag.tags, opts: { ...tag.opts, shadow: false, h: .6 } }, (k, o) => { // upright; lean it at placement
  const h = o.h, n = Math.round(h / .1); const X = y => .092 - .036 * y / h
  for (const s of [-1, 1]) { rod(k, [s * X(0), 0, 0], [s * X(h), h, 0], .023, LIGHT, true); for (let i = 0; i < 6; i++) k.add(new THREE.BoxGeometry(), [s * (X(h * (i + .5) / 6) + .004 * Math.sin(i * 2)), h * (i + .5) / 6, .0122], OAK, { scale: [.0024, .04 + .02 * Math.sin(i * 3), .0016], ...N }) }
  for (let i = 0; i < n; i++) { const y = .055 + i * (h - .09) / (n - 1); cylinder(k, [.0098, X(y) * 2 + .034], [0, y, .004], i % 2 ? PALE : LIGHT, { rot: [0, 0, PI / 2], hi: .25, out: true }); for (const s of [-1, 1]) for (const j of [-1, 1]) k.add(new THREE.BoxGeometry(), [s * X(y), y, .0138], BIND, { scale: [.0052, .031, .004], rot: [0, 0, j * .72], ...N }) }
})

defineProp('bee-signpost', { name: 'Bee farm sign', size: [.3, .5, .1], ...tag }, k => {
  block(k, [.034, .46, .034], [-.1, .23, 0], OAK, { r: .005 }); k.box([.046, .014, .046], [-.1, .465, 0], PALE, { r: .004, seg: 1 }); rod(k, [-.115, .42, 0], [.13, .42, 0], .02, OAK, true); rod(k, [-.1, .34, 0], [-.03, .415, 0], .014, DARK)
  for (const x of [-.02, .09]) rope(k, [x, .415, 0], [x, .37, 0], .005)
  const g = new THREE.CylinderGeometry(1, 1, 1, 6); k.add(g, [.035, .3, 0], OAK, { scale: [.092, .024, .092], rot: [PI / 2, 0, 0] })
  for (const z of [-1, 1]) k.within(M(.035, .3, 0, z > 0 ? 0 : PI), () => { k.add(g, [0, 0, .0125], CREAM, { scale: [.076, .006, .076], rot: [PI / 2, 0, 0], ...N }); k.ball([.034, .025, .008], [0, -.008, .017], GOLD, FINE); for (const x of [-.011, .009]) k.ball([.005, .0245, .0088], [x, -.008, .0175], '#5a3a26', FINE); for (const x of [-1, 1]) k.ball([.014, .021, .005], [x * .013, .025, .017], '#d5e6e6', { ...FINE, rot: [0, 0, -x * .5] }) })
  k.leaves([-.07, 0, .03], 5, .06, '#7fa94a', N)
})
defineProp('bee-flower-bed', { name: 'Bee garden bed', size: [.52, .1, .3], ...tag }, k => {
  k.box([.47, .06, .25], [0, .035, 0], '#7a5438', { r: .012, seg: 1, ...N }); for (let j = -1; j <= 1; j++) k.ball([.225, .018, .026], [0, .064, j * .078], '#8b6243', { lo: [10, 6], ...N })
  for (const z of [-1, 1]) { block(k, [.52, .066, .024], [0, .036, z * .137], LIGHT, { r: .005 }); grain(k, 0, .036, z * .137 + z * .0125, .5, z + 3) } for (const x of [-1, 1]) block(k, [.024, .066, .25], [x * .248, .036, 0], PALE, { r: .005 })
  for (const x of [-1, 1]) for (const z of [-1, 1]) block(k, [.034, .092, .034], [x * .248, .045, z * .137], OAK, { r: .005 })
})
defineProp('honey-table', { name: 'Honey table', size: [.42, .26, .24], ...tag }, k => {
  stool(k, .4, .22, .15); jar(k, -.13, .16, .02, 1.15); jar(k, -.07, .16, -.04, 1.15); jar(k, -.01, .16, .03, 1.15)
  k.box([.1, .022, .1], [.12, .172, 0], CREAM, { r: .006, seg: 1, ...N }); const g = new THREE.CylinderGeometry(1, 1, 1, 6); for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]]) { k.add(g, [.12 + x * .029, .19, z * .029], '#f6d58a', { scale: [.0168, .018, .0168], ...N }); k.add(g, [.12 + x * .029, .1935, z * .029], HONEY, { scale: [.0118, .015, .0118], ...N, hi: .4 }) }
  bee(k, M(.17, .235, .03, 2.2, 0, .1), .9)
})
defineProp('bee-lavender', { name: 'Lavender', size: [.12, .16, .12], ...tag, opts: { ...tag.opts, shadow: false } }, k => { // the forest garden's lavender spikes, as a clump
  const sp = new THREE.SphereGeometry(1, 6, 4); k.ball([.034, .024, .034], [0, .016, 0], '#7fa257', { lo: [7, 4] })
  for (let i = 0; i < 6; i++) { const a = i * 2.4, q = i ? .024 : 0, h = .088 + .018 * Math.sin(i * 2.2), X = Math.sin(a) * q * 1.5, Z = Math.cos(a) * q * 1.5; rod(k, [Math.sin(a) * q * .6, .015, Math.cos(a) * q * .6], [X, h, Z], .0042, '#6b8f45'); k.add(sp, [X * 1.1, h + .018, Z * 1.1], i % 2 ? '#a98fd6' : '#c3a6e8', { scale: [.0115, .029, .0115], shade: .4, hi: .25 }) }
})
// ---- bee houses ----
EXTRAS.hexWindow = (c, { face = 'front', u = 0, y = .27, r = .07 }) => c.k.within(c.face(face, u, c.B + y, .008), () => { const g = new THREE.CylinderGeometry(1, 1, 1, 6), rot = [PI / 2, 0, 0]
  c.k.add(g, [0, 0, .006], 'timber', { scale: [r * 1.3, .03, r * 1.3], rot }); c.k.add(g, [0, 0, .0135], 'pane', { scale: [r, .02, r], rot, ...N, hi: 0 }); for (let i = 0; i < 3; i++) c.k.add(new THREE.BoxGeometry(), [0, 0, .025], 'timberDark', { scale: [.007, r * 1.72, .005], rot: [0, 0, i * PI / 3], ...N }) })
EXTRAS.beeSign = (c, { face = 'front', u = 0, y = .3 }) => c.k.within(c.face(face, u, c.B + y), () => { const { k } = c; k.box([.018, .018, .13], [0, .06, .06], 'timberDark', { r: .004, seg: 1, ...N }); for (const z of [.03, .1]) k.box([.005, .032, .005], [0, .037, z], 'metal', { r: 0, seg: 1, ...N })
  k.within(M(0, -.026, .065, PI / 2), () => { const g = new THREE.CylinderGeometry(1, 1, 1, 6); k.add(g, [0, 0, 0], 'wood', { scale: [.062, .018, .062], rot: [PI / 2, 0, 0] }); for (const s of [-1, 1]) { k.add(g, [0, 0, s * .009], CREAM, { scale: [.049, .006, .049], rot: [PI / 2, 0, 0], ...N }); k.ball([.021, .016, .007], [0, -.004, s * .013], GOLD, FINE); for (const x of [-.007, .006]) k.ball([.0035, .0155, .0076], [x, -.004, s * .0135], '#5a3a26', FINE); for (const x of [-1, 1]) k.ball([.009, .013, .004], [x * .008, .016, s * .012], '#d5e6e6', { ...FINE, rot: [0, 0, -x * .5] }) } }) })
EXTRAS.honeyLean = (c) => { // a lean-to on the right with a shelf of skeps and the day's jars
  const { k, W, D } = c, x0 = W / 2, w = .46, y1 = .52, y0 = .385, L = Math.hypot(w + .06, y1 - y0), a = Math.atan2(y1 - y0, w + .06)
  k.within(M(x0 - .01, y1, 0, PI / 2).multiply(new THREE.Matrix4().makeRotationX(a)), () => { k.box([D * .94, .028, L], [0, 0, L / 2], 'roofEdge', { r: .006, seg: 1 }); const rows = 4, n = 5; for (let r = 0; r < rows; r++) for (let i = 0; i < n + (r % 2); i++) { const x = (i - (n - 1 + (r % 2)) / 2) * D * .94 / n, e = Math.abs(x) > D * .94 / 2 - .02 ? .5 : 1; k.add(tileG(true), [x - (e < 1 ? Math.sign(x) * D * .94 / n / 4 : 0), .021 + r * .001, L / rows * (r + .56)], ['roof', 'roof2', 'roof3'][(i * 2 + r) % 3], { scale: [D * .94 / n * .94 * e, .022, L / rows * 1.18], rot: [.08, 0, 0], hi: .22, ...N }) } })
  for (const z of [-.24, .24]) { block(k, [.036, y0 + .01, .036], [x0 + w, (y0 + .01) / 2, z], 'timber', { r: .006 }); rod(k, [x0 + w, y0 - .1, z], [x0 + w - .1, y0 + .015, z], .02, k.pal.timberDark) }
  for (let i = 0; i < 5; i++) block(k, [w, .064, .018], [x0 + w / 2, .05 + i * .068, -.25], i % 2 ? LIGHT : PALE, { r: .003, ...N })
  for (let i = -1; i <= 1; i++) block(k, [w - .03, .018, .1], [x0 + w / 2, .1, -.03 + i * .104], i ? LIGHT : PALE, { r: .004 }); for (const x of [.05, w - .06]) for (const z of [-.12, .1]) block(k, [.03, .1, .03], [x0 + x, .05, z], 'timberDark', { r: .003, ...N })
  block(k, [w - .05, .014, .085], [x0 + w / 2, .258, -.195], PALE, { r: .003 }); for (const [i, x] of [.07, .135, .2, .29, .355, .41].entries()) jar(k, x0 + x, .265, -.19, i % 3 ? 1 : 1.15, ['#eda12c', '#f4b94a', '#d9822a'][i % 3])
  jar(k, x0 + .07, .109, .08, 1.2); jar(k, x0 + .135, .109, .055, 1.2, '#f4b94a')
  k.within(M(x0 + .31, .11, .0, -.12), () => { for (const z of [-1, 1]) block(k, [.19, .07, .012], [0, .035, z * .075], LIGHT, { r: .003 }); for (const x of [-1, 1]) block(k, [.012, .07, .15], [x * .09, .035, 0], OAK, { r: .003 }); for (let i = -2; i <= 2; i++) { k.add(new THREE.BoxGeometry(), [i * .031, .045, 0], i % 2 ? '#f0b548' : '#e6a033', { scale: [.017, .062, .13], ...N }); k.add(new THREE.BoxGeometry(), [i * .031, .081, 0], PALE, { scale: [.02, .011, .148], ...N }) } })
}
const BEE = { archetype: 'cottage', timber: { frame: true, gable: true, posts: [] } }
registerHouseStyle({ ...BEE, id: 'bee-cottage', name: 'Honey cottage', body: { w: .78, d: .64, h: .44, plinth: .06, rise: .4, ridge: 'x' },
  colors: { wall: '#ffe9bb', timber: '#8a5532', timberDark: '#64402a', roof: '#dd9a3f', roof2: '#eab057', roof3: '#cd8632', roofEdge: '#9b602a', door: '#5b9384', doorLine: '#437366', curtain: '#fff3d6', shutter: '#5b9384', pane: '#bcdde0', f1: '#f59aa8', f2: '#fff0bf', knob: '#e3b04f' },
  roof: { type: 'gable', rows: 5, tile: .13, moss: [[1, -.24, .3, .05]], tufts: [[1, .26, .16, .032, 'f1']] }, door: { face: 'front', u: -.15, w: .23, h: .2, shape: 'arch', planks: 3, window: true, steps: 2 },
  windows: [{ face: 'left', u: 0, y: .26, shape: 'square', w: .2, h: .16, curtains: true, box: true, shutters: true }, { face: 'back', u: 0, y: .26, shape: 'round', r: .055 }], chimney: { x: -.2, z: -.12, above: .14 },
  extras: [{ type: 'hexWindow', u: .175, y: .25, r: .066 }, { type: 'wallPlanter', u: .175, y: .115, w: .2 }, { type: 'beeSign', u: -.33, y: .34 }, { type: 'honeyLean' }, { type: 'bushes', at: [[-.45, -.24, .4], [-.47, .28, -.5]] }, { type: 'flowers', at: [[.05, .4, 'f1'], [.32, .41, 'f2'], [-.36, .43, 'f1']] }], shadow: [1.75, .98] })
EXTRAS.hiveWall = (c) => c.k.within(c.face('front', 0, c.B, 0), () => { const { k, W } = c, cols = 5, cw = (W - .1) / cols, ch = .158, P = [TEAL, GOLD, ROSE, CREAM, SAGE, BLUE, '#f3d7a2', TEAL, GOLD, ROSE]
  for (let r = 0; r < 2; r++) for (let i = 0; i < cols; i++) { const x = (i - (cols - 1) / 2) * cw, y = .054 + r * (ch + .032) + ch / 2, c1 = P[(r * 5 + i * (r ? 3 : 1) + r) % P.length], lt = c1 === CREAM || c1 === '#f3d7a2'
    block(k, [cw - .012, ch, .034], [x, y, .012], 'timberDark', { r: .004, ...N }); block(k, [cw - .03, ch - .018, .03], [x, y, .024], c1, { r: .006 })
    k.box([cw * .5, .015, .006], [x, y - ch * .33, .039], HOLE, { r: .004, seg: 1, ...N }); block(k, [cw * .72, .008, .036], [x, y - ch * .43, .052], PALE, { r: .003, ...N })
    const z = .0405, m = lt ? ROSE : '#fff6e2', q = (r * 2 + i) % 5
    if (q === 0) flowerDot(k, x, y + .022, z, .024, m); else if (q === 1) { k.ball([.018, .018, .004], [x, y + .022, z], m, FINE); for (let j = 0; j < 8; j++) k.box([.005, .013, .004], [x + Math.sin(j * PI / 4) * .029, y + .022 + Math.cos(j * PI / 4) * .029, z], m, { rot: [0, 0, -j * PI / 4], r: 0, seg: 1, ...N }) }
    else if (q === 2) { for (const s of [-1, 1]) k.ball([.0155, .0155, .004], [x + s * .0105, y + .03, z], m, FINE); k.box([.0225, .0225, .0045], [x, y + .019, z], m, { rot: [0, 0, PI / 4], r: .003, seg: 1, ...N }) }
    else if (q === 3) { k.ball([.026, .017, .005], [x, y + .02, z], GOLD, FINE); for (const s of [-.008, .008]) k.ball([.004, .0165, .0056], [x + s, y + .02, z], '#5a3a26', FINE); for (const s of [-1, 1]) k.ball([.01, .014, .004], [x + s * .009, y + .042, z], m === ROSE ? '#cfe3e4' : m, { ...FINE, rot: [0, 0, -s * .5] }) }
    else { k.stick([.0028, .044], [x, y + .016, z], m, N); for (const [s, h] of [[-1, .008], [1, .018], [-1, .03], [1, .038]]) k.ball([.0125, .0062, .004], [x + s * .011, y + h, z], m, { ...FINE, rot: [0, 0, s * .5] }) } }
  for (let i = 0; i <= cols; i++) k.box([.02, .41, .046], [(i - cols / 2) * cw, .215, .014], 'timber', { r: .004, seg: 1, ...N }); for (const y of [.03, .225, .42]) k.box([W - .06, .022, .05], [0, y, .016], 'timber', { r: .004, seg: 1, ...N }) })
registerHouseStyle({ ...BEE, id: 'bee-hall', name: 'Painted bee house', body: { w: 1.02, d: .5, h: .5, plinth: .085, rise: .33, ridge: 'x' }, chibi: { overhang: .115, kick: .03 },
  colors: { wall: '#f7deae', timber: '#8a5532', timberDark: '#64402a', roof: '#5f9384', roof2: '#73a596', roof3: '#528576', roofEdge: '#3f6b60', door: '#cf7a55', doorLine: '#a35a3b', curtain: '#fff3d6', pane: '#bcdde0', f1: '#f59aa8', f2: '#ffe08a', knob: '#e3b04f' },
  roof: { type: 'gable', rows: 5, tile: .13, moss: [[1, -.36, .3, .055], [1, .2, .42, .045]], tufts: [[1, .4, .2, .034, 'f2'], [1, -.1, .12, .03, 'f1']] }, door: { face: 'right', u: 0, w: .22, h: .2, shape: 'arch', planks: 3, window: true, steps: 2 },
  windows: [{ face: 'left', u: 0, y: .26, shape: 'round', r: .06 }], chimney: null,
  extras: [{ type: 'hiveWall' }, { type: 'beeSign', face: 'right', u: -.19, y: .33 }, { type: 'weathervane', x: -.3 }, { type: 'barrel', at: [-.62, .16] }, { type: 'bushes', at: [[.6, -.24, .4]] }, { type: 'flowers', at: [[-.4, .36, 'f1'], [-.31, .39, 'f2'], [.02, .37, 'f1'], [.33, .38, 'f2'], [.42, .35, 'f1']] }], shadow: [1.42, .88] })
defineProp('bee-skep-house', { name: 'Big skep house', size: [1.0, 1.14, 1.0], tags: ['outdoor', 'building'], opts: { outlineMaterial: HOUSE_INK }, pal: { leaf: '#6fa547', leaf2: '#86b852' } }, k => {
  const R = .43, H = .8, Y = .075, r = .054, on = (a, y) => { let q = 0; for (let t = 0; t < 1; t += .01) { const [p, h] = profile(t, R, H); if (h <= y) q = p } return M(Math.sin(a) * (q + r * .72), Y + y + r, Math.cos(a) * (q + r * .72), a) }
  k.pill([.475, Y], [0, Y / 2, 0], '#cbb89f', { bevel: .3, seg: 28 }); for (let i = 0; i < 18; i++) { const a = i * PI / 9; k.ball([.062, .034, .03], [Math.sin(a) * .472, .036, Math.cos(a) * .472], i % 3 ? '#d8c6ad' : '#bba78c', { lo: [9, 6], rot: [0, a, 0], ...N }) }
  k.within(M(0, Y, 0), () => coil(k, R, H, 9, r, 34, 15))
  k.add(new THREE.TorusGeometry(.062, .023, 8, 16), [0, Y + H + .155, 0], BIND, { hi: .25 }); k.pill([.07, .07], [0, Y + H + .085, 0], STRAW[1], { seg: 16 })
  // arched door in a timber surround under a straw brow
  const arch = (w, h, d) => { const s = new THREE.Shape(), q = w / 2; s.moveTo(-q, 0); s.lineTo(q, 0); s.lineTo(q, h); s.absarc(0, h, q, 0, PI, false); s.lineTo(-q, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 9 }) }
  k.add(arch(.34, .24, .14), [0, Y, .37], '#8a5532', {}); k.add(arch(.258, .235, .02), [0, Y, .505], '#5b9384', N); for (const x of [-.062, 0, .062]) k.box([.006, .3, .004], [x, Y + .155, .526], '#437366', { r: 0, seg: 1, ...N }); k.ball([.017, .017, .012], [.085, Y + .16, .53], BRASS, FINE)
  k.within(M(0, Y + .245, .527), () => { k.add(new THREE.CylinderGeometry(1, 1, 1, 6), [0, .035, 0], '#8a5532', { scale: [.042, .012, .042], rot: [PI / 2, 0, 0], ...N }); k.add(new THREE.CylinderGeometry(1, 1, 1, 6), [0, .035, .003], '#ffd98a', { scale: [.031, .012, .031], rot: [PI / 2, 0, 0], ...N }) })
  for (let j = 0; j < 2; j++) k.add(new THREE.TorusGeometry(.196 + j * .034, .024, 7, 18, PI), [0, Y + .245, .482 - j * .035], STRAW[j], { hi: .3 })
  for (const [i, w] of [[0, .34], [1, .42]]) k.box([w, .034, .11], [0, .058 - i * .034, .53 + i * .075], i ? '#b9a58b' : '#cbb89f', { r: .01, seg: 1 })
  for (const [a, y, s] of [[.76, .2, .064], [-.76, .2, .064], [2.2, .22, .06], [-2.2, .22, .06], [.0, .52, .045]]) k.within(on(a, y), () => { const rot = [PI / 2, 0, 0], g = new THREE.CylinderGeometry(1, 1, 1, 6); k.add(g, [0, 0, .0], '#8a5532', { scale: [s * 1.34, .07, s * 1.34], rot }); k.add(g, [0, 0, .022], '#bcdde0', { scale: [s, .032, s], rot, ...N }); for (let i = 0; i < 3; i++) k.box([.007, s * 1.74, .005], [0, 0, .039], '#64402a', { rot: [0, 0, i * PI / 3], r: 0, seg: 1, ...N })
    if (s > .063) { k.box([.2, .05, .06], [0, -s * 1.34 - .028, .045], '#94603a', { r: .008, seg: 1 }); for (let i = 0; i < 6; i++) k.ball([.023, .019, .02], [-.08 + i * .032, -s * 1.34 + .006, .05 + .01 * (i % 2)], i % 2 ? '#86b852' : '#6fa547', FINE); for (let i = 0; i < 4; i++) flowerDot(k, -.068 + i * .045, -s * 1.34 + .03, .066, .017, i % 2 ? '#f59aa8' : '#fff0bf') } })
  for (const [x, z, s] of [[-.36, .47, 1], [.41, .42, .85]]) k.use('bush', at(M(x, 0, z, x * 3), s), { lo: [7, 4] }); for (const [x, z, c] of [[-.25, .54, '#f59aa8'], [.27, .55, '#fff0bf'], [.33, .56, '#f59aa8']]) { k.stick([.004, .05], [x, .025, z], '#71963e', N); k.within(M(x, .052, z, 0, -1), () => flowerDot(k, 0, 0, 0, .021, c)) }
  bee(k, M(.36, .72, .32, .7, 0, .1), 1.5); bee(k, M(-.4, .56, .33, -.5, 0, -.1), 1.4)
})
for (const id of ['house-bee-cottage', 'house-bee-hall']) CATALOG[id].opts.outlineMaterial = HOUSE_INK
void frame

// The little things in the children's stories and Aiko's, as shapes (world units, y up, front to +z): Goro and his family,
// Kenta's box, five flowers and what Hana makes of them, Sota's jars, a button with a star, a letter to a queen.
// The other shapes: models.js. Guide: docs/characters/village-stories.md
import * as THREE from 'three'
import { at } from './models.js'

const PI = Math.PI, lo = [10, 7], fine = [14, 10]
const INK = '#4a3a35'

// ---------- stones ----------
/** Goro: small and round, with a pale line all the way round him like a belt. About .05 high. */
export function goro(k, { number = false, face = true } = {}) {
  k.ball([.029, .025, .026], [0, .024, 0], '#a9b1b8', { lo: fine }); k.ring(.0282, .0034, [0, .0235, 0], '#fff8e8', { rot: [PI / 2, 0, 0], out: false, scale: [.0288, .026, .0288] })
  if (face) for (const s of [-1, 1]) k.ball([.0026, .0034, .0016], [s * .0085, .0325, .0232], INK, { out: false, lo: [8, 6] })
  if (number) for (const [x, y, w, h] of [[-.009, .013, .0018, .007], [-.0065, .0125, .006, .0018], [-.0045, .012, .0018, .0095], [.005, .0165, .0065, .0018], [.0075, .0145, .0018, .005], [.005, .0122, .0065, .0018], [.0028, .0102, .0018, .005], [.005, .0082, .0065, .0018]]) k.box([w, h, .0014], [x, y, .0235], INK, { r: .0004, out: false })
}
/** how each of the family is shaped: [half width, half height, half depth, colour, lean] */
export const STONES = [
  { name: 'Auntie Flat', r: [.043, .014, .031], c: '#d8cbb6' }, { name: 'Uncle No', r: [.027, .036, .024], c: '#adabb3', lean: .14 }, { name: 'The Baby', r: [.019, .017, .018], c: '#ecdfca' },
  { name: 'Grandpa Heavy', r: [.041, .033, .034], c: '#bcb5ab' }, { name: 'Long Ben', r: [.017, .041, .017], c: '#cdbda4', lean: -.1 }, { name: 'Two Eyes', r: [.028, .024, .026], c: '#dcc7a4' },
  { name: 'Mrs Wet', r: [.032, .02, .026], c: '#aec3c9' }, { name: 'Small Ben', r: [.013, .024, .013], c: '#cdbda4', lean: .08 }, { name: 'Bread', r: [.034, .022, .023], c: '#e2c197' }, { name: 'Nobody', r: [.022, .021, .021], c: '#ebe5d9' }]
/** faces that Momo drew himself, for whoever she didn't draw on: strokes of [x, y], 0..99 from the top left */
const HIS = [
  [[[30, 38], [31, 44]], [[68, 36], [68, 43]], [[34, 66], [50, 73], [67, 64]]],
  [[[24, 32], [40, 40]], [[76, 32], [60, 40]], [[34, 70], [50, 62], [68, 70]]],
  [[[33, 42], [34, 46]], [[64, 42], [64, 46]], [[42, 64], [50, 70], [58, 64]]]]
/** strokes on the front of a stone whose half sizes are `r`, standing on the ground */
function drawn(k, strokes, [w, h, d]) {
  const on = ([x, y]) => { const u = (x - 50) / 58, v = (50 - y) / 58, z = Math.sqrt(Math.max(.05, 1 - u * u - v * v)); return new THREE.Vector3(u * w, h + v * h, z * d * 1.02) }
  const t = Math.min(w, h, .026) * .085
  for (const s of strokes) for (let i = 1; i < Math.max(2, s.length); i++) {
    const a = on(s[i - 1]), b = on(s[i] || s[i - 1]), mid = a.clone().add(b).multiplyScalar(.5), dir = b.clone().sub(a), l = dir.length()
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), l > 1e-5 ? dir.normalize() : new THREE.Vector3(0, 1, 0)))
    k.stick([t, l + t * 2], mid.toArray(), INK, { rot: [e.x, e.y, e.z], out: false })
  }
}
export function stone(k, i, strokes) {
  const { r, c, lean = 0 } = STONES[i]
  k.within(at(0, 0, 0, 1, 0, 0, lean), () => { k.ball(r, [0, r[1] * .96, 0], c, { lo: fine }); drawn(k, strokes?.length ? strokes : HIS[i % HIS.length], r) })
}
/** Goro's wall: a low one, of flat stones, with everybody on it. `faces`: her drawings, by stone. `away`: he has been turned to the path. */
const LENGTH = .5, TOP = .072
export function family(k, { faces = [], many = 3, goroHome = true, turned = false } = {}) {
  let x = -LENGTH / 2
  for (const [w, h, c] of [[.13, .034, '#a9a196'], [.16, .037, '#b8b0a2'], [.12, .033, '#9c958c'], [.09, .036, '#b0a698']]) { k.box([w - .006, h, .1], [x + w / 2, h / 2, 0], c, { r: .012, rot: [0, Math.sin(x * 40) * .04, 0] }); x += w }
  x = -LENGTH / 2 + .03
  for (const [w, h, c] of [[.15, .036, '#b3aa9c'], [.13, .035, '#a19a90'], [.16, .037, '#bbb3a5']]) { k.box([w - .006, h, .092], [x + w / 2, .034 + h / 2, -.002], c, { r: .012, rot: [0, Math.sin(x * 50) * .05, 0] }); x += w }
  for (const [i, s] of [[0, -.215], [1, .222]]) k.ball([.02, .009, .016], [s, .03 + i * .004, .044], '#8fae58', { out: false, lo })
  const put = (i, x, z, turn = 0) => k.within(at(x, TOP, z, 1, turn), () => stone(k, i, faces[i]))
  if (goroHome) k.within(at(0, TOP, .014, 1.05, turned ? 0 : PI * .82), () => goro(k, { number: false }))
  // Auntie Flat goes to see the sea, and somebody new has her place
  const places = [[-.085, .012], [.082, .006], [-.15, .01], [.15, .01], [-.043, -.026], [.045, -.026], [-.196, .004], [.196, .004], [.118, -.028], [-.12, -.028]]
  let p = 0; for (let i = goroHome ? 1 : 0; i < Math.min(STONES.length, many); i++) { const [px, pz] = places[p++]; put(i, px, pz, -px * 1.4) }
}
/** a striped sock with something round in it, lying on its side */
export function sock(k, full = true) {
  const a = '#e9e0cc', b = '#d9655b'
  for (let i = 0; i < 5; i++) k.pill([.0125, .0085], [0, .034 + i * .0075, -.004], i % 2 ? b : a, { bevel: .3, out: i === 4 })
  k.ball([.0145, .014, .0165], [0, .023, .001], a); k.ball([.0135, .0115, .019], [0, .0125, .012], b); k.ball([.0125, .0105, .009], [0, .012, .026], a, { out: false })
  if (full) k.ball([.017, .015, .017], [0, .014, .012], a, { out: false })
}
/** his box, open: forty-one rocks in rows, and one in a sock */
export function rockBox(k) {
  const w = .3, d = .2, h = .06
  k.box([w, .012, d], [0, .006, 0], '#a9774b', { r: .004 }); for (const s of [-1, 1]) { k.box([w, h, .012], [0, h / 2, s * d / 2], '#b98458', { r: .004 }); k.box([.012, h, d], [s * w / 2, h / 2, 0], '#b98458', { r: .004 }) }
  k.box([w + .012, .012, d], [0, h + .07, -d / 2 - .055], '#b98458', { r: .004, rot: [-1.15, 0, 0] }); k.box([w - .02, .01, d - .02], [0, .016, 0], '#f0e2c6', { r: .003, out: false })
  const C = ['#9a948d', '#b9b2a6', '#c4a988', '#8c979b', '#a99f93', '#c9bfae', '#b48f7c']
  for (let i = 0; i < 41; i++) { const row = Math.floor(i / 9), x = (i % 9 - 4) * .031 + (row % 2) * .004, z = (row - 2.1) * .0345, r = .0102 + Math.abs(Math.sin(i * 5.3)) * .0036
    if (i === 8) { k.ball([.0135, .012, .0135], [x, .0325, z], '#c9bfae', { lo }) ; continue } // number nine: look how normal it is
    if (i === 39) { k.ring(.0085, .0046, [x, .03, z], '#9a948d', { rot: [PI / 2 - .5, 0, 0] }); continue } // forty has a hole
    k.ball([r * 1.12, r * .86, r], [x, .021 + r * .8, z], C[(i * 3 + row) % 7], { lo, rot: [0, i, 0] }) }
  k.within(at(.098, .02, .064, 1.05, -.4), () => goro(k, { number: true, face: false }))
}
/** the rocks out of the box, along a harbour rail: `n` of them, each with a scrap of card for its name */
export function rocksOnRail(k, length) {
  const C = ['#9a948d', '#b9b2a6', '#c4a988', '#8c979b', '#a99f93', '#c9bfae', '#b48f7c'], n = 13
  k.box([length, .016, .062], [0, .008, 0], '#b98458', { r: .004 })
  for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * (length - .06), r = .0125 + Math.abs(Math.sin(i * 5.3)) * .004
    if (i === 6) k.within(at(x, .014, -.006, .62), () => stone(k, 0)) // Auntie Flat has nine's place. That's the best view
    else k.ball([r * 1.1, r * .86, r], [x, .015 + r * .8, -.006], C[(i * 3) % 7], { lo, rot: [0, i, 0] })
    k.box([.019, .0115, .0016], [x, .0225, .0235], '#fffaf0', { r: .0005, rot: [-.35, 0, 0], out: false }); k.box([.012, .0016, .001], [x, .0235, .0245], '#7a5a48', { r: .0004, rot: [-.35, 0, 0], out: false }) }
}

// ---------- flowers ----------
/** one flower of each place, standing on its own stalk; the head is about .03 across */
const heads = {
  meadow(k, y) { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.ball([.0115, .0055, .01], [Math.cos(a) * .0095, y, Math.sin(a) * .0095], '#e8695c', { rot: [0, -a, .35], lo, out: true }) } k.ball(.0058, [0, y + .003, 0], '#5a3a3a', { out: false, lo }) }, // a poppy
  forest(k, y) { for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; k.cone([.0095, .017], [Math.cos(a) * .0105, y - .006 - (i % 2) * .008, Math.sin(a) * .0105], '#9a86d8', { n: 8 }) } k.ball(.006, [0, y + .004, 0], '#7f9f58', { lo }) }, // a woodland bell
  lake(k, y) { for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.ball([.0075, .0145, .005], [Math.cos(a) * .006, y + .008, Math.sin(a) * .006], '#6fa8dc', { rot: [0, -a + PI / 2, 0], lo }); k.ball([.0095, .004, .0065], [Math.cos(a + 1) * .0115, y - .002, Math.sin(a + 1) * .0115], '#8fc0ea', { rot: [0, -a - 1, -.4], lo }) } k.ball([.0035, .006, .0035], [0, y + .004, 0], '#f4c64a', { out: false, lo }) }, // an iris
  rice(k, y) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .0035 + (i % 3) * .0042; k.ball(.0052, [Math.cos(a) * r, y + .006 - r * .5, Math.sin(a) * r], i % 2 ? '#f0a0bc' : '#e887aa', { lo: [8, 6], out: i < 5 }) } }, // milk vetch, which the farmers sow
  bees(k, y) { for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.ball([.0095, .003, .0045], [Math.cos(a) * .0115, y, Math.sin(a) * .0115], '#fffaf0', { rot: [0, -a, .12], lo: [8, 6], out: i % 2 === 0 }) } k.ball([.0062, .0045, .0062], [0, y + .002, 0], '#f4b13e', { out: false, lo }) }, // a daisy the bees like
  yellow(k, y) { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.ball([.0105, .004, .0075], [Math.cos(a) * .009, y, Math.sin(a) * .009], '#ffcf4d', { rot: [0, -a, .25], lo }) } k.ball(.0058, [0, y + .002, 0], '#e08a3c', { out: false, lo }) },
}
/** the flowers she may bring later, by item: its colour is enough at this size */
const NEW = { lavender: '#b9a0dc', sunpetal: '#ffb347', sunflower: '#ffcf4d', bluebell: '#7f9fe0', fluff: '#fffaf0' }
export const FLOWERS = ['meadow', 'forest', 'lake', 'rice', 'bees']
export function flower(k, kind, x = 0, z = 0, h = .085, lean = 0) {
  k.within(at(x, 0, z, 1, x * 40, 0, lean), () => { k.stick([.0024, h], [0, h / 2, 0], '#7f9f58', { out: false }); k.leaf([.004, h * .34, 0], .03, .4, .9, '#8fae58', { out: false }); k.within(at(0, h, 0, 1.35), () => heads[kind](k, 0)) })
}
/** a small patch of one kind, enough to leave some for the bees */
export function patch(k, kind) { for (const [x, z, h, l] of [[0, 0, .1, 0], [.055, .02, .08, -.12], [-.05, .025, .086, .1], [.02, -.05, .092, .04], [-.04, -.04, .076, .14], [.075, -.035, .07, -.16], [-.085, -.01, .068, .2]]) flower(k, kind, x, z, h, l) }
/** Hana's crown, `r` across half: it isn't one. The yellow one is at the back. `more`: flowers she has brought since */
export function crown(k, r = .061, more = []) {
  k.ring(r, .0036, [0, 0, 0], '#6f8f4a', { rot: [PI / 2, 0, 0] }); k.ring(r * .985, .0026, [0, .004, 0], '#8fae58', { rot: [PI / 2 + .06, .05, 0], out: false })
  const kinds = [...FLOWERS, ...FLOWERS, ...FLOWERS].slice(0, 13)
  more.slice(-5).forEach((id, i) => { kinds[(i * 5 + 2) % 13] = id })
  kinds.forEach((kind, i) => { const a = PI / 2 + (i + 1) / 14 * PI * 2 + PI, x = Math.cos(a) * r, z = Math.sin(a) * r
    k.within(new THREE.Matrix4().compose(new THREE.Vector3(x, .003 + (i % 2) * .003, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, r * .75, z).normalize()), new THREE.Vector3(.98, .98, .98)), () => heads[kind] ? heads[kind](k, .004) : plain(k, NEW[kind] || '#f0a0bc')) })
  k.within(new THREE.Matrix4().compose(new THREE.Vector3(0, .004, -r), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, .6, -1).normalize()), new THREE.Vector3(1.1, 1.1, 1.1)), () => heads.yellow(k, .004))
}
const plain = (k, c) => { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.ball([.0085, .0045, .0062], [Math.cos(a) * .0085, .004, Math.sin(a) * .0085], c, { rot: [0, -a, .25], lo: [8, 6] }) } k.ball(.0048, [0, .006, 0], '#fff3d6', { out: false, lo: [8, 6] }) }

// ---------- beetles and jars ----------
/** a beetle on its feet, seen from above: head to +z, about .035 long */
export function bug(k, c = '#4f7f6a', line = '#35584b', stripe = null) {
  k.ball([.0125, .0085, .0155], [0, .0105, -.002], c); k.box([.0012, .0018, .027], [0, .0188, -.002], line, { r: .0004, out: false }); k.ball([.0085, .0065, .0065], [0, .009, .0145], INK, { lo })
  if (stripe) for (const z of [-.0095, -.0025, .0045]) k.ball([.0112, .0062, .0017], [0, .0135, z], stripe, { out: false, lo })
  for (const s of [-1, 1]) { k.stick([.0009, .012], [s * .0045, .0125, .0225], INK, { rot: [PI / 2 - .5, 0, -s * .4], order: 'YXZ', out: false }); for (const z of [-.009, 0, .009]) k.stick([.0011, .0125], [s * .0135, .005, z], INK, { rot: [0, 0, s * 1.05], out: false }) }
}
/** the club's badge: the same beetle as a pin, so small that its ink is a rim and not a line */
export function badge(k, c = '#4f9c7a') {
  k.ball([.0142, .005, .0168], [0, .004, -.002], INK, { out: false }); k.ball([.0126, .0095, .0152], [0, .0045, -.002], c, { out: false }); k.box([.0013, .0018, .027], [0, .0138, -.002], '#35584b', { r: .0004, out: false })
  k.ball([.0092, .0068, .0072], [0, .004, .0148], INK, { out: false, lo }); for (const s of [-1, 1]) { k.ball([.0019, .0019, .0019], [s * .0042, .0085, .0185], '#fff8e8', { out: false, lo }); for (const z of [-.0095, 0, .0095]) k.stick([.0014, .009], [s * .0155, .003, z], INK, { rot: [0, 0, s * 1.4], out: false }) }
}
export const stripy = k => bug(k, '#e2a94a', '#7a5230', '#6a4a35')
/** a jar for somebody who is only visiting. Without a lid, and mostly without anybody. */
export function jar(k, { lid = true, bed = true } = {}) {
  k.pill([.025, .007], [0, .0045, 0], '#b9d6cf', { bevel: .4 }); k.add(glass(), [0, .031, 0], '#e2f2ec', { out: false }) // only the far side of the glass, so she sees in
  if (bed) { k.ball([.0205, .0085, .0205], [0, .0095, 0], '#a9c06a', { out: false, lo }); for (const [x, z, a] of [[.006, -.008, .5], [-.008, -.006, 2.4]]) k.leaf([x, .012, z], .032, .9, a, '#7f9f58', { out: false }) }
  for (const a of [.55, 2.6]) k.box([.0036, .042, .002], [Math.cos(a) * .0245, .031, Math.sin(a) * .0245], '#fffdf6', { r: .001, rot: [0, PI / 2 - a, 0], out: false }) // and the light on the near side
  k.ring(.0238, .003, [0, .0555, 0], '#c4ddd5', { rot: [PI / 2, 0, 0] }); if (lid) jarLid(k, .0615)
}
let _glass
function glass() {
  if (_glass) return _glass
  _glass = new THREE.CylinderGeometry(.0242, .0242, .05, 9, 1, true, PI / 2, PI).toNonIndexed() // and turned inside out
  for (const [name, sign] of [['position', 1], ['normal', -1], ['uv', 1]]) { const { array, itemSize: w } = _glass.attributes[name]
    for (let i = 0; i < array.length; i += w * 3) for (let j = 0; j < w; j++) { const a = array[i + j]; array[i + j] = array[i + w + j]; array[i + w + j] = a }
    if (sign < 0) for (let i = 0; i < array.length; i++) array[i] = -array[i] }
  return _glass
}
export function jarLid(k, y = 0, c = '#d9655b') { k.pill([.0245, .0095], [0, y, 0], c, { bevel: .3 }); for (const [x, z] of [[-.007, .004], [.006, -.005], [.002, .009]]) k.ball([.0022, .0012, .0022], [x, y + .005, z], INK, { out: false, lo: [8, 6] }) }
export const JARS = 9, STEP = .068
/** the shelf by Sota's wall: two boards, five jars and four. x of jar i, and its board's height */
export const jarAt = i => i < 5 ? [(i - 2) * STEP, .012, .018] : [(i - 6.5) * STEP, .118, -.012]
export function jarShelf(k) {
  k.box([.39, .014, .085], [0, .007, .018], '#b98458', { r: .004 }); k.box([.33, .014, .075], [0, .111, -.012], '#b98458', { r: .004 })
  for (const s of [-1, 1]) { k.box([.014, .125, .07], [s * .158, .06, -.014], '#a9774b', { r: .004 }) }
  k.box([.33, .012, .01], [0, .05, -.046], '#a9774b', { r: .003, out: false })
}

// ---------- a button, a parcel, a letter ----------
/** a blue button with a star on it, `r` across half, facing +z */
export function starButton(k, r = .011, out = true) {
  k.pill([r, r * .42], [0, 0, 0], '#5b87c4', { rot: [PI / 2, 0, 0], bevel: .35, out }); k.ring(r * .86, r * .1, [0, 0, r * .2], '#8fb3e2', { out: false })
  k.add(star(), [0, 0, r * .16], '#ffe9a8', { scale: [r * .62, r * .62, r * .5], out: false })
}
let _star; const star = () => { if (!_star) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, q = i % 2 ? .48 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) } s.closePath(); _star = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 2 }) } return _star }
/** a parcel in brown paper, tied with blue */
export function parcel(k) { k.box([.085, .04, .065], [0, .02, 0], '#d9b98c', { r: .008 }); k.box([.088, .042, .008], [0, .0205, 0], '#6f97c9', { r: .002, out: false }); k.box([.008, .042, .068], [0, .0205, 0], '#6f97c9', { r: .002, out: false }); for (const s of [-1, 1]) k.ball([.014, .005, .008], [s * .012, .045, 0], '#6f97c9', { rot: [0, 0, s * .35], lo }) }
/** a letter sealed with beeswax, standing */
export function sealed(k, c = '#fffaf0') { k.box([.05, .035, .004], [0, .0175, 0], c, { r: .0015 }); for (const s of [-1, 1]) k.box([.03, .0016, .001], [s * .0125, .0245, .0026], '#d9c9ae', { r: .0004, rot: [0, 0, s * .62], out: false }); k.ball([.0062, .0062, .0026], [0, .0165, .0028], '#e9a53f', { out: false, lo }) }
/** the queen's little door has a note over it when it is somebody's turn to be the queen */
export function doorNote(k) { k.box([.04, .03, .002], [0, 0, 0], '#fffaf0', { r: .001 }); for (const y of [.006, 0, -.006]) k.box([.026, .0018, .001], [0, y, .0016], '#7a5a48', { r: .0004, out: false }); k.ball(.0045, [0, .0125, .002], '#e9a53f', { out: false, lo }) }
/** the sign at the farm gate: three rules, and a small picture for each. The third is hers. */
export function rulesSign(k, rule = 'snacks') {
  for (const s of [-1, 1]) k.stick([.0095, .27], [s * .088, .135, -.004], '#a9774b'); k.box([.225, .165, .014], [0, .205, .004], '#c99a5f', { r: .006 }); k.box([.2, .14, .004], [0, .205, .011], '#f7e8c8', { r: .003, out: false })
  const b = (w, h, x, y, c = '#7a5a48', rot = 0) => k.box([w, h, .002], [x, y, .0138], c, { r: .0006, rot: [0, 0, rot], out: false })
  for (const y of [.25, .205, .16]) { b(.085, .004, .032, y + .005); b(.06, .004, .02, y - .007) }
  for (const s of [-1, 1]) k.ball([.0055, .009, .002], [-.066 + s * .0085, .25 + s * .003, .014], '#7fa8d6', { out: false, lo }) // walk soft
  k.ball([.0125, .0095, .003], [-.066, .205, .014], '#f4b13e', { out: false, lo }); for (const x of [-.004, .004]) b(.003, .017, -.066 + x, .205); k.ball([.007, .005, .002], [-.066, .217, .014], '#fffaf0', { out: false, lo }) // don't sit on a bee
  if (rule === 'snacks') { k.ball([.0125, .0125, .003], [-.066, .16, .014], '#dba765', { out: false, lo }); for (const [x, y] of [[-.004, .003], [.005, .001], [-.001, -.006]]) k.ball(.0022, [-.066 + x, .16 + y, .0168], '#8a5c38', { out: false, lo: [8, 6] }) }
  else if (rule === 'flower') { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.ball([.006, .006, .002], [-.066 + Math.cos(a) * .0075, .16 + Math.sin(a) * .0075, .014], '#e887aa', { out: false, lo }) } k.ball([.0045, .0045, .003], [-.066, .16, .0145], '#ffcf4d', { out: false, lo }) }
  else for (const [x, h] of [[-.0095, .011], [0, .011], [.0095, .011]]) k.ball([.0052, h, .002], [-.066 + x, .16, .014], ['#e8695c', '#6fa8dc', '#8fb76a'][Math.round(x * 100) + 1], { out: false, lo }) // three the same size
}

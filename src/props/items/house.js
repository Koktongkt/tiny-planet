// Second batch: the rest of her house (kitchen, desk corner, bath, door + windows, rugs, porch), same chibi language as
// items/home.js. Room units (she is ~0.39 tall), front = +z, y = 0 at the item's base.
// Wall-mounted items (tags: 'wall') have their back on z = 0 and stick out toward +z; the caller sets their height.
import * as THREE from 'three'
import { defineProp as define, bakeShape } from '../kit.js'
import { pictureMat, flat, petals, heart } from './softMats.js'
import { bloom, pot, POT_PAL } from './plants.js'
const defineProp = (id, meta, build) => define(id, { ...meta, fit: true }, build) // small round parts get light shapes (kit.js)

const PI = Math.PI
const panel = (k, size, pos, name, line = 'trim', r = 0.02) => { k.box([size[0] + 0.012, size[1] + 0.012, size[2]], [pos[0], pos[1], pos[2] - 0.003], line, { r: r + 0.004, out: false, hi: 0 }); k.box(size, pos, name, { r, out: false }) }
// a little paper flag, point down
const FLAG = () => bakeShape('flag', () => { const f = new THREE.Shape(); f.moveTo(-0.024, 0); f.lineTo(0.024, 0); f.lineTo(0, -0.042); f.lineTo(-0.024, 0); return new THREE.ExtrudeGeometry(f, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }) })
const BOOKS = ['#d9655b', '#5f8fc4', '#e8a24a', '#8cc084', '#c97b9a', '#f6ead2', '#7a5236', '#4f9a5e']

// ---------- kitchen ----------
defineProp('counter', { name: 'Kitchen counter', size: [0.88, 0.34, 0.27], tags: ['kitchen'], pal: { body: 'wood', top: '#f2d8b0', panel: 'woodLight', basin: 'white', water: '#b9d8e2', tap: '#cfc6b8', hob: 'ironDark' }, opts: { sink: true, hob: true } }, (k, o) => {
  k.box([0.86, 0.2, 0.25], [0, 0.1, 0], 'body', { r: 0.04 })
  k.box([0.9, 0.03, 0.27], [0, 0.212, 0.005], 'top', { r: 0.014 })
  // puffy drawers with daisy knobs, and a tea towel over the cupboard door
  for (const x of [-0.32, -0.11, 0.11, 0.32]) for (const [y, h] of x === -0.11 ? [[0.1, 0.158]] : [[0.146, 0.068], [0.06, 0.074]]) {
    k.box([0.19, h + 0.014, 0.014], [x, y, 0.124], 'trim', { r: 0.026, out: false, hi: 0 }); k.box([0.176, h, 0.034], [x, y, 0.126], 'panel', { r: 0.0165, out: false })
    if (x !== -0.11) k.within(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(x, y, 0.146), () => k.daisy([0, 0, 0], 0.024, 'white', 'quilt', [8, 6])) }
  k.stick([0.007, 0.15], [-0.11, 0.176, 0.158], 'brass', { rot: [0, 0, PI / 2] }); k.box([0.085, 0.085, 0.015], [-0.125, 0.139, 0.163], 'cream', { r: 0.007 })
  for (const y of [0.115, 0.13]) k.box([0.086, 0.006, 0.016], [-0.125, y, 0.164], 'sky', { r: 0.002, out: false })
  k.box([0.84, 0.02, 0.21], [0, 0.01, -0.01], 'woodDark', { r: 0.008, out: false })
  if (o.sink) { k.box([0.22, 0.016, 0.17], [-0.12, 0.227, 0], 'basin', { r: 0.03 }); k.box([0.17, 0.008, 0.12], [-0.12, 0.233, 0.005], 'water', { r: 0.025, out: false, hi: 0.3 })
    k.stick([0.011, 0.11], [-0.12, 0.28, -0.085], 'tap'); k.stick([0.009, 0.07], [-0.12, 0.33, -0.06], 'tap', { rot: [PI / 2 - 0.3, 0, 0] }); for (const s of [-1, 1]) k.pill([0.012, 0.022], [-0.12 + s * 0.04, 0.24, -0.085], 'tap', { bevel: 0.4, out: false }) }
  if (o.hob) { k.box([0.2, 0.012, 0.16], [0.19, 0.232, 0], 'hob', { r: 0.02 }); for (const z of [-0.035, 0.035]) k.ring(0.028, 0.005, [0.19 + (z > 0 ? 0.045 : -0.045), 0.24, z], '#6a626e', { rot: [PI / 2, 0, 0], out: false }) }
  for (const [x, c, h] of [[-0.33, '#cfe6c8', 0.07], [-0.295, '#f6c8b0', 0.055]]) { k.pill([0.018, h], [x, 0.227 + h / 2, -0.07], c, { bevel: 0.3, belly: 0.15 }); k.pill([0.009, 0.016], [x, 0.235 + h, -0.07], 'woodDark', { bevel: 0.4, out: false }) }
  k.puff([0.05, 0.022, 0.035], [0.02, 0.238, 0.03], 'quilt', { bulge: 0.4, out: false })
})

// her cooking pot on the hob, the teapot and a teacup (base on y = 0)
defineProp('cookPot', { name: 'Cooking pot', size: [0.15, 0.11, 0.12], tags: ['kitchen'], pal: { pot: '#f08a3a', ear: '#d9722a', lid: '#e0782c' }, opts: { shadow: false } }, k => {
  k.pill([0.058, 0.076], [0, 0.038, 0], 'pot', { bevel: 0.2, seg: 22 }); for (const s of [-1, 1]) k.box([0.02, 0.013, 0.03], [s * 0.066, 0.06, 0], 'ear', { r: 0.005, out: false })
  k.dome([0.06, 0.022, 0.06], [0, 0.077, 0], 'lid'); k.ball(0.01, [0, 0.103, 0], '#8a5634', { out: false }) })
defineProp('teapot', { name: 'Teapot', size: [0.14, 0.09, 0.09], tags: ['kitchen'], pal: { pot: '#8cc084', knob: '#8a5634' }, opts: { shadow: false } }, k => {
  k.ball([0.045, 0.038, 0.045], [0, 0.04, 0], 'pot', { lo: [18, 12] }); k.cone([0.012, 0.045], [0.05, 0.05, 0], 'pot', { n: 10, rot: [0, 0, -1], out: false }); k.ball(0.012, [0, 0.08, 0], 'knob', { out: false }); k.ring(0.022, 0.0055, [-0.045, 0.045, 0], 'knob', { out: false }) })
defineProp('teacup', { name: 'Teacup', size: [0.034, 0.035, 0.034], tags: ['kitchen'], pal: { cup: '#fffaf0', tea: '#c98a4a' }, opts: { shadow: false } }, k => {
  k.pill([0.017, 0.034], [0, 0.018, 0], 'cup', { bevel: 0.12, seg: 14 }); k.pill([0.0142, 0.002], [0, 0.0346, 0], 'tea', { seg: 14, out: false, hi: 0 }) })

defineProp('jarShelf', { name: 'Jar shelf', size: [0.5, 0.16, 0.12], tags: ['kitchen', 'wall'], pal: { board: 'wood', bracket: 'woodDark', glass: '#f8f2e4', lid: 'wood' } }, (k) => {
  k.box([0.5, 0.024, 0.11], [0, 0, 0.055], 'board', { r: 0.01 })
  for (const x of [-0.19, 0.19]) k.box([0.022, 0.07, 0.07], [x, -0.04, 0.035], 'bracket', { r: 0.008 })
  ;[['#f4c66a', 0.085], ['#e8a24a', 0.07], ['#c98a55', 0.09], ['#f6c8b0', 0.075]].forEach(([c, h], i) => { const x = -0.17 + i * 0.11
    k.pill([0.034, h], [x, 0.012 + h / 2, 0.055], 'glass', { bevel: 0.3, belly: 0.1 }); k.pill([0.028, h * 0.6], [x, 0.012 + h * 0.3, 0.055], c, { bevel: 0.3, out: false }); k.pill([0.036, 0.016], [x, 0.014 + h, 0.055], 'lid', { bevel: 0.4 }) })
  for (const [x, c] of [[-0.12, '#8fc3e8'], [0.0, 'white'], [0.12, '#f6c8b0']]) { k.stick([0.003, 0.03], [x, -0.025, 0.09], 'bracket', { out: false }); k.pill([0.018, 0.03], [x, -0.055, 0.09], c, { bevel: 0.25 }); k.ring(0.01, 0.003, [x + 0.022, -0.055, 0.09], c, { out: false }) }
})

defineProp('bookShelf', { name: 'Book shelf', size: [0.44, 0.17, 0.13], tags: ['wall'], pal: { board: 'wood', bracket: 'woodDark' } }, (k) => {
  k.box([0.44, 0.024, 0.13], [0, 0, 0.065], 'board', { r: 0.01 })
  for (const x of [-0.16, 0.16]) k.box([0.022, 0.08, 0.08], [x, -0.045, 0.04], 'bracket', { r: 0.008 })
  let x = -0.2, s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  while (x < 0.03) { const w = 0.026 + r() * 0.016, h = 0.085 + r() * 0.05; k.box([w, h, 0.09], [x + w / 2, 0.012 + h / 2, 0.06], BOOKS[Math.floor(r() * 8)], { r: 0.006 }); x += w + 0.003 }
  k.box([0.03, 0.11, 0.09], [0.058, 0.06, 0.06], BOOKS[0], { r: 0.006, rot: [0, 0, -0.35] })
  for (let i = 0; i < 3; i++) k.box([0.1 - i * 0.01, 0.022, 0.08], [0.15, 0.024 + i * 0.023, 0.06], BOOKS[(i * 3 + 2) % 8], { r: 0.006, rot: [0, i * 0.25, 0] })
})

// one chubby log lying along z from the origin: knobbly bark with darker grooves, a cream end with rings at each side
function log(k, r, len, turn = 0, o = {}) {
  const c = o.light ? 'bark2' : 'bark'
  k.pill([r, len], [0, 0, 0], c, { rot: [PI / 2, 0, 0], bevel: 0.07, seg: 18, belly: 0.05 })
  for (let i = 0; i < 6; i++) { const a = turn + i / 6 * PI * 2, l = len * (0.34 + (i % 3) * 0.12); k.ball([r * 0.09, r * 0.09, l / 2], [Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, (i % 2 ? 1 : -1) * len * 0.14], 'groove', { out: false, lo: [6, 5], hi: 0 }) }
  for (const s of [-1, 1]) for (const [q, d, n] of [[0.84, 0, 'ring'], [0.6, 0.0012, 'ringDark'], [0.46, 0.0024, 'ring'], [0.2, 0.0036, 'ringDark']]) k.pill([r * q, 0.004], [r * 0.05 * (0.84 - q), 0, s * (len / 2 + d)], n, { rot: [PI / 2, 0, 0], seg: 16, out: false, hi: 0, shade: 0.05 })
  if (o.stub) k.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.5, 0, o.stub)).setPosition(-Math.sin(o.stub) * r * 1.1, Math.cos(o.stub) * r * 1.1, len * 0.16), () => { k.pill([r * 0.34, r * 0.8], [0, 0, 0], c, { bevel: 0.12, seg: 12 }); k.pill([r * 0.26, 0.004], [0, r * 0.4, 0], 'ring', { seg: 12, out: false, hi: 0 }) })
}
const LOG_PAL = { bark: '#a0653c', bark2: '#b97a49', groove: '#80492b', ring: '#f6d6a2', ringDark: '#dba566' }
defineProp('log', { name: 'Log', size: [0.044, 0.044, 0.13], tags: ['kitchen'], pal: LOG_PAL, opts: { shadow: false } }, k => log(k, 0.024, 0.13, 0.4))
defineProp('firewood', { name: 'Firewood', size: [0.26, 0.2, 0.2], tags: ['kitchen', 'outdoor'], pal: { ...LOG_PAL, rack: 'woodDark', knob: 'woodLight', cap: '#e8695c' } }, (k, o) => {
  // a little rack holds the stack: two rails with a round-topped post at each corner
  for (const z of [-0.062, 0.062]) { k.stick([0.011, 0.27], [0, 0.011, z], 'rack', { rot: [0, 0, PI / 2] }); for (const s of [-1, 1]) { k.stick([0.011, 0.12], [s * 0.124, 0.06, z], 'rack'); k.ball(0.0165, [s * 0.124, 0.122, z], 'knob', { lo: [12, 8] }) } }
  ;[[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]].forEach(([i, r], n) => {
    if (o.looseTop && n === 5) return
    const len = 0.186 + (n * 7 % 4) * 0.008
    k.within(new THREE.Matrix4().makeRotationY(((n * 5) % 3 - 1) * 0.035).setPosition(-0.076 + i * 0.076, 0.04 + r * 0.064, ((n * 3) % 4 - 1.5) * 0.004), () => log(k, 0.037 - (n % 3) * 0.0015, len, n * 1.1, { light: n % 2 === 1, stub: n === 4 ? -0.8 : 0 })) })
  // two tiny toadstools on the upper log
  for (const [x, y, z, s] of [[-0.062, 0.136, 0.062, 1.15], [-0.078, 0.127, 0.036, 0.8]]) { k.pill([0.005 * s, 0.018 * s], [x, y + 0.009 * s, z], 'cream', { bevel: 0.4, seg: 10, out: false }); k.dome([0.014 * s, 0.011 * s, 0.014 * s], [x, y + 0.016 * s, z], 'cap'); for (const [dx, dz] of [[0.005, 0.005], [-0.006, 0.002], [0.001, -0.007]]) k.ball(0.0022 * s, [x + dx * s, y + 0.0255 * s, z + dz * s], 'white', { out: false, lo: [6, 5] }) }
})

// ---------- desk corner ----------
defineProp('desk', { name: 'Desk', size: [0.56, 0.44, 0.32], tags: ['study'], pal: { top: 'woodLight', body: 'wood', panel: 'woodLight', knob: 'woodDark', mat: '#f6b7bf', matIn: '#fbd5d6', lamp: 'brass', shade: '#8fc062' } }, (k) => {
  const at = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), S = 0.2485 // S: the desk top's surface
  k.box([0.57, 0.034, 0.33], [0, 0.2315, 0], 'top', { r: 0.0165 })
  k.box([0.19, 0.205, 0.28], [-0.175, 0.115, 0], 'body', { r: 0.045, belly: 0.05 }); for (const s of [-1, 1]) k.ball([0.024, 0.016, 0.024], [-0.175 + s * 0.066, 0.012, 0.09], 'knob', { lo: [12, 8] })
  for (const [y, c] of [[0.066, 'panel'], [0.157, 'panel']]) { k.box([0.16, 0.088, 0.014], [-0.175, y, 0.139], 'trim', { r: 0.03, out: false, hi: 0 }); k.box([0.146, 0.074, 0.036], [-0.175, y, 0.14], c, { r: 0.017, out: false })
    k.within(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(-0.175, y, 0.161), () => flat(k, heart(0.016), 0, 0.009, '#e8737c')) }
  for (const s of [-1, 1]) { k.stick([0.022, 0.2], [0.235, 0.12, s * 0.115], 'body', { taper: 0.22 }); k.ball([0.021, 0.019, 0.021], [0.235, 0.02, s * 0.115], 'knob', { lo: [12, 8] }) }
  k.stick([0.012, 0.25], [0.235, 0.075, 0], 'body', { rot: [PI / 2, 0, 0] })
  // scalloped felt mat with her sketchbook open on it, a crayon heart half drawn
  k.within(at(0.012, S, 0.045, 0.1), () => { flat(k, petals(0.118, 0.092, 14, 0.09, 0.8), 0, 0.004, 'mat'); flat(k, petals(0.1, 0.075, 14, 0.05, 0.8), 0.003, 0.002, 'matIn')
    for (const s of [-1, 1]) k.box([0.066, 0.008, 0.088], [s * 0.034, 0.0105, 0], 'paper', { r: 0.004, rot: [0, 0, s * 0.1], out: true }); k.box([0.142, 0.004, 0.096], [0, 0.006, 0], '#7fb0d8', { r: 0.002, out: false })
    k.within(new THREE.Matrix4().makeRotationZ(0.1).setPosition(0.034, 0.0142, 0.002), () => flat(k, heart(0.017), 0, 0.0014, '#e8737c')); for (const z of [-0.026, -0.01, 0.006]) k.box([0.04, 0.0014, 0.004], [-0.034, 0.0156, z], '#d8c6ae', { r: 0.0006, seg: 1, rot: [0, 0, -0.1], out: false })
    k.stick([0.004, 0.07], [0.058, 0.019, 0.04], '#f2a24a', { rot: [PI / 2, 0, -0.9], order: 'YXZ' }) })
  // a cat pen pot, books with a cocoa mug, and a jar of flowers
  k.within(at(0.226, S, 0.03, -0.25), () => { k.pill([0.027, 0.05], [0, 0.025, 0], 'cream', { bevel: 0.36, belly: 0.12 }); for (const s of [-1, 1]) { k.cone([0.0105, 0.018], [s * 0.0165, 0.056, 0.012], '#a5785a', { rot: [0, 0, -s * 0.3], n: 8 }); k.ball([0.0028, 0.0036, 0.002], [s * 0.0105, 0.031, 0.0275], 'ink', { out: false, lo: [6, 5] }); k.ball([0.005, 0.003, 0.002], [s * 0.017, 0.023, 0.0255], 'rose', { out: false, lo: [6, 5] }) } k.ball([0.0032, 0.0022, 0.002], [0, 0.0255, 0.0305], '#8a5a48', { out: false, lo: [6, 5] })
    for (const [x, z, c, h, t] of [[-0.009, -0.006, '#e8737c', 0.075, 0.16], [0.002, -0.011, '#7fb0d8', 0.085, 0], [0.011, -0.004, '#8cc084', 0.07, -0.2]]) { k.stick([0.0045, h], [x, 0.03 + h / 2, z], c, { rot: [-0.08, 0, t], out: false }); k.cone([0.0045, 0.01], [x - Math.sin(t) * h / 2, 0.03 + h / 2 + Math.cos(t) * h / 2, z - 0.003], 'cream', { rot: [-0.08, 0, t], n: 8, out: false }) } })
  ;[['#8cc084', 0.13, 0.05], ['#f4b26a', 0.116, -0.12]].forEach(([c, w, r], i) => k.within(at(-0.19, S + 0.0125 + i * 0.025, -0.07, r), () => { k.box([w, 0.024, 0.088], [0, 0, 0], c, { r: 0.006 }); k.box([w - 0.008, 0.015, 0.006], [0, 0, 0.0425], 'paper', { r: 0.002, seg: 1, out: false }) }))
  k.within(at(-0.19, S + 0.05, -0.07, 0.5), () => { k.pill([0.027, 0.036], [0, 0.018, 0], '#9fd0ee', { bevel: 0.35, belly: 0.1 }); k.pill([0.022, 0.004], [0, 0.034, 0], '#9a6240', { out: false }); k.ring(0.012, 0.004, [0.031, 0.018, 0], '#9fd0ee', { out: false }); for (const [x, z] of [[-0.007, 0.004], [0.007, -0.003]]) k.ball([0.006, 0.004, 0.006], [x, 0.037, z], 'white', { out: false, lo: [6, 5] }) })
  k.within(at(-0.062, S, -0.1), () => { k.pill([0.023, 0.042], [0, 0.021, 0], '#d8eef0', { bevel: 0.4, belly: 0.14 }); k.ring(0.0185, 0.004, [0, 0.042, 0], 'white', { rot: [PI / 2, 0, 0], out: false })
    for (const [a, r, y, c] of [[0.3, 0.006, 0.098, 'white'], [2.2, 0.021, 0.08, '#f9bccb'], [4.2, 0.021, 0.086, '#ffdf8a']]) { k.stick([0.0026, y - 0.034], [Math.sin(a) * r * 0.55, (y + 0.034) / 2, Math.cos(a) * r * 0.55], 'leafDark', { out: false }); bloom(k, [Math.sin(a) * r, y, Math.cos(a) * r], 0.021, c, c === '#ffdf8a' ? 'orange' : 'quilt', a, 0.5) } })
  k.pill([0.021, 0.008], [0.145, 0.252, 0.14], '#8a5634', { bevel: 0.3, out: false }) // the lamp switch's base; its button moves (home/Activities.jsx)
  // brass gooseneck desk lamp, as in the concept: round foot, an S-curved neck, a dome shade over a big glowing bulb
  const lx = 0.17, lz = -0.08, ly = 0.248
  k.pill([0.042, 0.016], [lx, ly + 0.008, lz], 'lamp', { bevel: 0.45 }); k.ball([0.016, 0.01, 0.016], [lx, ly + 0.02, lz], 'lamp', { out: false })
  const neck = [[lx, ly + 0.02], [lx + 0.004, ly + 0.07], [lx + 0.006, ly + 0.11], [lx - 0.006, ly + 0.15], [lx - 0.03, ly + 0.175], [lx - 0.06, ly + 0.178], [lx - 0.085, ly + 0.165]]
  for (let i = 0; i < neck.length - 1; i++) { const [x0, y0] = neck[i], [x1, y1] = neck[i + 1], L = Math.hypot(x1 - x0, y1 - y0); k.stick([0.0125, L + 0.016], [(x0 + x1) / 2, (y0 + y1) / 2, lz], 'lamp', { rot: [0, 0, Math.atan2(x0 - x1, y1 - y0)] }) }
  const sx = lx - 0.1, sy = ly + 0.15
  k.dome([0.066, 0.056, 0.066], [sx, sy, lz], 'shade', { rot: [0, 0, 0.35] }); k.ball([0.011, 0.012, 0.011], [sx + 0.014, sy + 0.04, lz], '#a8793a', { out: false })
  k.ball([0.034, 0.03, 0.034], [sx - 0.004, sy - 0.004, lz], '#fff1c4', { glow: true }); k.halo([sx - 0.006, sy - 0.03, lz], 0.13)
})

defineProp('pegboard', { name: 'Pegboard', size: [0.42, 0.28, 0.05], tags: ['study', 'wall'], pal: { board: '#fbe3c8', frame: 'wood', hole: '#e3bd95', tool: '#8d8490' } }, (k) => {
  const wall = (x, y, z, rz = 0) => new THREE.Matrix4().makeRotationZ(rz).multiply(new THREE.Matrix4().makeRotationX(PI / 2)).setPosition(x, y, z) // a flat() piece hung on the board
  k.box([0.45, 0.3, 0.026], [0, 0.13, 0.011], 'frame', { r: 0.013 }); k.box([0.412, 0.262, 0.012], [0, 0.13, 0.021], 'board', { r: 0.006, seg: 2, out: false, hi: 0 })
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) k.ball([0.0032, 0.0032, 0.0015], [-0.18 + i * 0.045, 0.03 + j * 0.052, 0.0272], 'hole', { out: false, hi: 0, lo: [6, 4] })
  // paper bunting along the top
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6 * 2 - 1, y = 0.262 - 0.022 * (1 - t * t); k.within(new THREE.Matrix4().makeRotationZ(t * 0.13).setPosition(t * 0.2, y, 0.034), () => k.add(FLAG(), [0, 0, 0], ['#f3a3a8', '#ffd98a', '#a9d8b4'][i % 3], { hi: 0 })) }
  for (let i = 0; i < 6; i++) { const f = u => 0.263 - 0.022 * (1 - u * u), a = i / 3 - 1, b = a + 1 / 3; k.stick([0.0025, 0.07], [(a + b) * 0.1, (f(a) + f(b)) / 2, 0.036], 'cream', { rot: [0, 0, PI / 2 + Math.atan2(f(b) - f(a), 0.0667)], out: false }) }
  // tools with candy handles: scissors, brush, little hammer
  for (const s of [-1, 1]) { k.ring(0.0165, 0.005, [0.03 + s * 0.017, 0.165, 0.034], '#e8737c'); k.box([0.011, 0.075, 0.006], [0.03 - s * 0.006, 0.112, 0.033], 'tool', { r: 0.003, rot: [0, 0, s * 0.16] }) }
  k.stick([0.0095, 0.075], [0.098, 0.165, 0.034], '#7fb0d8'); k.pill([0.0095, 0.014], [0.098, 0.123, 0.034], 'brass', { bevel: 0.2, seg: 12, out: false }); k.puff([0.026, 0.036, 0.013], [0.098, 0.1, 0.034], '#f4b26a', { bulge: 0.3 })
  k.stick([0.009, 0.1], [0.158, 0.13, 0.034], '#8cc084'); k.pill([0.0155, 0.05], [0.158, 0.178, 0.036], 'tool', { rot: [0, 0, PI / 2], bevel: 0.3, seg: 14 })
  // a snapshot of Mochi, a heart, and a shelf of yarn
  k.within(new THREE.Matrix4().makeRotationZ(-0.09).setPosition(-0.142, 0.17, 0.03), () => { k.box([0.078, 0.086, 0.005], [0, 0, 0], 'white', { r: 0.002, seg: 1 }); k.box([0.062, 0.056, 0.003], [0, 0.008, 0.003], '#bfe0ec', { r: 0.001, seg: 1, out: false, hi: 0 })
    k.ball([0.02, 0.0165, 0.003], [0, 0.002, 0.005], '#fff1dc', { out: false, hi: 0, lo: [14, 8] }); for (const s of [-1, 1]) { k.cone([0.0075, 0.013], [s * 0.0125, 0.018, 0.0045], '#7a5a4c', { rot: [0, 0, -s * 0.35], n: 6, out: false }); k.ball([0.0025, 0.003, 0.0015], [s * 0.0085, 0.003, 0.0082], 'ink', { out: false, lo: [6, 4] }) } k.ball([0.0085, 0.0065, 0.0015], [0, -0.004, 0.0075], '#b99178', { out: false, hi: 0, lo: [8, 5] }); k.ball([0.006, 0.006, 0.004], [0, 0.041, 0.004], '#e8737c', { lo: [8, 6], out: false }) })
  k.within(wall(-0.066, 0.18, 0.027, 0.12), () => flat(k, heart(0.022), 0, 0.009, '#f3a3a8', { out: true }))
  k.box([0.19, 0.012, 0.044], [-0.1, 0.052, 0.045], 'frame', { r: 0.005 })
  for (const [x, r, c, d] of [[-0.165, 0.021, '#f3a3a8', '#e58a94'], [-0.12, 0.024, '#a9d8b4', '#86c096'], [-0.075, 0.02, '#ffd98a', '#efb95c']]) { k.ball(r, [x, 0.057 + r, 0.046], c, { lo: [14, 10] }); for (const t of [-0.5, 0.35]) k.ring(r * 0.99, r * 0.09, [x, 0.057 + r, 0.046], d, { rot: [0.4, 0.5, t + x * 9], out: false }) }
  k.pill([0.013, 0.03], [-0.032, 0.073, 0.046], '#fbf1dc', { bevel: 0.15, seg: 12 }); k.pill([0.0145, 0.02], [-0.032, 0.073, 0.046], '#9fc4e6', { bevel: 0.1, seg: 12, out: false })
})

// ---------- bath ----------
defineProp('tub', { name: 'Bathtub + shower', size: [0.34, 0.8, 0.34], tags: ['bath'], pal: { tub: 'white', band: '#8fc3e8', pipe: '#cfc6b8', foot: 'brass' } }, (k) => {
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; k.ball([0.022, 0.03, 0.022], [Math.sin(a) * 0.12, 0.018, Math.cos(a) * 0.12], 'foot') }
  k.pill([0.155, 0.19], [0, 0.115, 0], 'tub', { bevel: 0.25, belly: 0.06, seg: 32 })
  k.ring(0.15, 0.018, [0, 0.205, 0], 'tub', { rot: [PI / 2, 0, 0] })
  k.pill([0.162, 0.022], [0, 0.07, 0], 'band', { bevel: 0.3, seg: 32, out: false })
  k.stick([0.01, 0.64], [-0.04, 0.48, -0.16], 'pipe'); k.stick([0.009, 0.1], [-0.04, 0.79, -0.11], 'pipe', { rot: [PI / 2, 0, 0] }); k.pill([0.04, 0.016], [-0.04, 0.775, -0.06], 'pipe', { bevel: 0.4 })
  k.pill([0.016, 0.02], [0.0, 0.34, -0.155], 'rose', { rot: [PI / 2, 0, 0], bevel: 0.4, out: false })
  k.puff([0.05, 0.03, 0.035], [0.1, 0.225, -0.06], '#f6e2a0', { bulge: 0.5, out: false })
})

// what a proper soak needs: a heap of foam right up to her chin (open in the middle for her neck), a duck, and a handful to blow
defineProp('bathFoam', { name: 'Bath foam', size: [0.36, 0.14, 0.36], tags: ['bath'], pal: { foam: '#dcefff', cool: '#b4def8', blush: '#f7cbdc' }, opts: { shadow: false } }, (k) => {
  const ring = (n, r, y, s, turn, tints) => { for (let i = 0; i < n; i++) { const a = i * PI * 2 / n + turn, b = s * (1 + 0.16 * ((i * 5) % 3 - 1)); k.ball([b, b * 0.9, b], [Math.sin(a) * r, y + 0.005 * (i % 2), Math.cos(a) * r], tints[i % tints.length], { shade: 0.07 }) } }
  ring(13, 0.124, 0.004, 0.036, 0, ['foam', 'foam', 'cool'])
  ring(11, 0.098, 0.026, 0.032, 0.2, ['foam', 'cool', 'foam', 'foam', 'blush'])
  ring(9, 0.07, 0.039, 0.029, 0.1, ['foam', 'foam', 'cool', 'foam'])
  ring(7, 0.108, 0.055, 0.014, 0.6, ['foam', 'cool'])
  ring(6, 0.084, 0.066, 0.012, 1.1, ['foam', 'blush'])
  for (const [a, y, s] of [[0.35, -0.022, 0.026], [0.56, -0.046, 0.017], [-0.75, -0.016, 0.023], [-1.7, -0.022, 0.022], [1.5, -0.014, 0.024]]) k.ball([s, s * 0.9, s], [Math.sin(a) * 0.166, y, Math.cos(a) * 0.166], 'foam', { shade: 0.07 })
})
defineProp('foamPuff', { name: 'Handful of foam', size: [0.06, 0.05, 0.05], tags: ['bath'], pal: { foam: '#dcefff', cool: '#b4def8' }, opts: { shadow: false } }, (k) => {
  for (const [x, y, z, r, c] of [[0, 0, 0, 0.022, 'foam'], [-0.019, -0.004, 0.003, 0.015, 'cool'], [0.02, -0.003, 0.002, 0.016, 'foam'], [0.004, 0.015, -0.002, 0.014, 'foam']]) k.ball(r, [x, y, z], c)
})
defineProp('rubberDuck', { name: 'Rubber duck', size: [0.06, 0.06, 0.07], tags: ['bath'], pal: { duck: '#ffd34f', beak: 'orange', eye: 'woodDark' }, opts: { shadow: false } }, (k) => {
  k.ball([0.026, 0.02, 0.031], [0, 0.014, 0], 'duck'); k.ball([0.011, 0.01, 0.013], [0, 0.026, -0.026], 'duck', { rot: [-0.6, 0, 0] })
  k.ball(0.0195, [0, 0.044, 0.012], 'duck'); k.ball([0.0095, 0.0045, 0.009], [0, 0.041, 0.032], 'beak')
  for (const s of [-1, 1]) { k.ball(0.0032, [s * 0.0095, 0.049, 0.0275], 'eye', { out: false, lo: [8, 6] }); k.ball([0.007, 0.011, 0.016], [s * 0.025, 0.018, -0.003], 'duck') }
})

// her lap blanket for reading: a soft fold over the knees that hangs down in front, with a fringe
defineProp('lapBlanket', { name: 'Lap blanket', size: [0.2, 0.12, 0.17], tags: ['living'], pal: { wool: '#8fbfae', stripe: 'cream' }, opts: { shadow: false } }, (k) => {
  k.puff([0.19, 0.034, 0.15], [0, 0, 0], 'wool', { bulge: 0.5 }); k.puff([0.186, 0.1, 0.03], [0, -0.04, 0.074], 'wool', { bulge: 0.35 })
  for (const x of [-0.055, 0, 0.055]) { k.puff([0.014, 0.012, 0.15], [x, 0.0135, 0.004], 'stripe', { bulge: 0.4, out: false }); k.puff([0.014, 0.096, 0.012], [x, -0.04, 0.086], 'stripe', { bulge: 0.4, out: false }) }
  for (let i = 0; i < 8; i++) k.ball([0.008, 0.011, 0.008], [-0.082 + i * 0.0234, -0.094, 0.077], 'stripe', { lo: [8, 6] })
})

defineProp('toilet', { name: 'Toilet', size: [0.16, 0.26, 0.22], tags: ['bath'], pal: { body: 'white', lid: '#f4efe6', flush: '#cfc6b8' } }, (k) => {
  k.pill([0.045, 0.09], [0, 0.045, 0.02], 'body', { bevel: 0.3, taper: 0.25 })
  k.puff([0.13, 0.04, 0.15], [0, 0.105, 0.03], 'body', { bulge: 0.3 }); k.puff([0.12, 0.018, 0.13], [0, 0.13, 0.03], 'lid', { bulge: 0.4 })
  k.box([0.15, 0.13, 0.065], [0, 0.18, -0.07], 'body', { r: 0.025 }); k.box([0.035, 0.014, 0.012], [0.04, 0.23, -0.036], 'flush', { r: 0.005, out: false })
})

defineProp('basin', { name: 'Wash basin + mirror', size: [0.18, 0.56, 0.13], tags: ['bath', 'wall'], pal: { bowl: 'white', tap: '#cfc6b8', frame: 'wood', mirror: '#d8eef4' } }, (k) => {
  k.pill([0.022, 0.2], [0, 0.1, 0.05], 'bowl', { bevel: 0.2, taper: -0.2 })
  k.puff([0.16, 0.055, 0.11], [0, 0.225, 0.06], 'bowl', { bulge: 0.2 }); k.box([0.12, 0.006, 0.07], [0, 0.254, 0.065], '#b9d8e2', { r: 0.02, out: false })
  k.stick([0.008, 0.05], [0, 0.275, 0.022], 'tap', { out: false }); k.stick([0.007, 0.035], [0, 0.297, 0.035], 'tap', { rot: [PI / 2, 0, 0], out: false })
  k.pill([0.07, 0.016], [0, 0.44, 0.008], 'frame', { rot: [PI / 2, 0, 0], bevel: 0.4 }); k.pill([0.058, 0.006], [0, 0.44, 0.018], 'mirror', { rot: [PI / 2, 0, 0], out: false, hi: 0.4 })
  k.ball([0.012, 0.03, 0.006], [-0.02, 0.46, 0.022], 'white', { rot: [0, 0, -0.6], out: false })
})

defineProp('towelRail', { name: 'Towel rail', size: [0.22, 0.2, 0.05], tags: ['bath', 'wall'], pal: { rail: 'woodDark', towel: '#8fc3e8', stripe: 'cream' } }, (k) => {
  for (const s of [-1, 1]) k.pill([0.012, 0.03], [s * 0.1, 0.17, 0.015], 'rail', { rot: [PI / 2, 0, 0], out: false })
  k.stick([0.008, 0.22], [0, 0.17, 0.03], 'rail', { rot: [0, 0, PI / 2] })
  k.puff([0.15, 0.15, 0.022], [0, 0.1, 0.035], 'towel', { bulge: 0.15 }); k.box([0.15, 0.016, 0.024], [0, 0.05, 0.038], 'stripe', { r: 0.006, out: false })
})

// ---------- by the door ----------
defineProp('coatStand', { name: 'Coat stand', size: [0.26, 0.62, 0.12], tags: ['entry'], pal: { wood: 'wood', base: 'woodDark', bag: '#f6ecd8', hat: '#e9c46a', band: '#d9655b' } }, (k) => {
  k.pill([0.07, 0.03], [0, 0.015, 0], 'base', { bevel: 0.4 }); k.stick([0.02, 0.6], [0, 0.3, 0], 'wood', { taper: -0.15 })
  k.box([0.24, 0.03, 0.03], [0, 0.56, 0], 'wood', { r: 0.012 }); k.ball(0.024, [0, 0.61, 0], 'wood')
  for (const x of [-0.08, 0.08]) k.stick([0.008, 0.05], [x, 0.55, 0.025], 'base', { rot: [PI / 2 - 0.4, 0, 0], out: false })
  k.ring(0.028, 0.006, [-0.08, 0.52, 0.04], 'bag', { out: false }); k.puff([0.1, 0.12, 0.03], [-0.08, 0.43, 0.045], 'bag', { bulge: 0.2 }); k.box([0.04, 0.03, 0.006], [-0.07, 0.43, 0.062], 'leaf', { r: 0.004, out: false })
  k.pill([0.09, 0.008], [0.08, 0.49, 0.06], 'hat', { rot: [1.25, 0, 0], bevel: 0.5 }); k.dome(0.05, [0.08, 0.493, 0.064], 'hat', { rot: [1.25, 0, 0] }); k.pill([0.051, 0.012], [0.08, 0.497, 0.067], 'band', { rot: [1.25, 0, 0], bevel: 0.3, out: false })
})

// an arched front door leaf, as in the concept: vertical planks under a round top, a four-pane window in the upper
// half, iron straps and a ring knocker. Hinge on its left edge at x = -w/2.
defineProp('doorLeaf', { name: 'Door', size: [0.34, 0.44, 0.025], tags: ['entry'], pal: { wood: '#c58248', line: '#8a5634', pane: '#ffe6ae', mull: '#a5683a', panel: '#b97a44', iron: '#3f3a45' }, opts: { w: 0.34, h: 0.44 } }, (k, o) => {
  // after the concept: a wide round-topped door, an arched four-pane window in the upper half, three little panels
  // below it, two strap hinges on the left and a ring knocker on the right. Thin (2.5 cm), hinge edge at x = -w/2.
  const w = o.w, hr = o.h - w / 2, d = 0.022
  k.arch(w - 0.006, hr, d, [0, 0, 0], 'wood', { bevel: 0.006 })
  const ww = w * 0.56, wy = hr * 0.72, wr = 0.045 // window: rect part wr tall, then a half-round top
  k.arch(ww + 0.02, wr, 0.004, [0, wy - 0.01, d / 2 + 0.004], 'mull', { bevel: 0, out: false })
  k.arch(ww, wr, 0.004, [0, wy, d / 2 + 0.006], 'pane', { glow: true, bevel: 0 })
  k.box([0.012, wr + ww / 2, 0.008], [0, wy + (wr + ww / 2) / 2, d / 2 + 0.01], 'mull', { r: 0.003, out: false })
  k.box([ww, 0.012, 0.008], [0, wy + wr, d / 2 + 0.01], 'mull', { r: 0.003, out: false })
  k.box([ww + 0.03, 0.014, 0.01], [0, wy - 0.02, d / 2 + 0.006], 'mull', { r: 0.004, out: false })
  for (let i = 0; i < 3; i++) { const pw = (ww + 0.02) / 3 - 0.008; k.box([pw, wy * 0.36, 0.006], [(i - 1) * (pw + 0.012), wy * 0.58, d / 2 + 0.004], 'panel', { r: 0.004, out: false }) }
  k.box([w * 0.8, 0.008, 0.004], [0, wy * 0.32, d / 2 + 0.003], 'line', { r: 0.002, out: false })
  for (const y of [wy * 0.35, wy + wr * 0.6]) k.box([0.016, 0.06, 0.008], [-w / 2 + 0.018, y, d / 2 + 0.006], 'iron', { r: 0.004, out: false })
  k.ring(0.022, 0.006, [w * 0.3, wy * 0.72, d / 2 + 0.014], 'iron', { out: false }); k.ball([0.013, 0.013, 0.008], [w * 0.3, wy * 0.72 + 0.022, d / 2 + 0.01], 'iron', { out: false })
})

// the door's surround: a fat rounded wooden arch hugging the door, on a stone threshold
defineProp('doorFrame', { name: 'Door frame', size: [0.44, 0.5, 0.06], tags: ['entry', 'structure'], pal: { frame: '#cf8f55', inner: '#9a5f36' }, opts: { w: 0.34, h: 0.44, f: 0.045, d: 0.055 } }, (k, o) => {
  // a slim rounded arch band hugging the door (as in the concept), with a darker reveal on the inside
  const hr = o.h - o.w / 2
  k.archFrame(o.w + 0.004, hr, o.f, o.d, [0, 0, 0], 'frame')
  k.archFrame(o.w - 0.006, hr, 0.008, o.d + 0.006, [0, 0, 0], 'inner', { out: false })
})

// a chunky arched wall piece with a doorway (the front door's surround, or a room partition)
defineProp('archWall', { name: 'Arched wall', size: [0.6, 0.78, 0.1], tags: ['structure'], pal: { wall: '#c98552', trim: 'woodDark', cap: '#b06c3c' }, opts: { w: 0.6, h: 0.78, d: 0.1, openW: 0.32, openH: 0.43 } }, (k, o) => {
  const r = o.w / 2
  k.add(archWallGeo(o.w, o.h, o.d, o.openW, o.openH), [0, 0, 0], 'wall')
  k.archFrame(o.openW, o.openH, 0.03, o.d + 0.016, [0, 0, 0], 'trim')
  if (o.h - r > 0.01) k.box([o.w + 0.03, 0.055, o.d + 0.04], [0, o.h, 0], 'cap', { r: 0.02 }) // stands proud of the wall's own top edge
})
// rectangular (or round-topped when h ~ w/2 + rect) wall with an arched hole, extruded and bevelled
function archWallGeo(w, h, d, ow, oh) { const s = new THREE.Shape(), r = w / 2, ri = ow / 2
  if (h <= r + 0.02) { s.moveTo(-r, 0); s.lineTo(r, 0); s.absarc(0, 0, r, 0, PI, false) } else { s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.lineTo(-r, h); s.lineTo(-r, 0) }
  const p = new THREE.Path(); p.moveTo(-ri, 0); p.lineTo(ri, 0); p.lineTo(ri, oh); p.absarc(0, oh, ri, 0, PI, false); p.lineTo(-ri, 0); s.holes.push(p)
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g }

defineProp('archWindow', { name: 'Arched window', size: [0.44, 0.48, 0.12], tags: ['structure', 'wall'], pal: { frame: 'woodLight', sill: 'wood', bar: 'woodLight', curtain: 'cream', tie: '#f2b04a', rod: 'woodDark', leaf: 'leaf', ...POT_PAL }, opts: { w: 0.36, h: 0.42, curtains: false, sillPlant: false } }, (k, o) => {
  const hr = o.h - o.w / 2
  k.archFrame(o.w, hr, 0.04, 0.05, [0, 0, 0.02], 'frame')
  k.box([0.022, o.h - 0.01, 0.016], [0, (o.h - 0.01) / 2, 0.01], 'bar', { r: 0.006, out: false }); k.box([o.w, 0.02, 0.016], [0, hr * 0.85, 0.01], 'bar', { r: 0.006, out: false })
  k.box([o.w + 0.12, 0.028, 0.11], [0, -0.02, 0.05], 'sill', { r: 0.012 })
  if (o.rod) { k.stick([0.009, o.w + 0.22], [0, o.h + 0.05, 0.07], 'rod', { rot: [0, 0, PI / 2] }); for (const s of [-1, 1]) k.ball(0.017, [s * (o.w + 0.22) / 2, o.h + 0.05, 0.07], 'rod') }
  if (o.curtains) { // cream curtains gathered with tie-backs under a rod with round finials, as on the concept's kitchen window
    const ry = o.h + 0.05, rw = o.w + 0.22; k.stick([0.009, rw], [0, ry, 0.07], 'rod', { rot: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) k.ball(0.017, [s * rw / 2, ry, 0.07], 'rod')
    for (const s of [-1, 1]) { const x = s * (o.w / 2 + 0.03)
      k.puff([0.075, ry - 0.02, 0.025], [x, (ry - 0.02) / 2 + 0.01, 0.075], 'curtain', { bulge: 0.2, belly: -0.35 }); k.puff([0.08, 0.025, 0.035], [x, ry * 0.42, 0.08], 'tie', { bulge: 0.3 }) } }
  if (o.sillPlant) k.within(new THREE.Matrix4().setPosition(o.w * 0.28, -0.006, 0.06), () => { pot(k, 0.028, 0.045, { saucer: false }); k.clump([0, 0.042, 0], 5, 0.045, { e: 0.6 })
    for (const [a, r, y, c] of [[0.2, 0.012, 0.094, 'white'], [2.5, 0.02, 0.08, '#f9bccb'], [-1.6, 0.02, 0.086, 'white']]) { k.stick([0.0024, y - 0.04], [Math.sin(a) * r * 0.6, (y + 0.04) / 2, Math.cos(a) * r * 0.6], 'leafDark', { out: false }); bloom(k, [Math.sin(a) * r, y, Math.cos(a) * r], 0.02, c, 'quilt', a, 0.45) } })
})

// a wall timber: a squat round-edged post up the inside of the round wall, with a little corbel at the top
defineProp('timber', { name: 'Wall timber', size: [0.07, 1.0, 0.05], tags: ['structure', 'wall'], pal: { wood: '#b27040', dark: 'woodDark' }, opts: { h: 1.0 } }, (k, o) => {
  k.box([0.06, o.h, 0.035], [0, o.h / 2, 0.018], 'wood', { r: 0.012, hi: 0.05 })
  k.box([0.075, 0.05, 0.06], [0, o.h - 0.032, 0.03], 'dark', { r: 0.012 }); k.box([0.075, 0.04, 0.05], [0, 0.02, 0.025], 'dark', { r: 0.012 })
})

// a stubby post capping the wall's rim, with a round knob on top; `end` is the plain knob that finishes the rim at the door
defineProp('rimPost', { name: 'Rim post', size: [0.13, 0.12, 0.13], tags: ['structure', 'wall'], pal: { wood: 'woodDark', knob: '#d8955a' }, opts: { end: false } }, (k, o) => {
  k.box(o.end ? [0.07, 0.092, 0.145] : [0.105, 0.112, 0.155], [0, o.end ? 0.023 : 0.018, 0], 'wood', { r: 0.034 }); if (!o.end) k.ball([0.036, 0.03, 0.036], [0, 0.084, 0], 'knob', { lo: [16, 10] })
})

// the bed alcove's half-wall: a plaster wall whose top sweeps down in a quarter circle (tall at the room's wall,
// low at its free end), with a timber trim along the curve. len along +x, faces +z / -z.
defineProp('alcoveWall', { name: 'Alcove wall', size: [0.52, 0.85, 0.07], tags: ['structure'], pal: { wall: '#f6d6c0', trim: '#c98552', cap: '#a8683c' }, opts: { len: 0.52, h: 0.85, low: 0.3, d: 0.07, shadow: false } }, (k, o) => {
  const { len, h, low, d } = o, s = new THREE.Shape(), N = 16
  const pt = (t) => [len * Math.cos(t), low + (h - low) * Math.sin(t)] // quarter ellipse: (len, low) round to (0, h)
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, low); for (let i = 1; i <= N; i++) s.lineTo(...pt(i / N * Math.PI / 2)); s.lineTo(0, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }); g.translate(0, 0, -d / 2); g.computeVertexNormals()
  k.add(g, [0, 0, 0], 'wall', { hi: 0.05 })
  // the timber along the curve is one bent piece, so its ink line runs unbroken
  const curve = off => [...Array(N + 1)].map((_, i) => { const t = i / N * PI / 2, [x, y] = pt(t), nx = Math.cos(t) / len, ny = Math.sin(t) / (h - low), n = Math.hypot(nx, ny); return new THREE.Vector2(x + nx / n * off, y + ny / n * off) })
  const band = new THREE.ExtrudeGeometry(new THREE.Shape([...curve(0.022), ...curve(-0.006).reverse()]), { depth: d + 0.014, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2 }); band.translate(0, 0, -d / 2 - 0.007)
  k.add(band, [0, 0, 0], 'trim')
  k.box([0.05, low + 0.03, d + 0.03], [len, (low + 0.03) / 2, 0], 'trim', { r: 0.012 })
  k.box([len + 0.02, 0.03, d + 0.03], [len / 2, 0.015, 0], 'cap', { r: 0.01, out: false })
})

// Mochi's portrait in a round frame
defineProp('picture', { name: 'Portrait of Mochi', size: [0.2, 0.2, 0.04], tags: ['wall', 'decor'], pal: { frame: 'woodDark', back: '#bfd79c', face: '#fff1dc', ear: '#7a5a4c', mask: '#b99178' } }, (k) => {
  const disc = { rot: [PI / 2, 0, 0], seg: 32 }, dab = (r, x, y, z, c) => k.ball(r, [x, y, z], c, { out: false, hi: 0, lo: true })
  k.pill([0.1, 0.024], [0, 0.09, 0.012], 'frame', { ...disc, bevel: 0.45 }); k.pill([0.08, 0.008], [0, 0.09, 0.024], 'back', { ...disc, out: false, hi: 0 })
  for (const s of [-1, 1]) k.cone([0.018, 0.034], [s * 0.032, 0.127, 0.03], 'ear', { rot: [0, 0, -s * 0.35], out: false, hi: 0 })
  k.ball([0.052, 0.043, 0.008], [0, 0.088, 0.03], 'face', { out: false, hi: 0 }); dab([0.024, 0.02, 0.006], 0, 0.074, 0.036, 'mask'); dab([0.005, 0.0035, 0.003], 0, 0.08, 0.042, 'ink')
  for (const s of [-1, 1]) { dab([0.0065, 0.008, 0.003], s * 0.024, 0.09, 0.039, 'ink'); dab([0.009, 0.006, 0.002], s * 0.036, 0.076, 0.037, 'rose') }
})

// ---------- soft floor things ----------
defineProp('tileMat', { name: 'Tile floor', size: [0.7, 0.01, 0.7], tags: ['bath'], pal: { tile: '#c9e3c2' }, opts: { w: 0.7, d: 0.7, shadow: false } }, (k, o) => {
  k.box([o.w, 0.008, o.d], [0, 0.004, 0], 'tile', { r: 0.003, out: false, pattern: 'tiles', tile: 4, hi: 0 })
})
defineProp('petBowls', { name: 'Pet bowls', size: [0.36, 0.12, 0.14], tags: ['pet'], pal: { mat: '#e9a46a', food: '#6f8fae', water: 'white', sack: '#e9d4b0', label: '#d9655b' } }, (k) => {
  k.box([0.28, 0.008, 0.13], [-0.04, 0.004, 0], 'mat', { r: 0.03, out: false })
  for (const [x, c] of [[-0.1, 'food'], [0.03, 'water']]) { k.pill([0.048, 0.034], [x, 0.022, 0], c, { bevel: 0.4, taper: 0.25 }); k.pill([0.036, 0.006], [x, 0.038, 0], x < 0 ? '#a8683a' : '#bfe3f2', { bevel: 0.4, out: false }) }
  k.puff([0.08, 0.13, 0.06], [0.14, 0.065, 0.01], 'sack', { bulge: 0.25, rot: [0, -0.4, 0] }); k.ball([0.022, 0.02, 0.006], [0.135, 0.075, 0.042], 'label', { rot: [0, -0.4, 0], out: false })
})

// ---------- porch ----------
defineProp('lanternPost', { name: 'Lantern post', size: [0.11, 0.33, 0.11], tags: ['outdoor', 'light'], pal: { stone: '#efe4d4', stone2: '#f6eee2', seam: '#d9c8b2', body: '#b9763e', cap: '#8f5a32', glass: '#ffcf72', core: '#fff6d8' } }, (k) => {
  // two stacked cream stones (the lower split in two) and a warm brass lantern on top, like the concept
  for (const s of [-1, 1]) k.box([0.05, 0.09, 0.1], [s * 0.026, 0.045, 0], 'stone', { r: 0.016 })
  k.box([0.1, 0.075, 0.095], [0, 0.13, 0], 'stone2', { r: 0.018, belly: 0.04 })
  const y = 0.17; k.pill([0.034, 0.014], [0, y + 0.007, 0], 'cap', { bevel: 0.4 })
  k.pill([0.034, 0.07], [0, y + 0.05, 0], 'glass', { glow: true, bevel: 0.15, belly: 0.1 })
  k.ball([0.014, 0.02, 0.006], [0, y + 0.05, 0.035], 'core', { glow: true, rot: [0, 0, Math.PI / 4] })
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; k.stick([0.006, 0.075], [Math.sin(a) * 0.034, y + 0.05, Math.cos(a) * 0.034], 'body') }
  k.pill([0.04, 0.014], [0, y + 0.09, 0], 'body', { bevel: 0.4 }); k.dome([0.03, 0.022, 0.03], [0, y + 0.096, 0], 'body'); k.pill([0.012, 0.014], [0, y + 0.122, 0], 'cap', { bevel: 0.4, out: false })
  k.halo([0, y + 0.05, 0], 0.12, '#ffc870', { flicker: true })
})
defineProp('bush', { name: 'Bush', size: [0.24, 0.16, 0.2], tags: ['outdoor', 'plant'], pal: { a: '#86a845', b: '#9bbb52', c: '#73953a' } }, (k) => {
  for (const [x, y, z, r, c] of [[0, 0.06, 0, 0.085, 'a'], [0.08, 0.045, 0.02, 0.065, 'b'], [-0.08, 0.045, 0.02, 0.065, 'c'], [0.02, 0.11, -0.02, 0.06, 'b'], [-0.04, 0.08, 0.05, 0.05, 'a']]) k.ball(r, [x, y, z], c)
})
defineProp('steps', { name: 'Stone steps', size: [0.48, 0.06, 0.24], tags: ['outdoor', 'entry'], pal: { a: '#eee3d3', b: '#e5d7c3', seam: '#cdb99f' }, opts: { shadow: false, mat: true, w: 0.44 } }, (k, o) => {
  // two low stone steps (the lower one longer and rounded at the ends) with a doormat on the top one
  const w = o.w
  k.box([w, 0.03, 0.1], [0, 0.0, 0.05], 'a', { r: 0.012 })
  for (const x of [-w / 4, w / 4]) k.box([0.006, 0.031, 0.1], [x, 0.0, 0.05], 'seam', { r: 0.002, out: false, hi: 0 })
  k.box([w + 0.06, 0.024, 0.09], [0, -0.008, 0.14], 'b', { r: 0.012, belly: 0.04 })
  for (const x of [-w / 3, 0, w / 3]) k.box([0.006, 0.025, 0.09], [x + 0.03, -0.008, 0.14], 'seam', { r: 0.002, out: false, hi: 0 })
  if (o.mat) k.within(new THREE.Matrix4().setPosition(0, 0.014, 0.055), () => pictureMat(k, { picture: 'cat', w: w * 0.62, d: 0.085 }))
})

// a plain partition wall with a timber cap (pairs with archWall)
defineProp('wallPanel', { name: 'Wall panel', size: [0.6, 0.8, 0.06], tags: ['structure'], pal: { wall: '#f8dcc4', cap: '#b06c3c' }, opts: { w: 0.6, h: 0.8, d: 0.06, shadow: false } }, (k, o) => {
  k.box([o.w, o.h, o.d], [0, o.h / 2, 0], 'wall', { r: 0.012, hi: 0.06 }); k.box([o.w + 0.03, 0.055, o.d + 0.04], [0, o.h, 0], 'cap', { r: 0.02 })
})

// a brass lantern hanging off a little wall bracket (bath, porch); back on z = 0
defineProp('wallLantern', { name: 'Wall lantern', size: [0.1, 0.26, 0.14], tags: ['light', 'wall'], pal: { arm: 'woodDark' } }, (k) => {
  k.box([0.03, 0.05, 0.016], [0, 0.22, 0.008], 'arm', { r: 0.006 }); k.box([0.016, 0.016, 0.1], [0, 0.235, 0.055], 'arm', { r: 0.006 }); k.ring(0.01, 0.003, [0, 0.222, 0.1], 'arm', { out: false })
  lanternBody(k, [0, 0.07, 0.1], 0.9)
})
// the shared brass lantern body (also used by 'lantern'): warm glass panes with a bright diamond on each, a dome roof
export function lanternBody(k, [x, y, z], s = 1, hang = true) {
  const S = (v) => v * s
  k.pill([S(0.04), S(0.016)], [x, y + S(0.008), z], '#8f5a32', { bevel: 0.4 })
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; k.box([S(0.05), S(0.07), 0.005], [x + Math.sin(a) * S(0.031), y + S(0.052), z + Math.cos(a) * S(0.031)], '#ffcf72', { r: 0.002, rot: [0, a, 0], glow: true, belly: 0.06 })
    k.box([S(0.02), S(0.02), 0.003], [x + Math.sin(a) * S(0.035), y + S(0.052), z + Math.cos(a) * S(0.035)], '#fffbe8', { rot: [0, a, PI / 4], glow: true, r: 0.001 }) }
  k.ball([S(0.016), S(0.022), S(0.016)], [x, y + S(0.05), z], '#fff6d8', { glow: true })
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; k.stick([S(0.007), S(0.08)], [x + Math.sin(a) * S(0.037), y + S(0.052), z + Math.cos(a) * S(0.037)], '#b9763e') }
  k.pill([S(0.045), S(0.012)], [x, y + S(0.094), z], '#b9763e', { bevel: 0.4 }); k.dome([S(0.034), S(0.028), S(0.034)], [x, y + S(0.1), z], '#b9763e')
  k.pill([S(0.012), S(0.016)], [x, y + S(0.132), z], '#8f5a32', { bevel: 0.4, out: false }); if (hang) k.ring(S(0.011), S(0.0035), [x, y + S(0.15), z], '#8f5a32', { out: false })
  k.halo([x, y + S(0.05), z], S(0.12), '#ffc870', { flicker: true })
}

// a cozy red reading armchair: puffy rolled arms, a tufted rounded back, a cream seat cushion, stubby feet, a throw
defineProp('armchair', { name: 'Reading armchair', size: [0.32, 0.34, 0.3], tags: ['living'], pal: { body: '#d9524a', top: '#e8695c', seat: '#f7e7d2', foot: 'woodDark', button: '#a8382f', throw: 'quilt' } }, (k) => {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.pill([0.018, 0.04], [sx * 0.11, 0.02, sz * 0.1], 'foot', { bevel: 0.4, taper: -0.3 })
  k.puff([0.3, 0.09, 0.28], [0, 0.085, 0.005], 'body', { bulge: 0.25, belly: 0.06 })
  k.puff([0.3, 0.22, 0.08], [0, 0.22, -0.11], 'body', { bulge: 0.15, belly: 0.08 }); k.ball([0.15, 0.06, 0.045], [0, 0.32, -0.11], 'top')
  for (const [x, y] of [[-0.07, 0.25], [0, 0.27], [0.07, 0.25], [-0.035, 0.2], [0.035, 0.2]]) k.ball([0.01, 0.01, 0.005], [x, y, -0.068], 'button', { out: false })
  for (const s of [-1, 1]) { k.puff([0.065, 0.13, 0.27], [s * 0.125, 0.14, 0.0], 'body', { bulge: 0.2 }); k.pill([0.038, 0.27], [s * 0.125, 0.205, 0.0], 'top', { rot: [PI / 2, 0, 0], bevel: 0.2 }) }
  k.puff([0.2, 0.05, 0.21], [0, 0.148, 0.02], 'seat', { bulge: 0.6 })
  // a plump gingham pillow, sitting on the seat and leaning on the back
  k.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.3, 0.12, 0.1, 'YXZ')).setPosition(0.012, 0.229, -0.036), () => {
    k.puff([0.115, 0.034, 0.1], [0, 0, 0], 'throw', { bulge: 0.55, rot: [PI / 2, 0, 0], pattern: 'gingham', tile: 3 })
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.ball(0.009, [sx * 0.056, sy * 0.049, 0], 'cream', { lo: [8, 6] }) })
})

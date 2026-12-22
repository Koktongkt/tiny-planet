// The bee farm's honey cottage: a village house style plus its own fittings (hexagon window, bee sign, open honey shelf).
// Its shrubs are the approved ones, placed by src/beefarm. Review: /propstudio.html?id=house-honey-cottage&her=0
import * as THREE from 'three'
import { CATALOG, mkOutline } from '../kit.js'
import { EXTRAS, registerHouseStyle, tileG } from './buildHouse.js'
import { block, rod } from '../items/market.js'
import { jar } from '../items/beefarm.js'

const PI = Math.PI, LIGHT = '#cf9a5f', PALE = '#e2b67c', OAK = '#a56b41', CREAM = '#fff0cf', GOLD = '#efbf55'
const N = { out: false }, FINE = { lo: [7, 5], out: false }
const M = (x, y, z, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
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
registerHouseStyle({
  archetype: 'cottage', timber: { frame: true, gable: true, posts: [] }, id: 'honey-cottage', name: 'Honey cottage', body: { w: .78, d: .64, h: .44, plinth: .06, rise: .4, ridge: 'x' },
  colors: { wall: '#ffe9bb', timber: '#8a5532', timberDark: '#64402a', roof: '#dd9a3f', roof2: '#eab057', roof3: '#cd8632', roofEdge: '#9b602a', door: '#5b9384', doorLine: '#437366', curtain: '#fff3d6', shutter: '#5b9384', pane: '#bcdde0', f1: '#f59aa8', f2: '#fff0bf', knob: '#e3b04f' },
  roof: { type: 'gable', rows: 5, tile: .13, moss: [[1, -.24, .3, .05]], tufts: [[1, .26, .16, .032, 'f1']] }, door: { face: 'front', u: -.15, w: .23, h: .2, shape: 'arch', planks: 3, window: true, steps: 2 },
  windows: [{ face: 'left', u: 0, y: .26, shape: 'square', w: .2, h: .16, curtains: true, box: true, shutters: true }, { face: 'back', u: 0, y: .26, shape: 'round', r: .055 }], chimney: { x: -.2, z: -.12, above: .14 },
  extras: [{ type: 'hexWindow', u: .175, y: .25, r: .066 }, { type: 'wallPlanter', u: .175, y: .115, w: .2 }, { type: 'beeSign', u: -.33, y: .34 }, { type: 'honeyLean' }, { type: 'flowers', at: [[.05, .4, 'f1'], [.32, .41, 'f2'], [-.36, .43, 'f1']] }], shadow: [1.75, .98] })
CATALOG['house-honey-cottage'].opts.outlineMaterial = mkOutline(.0048, '#4a3a35')

// The pictures that are not things she owns: the menu, the prompts, settings and Grandma's list. Built like the goods in
// src/making/models.js, in thousandths of a unit, and only run by the bake (bakeSigns.js).
import { Shape, Path, ExtrudeGeometry } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Builder, mkOutline } from '../src/props/kit.js'
import { paint } from '../src/collections/fieldSet.js'
import { product } from '../src/making/models.js'
const rim = mkOutline(.00155, '#49362d')
const { cos, sin, PI } = Math
const milk = '#fff9e8', rice = '#ffecc0', tan = '#e2a95d', wood = '#975433', dark = '#542e25', toast = '#c87a37', red = '#cd3946', pink = '#ffafae', rose = '#e96672', orange = '#f48a33',
  gold = '#f8c341', green = '#357253', lime = '#99c944', mint = '#7bd7b8', sea = '#47a7a8', blue = '#6094da', navy = '#344f72', lilac = '#b098e9', peach = '#ffb489', skin = '#ffd9b8', steel = '#b9c4cf'
const sides = f => [-1, 1].forEach(f)
// A soft cut-out. The face keeps its flat shading, and the ink comes from a slightly thinner copy inside whose corners
// share one normal, so the line stays closed around them.
function cut(k, shape, d, bevel, pos, color, o = {}) {
  const face = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 16 }).translate(0, 0, -d / 2)
  k.add(face, pos, color, { ...o, out: false })
  if (o.out !== false) {
    const core = face.clone(); core.deleteAttribute('uv'); core.deleteAttribute('normal')
    const ink = mergeVertices(core, .05); ink.computeVertexNormals(); k.add(ink, pos, color, { ...o, scale: [1, 1, .9] }); core.dispose(); ink.dispose()
  }
  face.dispose()
}
/** a closed shape through points, every corner rounded by r */
function soft(pts, r) {
  const s = new Shape(), n = pts.length, to = (p, q, l) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(l / d, .5); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] }
  pts.forEach((p, i) => { const a = to(p, pts[(i + n - 1) % n], r), b = to(p, pts[(i + 1) % n], r); s[i ? 'lineTo' : 'moveTo'](...a); s.quadraticCurveTo(...p, ...b) }); s.closePath(); return s
}
function star(R, r, n) { return soft([...Array(n * 2)].map((_, i) => { const a = i * PI / n, q = i % 2 ? r : R; return [q * sin(a), q * cos(a)] }), R * .22) }
function heart(w) { const s = new Shape(); s.moveTo(0, -w); s.bezierCurveTo(-w * .5, -w * .6, -w * 1.15, -w * .1, -w * 1.05, w * .4); s.bezierCurveTo(-w * .95, w * 1, -w * .2, w * 1.05, 0, w * .45); s.bezierCurveTo(w * .2, w * 1.05, w * .95, w * 1, w * 1.05, w * .4); s.bezierCurveTo(w * 1.15, -w * .1, w * .5, -w * .6, 0, -w); return s }
function crescent(r) { const s = new Shape(); s.absarc(0, 0, r, .95, 2 * PI - .35, false); s.absarc(r * .46, r * .2, r * .74, -1.02, 1.28, true); s.closePath(); return s }

const D = {
  // --- the menu ---
  recipes({ k, b, d, o }) { // a cookbook with a pot on the cover and a ladle for a bookmark
    b(4, 32, -2, 52, 66, 17, milk); b(2, 32, 9, 60, 74, 5, orange); b(2, 32, -13, 60, 74, 5, orange); b(-27, 32, -2, 8, 74, 24, toast)
    k.pill([15, 17], [5, 28, 13], red, { rot: [0, 0, 0], scale: [15, 17, 5] }); b(5, 38, 14, 36, 5, 7, milk); d(5, 43, 15, 4, gold); sides(t => o(5 + t * 18, 30, 13, 4, 3, 3, red))
    for (const x of [-4, 5, 14]) k.stick([1.7, 10], [x, 54 + (x === 5 ? 3 : 0), 13], milk, { out: false })
    b(16, -8, 1, 7, 16, 3, red)
  },
  journal({ k, b }) { // her blue diary: strap, heart and ribbon
    b(4, 32, -2, 50, 66, 17, milk); b(2, 32, 9, 58, 74, 5, blue); b(2, 32, -13, 58, 74, 5, blue); b(-26, 32, -2, 8, 74, 24, navy)
    cut(k, heart(12), 3, 2, [2, 34, 13], milk); cut(k, heart(7), 3, 1.5, [2, 34, 16], rose, { out: false })
    b(24, 32, 0, 9, 13, 28, gold); b(12, -8, 1, 7, 18, 3, rose)
    k.stick([4, 70], [40, 33, 8], gold, { rot: [0, 0, -.12] }); k.cone([4, 9], [44.4, -5, 8], dark, { rot: [PI, 0, -.12] }); k.ball([4.6, 5, 4.6], [35.6, 68, 8], rose)
  },
  camera({ k, b, disc, d }) {
    b(0, 24, 0, 76, 48, 26, '#fff1d6'); b(0, 21, 0, 77.5, 24, 27.5, sea); b(-3, 51, -1, 28, 13, 20, wood); b(27, 50, 0, 12, 6, 12, red)
    disc(0, 24, 16, 20, 12, dark, PI / 2); disc(0, 24, 22, 15.5, 7, steel, PI / 2); disc(0, 24, 25, 12, 5, navy, PI / 2); d(-4, 29, 27, 3.6, milk); d(4.500, 20, 27.5, 1.8, '#8fc1ee')
    d(28, 39, 13, 4, gold); sides(t => k.ring(5, 1.8, [t * 40, 38, 0], gold, { rot: [0, 0, 0] }))
  },
  map({ k, b }) {
    const fold = (x, t, c) => k.box([24, 56, 3.500], [x, 30, 0], c, { r: 1, rot: [0, t, 0] })
    fold(-33, .5, '#ffe9b8'); fold(-11, -.5, '#fff6da'); fold(11, .5, '#ffe9b8'); fold(33, -.5, '#fff6da')
    k.ball([9, 11, 2], [-32, 40, 2], lime, { rot: [0, .5, 0], out: false }); k.ball([9, 8, 2], [-11, 14, 2], lime, { rot: [0, -.5, 0], out: false }); k.ball([10, 9, 2], [33, 16, 2], mint, { rot: [0, -.5, 0], out: false })
    for (const [x, y, z] of [[-30, 22, 3], [-20, 27, 7], [-10, 31, 4], [0, 32, 2]]) k.ball([3, 1.700, 1.500], [x, y, z], rose, { rot: [0, 0, .4], out: false })
    k.ball([13, 13, 11], [16, 58, 14], red); k.cone([11, 25], [16, 41, 14], red, { rot: [PI, 0, 0] }); k.ball([5, 5, 4], [16, 59, 23], milk, { out: false })
  },
  note({ k, b }) { // Grandma's letter in its envelope
    b(0, 40, -3, 58, 52, 4, milk); for (const y of [58, 51, 44]) b(y === 44 ? -6 : 0, y, 0, y === 44 ? 28 : 42, 2.600, 1.600, tan)
    b(0, 20, 0, 76, 44, 9, '#ffe0ae')
    const s = new Shape(); s.moveTo(-36, 0); s.lineTo(36, 0); s.lineTo(3, 25); s.quadraticCurveTo(0, 27, -3, 25); s.closePath()
    cut(k, s, 2, 1, [0, -1, 5], '#ffcf8e')
    k.ball([11, 11, 5], [0, 21, 9], red); cut(k, heart(5), 1.500, 1, [0, 20.500, 14], pink, { out: false })
  },
  settings({ k }) {
    const pts = [], n = 8; for (let i = 0; i < n; i++) { const c = (i + .5) * 2 * PI / n; for (const [q, w] of [[27, -.25], [37.500, -.19], [37.500, .19], [27, .25]]) pts.push([q * sin(c + w), q * cos(c + w)]) }
    cut(k, soft(pts, 2.600), 10, 2.500, [0, 35, 0], '#9fb3c8'); k.pill([19, 5], [0, 35, 7], '#c9d6e2', { rot: [PI / 2, 0, 0], out: false }); k.pill([10, 7], [0, 35, 9], navy, { rot: [PI / 2, 0, 0] })
  },
  // --- prompts ---
  hand({ k }) { // an open mitten-soft hand with a sleeve
    k.ball([20, 21, 9], [0, 34, 0], skin)
    for (const [x, y, t, l] of [[-14, 56, .2, 30], [-4.500, 61, .06, 34], [5.500, 60, -.08, 33], [14.500, 54, -.24, 27]]) k.stick([5.600, l], [x, y, 0], skin, { rot: [0, 0, t] })
    k.stick([6, 29], [24, 34, 2], skin, { rot: [0, 0, -.85] }); k.ball([17, 18, 7], [0, 36, 4], skin, { out: false }); k.pill([17, 13], [0, 9, 0], blue, { scale: [18, 14, 11] }); k.pill([17, 6], [0, 17, 0], milk, { scale: [19.500, 7, 12] })
    k.ball([6, 5, 2], [-7, 32, 10], pink, { out: false })
  },
  door({ k, b, d }) {
    const s = new Shape(); s.moveTo(-25, 0); s.lineTo(25, 0); s.lineTo(25, 44); s.absarc(0, 44, 25, 0, PI, false); s.closePath(); cut(k, s, 8, 3, [0, 2, -3], '#fff1d6')
    const q = new Shape(); q.moveTo(-18, 0); q.lineTo(18, 0); q.lineTo(18, 43); q.absarc(0, 43, 18, 0, PI, false); q.closePath(); cut(k, q, 5, 2, [0, 3, 4], sea)
    for (const x of [-7, 7]) b(x, 26, 9, 1.700, 44, 1.500, '#2f7f82'); k.ball([8, 8, 2.500], [0, 47, 8.500], '#ffe8a0'); d(13, 25, 11, 3.600, gold); b(0, -1, 9, 62, 6, 26, steel)
  },
  sun({ k }) { for (let i = 0; i < 10; i++) { const a = i * PI / 5; k.stick([4, i % 2 ? 11 : 15], [31 * sin(a), 35 + 31 * cos(a), 0], orange, { rot: [0, 0, -a] }) } k.ball([21, 21, 12], [0, 35, 2], gold); k.ball([6, 4, 2], [-8, 44, 12], '#fff3c0', { out: false, rot: [0, 0, .5] }) },
  moon({ k }) { cut(k, crescent(28), 9, 4, [-3, 34, 0], '#ffdf7d'); cut(k, star(9, 4.300, 5), 3, 2, [21, 50, 5], milk); cut(k, star(5.500, 2.700, 5), 2, 1.500, [30, 30, 5], milk) },
  heart({ k }) { cut(k, heart(27), 9, 6, [0, 32, 0], rose); k.ball([6, 9, 3], [-15, 43, 10], pink, { out: false, rot: [0, 0, -.6] }) },
  leaf({ k }) { k.ball([17, 33, 5], [2, 38, 0], lime, { rot: [0, 0, -.6] }); k.stick([2.2, 62], [-3, 31, 4], green, { rot: [0, 0, -.6], out: false }); k.stick([3, 16], [-20, 6, 0], green, { rot: [0, 0, -.6] }) },
  book({ k, b }) { // two reading books, one lying on the other
    b(0, 9, 0, 66, 6, 46, green); b(2, 17, 0, 62, 11, 43, milk); b(0, 25, 0, 66, 6, 46, green); b(-31, 17, 0, 6, 21, 46, green)
    k.box([58, 6, 42], [2, 33, 0], rose, { rot: [0, .28, 0], r: 2 }); k.box([54, 11, 39], [3, 41, 0], milk, { rot: [0, .28, 0], r: 2 }); k.box([58, 6, 42], [2, 49, 0], rose, { rot: [0, .28, 0], r: 2 }); k.box([6, 21, 42], [-25, 41, 7], rose, { rot: [0, .28, 0], r: 2 }); b(16, 34, 24, 6, 20, 2, gold)
  },
  gift({ k, b }) {
    b(0, 21, 0, 54, 40, 40, mint); b(0, 43, 0, 61, 12, 46, '#a6ead2'); b(0, 21, 1, 11, 41, 41, rose); b(0, 43, 1, 12, 13, 47, rose)
    sides(t => k.ball([14, 8.500, 6], [t * 13, 58, 4], rose, { rot: [0, 0, t * .45] })); k.ball([6, 6, 6], [0, 53, 6], red)
  },
  outfit({ k }) { // her dungarees
    cut(k, soft([[-16, 34], [16, 34], [19, 0], [3, 0], [0, 17], [-3, 0], [-19, 0]], 3), 8, 3, [0, 0, 0], blue); cut(k, soft([[-12, 30], [12, 30], [10, 52], [-10, 52]], 3), 8, 2, [0, 0, 1], blue)
    sides(t => { k.stick([2.600, 24], [t * 12, 62, 0], blue, { rot: [0, 0, t * .12] }); k.ball([3.400, 3.400, 2], [t * 9, 51, 8], gold, { out: false }); k.box([16, 6, 13], [t * 11.500, -1, 0], '#a9c8f0', { r: 2 }) }); k.box([12, 10, 3], [0, 41, 7], '#83aee8', { r: 2 })
  },
  clock({ k }) { k.pill([28, 13], [0, 30, 0], gold, { rot: [PI / 2, 0, 0] }); k.pill([22, 4], [0, 30, 6], milk, { rot: [PI / 2, 0, 0], out: false }); k.stick([2.200, 17], [0, 36, 9], dark, { out: false }); k.stick([2.200, 13], [5, 28, 9], dark, { rot: [0, 0, 1], out: false }); k.pill([6, 8], [0, 61, 0], orange); k.ring(8, 2.600, [0, 70, 0], gold) },
  sit({ k }) { // the armchair by the stove
    k.box([56, 48, 16], [0, 42, -10], rose, { r: 13 }); k.box([44, 16, 34], [0, 22, 6], pink, { r: 7 }); sides(t => { k.box([14, 30, 38], [t * 28, 23, 6], rose, { r: 6.500 }); k.stick([3.500, 12], [t * 25, 4, 18], wood) })
  },
  rest({ k }) { // two plump pillows
    k.puff([64, 40, 22], [6, 46, -8], '#a9c8f0', { rot: [0, 0, -.16], bulge: .5 }); k.puff([68, 42, 24], [-3, 23, 8], milk, { rot: [0, 0, .1], bulge: .5 }); cut(k, heart(6.500), 1.500, 1, [-3, 23, 23], rose, { out: false })
  },
  nap({ k }) { // the sun behind a soft cloud
    for (let i = 0; i < 9; i++) { const a = i * PI / 4.500; k.stick([3.600, 11], [10 + 27 * sin(a), 46 + 27 * cos(a), -8], orange, { rot: [0, 0, -a] }) } k.ball([18, 18, 9], [10, 46, -8], gold)
    for (const [x, y, r] of [[-22, 20, 14], [-4, 27, 18], [16, 19, 13]]) k.ball([r, r, 9], [x, y, 8], milk); k.box([60, 17, 15], [-3, 14, 8], milk, { r: 7 })
  },
  read({ k }) { // an open book
    sides(t => { k.box([38, 50, 5], [t * 18, 30, 0], red, { rot: [0, -t * .32, 0], r: 2 }); k.box([34, 45, 7], [t * 17, 31, 4], milk, { rot: [0, -t * .32, 0], r: 3 }); for (const y of [42, 33, 24]) k.box([20, 3.200, 1.500], [t * 18, y, 8.500], tan, { rot: [0, -t * .32, 0], out: false, r: .7 }) })
  },
  write({ k, b }) { // a page and a pencil
    b(-6, 32, 0, 50, 64, 5, milk); for (const y of [50, 40, 30]) k.box([y === 30 ? 18 : 32, 3.600, 1.500], [y === 30 ? -14 : -7, y, 3.500], tan, { out: false, r: .7 })
    const m = [0, 0, -.62]; k.stick([5.500, 46], [22, 36, 10], gold, { rot: m }); k.cone([5.500, 12], [6, 13.500, 10], skin, { rot: [PI, 0, -.62] }); k.ball([2.400, 3, 2.400], [3, 9, 10], dark, { out: false }); k.ball([6.500, 6, 6.500], [35.500, 55, 10], rose)
  },
  swap({ k }) { // round again: another dish
    for (const [q, c] of [[0, sea], [PI, orange]]) { const pts = [], n = 14; for (let i = 0; i <= n; i++) { const a = q + .15 + i / n * 2.050; pts.push([27 * sin(a), 27 * cos(a)]) }
      for (let i = 0; i < n; i++) { const [x, y] = pts[i], [u, v] = pts[i + 1]; k.stick([5, Math.hypot(u - x, v - y) + 9], [(x + u) / 2, 35 + (y + v) / 2, 0], c, { rot: [0, 0, Math.atan2(x - u, v - y)] }) }
      const e = q + 2.450; k.cone([13, 19], [27 * sin(e), 35 + 27 * cos(e), 0], c, { rot: [0, 0, PI / 2 - e] }) }
  },
  // --- settings and Grandma's list ---
  volume({ k }) { // a brass bell with a bow
    k.ball(7, [0, 5, 2], dark); k.dome([24, 46, 22], [0, 14, 0], gold); k.pill([29, 9], [0, 13, 0], orange, { scale: [30, 9, 26] }); k.ring(6, 2.600, [0, 64, 0], gold)
    sides(t => k.ball([12, 7, 5], [t * 11, 57, 8], red, { rot: [0, 0, t * .4] })); k.ball([5, 5, 5], [0, 55, 11], rose); k.ball([3, 11, 2], [-11, 36, 18], milk, { out: false, rot: [0, 0, -.2] })
  },
  music({ k }) { k.ball([13, 10, 8], [-18, 12, 0], rose, { rot: [0, 0, .35] }); k.ball([13, 10, 8], [21, 19, 0], rose, { rot: [0, 0, .35] }); k.stick([3.200, 52], [-7, 38, 0], red); k.stick([3.200, 52], [32, 45, 0], red); k.box([45, 12, 6], [12.500, 62, 0], red, { rot: [0, 0, .18], r: 3 }) },
  talk({ k }) { const s = new Shape(); s.moveTo(-24, 0); s.lineTo(-20, -15); s.lineTo(-6, 0); s.lineTo(20, 0); s.quadraticCurveTo(34, 0, 34, 14); s.lineTo(34, 28); s.quadraticCurveTo(34, 42, 20, 42); s.lineTo(-20, 42); s.quadraticCurveTo(-34, 42, -34, 28); s.lineTo(-34, 14); s.quadraticCurveTo(-34, 2, -24, 0); cut(k, s, 6, 4, [0, 22, 0], milk); for (const x of [-15, 0, 15]) k.ball([4.500, 4.500, 2.500], [x, 43, 7.500], [rose, gold, sea][(x + 15) / 15], { out: false }) },
  boots({ k }) { sides(t => { const x = t * 18; k.pill([11, 38], [x, 32, -4], red, { scale: [11.500, 38, 12] }); k.ball([12, 11, 19], [x, 11, 6], red); k.pill([12, 5], [x, 3, 5], dark, { scale: [13, 6, 20] }); k.pill([13, 8], [x, 50, -4], milk, { scale: [13.500, 8, 14] }) }) },
  look({ k }) { sides(t => { k.pill([14, 40], [t * 16, 30, 0], wood, { rot: [1.250, 0, 0], scale: [15, 42, 15] }); k.pill([16, 9], [t * 16, 36, 18], gold, { rot: [1.250, 0, 0], scale: [17, 9, 17] }); k.pill([12, 5], [t * 16, 37.500, 22], '#8fc1ee', { rot: [1.250, 0, 0], scale: [13, 5, 13], out: false }); k.ball([3, 4, 2], [t * 16 - 4, 43, 24], milk, { out: false }) }); k.box([12, 12, 16], [0, 33, 6], dark, {}) },
  craft({ k }) { k.stick([5, 66], [-4, 30, 0], tan, { rot: [0, 0, -.6] }); k.box([42, 21, 20], [15, 58, 0], '#8aa0b8', { rot: [0, 0, -.6], r: 5 }); k.box([10, 23, 22], [6, 64, 0], navy, { rot: [0, 0, -.6], r: 3 }) },
  sprout({ k }) { k.ball([30, 11, 18], [0, 8, 0], wood); k.stick([3, 34], [0, 27, 0], green); k.ball([18, 10, 5], [-16, 46, 2], lime, { rot: [0, 0, -.45] }); k.ball([20, 11, 5], [17, 51, 2], '#6fae45', { rot: [0, 0, .5] }) },
  ribbon({ k }) { // one of Suzu's: a cane with a ribbon flying from it
    k.stick([3.400, 80], [-27, 38, 0], tan); for (const y of [16, 40]) k.pill([5, 4], [-27, y, 0], toast, { out: false })
    const s = new Shape(); s.moveTo(-24, 56); s.bezierCurveTo(-10, 48, 0, 48, 12, 55); s.bezierCurveTo(22, 61, 32, 61, 46, 53); s.lineTo(39, 66); s.lineTo(49, 77); s.bezierCurveTo(34, 85, 22, 84, 10, 78); s.bezierCurveTo(-2, 72, -12, 73, -24, 78); s.closePath()
    cut(k, s, 4, 2.500, [0, 0, 4], red); k.ball([7, 9, 7], [-26, 67, 5], rose)
  },
  sfx({ k }) { // a toy drum and its stick
    k.pill([27, 30], [-3, 19, 0], red); k.pill([29, 7], [-3, 6, 0], gold); k.pill([29, 7], [-3, 33, 0], gold); k.pill([25, 4], [-3, 37, 0], milk, { out: false })
    for (let i = -2; i <= 2; i++) k.stick([1.700, 24], [-3 + i * 9, 19, 27 - Math.abs(i) * 3.500], milk, { rot: [0, 0, i % 2 ? .4 : -.4], out: false })
    k.stick([3.200, 50], [17, 60, 6], tan, { rot: [0, 0, -.75] }); k.ball(6.500, [-1, 43, 6], blue)
  },
  mute({ k }) { D.volume({ k }); k.stick([4.500, 88], [0, 34, 34], milk, { rot: [0, 0, -.8] }); k.stick([3, 84], [0, 34, 38], red, { rot: [0, 0, -.8], out: false }) },
  boat({ k }) { // a rowing boat with one oar out
    const hull = new Shape(); hull.moveTo(-40, 26); hull.lineTo(40, 26); hull.quadraticCurveTo(32, 2, 16, 0); hull.lineTo(-16, 0); hull.quadraticCurveTo(-32, 2, -40, 26)
    cut(k, hull, 20, 4, [0, 6, 0], toast); k.box([90, 6, 32], [0, 34, 0], tan, { r: 2.500 }); k.box([64, 3, 30], [0, 19, 1], milk, { out: false, r: 1 })
    k.stick([2.800, 70], [10, 43, 18], wood, { rot: [0, 0, .75] }); k.ball([6, 14, 3], [-19, 14, 19], gold, { rot: [0, 0, -2.400] })
  },
  bag() { return product('satchel') },
  butterfly({ k }) {
    sides(t => {
      k.ball([21, 17, 3], [t * 20, 47, 0], orange, { rot: [0, t * .18, t * .5] }); k.ball([14, 14, 3], [t * 15, 22, 0], gold, { rot: [0, t * .18, -t * .5] })
      k.ball([8, 6, 2], [t * 25, 50, 3], '#fff0cf', { rot: [0, 0, t * .5], out: false }); k.ball([5, 5, 2], [t * 17, 19, 3], orange, { out: false })
      k.stick([1.500, 20], [t * 7, 67, 2], dark, { rot: [0, 0, -t * .5], out: false }); k.ball(2.600, [t * 12, 76, 2], dark, { out: false })
    })
    k.stick([4.500, 46], [0, 36, 4], wood); k.ball([6, 6, 6], [0, 58, 4], wood)
  },
  grasshopper({ k }) { // side on, ready to spring
    k.ball([33, 11, 10], [-6, 24, 0], lime, { rot: [0, 0, .16] }); k.ball([28, 6, 9], [-10, 30, 1], '#6fae45', { rot: [0, 0, .1] }); k.ball([13, 13, 11], [28, 33, 0], lime); k.ball([4, 4.500, 3], [32, 36, 9], dark, { out: false }); k.ball(1.300, [33, 38, 12], milk, { out: false })
    k.stick([4.500, 40], [-15, 35, 12], '#6fae45', { rot: [0, 0, .6] }); k.stick([2.400, 48], [-32, 25, 12], green, { rot: [0, 0, -.18] }); for (const x of [4, 18]) k.stick([2.200, 20], [x, 10, 8], green, { rot: [0, 0, .25] })
    k.stick([1.500, 28], [40, 56, 3], green, { rot: [0, 0, -.5], out: false }); k.stick([1.500, 26], [31, 58, -3], green, { rot: [0, 0, -.1], out: false })
  },
}
export function sign(id) {
  const k = new Builder({}, { lo: false }), p = paint(k)
  const made = D[id]({ k, o: p.oval, d: p.dot, disc: p.disc, b: (x, y, z, w, h, d, c) => k.box([w, h, d], [x, y, z], c, { r: Math.min(w, h, d, 14) * .3 }) })
  if (made) return made
  const g = k.bake(null, { shadow: false, outlineMaterial: rim }); g.scale.setScalar(.001); return g
}

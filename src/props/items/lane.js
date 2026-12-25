// Village lane set: the small pieces that stand by people's doors (letterboxes, washing lines) and her workbench. Same
// units and chibi language as the other items: room units, front = +z, base on y = 0. Where they stand: world/lane.js.
// KT approved the looks on 25 Dec 2026. Review: /propstudio.html?id=letterbox-coral (washing-line, workbench ...).
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { defineProp } from '../kit.js'

const PI = Math.PI, TAGS = ['outdoor', 'lane'], N = { out: false }, S = [8, 5], XS = [6, 3]
const OAK = '#a8703f', LIGHT = '#cf9558', PALE = '#e8bd80', DARK = '#7a4d2e', CREAM = '#fff4e2', PAPER = '#ffe9bd', LIT = '#ffd98e'
const RED = '#e2705c', SAGE = '#8fb56a', SKY = '#8dbfda', HONEY = '#f3b94a', IRON = '#6b5750', STONES = ['#d9c8b8', '#c9b7a8', '#e2d3c2']
const at = (x, y, z, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
/** weld a hard-edged shape so its shading is soft and its ink closes round the corners */
const soft = (g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const w = mergeVertices(g, 1e-4); w.computeVertexNormals(); return w }
const extrude = (shape, depth, bevel = 0, curve = 6) => soft(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: curve }))
const outline = (pts) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); return s }
// lighter rods, hoops and bands than the kit's indoor ones: these stand outdoors, many at a time
const stick = (k, [r, h], pos, c, o = {}) => k.add(new THREE.CapsuleGeometry(r, Math.max(.001, h - 2 * r), 2, o.seg ?? 7), pos, c, o)
/** a round post whose ends are out of sight (in its foot stones, under what it carries) */
const stake = (k, [r, h], pos, c, o = {}) => k.add(new THREE.CylinderGeometry(r, r, h, o.seg ?? 10, 2, true), pos, c, { taper: -.1, ...o })
/** a thin strip or panel, too small for a rounded edge to show */
const slab = (k, size, pos, c, o = {}) => k.add(new THREE.BoxGeometry(...size), pos, c, { ...N, ...o })
const ring = (k, r, t, pos, c, o = {}) => k.add(new THREE.TorusGeometry(r, t, o.out === false ? 4 : 6, o.n ?? 14), pos, c, o)
const hoop = (k, r, h, pos, c, o = {}) => k.add(new THREE.CylinderGeometry(r, r, h, o.seg ?? 10, 1, true), pos, c, { ...N, ...o })
/** a straight rod between two points */
function rod(k, a, b, r, c, o = {}) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()))
  k.add(new THREE.CapsuleGeometry(r, d.length(), 2, o.seg ?? 6), A.addScaledVector(d, .5).toArray(), c, { rot: [e.x, e.y, e.z], hi: .2, ...o })
}
/** a bent rod through points */
const bend = (k, pts, r, c, o = {}) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.n ?? 12, r, o.seg ?? 7), [0, 0, 0], c, { hi: .2, shade: .08, ...o })
/** round stones, moss and a few grass blades round a post's foot, so it grows out of the ground */
function foot(k, r = .05, i = 0) {
  for (let j = 0; j < 4; j++) { const a = j * 1.65 + i, s = .024 + .007 * Math.sin(j * 2.1 + i); k.ball([s * 1.15, s * .72, s], [Math.sin(a) * r, s * .3, Math.cos(a) * r], STONES[(j + i) % 3], { lo: S, hi: .22, rot: [0, a, 0] }) }
  for (let j = 0; j < 6; j++) { const a = j * 1.05 + i + .5, l = .042 + .012 * Math.sin(j * 2); k.ball([.0055, l * .55, .0035], [Math.sin(a) * r * 1.35, l * .42, Math.cos(a) * r * 1.35], j % 2 ? '#8dc04a' : '#a6d35e', { rot: [.35 * Math.cos(a), a, -.35 * Math.sin(a)], lo: [4, 3], ...N }) }
}
/** a little five-petal flower on a stem */
function flower(k, x, z, h, c) {
  stick(k, [.0035, h], [x, h / 2, z], '#6f9e3a', N)
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.ball([.009, .0045, .0065], [x + Math.sin(a) * .0095, h, z + Math.cos(a) * .0095], c, { rot: [0, a, 0], lo: [6, 4], ...N }) }
  k.ball([.0065, .0055, .0065], [x, h + .003, z], '#ffd36e', { lo: [6, 4], ...N })
}
// ---------- letterboxes ----------
const flag = (k, x, y, z) => { rod(k, [x, y - .012, z], [x, y + .058, z], .0045, 'post', N); k.ball(.0075, [x, y - .006, z], 'trim', { lo: XS, ...N }); k.box([.006, .026, .038], [x, y + .046, z + .018], 'flag', { r: .0028, seg: 2 }) }
const slot = (k, y, z, w = .056) => { slab(k, [w, .011, .006], [0, y, z], '#5b3a2a'); slab(k, [w + .02, .007, .012], [0, y + .0105, z + .002], 'trim') }
/** an envelope peeking out: cream paper, fold lines and a heart seal */
const letter = (k, x, y, z, r = 0) => k.within(new THREE.Matrix4().makeRotationZ(r).setPosition(x, y, z), () => { k.box([.05, .034, .005], [0, 0, 0], CREAM, { r: .002, seg: 1 }); for (const s of [-1, 1]) slab(k, [.027, .0022, .0014], [s * .011, .007, .003], '#e5cfae', { rot: [0, 0, s * .55] }); k.ball([.005, .005, .002], [0, .002, .0035], RED, { lo: XS, ...N }) })
// The classic round-topped box. `s` grows the outline a little, for the door, the bands and the trim.
const archShape = (w = .052, wall = .042) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, wall); s.absarc(0, wall, w, 0, PI, false); s.lineTo(-w, 0); return s }
const band = (k, z, d, c, w = .0622) => k.add(extrude(archShape(w, .0515), d, 0, 10).translate(0, 0, z), [0, .1875, 0], c, N)
// what is on the door, centred on (0, 0) and facing +z
const BADGES = {
  heart(k) { for (const s of [-1, 1]) k.ball([.0112, .0102, .004], [s * .0066, .004, 0], 'badge', { lo: S, ...N }); k.cone([.0172, .02], [0, -.0068, 0], 'badge', { rot: [PI, 0, 0], n: 8, scale: [1, 1, .25], ...N }) },
  leaf(k) { for (const s of [-1, 1]) k.ball([.0088, .0155, .004], [s * .0088, .003, 0], 'badge', { rot: [0, 0, -s * .72], lo: S, ...N }); rod(k, [0, -.016, .002], [0, .002, .002], .0018, 'badge', N) },
  flower(k) { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.ball([.0072, .0072, .0036], [Math.sin(a) * .0108, Math.cos(a) * .0108, 0], 'badge', { lo: XS, ...N }) } k.ball([.006, .006, .0045], [0, 0, .0022], HONEY, { lo: XS, ...N }) },
  star(k) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, r = i % 2 ? .0088 : .018; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r) } s.closePath(); k.add(extrude(s, .003, .0015, 1), [0, 0, -.002], 'badge', N) },
  shell(k) { for (let i = -2; i <= 2; i++) k.ball([.0052, .0145, .0042], [i * .0062, .002 - Math.abs(i) * .0016, 0], 'badge', { rot: [0, 0, -i * .3], lo: XS, ...N }); k.ball([.0085, .0045, .004], [0, -.0125, 0], 'badge', { lo: XS, ...N }) },
  bee(k) { k.pill([.0185, .003], [0, .001, -.002], CREAM, { rot: [PI / 2, 0, 0], seg: 14, ...N }); for (const s of [-1, 1]) k.ball([.0062, .0095, .0024], [s * .0066, .0092, .001], '#b9dcea', { rot: [0, 0, -s * .6], lo: XS, ...N }); k.ball([.0135, .0098, .0048], [0, -.002, 0], 'badge', { lo: S, ...N }); for (const x of [-.004, .0045]) slab(k, [.0035, .0175, .0044], [x, -.002, .0032], '#5a3a26') },
  fish(k) { k.ball([.0145, .0085, .0042], [-.003, 0, 0], 'badge', { lo: S, ...N }); k.cone([.0095, .012], [.0145, 0, 0], 'badge', { rot: [0, 0, PI / 2], n: 6, scale: [1, 1, .35], ...N }); k.ball(.0018, [-.0105, .002, .0042], '#5a3a26', { lo: XS, ...N }) },
}
// what has settled on the roof: `roofY` is the top of the barrel at x
const roofY = (x) => .239 + Math.sqrt(.0036 - x * x)
const TOPS = {
  flowers(k) { for (const [x, z, c] of [[-.036, .03, '#f7b5c8'], [-.008, .014, CREAM], [-.044, -.004, '#ffd36e'], [-.018, -.028, '#f7b5c8']]) k.within(new THREE.Matrix4().makeRotationZ(-x * 14).setPosition(x, roofY(x) + .001, z), () => {
    k.ball([.021, .0125, .019], [0, 0, 0], '#8dc04a', { lo: S }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.ball([.0078, .0044, .0078], [Math.sin(a) * .0098, .013, Math.cos(a) * .0098], c, { lo: XS, ...N }) } k.ball(.0056, [0, .0155, 0], c === '#ffd36e' ? '#f0a04b' : HONEY, { lo: XS, ...N }) }) },
  moss(k) { for (const [x, z, r] of [[-.034, .022, .027], [-.006, -.012, .031], [.034, -.034, .022], [-.048, -.03, .019]]) k.ball([r, r * .5, r], [x, roofY(x) - .002, z], r > .025 ? '#8fb84c' : '#a3c95e', { lo: S, rot: [0, 0, -x * 14] }); for (const [x, z, h] of [[.012, .008, .034], [.031, .018, .024]]) { stick(k, [.005, h], [x, roofY(x) + h / 2 - .002, z], CREAM, N); k.dome([.0155, .0135, .0155], [x, roofY(x) + h - .006, z], RED, { lo: S }) } },
  bird(k) { k.within(at(-.004, .299, -.006, .5), () => { k.ball([.0205, .0185, .025], [0, .016, 0], '#8dbfda', { lo: [10, 7] }); k.ball([.0145, .012, .012], [0, .0115, .0145], CREAM, { lo: S, ...N }); k.ball(.0148, [0, .036, .013], '#8dbfda', { lo: S }); k.cone([.0045, .009], [0, .034, .0295], '#f0a04b', { rot: [PI / 2, 0, 0], n: 5, ...N }); for (const s of [-1, 1]) k.ball(.0021, [s * .0085, .039, .0245], '#4a3a35', { lo: [5, 3], ...N }); k.box([.014, .005, .024], [0, .019, -.031], '#6fa6c8', { r: .002, seg: 1, rot: [.35, 0, 0] }) }) },
  shells(k) { for (const [x, z, c, r] of [[-.027, .026, '#f7c9b8', .3], [.006, -.004, CREAM, -.4], [-.034, -.03, '#f3b9a4', .9]]) k.within(at(x, roofY(x), z, r), () => { for (let i = -2; i <= 2; i++) k.ball([.0068, .0085, .0165 - Math.abs(i) * .0015], [i * .0078, .004, 0], c, { rot: [0, i * .3, 0], lo: XS }) }); k.ball([.0105, .008, .0105], [.03, roofY(.03) + .002, .026], '#f0a04b', { lo: S }) },
}
// The approved family is one box in many coats: pal (main, door, trim, flag, badge, post), `badge`, `top` and `finish`.
export const LETTERBOXES = {
  coral: { name: 'Coral', badge: 'heart', top: 'flowers', finish: 'plain', pal: { main: '#e2705c', door: '#f08d74', flag: '#ffd36e', badge: '#fff0d6' } },
  sage: { name: 'Sage', badge: 'leaf', top: null, finish: 'band', pal: { main: '#8fb56a', door: '#a8c983', flag: '#e2705c', badge: '#fff0d6' } },
  teal: { name: 'Teal', badge: 'flower', top: 'bird', finish: 'plain', pal: { main: '#4f9c98', door: '#6fb5ae', flag: '#ffd36e', badge: '#ffd9e0' } },
  butter: { name: 'Butter', badge: 'star', top: null, finish: 'stripe', pal: { main: '#f3c766', door: '#f8d88a', flag: '#6fa6c8', badge: '#e2785c' } },
  rose: { name: 'Rose', badge: 'flower', top: 'flowers', finish: 'band', pal: { main: '#e79aa6', door: '#f3b8c0', flag: '#8fb56a', badge: '#fff0d6' } },
  shore: { name: 'Shore', badge: 'fish', top: 'shells', finish: 'stripe', pal: { main: '#7fb2d2', door: '#9cc7e0', flag: '#e2705c', badge: '#fff0d6' } },
  honey: { name: 'Honey', badge: 'bee', top: 'flowers', finish: 'band', pal: { main: '#e2a53e', door: '#f0bd58', flag: '#e2705c', badge: '#f3b94a' } },
  forest: { name: 'Forest', badge: 'leaf', top: 'moss', finish: 'wood', pal: { main: '#b57a48', door: '#cf9558', flag: '#8fb56a', badge: '#cfe0a4' } },
}
for (const [id, v] of Object.entries(LETTERBOXES)) {
  defineProp('letterbox-' + id, { name: v.name + ' letterbox', size: [.17, .33, .16], tags: TAGS, pal: { post: OAK, trim: PALE, ...v.pal }, opts: { badge: v.badge, top: v.top, finish: v.finish, letter: true, flowers: true } }, (k, o) => {
    foot(k, .04, id.length % 3); stake(k, [.018, .19], [0, .09, 0], 'post')
    k.box([.09, .014, .085], [0, .181, 0], 'post', { r: .005, seg: 2 })
    k.add(extrude(archShape(), .118, .008, 9).translate(0, 0, -.064), [0, .197, 0], 'main', { hi: .25 })
    k.add(extrude(archShape(), .008, .009, 9), [0, .197, .06], 'door', { hi: .2 })
    if (o.finish === 'band') for (const z of [-.058, .036]) band(k, z, .011, 'trim')
    if (o.finish === 'stripe') for (const z of [-.056, -.022, .012]) band(k, z, .017, CREAM)
    if (o.finish === 'wood') for (const z of [-.056, .034]) band(k, z, .01, IRON)
    k.ball([.011, .011, .009], [0, .285, .076], 'trim', { lo: S }); slot(k, .245, .075, .05)
    k.within(at(0, .2175, .0792), () => BADGES[o.badge](k))
    if (o.top) TOPS[o.top](k)
    flag(k, .067, .235, -.012)
    if (o.letter) letter(k, -.006, .262, .079, .14)
    if (o.flowers) { flower(k, -.062, .03, .055, '#f7b5c8'); flower(k, -.045, .056, .04, CREAM); flower(k, .058, .038, .046, '#ffd36e') }
  })
}

// ---------- washing line ----------
// a flat piece of washing hung from y = 0, leaning so its hem swings out (sheets ripple too); `patch` lays a printed shape on its front
const LEAN = .17
const billow = (g, x, z = 0, ripple = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = Math.max(0, -p.getY(i)); p.setZ(i, p.getZ(i) + z + v * LEAN + ripple * Math.sin((p.getX(i) + x) * 38) * Math.min(1, v * 12)) } g.computeVertexNormals(); return g }
// (cut into rows first, so long straight sides can bend)
const rows = (w, h, d, cols = 6, n = 7) => new THREE.BoxGeometry(w, h, d, cols, n, 1).translate(0, -h / 2, d / 2)
const cloth = (k, pts, x, c) => k.add(billow(extrude(outline(pts), .006, .004, 4), x), [x, 0, 0], c, { hi: .06, shade: .1 })
const sheet = (k, w, h, x, c) => { const g = soft(rows(w, h, .011)); k.add(billow(g, x, -.002, .005), [x, 0, 0], c, { hi: .06, shade: .1 }) }
const patch = (k, x, y, w, h, c, ripple = 0) => k.add(billow(soft(new THREE.BoxGeometry(w, h, .003, 6, 1, 1).translate(0, y, .0115)), x, 0, ripple), [x, 0, 0], c, { hi: 0, shade: 0, ...N })
const swing = (y) => -y * LEAN + .0135
const pegs = (k, xs) => { for (const x of xs) slab(k, [.009, .03, .017], [x, .004, .004], PALE) }
const dot = (k, x, y, r, c, o = {}) => k.ball([r, r, .0028], [x, y, swing(y)], c, { rot: [LEAN, 0, 0], lo: S, ...N, ...o })
const tee = (w, h) => { const a = w / 2, b = a + .042; return [[-.026, 0], [0, -.024, .026, 0], [a, -.006], [b, -.056], [a + .012, -.076], [a - .004, -.052], [a, -h], [0, -h - .008, -a, -h], [-a + .004, -.052], [-a - .012, -.076], [-b, -.056], [-a, -.006]] }
const LOADS = {
  // the village: a striped tee, a sky towel, a pair of socks, a dotted pillowcase
  village(k) {
    cloth(k, tee(.108, .15), -.33, CREAM); for (const y of [-.062, -.092, -.122]) patch(k, -.33, y, .1, .013, RED); pegs(k, [-.37, -.29])
    sheet(k, .12, .19, -.135, SKY); patch(k, -.135, -.148, .118, .012, CREAM, .005); patch(k, -.135, -.168, .118, .006, CREAM, .005); pegs(k, [-.182, -.088])
    for (const x of [.0, .062]) { cloth(k, [[-.014, 0], [.014, 0], [.014, -.058], [.034, -.07], [.046, -.086, .026, -.092], [-.004, -.088], [-.016, -.084, -.014, -.06]], x, '#f7c35c'); slab(k, [.03, .014, .013], [x, -.006, .004], CREAM); pegs(k, [x]) }
    sheet(k, .15, .122, .205, '#f5a9b8'); for (const [x, y] of [[-.045, -.036], [0, -.066], [.045, -.036], [-.045, -.095], [.045, -.095]]) dot(k, .205 + x, y, .0105, CREAM); pegs(k, [.15, .26])
    cloth(k, [[-.03, 0], [.03, 0], [.034, -.03], [.052, -.045], [.052, -.13], [0, -.142, -.052, -.13], [-.052, -.045], [-.034, -.03]], .365, SAGE); patch(k, .365, -.092, .044, .032, '#b9d896'); pegs(k, [.34, .39])
  },
  // Natsu and Momo's: his tiny acorn top and shorts, her big sun-yellow jacket, a leaf cloth, herbs drying
  forest(k) {
    cloth(k, tee(.078, .1), -.345, '#a8cf74'); dot(k, -.345, -.062, .013, '#c98a4a'); k.ball([.0145, .007, .0036], [-.345, -.05, swing(.05)], DARK, { lo: S, ...N }); pegs(k, [-.37, -.32])
    cloth(k, [[-.04, 0], [.04, 0], [.048, -.075], [.008, -.075], [0, -.04], [-.008, -.075], [-.048, -.075]], -.21, '#d98b58'); pegs(k, [-.24, -.18])
    cloth(k, tee(.13, .185), -.012, '#f7c963'); patch(k, -.012, -.108, .006, .15, '#e0a43c'); for (const y of [-.055, -.095, -.135]) dot(k, .003, y, .006, CREAM); pegs(k, [-.066, .042])
    sheet(k, .125, .125, .182, '#eaf0cf'); for (const [x, y, r] of [[-.03, -.045, .4], [.03, -.04, -.5], [0, -.09, .1]]) { k.ball([.0085, .017, .0028], [.182 + x, y, swing(y)], SAGE, { rot: [LEAN, 0, r], lo: XS, ...N }) } pegs(k, [.135, .229])
    for (const [x, c] of [[.302, '#7fae4f'], [.352, '#a08bd8'], [.402, '#7fae4f']]) { for (let i = 0; i < 6; i++) { const a = i * 1.05; k.ball([.008, .03, .007], [x + Math.sin(a) * .012, -.052 - (i % 2) * .008, Math.cos(a) * .012], i % 2 ? c : '#8fc257', { rot: [Math.cos(a) * -.25, 0, Math.sin(a) * .25], lo: XS, out: i % 2 === 0 }) } k.pill([.0085, .01], [x, -.022, 0], HONEY, { seg: 8, ...N }); rod(k, [x, -.022, 0], [x, .004, 0], .0028, PALE, N) }
  },
}
// (`rope`: the height the cloth hangs from, so it can swing on its own)
export const WASHING = { half: .5, y: .405, sag: .02, rope: .382 }
defineProp('washing-line', { name: 'Washing line', size: [1.12, .5, .26], tags: [...TAGS, 'structure'], opts: { load: 'village', basket: -.12, part: null, shadow: false } }, (k, o) => {
  const { half, y, sag } = WASHING, forest = o.load === 'forest'
  if (o.part !== 'cloth') {
    for (const s of [-1, 1]) {
      k.within(at(s * half, 0, 0), () => {
        foot(k, .046, s + 1); k.pill([.021, .45], [0, .22, 0], forest ? OAK : LIGHT, { taper: -.12, bevel: .05, seg: 10 })
        rod(k, [0, y + .012, -.072], [0, y + .012, .072], .0115, OAK); for (const z of [-1, 1]) k.ball(.0155, [0, y + .012, z * .078], forest ? '#8fb56a' : RED, { lo: S })
        if (forest) { k.ball([.03, .012, .03], [0, .452, 0], '#8b5a34', { lo: S }); k.ball([.021, .02, .021], [0, .445, 0], '#c98a4a', { lo: S }) } else k.ball([.026, .02, .026], [0, .45, 0], RED, { lo: S })
      })
      k.shadow(.13, .13, [s * half, .003, 0])
    }
    bend(k, [[-half, y, 0], [-half * .5, y - sag * .75, 0], [0, y - sag, 0], [half * .5, y - sag * .75, 0], [half, y, 0]], .0042, '#e8d3a8', { n: 20, seg: 5, ...N })
    // the basket waiting under the line, with what is still to hang
    k.within(at(o.basket, 0, .13, .3), () => {
      k.pill([.07, .066], [0, .036, 0], '#c98f4f', { taper: .14, bevel: .15, seg: 14 }); for (const h of [.022, .046]) ring(k, .066 + h * .16, .0045, [0, h, 0], '#e3b272', { rot: [PI / 2, 0, 0], ...N })
      ring(k, .0775, .0075, [0, .068, 0], '#e3b272', { rot: [PI / 2, 0, 0] })
      k.ball([.05, .026, .046], [-.012, .072, 0], forest ? '#f7c963' : '#f5a9b8', { lo: S }); k.ball([.034, .024, .034], [.03, .076, .012], CREAM, { lo: S }); k.ball([.028, .02, .03], [.004, .086, -.024], forest ? SAGE : SKY, { lo: S })
      k.shadow(.19, .19)
    })
  }
  if (o.part !== 'line') k.within(at(0, WASHING.rope, 0), () => LOADS[o.load](k))
})

// ---------- her workbench ----------
defineProp('workbench', { name: 'Workbench', size: [.44, .44, .3], tags: TAGS, opts: { stool: true, shadow: false } }, (k, o) => {
  const W = .4, D = .19, T = .172
  for (const x of [-1, 1]) for (const z of [-1, 1]) stick(k, [.0195, T], [x * (W / 2 - .034), T / 2, z * (D / 2 - .026)], OAK, { hi: .1 })
  for (const z of [-1, 1]) rod(k, [-W / 2 + .04, .052, z * (D / 2 - .026)], [W / 2 - .04, .052, z * (D / 2 - .026)], .0105, LIGHT)
  for (let i = 0; i < 3; i++) k.box([W - .06, .013, .046], [0, .066, -.052 + i * .052], i % 2 ? LIGHT : PALE, { r: .004, seg: 1 })
  // top: three plump planks with a worn front edge
  for (let i = 0; i < 3; i++) k.box([W, .03, D / 3 - .002], [0, T + .012, (i - 1) * D / 3], [LIGHT, '#d9a066', LIGHT][i], { r: .0095, seg: 1, hi: .22 })
  // under it: a crate of branches and a pot of pegs
  k.box([.125, .062, .1], [-.09, .104, 0], '#c08a50', { r: .006, seg: 1 }); for (const y of [.09, .117]) slab(k, [.13, .014, .106], [-.09, y, 0], PALE)
  for (const [x, z, a] of [[-.12, .01, .14], [-.09, -.018, -.1], [-.062, .014, .2]]) k.pill([.0145, .06], [x, .142, z], OAK, { rot: [a, 0, a], seg: 8, bevel: .1 })
  k.pill([.036, .06], [.07, .103, .005], '#7fa9c0', { taper: .1, seg: 12 }); ring(k, .038, .005, [.07, .131, .005], CREAM, { rot: [PI / 2, 0, 0], ...N })
  // the tool board: a rounded back panel with a saw, a mallet and a coil of twine
  const by = .3, bz = -D / 2 + .006
  for (const x of [-1, 1]) stick(k, [.0145, .3], [x * (W / 2 - .03), T + .12, bz], OAK)
  k.box([W - .05, .125, .017], [0, by, bz], '#e3b67c', { r: .008, seg: 2, hi: .1 }); for (const y of [-.0205, .0205]) slab(k, [W - .06, .003, .002], [0, by + y, bz + .0095], LIGHT)
  k.within(at(-.092, by, bz + .018), () => { const s = new THREE.Shape(); s.moveTo(-.052, .012); s.lineTo(.034, .02); s.lineTo(.034, -.016); s.lineTo(-.052, -.001); s.closePath(); k.add(extrude(s, .004, .002, 1), [0, .012, 0], '#c9d3d6', { hi: .3 }); k.box([.026, .044, .013], [.045, .014, .003], RED, { r: .006, seg: 2 }) })
  k.within(new THREE.Matrix4().makeRotationZ(.12).setPosition(.026, by - .004, bz + .02), () => { stick(k, [.0065, .082], [0, -.008, 0], PALE); k.pill([.0165, .05], [0, .036, 0], OAK, { rot: [0, 0, PI / 2], seg: 10 }) })
  ring(k, .0215, .0075, [.112, by + .006, bz + .02], HONEY, {}); ring(k, .0215, .004, [.112, by + .006, bz + .0275], '#ffd98a', N)
  // on top: a birdhouse in the making, a clamp, shavings, a jar of brushes
  const y0 = T + .027
  k.within(at(-.1, y0, .012, .35), () => { k.box([.058, .056, .05], [0, .028, 0], CREAM, { r: .005, seg: 1 }); const g = new THREE.Shape(); g.moveTo(-.027, 0); g.lineTo(.027, 0); g.lineTo(0, .026); g.closePath(); k.add(new THREE.ExtrudeGeometry(g, { depth: .046, bevelEnabled: false }).translate(0, 0, -.023), [0, .055, 0], CREAM, N); for (const s of [-1, 1]) k.box([.05, .009, .066], [s * .02, .072, 0], s < 0 ? SAGE : '#a4c77c', { r: .004, seg: 1, rot: [0, 0, -s * .77] }); k.pill([.0105, .004], [0, .034, .0255], DARK, { rot: [PI / 2, 0, 0], seg: 10, ...N }) })
  k.box([.082, .015, .036], [.022, y0 + .0075, .03], PALE, { r: .004, seg: 1, rot: [0, -.22, 0] }); for (const [x, z, r] of [[-.022, .062, .3], [.064, .07, 1.2], [.0, .078, 2]]) ring(k, .0068, .0022, [x, y0 + .004, z], '#ffe3b0', { rot: [PI / 2 - .5, r, 0], ...N })
  k.pill([.021, .044], [.13, y0 + .022, -.018], '#8fc0c4', { seg: 12, taper: .06 }); for (const [x, z, c, r] of [[-.008, 0, RED, .18], [.007, .006, HONEY, -.16], [.002, -.008, SKY, .03]]) { rod(k, [.13 + x, y0 + .034, -.018 + z], [.13 + x - r * .055, y0 + .078, -.018 + z], .0036, PALE, N); k.ball([.0062, .0105, .0062], [.13 + x - r * .063, y0 + .083, -.018 + z], c, { lo: XS }) }
  k.within(at(.176, T + .01, D / 2 - .034), () => { k.box([.03, .044, .036], [0, .012, .014], IRON, { r: .006, seg: 1 }); k.box([.034, .036, .012], [0, .02, .042], '#8b766c', { r: .004, seg: 1 }); rod(k, [-.022, .012, .056], [.022, .012, .056], .0042, PALE) })
  if (o.stool) k.within(at(-.035, 0, .19, .3), () => { k.pill([.052, .022], [0, .096, 0], '#d9a066', { seg: 16, bevel: .4 }); ring(k, .032, .002, [0, .1075, 0], LIGHT, { rot: [PI / 2, 0, 0], ...N }); for (let i = 0; i < 3; i++) { const a = i * 2.094; rod(k, [Math.sin(a) * .03, .088, Math.cos(a) * .03], [Math.sin(a) * .044, .008, Math.cos(a) * .044], .0098, OAK) } k.shadow(.13, .13) })
  stick(k, [.0095, W - .02], [0, .375, bz], RED, { rot: [0, 0, PI / 2] }); for (const x of [-1, 1]) k.ball(.0175, [x * (W / 2 - .03), .392, bz], RED, { lo: S })
  k.shadow(W * 1.2, D * 1.35)
})

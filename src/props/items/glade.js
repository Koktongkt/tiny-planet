// The toadstool glade's own pieces (docs/toadstool-glade.md): toadstools from buttons up to the big one she can bounce on, a hollow mossy
// log to sit on, an old stump, and the shelf mushrooms and lilac bonnets she picks. Room units, front = +z, base on y = 0.
import * as THREE from 'three'
import { defineProp } from '../kit.js'

const PI = Math.PI, UP = new THREE.Vector3(0, 1, 0)
const PAL = { lilac: '#a98add', lilac2: '#c3a2e6', veil: '#efe2fb', pore: '#d9c3e6', red: '#e4574b', orange: '#ec8f4a', cream: '#f0d9b4', spot: '#fff4e2', stem: '#fbeed6', gill: '#f2d2ac', fold: '#dcae84', bark: '#9a6d4f', bark2: '#87593f', cut: '#ecd0a0', ring: '#c99f6b', hole: '#5b3d2e', moss: '#93b450', moss2: '#7da144', moss3: '#abc764', shelf: '#eea65c', shelf2: '#f7d6a0' }
const prop = (id, name, size, build, opts) => defineProp(id, { name, size, tags: ['outdoor'], pal: PAL, fit: true, opts: { shadow: false, ...opts } }, build)
const lathe = (points, around) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), around)
const wave = (i) => Math.sin(i * 12.9898) * .5 + .5 // a steady 0..1 for part i

// ---- toadstools: cap radius 1 and height 1, scaled by each kind ----
// the cap's side, from its rolled rim to the crown: how plump (1 a flat parasol, 3 a dome) comes from the kind's own radius and height
const RIM = [[.9, .0], [.98, .03], [1, .12]]
const side = (n) => Array.from({ length: n }, (_, i) => { const a = (i + 1) / n * PI / 2; return [Math.cos(a), .12 + .88 * Math.sin(a)] })
const CAP = [[18, 7], [12, 4], [9, 3]].map(([around, up]) => lathe([...RIM, ...side(up).map(([x, y]) => [Math.max(0, x), y])], around))
const UNDER = [18, 12, 9].map(n => lathe([[.12, .16], [.5, .12], [.9, 0]], n))
const STEM = [12, 8, 6].map(n => lathe([[1.25, 0], [1.32, .1], [1.05, .3], [.86, .65], [.82, 1]], n))
const DOT = new THREE.SphereGeometry(1, 8, 5), FOLD = new THREE.BoxGeometry(1, 1, 1)
/** a kind of toadstool: cap radius, cap height, stem height, stem radius, how many spots */
export const KINDS = {
  round: { r: .072, h: .07, stem: .085, w: .021, spots: 9 }, // a plump dome
  parasol: { r: .09, h: .036, stem: .145, w: .0135, spots: 8 }, // tall and slim with a wide, flat cap
  button: { r: .036, h: .042, stem: .03, w: .015, spots: 5 },
  big: { r: .2, h: .105, stem: .15, w: .062, spots: 15 }, // the one she can bounce on
}
// cream spots, biggest near the crown, pressed flat against the cap: one matrix for each
function spotsOf(kind, turn) {
  const { r, h, stem, spots } = KINDS[kind], top = stem - h * .14
  return Array.from({ length: spots }, (_, i) => {
    const u = i ? .3 + .56 * Math.sqrt(i / spots) : .06, a = i * 2.4 + turn, q = u * PI / 2, x = Math.sin(q), y = .12 + .88 * Math.cos(q)
    const n = new THREE.Vector3(Math.sin(a) * x / r, Math.cos(q) / h, Math.cos(a) * x / r).normalize(), s = r * (.2 - .09 * u + .035 * wave(i))
    return new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(a) * x * r, top + y * h, Math.cos(a) * x * r), new THREE.Quaternion().setFromUnitVectors(UP, n), new THREE.Vector3(s, s * .3, s))
  })
}
/** the parts of a toadstool that shine at night, as [geometry, matrix, strength]: cap, gills and spots, a hair outside the painted ones */
export function shiningParts({ kind = 'round', tier = 1, lean = 0, turn = 0 }) {
  const { r, h, stem } = KINDS[kind], top = stem - h * .14, tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, turn, 0, 'YXZ'))
  const at = (y, s) => tilt.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)).scale(new THREE.Vector3(r * s, h * s, r * s))
  return [[CAP[tier], at(top, 1.015), .3], [UNDER[tier], at(top - .001, .99), .8], ...spotsOf(kind, turn).map(m => [DOT, tilt.clone().multiply(m).scale(new THREE.Vector3(1.04, 1.4, 1.04)), .75])]
}
/** one toadstool at the builder's place. o: kind, c (cap colour), tier 0 close to 2 far, lean, part 'cap' or 'stem' for only that half */
export function toadstool(k, { kind = 'round', c = 'red', tier = 0, lean = 0, turn = 0, part } = {}) {
  const { r, h, stem, w } = KINDS[kind], top = stem - h * .14
  k.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, turn, 0, 'YXZ')), () => {
    if (part !== 'cap') {
      k.add(STEM[tier], [0, 0, 0], 'stem', { scale: [w, stem, w], shade: .2 })
      if (tier < 2) k.add(UNDER[tier], [0, top, 0], 'gill', { scale: [r, h, r], out: false, shade: 0, hi: 0 })
      if (!tier && kind !== 'button') {
        for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; k.add(FOLD, [Math.sin(a) * r * .52, top + h * .085, Math.cos(a) * r * .52], 'fold', { scale: [r * .025, h * .05, r * .66], rot: [.13 * h / r, a, 0], order: 'YXZ', out: false, shade: 0 }) }
        k.ring(w * 1.02, w * .2, [0, stem * .62, 0], 'spot', { rot: [PI / 2, 0, 0], out: false }) // the little skirt
      }
    }
    if (part === 'stem') return
    k.add(CAP[tier], [0, top, 0], c, { scale: [r, h, r], hi: .2, shade: .16 })
    if (tier === 2) return
    for (const m of spotsOf(kind, turn)) k.within(m, () => k.add(DOT, [0, 0, 0], 'spot', { out: false, shade: 0 }))
  })
}
prop('toadRound', 'Round toadstool', [.15, .16, .15], (k, o) => toadstool(k, { kind: 'round', ...o }))
prop('toadParasol', 'Tall toadstool', [.18, .18, .18], (k, o) => toadstool(k, { kind: 'parasol', ...o }))
prop('toadButton', 'Button toadstool', [.08, .08, .08], (k, o) => toadstool(k, { kind: 'button', ...o }))
prop('toadBig', 'Big bouncy toadstool', [.4, .26, .4], (k, o) => toadstool(k, { kind: 'big', ...o }))

// ---- old wood ----
const mossAt = (k, x, y, z, s, i, flat = .5) => k.ball([s, s * flat, s * .85], [x, y, z], ['moss', 'moss2', 'moss3'][i % 3], { hi: .22, lo: [8, 5] })
// a shelf fungus on a wall: half a disc with a pale edge, facing azimuth a
const SHELF = new THREE.SphereGeometry(1, 12, 5, 0, PI * 2, 0, PI / 2)
const shelf = (k, x, y, z, a, s) => { k.add(SHELF, [x, y, z], 'shelf', { scale: [s, s * .42, s * .8], rot: [0, a, 0], hi: .2 }); k.add(SHELF, [x, y - s * .03, z], 'shelf2', { scale: [s * 1.05, s * .16, s * .85], rot: [0, a, 0], out: false }) }
const HOLLOW = lathe([[.62, .38], [.68, .485], [.8, .5], [.94, .5], [1, .46], [1.02, .2], [.97, 0], [1.03, -.25], [1, -.46], [.95, -.5], [0, -.5]].reverse(), 16)
const DARK = lathe([[0, 0], [.7, 0], [.7, .13]], 14)
prop('gladeLog', 'Hollow mossy log', [.78, .24, .24], k => {
  const r = .098, l = .74, lie = { rot: [0, 0, -PI / 2] }
  k.add(HOLLOW, [0, r * .93, 0], 'bark', { ...lie, scale: [r, l, r], shade: .22 })
  k.add(new THREE.CylinderGeometry(.99, .99, 1, 16), [l * .4995, r * .93, 0], 'hole', { ...lie, scale: [r * .68, .002, r * .68], out: false })
  k.add(DARK, [l * .36, r * .93, 0], 'hole', { ...lie, scale: [r * .9, l * .1, r * .9], out: false })
  k.ring(r * .81, r * .13, [l * .497, r * .93, 0], 'cut', { rot: [0, PI / 2, 0], out: false })
  k.add(new THREE.CylinderGeometry(1, 1, 1, 16), [-l * .503, r * .93, 0], 'cut', { ...lie, scale: [r * .86, .006, r * .86], out: false, shade: 0 })
  for (const q of [.66, .42, .18]) k.ring(r * q, .0028, [-l * .508, r * .93, 0], 'ring', { rot: [0, PI / 2, 0], out: false })
  for (let i = 0; i < 9; i++) { const a = i * 2.1, x = (wave(i) - .5) * l * .8; k.box([.09 + .05 * wave(i + 3), .007, .01], [x, r * (.93 + Math.sin(a) * .97), Math.cos(a) * r * .97], 'bark2', { r: .003, seg: 1, rot: [-a, 0, 0], out: false }) } // furrows
  // moss lies along the back and leaves the middle bare enough to sit on
  for (let i = 0; i < 17; i++) { const x = -l * .47 + i * l * .053, mid = Math.abs(x) < .1; mossAt(k, x, r * (mid ? 1.72 : 1.8), (wave(i) - .62) * r * (mid ? .9 : .8) - (mid ? .03 : 0), .036 + .022 * wave(i + 7), i, mid ? .34 : .5) }
  for (const [x, z, s] of [[-.3, .062, .034], [.27, .066, .038], [.2, -.07, .034]]) mossAt(k, x, r * 1.5, z, s, 1, .8)
  k.add(new THREE.CylinderGeometry(1, 1.2, 1, 9), [-.19, r * 1.55, -.05], 'bark', { scale: [.022, .14, .022], rot: [-.55, 0, .35] }); k.add(new THREE.CylinderGeometry(1, 1, 1, 10), [-.215, r * 1.55 + .062, -.086], 'cut', { scale: [.019, .006, .019], rot: [-.55, 0, .35], out: false })
  for (const [x, z, a] of [[.36, .11, .4], [-.33, .11, -.3], [-.02, -.12, 3]]) for (let i = 0; i < 4; i++) k.ball([.017, .036, .008], [x + Math.sin(a + i * 1.6) * .022, .03, z + Math.cos(a + i * 1.6) * .022], i % 2 ? 'moss2' : 'moss3', { rot: [.62, a + i * 1.6, 0], order: 'YXZ', lo: [7, 5] })
})
// the stump's trunk flares into six soft roots
const ROOTED = lathe([[1.42, 0], [1.4, .07], [1.18, .2], [1.03, .4], [.97, .7], [1, .97], [.93, 1], [0, 1]], 30)
{ const p = ROOTED.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), low = Math.max(0, 1 - y / .5) ** 2, f = 1 + low * .34 * Math.cos(Math.atan2(x, z) * 6 + .8) + low * .1 * Math.cos(Math.atan2(x, z) * 2); p.setX(i, x * f); p.setZ(i, z * f) }
  ROOTED.computeVertexNormals() }
prop('gladeStump', 'Mossy stump', [.32, .24, .32], k => {
  const r = .115, h = .17
  k.add(ROOTED, [0, 0, 0], 'bark', { scale: [r, h, r], shade: .26 })
  k.add(new THREE.CylinderGeometry(1, 1, 1, 16), [0, h + .001, 0], 'cut', { scale: [r * .86, .006, r * .86], out: false, shade: 0 })
  for (const q of [.68, .45, .2]) k.ring(r * q, .003, [.006, h + .005, 0], 'ring', { rot: [PI / 2, 0, 0], out: false })
  for (let i = 0; i < 8; i++) { const a = 2.2 + i * .36; mossAt(k, Math.sin(a) * r * .9, h - .004 - .02 * (i % 2), Math.cos(a) * r * .9, .034 + .014 * wave(i), i, .55) }
  k.within(new THREE.Matrix4().makeTranslation(-.035, h, -.03), () => toadstool(k, { kind: 'button', c: 'orange', lean: -.12 }))
  k.within(new THREE.Matrix4().makeTranslation(.02, h, -.055), () => toadstool(k, { kind: 'button', c: 'red', lean: .1, turn: 2 }))
})
// what she can pick: three shelf mushrooms growing out of the wood behind them (z = 0), and a clump of bonnets
// rim: a flat plate in each one's edge instead, which the find cue widens past it. An ink hull would sit inside the wood behind
const PLATE = new THREE.RingGeometry(.5, 1, 16).rotateX(-PI / 2); { const p = PLATE.attributes.position, i = [...PLATE.index.array]
  p.array.forEach((_, j) => { PLATE.attributes.normal.array[j] = p.array[j] }); PLATE.setIndex([...i, ...i.reverse()]) }
prop('gladeShelf', 'Shelf mushrooms', [.16, .1, .07], (k, { rim }) => { for (const [x, y, z, a, s] of [[-.012, .012, 0, 0, .046], [.046, .046, -.004, .3, .037], [-.038, .07, -.006, -.3, .03]])
  if (rim) k.add(PLATE, [x, y, z], 'shelf2', { scale: [s, s, s * .8], rot: [0, a, 0] }); else shelf(k, x, y, z, a, s) }, { rim: false })
// a lilac bonnet: a tall bell cap on a slim, bent stem (radius 1, height 1, scaled by each)
const BELL = [[0, 1.04], [.14, .97], [.4, .8], [.68, .58], [.9, .32], [1, .06]]
const FLECK = new THREE.SphereGeometry(1, 6, 4)
const HOOD = lathe([[.9, -.02], ...BELL.map(([y, x]) => [x, y]), [0, 1.01]], 12), HOOD_UNDER = lathe([[.1, .3], [.9, -.02]], 12), STALK = lathe([[1.5, 0], [1.4, .12], [1, .5], [.9, 1]], 7)
const hoodAt = (y) => { const i = Math.max(1, BELL.findIndex(b => y <= b[0])), [a, p] = BELL[i - 1], [b, q] = BELL[i]; return p + (q - p) * (y - a) / (b - a) }
function bonnet(k, x, z, h, r, lean, c, dots) {
  const H = r * 1.6
  k.within(new THREE.Matrix4().makeRotationZ(lean).setPosition(x, 0, z), () => {
    k.add(STALK, [0, 0, 0], 'stem', { scale: [r * .17, h + H * .3, r * .17], shade: .2 })
    k.add(HOOD_UNDER, [0, h, 0], 'pore', { scale: [r, H, r], out: false, shade: 0, hi: 0 })
    k.add(HOOD, [0, h, 0], c, { scale: [r, H, r], hi: .2, shade: .18 })
    k.add(new THREE.TorusGeometry(1, .055, 4, 14).rotateX(PI / 2), [0, h + H * .04, 0], 'veil', { scale: r, out: false })
    for (let i = 0; i < dots; i++) { const u = .2 + .55 * ((i * .618) % 1), a = i * 2.4 + .4, q = r * hoodAt(u), s = r * (.13 - .05 * u); k.add(FLECK, [Math.sin(a) * q, h + H * u, Math.cos(a) * q], 'veil', { scale: [s, s * 1.15, s * .4], rot: [-.5, a, 0], order: 'YXZ', out: false, shade: 0 }) }
  })
}
prop('gladeBonnet', 'Lilac bonnets', [.17, .17, .1], k => { bonnet(k, -.012, 0, .078, .046, .1, 'lilac', 9); bonnet(k, .043, .02, .042, .031, -.22, 'lilac2', 6); bonnet(k, -.062, .024, .026, .022, .3, 'lilac2', 5) })

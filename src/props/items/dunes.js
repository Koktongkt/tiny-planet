// The sandy coast's own pieces (docs/sandy-coast.md): beach grass and sea holly for the dunes, a run of old sand fence, and what somebody
// left on the beach. Room units, base on y = 0. The plants take a `tier` (0 close, 1 middle, 2 far) like the vegetation kit's.
import * as THREE from 'three'
import { bakeShape, defineProp } from '../kit.js'

const { sin, cos, sqrt, abs, PI } = Math
const PAL = { blade: '#a9bd6c', blade2: '#c3cc82', blade3: '#8fae62', blade4: '#d8d79a', stem: '#cfc98a', ear: '#ead9a0',
  holly: '#a9c5bd', frill: '#b8d3dc', stalk: '#8fb0b4', bloom: '#7d93dc', slat: '#c4a177', slat2: '#d3b48c', wire: '#9c7a58',
  sand: '#efd6a0', sand2: '#e3c386', pole: '#8a6a4c', flag: '#e2654f', shell: '#f6d3c2', shell2: '#fdf0e4', pail: '#6fb1c9', rim: '#fff3dc', heap: '#f3dfb0', dollar: '#fbeedd', dent: '#d9a98f' }
const prop = (id, name, size, build, opts) => defineProp(id, { name, size, tags: ['outdoor'], pal: PAL, opts: { shadow: false, ...opts } }, build)

// a flat blade that arches over, seen from both sides
const BLADE = n => bakeShape('marramBlade' + n, () => {
  const P = [], I = []
  for (let i = 0; i <= n; i++) { const t = i / n, w = .006 * (1 - t) ** .7, b = t * t * .28; P.push(-w, t, b, w, t, b) }
  for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g
})
// a small folded leaf along +z, and a thin stem, for the plants that repeat by the dozen
const LEAF = () => bakeShape('hollyLeaf', () => { const g = new THREE.SphereGeometry(1, 6, 3); g.scale(.5, .1, .5).translate(0, 0, .5); return g })
const STEM = () => bakeShape('duneStem', () => new THREE.CylinderGeometry(.7, 1, 1, 4, 1, true).translate(0, .5, 0))
const BLADES = ['blade', 'blade2', 'blade3', 'blade4']
// no ink: an outline round blades this thin would turn the tuft dark
prop('marram', 'Beach grass', [.22, .24, .22], (k, { tier, ears }) => {
  const n = [17, 11, 7][tier], wide = [1.5, 2.1, 3.2][tier]
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = .035 * sqrt(i / n), h = .2 * (.7 + .4 * abs(sin(i * 7.1)))
    k.add(BLADE([5, 3, 2][tier]), [sin(a) * q, -.01, cos(a) * q], BLADES[i % 4], { scale: [wide, h, h * (.5 + .5 * abs(sin(i * 3)))], rot: [0, a, 0], out: false }) }
  if (ears && tier < 2) for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1, rot = [cos(a) * .22, 0, -sin(a) * .22]
    k.add(STEM(), [sin(a) * .01, 0, cos(a) * .01], 'stem', { out: false, scale: [.003, .25, .003], rot }); k.ball([.009, .034, .009], [sin(a) * .066, .255, cos(a) * .066], 'ear', { out: false, rot, lo: [6, 4] }) }
}, { tier: 0, ears: false })

const leaf = (k, pos, l, a, up, name, w, out) => k.add(LEAF(), pos, name, { out, scale: [l * w, l, l], rot: [-up, a, 0], order: 'YXZ' })
// tall: the ones she picks stand higher and wider than those around them
const holly = (k, { tier = 0, tall = 1 }) => {
  const heads = tall > 1 ? 7 : [5, 5, 3][tier], frill = tall > 1 ? 9 : [7, 5, 0][tier], long = tall > 1 ? .058 : .035
  for (let i = 0; i < [6, 5, 4][tier]; i++) leaf(k, [sin(i) * .01, .006, cos(i) * .01], .085, i * 1.05, .7, 'holly', .5, tier < 2)
  for (let i = 0; i < heads; i++) {
    const a = i * (tall > 1 ? 1.047 : 1.26), q = i ? .036 * tall : 0, h = (i ? .1 + .012 * (i % 2) * (tall > 1) : .145) * tall, x = sin(a) * q * 1.4, z = cos(a) * q * 1.4
    if (tier < 2) k.add(STEM(), [0, 0, 0], 'stalk', { out: false, scale: [.0035, h, .0035], rot: [z / h, 0, -x / h] })
    for (let j = 0; j < frill; j++) leaf(k, [x, h - .006, z], long * (1 - .18 * (j % 2) * (tall > 1)), j * 2 * PI / frill, tall > 1 ? .3 + .35 * (j % 2) : .4, 'frill', tall > 1 ? .26 : .36, tier < 1)
    k.ball([.0145, .02, .0145], [x, h + .012, z], 'bloom', { lo: [[9, 7], [6, 5], [5, 4]][tier] })
  }
}
prop('seaHolly', 'Sea holly', [.2, .18, .2], holly, { tier: 0 })
prop('seaHollyTall', 'Tall sea holly to pick', [.28, .26, .28], k => holly(k, { tall: 1.4 }))

prop('duneFence', 'Sand fence', [.54, .27, .05], (k, { seed }) => {
  const n = 7
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .075, lean = .1 * sin(i * 2.7 + seed), h = .24 + .03 * sin(i * 4 + seed)
    k.box([.034, h, .012], [x + lean * h * .4, h * .42, 0], i % 2 ? 'slat2' : 'slat', { r: .004, seg: 1, rot: [.06 * sin(i * 5), 0, -lean], shade: .15 }) }
  for (const y of [.075, .165]) k.stick([.0045, n * .075], [0, y, .01], 'wire', { rot: [0, 0, PI / 2], out: false })
}, { seed: 0 })

const DRUM = () => bakeShape('sandDrum', () => new THREE.CylinderGeometry(.82, 1, 1, 14))
// part: the whole castle, only the 'sand' or only the 'flag' (she builds it in goes: world/BeachPlay.jsx)
prop('sandcastle', 'Sandcastle', [.4, .3, .4], (k, { part }) => {
  const tower = (x, z, r, h) => {
    k.add(DRUM(), [x, h / 2, z], 'sand', { scale: [r, h, r] }); k.ring(r * .84, .006, [x, h, z], 'sand2', { rot: [PI / 2, 0, 0], out: false })
    for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.box([r * .32, r * .3, r * .26], [x + sin(a) * r * .68, h + r * .12, z + cos(a) * r * .68], 'sand', { r: r * .05, seg: 1, rot: [0, a, 0] }) }
  }
  if (part !== 'flag') {
    tower(0, 0, .058, .17)
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, b = a + PI / 4; tower(sin(b) * .1, cos(b) * .1, .04, .1); k.box([.1, .06, .03], [sin(a) * .073, .035, cos(a) * .073], 'sand2', { r: .006, seg: 1, rot: [0, a, 0] }) }
    k.ball([.014, .012, .008], [0, .06, .118], 'shell', { out: false })
  }
  if (part !== 'sand') { k.stick([.0035, .12], [0, .23, 0], 'pole', { out: false }); k.box([.055, .032, .004], [.028, .272, 0], 'flag', { r: .001, seg: 1 }) }
}, { part: 'all' })
prop('sandHeap', 'Heap of damp sand', [.4, .08, .4], k => {
  k.ball([.2, .035, .2], [0, 0, 0], 'sand', { out: false, lo: [18, 7] })
  for (const [x, z, r] of [[-.015, .01, .085], [.075, -.03, .055], [-.07, -.05, .05], [.03, .075, .045]]) k.ball([r, r * .72, r], [x, .014, z], r > .06 ? 'sand' : 'sand2', { lo: [12, 7] })
})
// ---- what she picks. rim: nothing but the outline that shows while she could pick them (world/growing.jsx) ----
const BLADE3 = () => bakeShape('marramBlade3', () => { // the same arching blade, but solid, so it can have an outline
  const n = 5, P = [], I = []
  for (let i = 0; i <= n; i++) { const t = i / n, w = .006 * (1 - t) ** .7, b = t * t * .28; P.push(-w, t, b, w, t, b, 0, t - .1 * w, b - w * .9) }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 3 + j, b = i * 3 + (j + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3) }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g
})
prop('marramTall', 'Tall beach grass to pick', [.28, .34, .28], (k, { rim }) => {
  for (let i = 0; i < 19; i++) { const a = i * 2.4, q = .04 * sqrt(i / 19), h = .27 * (.7 + .4 * abs(sin(i * 7.1)))
    k.add(BLADE3(), [sin(a) * q, -.01, cos(a) * q], BLADES[i % 4], { scale: [1.7, h, h * (.4 + .4 * abs(sin(i * 3)))], rot: [0, a, 0], out: rim }) }
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 1, rot = [cos(a) * .2, 0, -sin(a) * .2]
    if (!rim) k.add(STEM(), [sin(a) * .01, 0, cos(a) * .01], 'stem', { out: false, scale: [.0035, .33, .0035], rot }); k.ball([.011, .042, .011], [sin(a) * .078, .335, cos(a) * .078], 'ear', { out: rim, rot, lo: [7, 5] }) }
}, { rim: false })
prop('sandDollar', 'Sand dollar on the sand', [.11, .03, .11], k => {
  k.within(new THREE.Matrix4().makeRotationX(.16), () => {
    k.ball([.052, .013, .052], [0, .012, 0], 'dollar', { lo: [18, 8] }); k.ball([.034, .006, .034], [0, .022, 0], 'rim', { lo: [14, 6], out: false })
    for (let i = 0; i < 5; i++) { const a = i * PI * .4; k.ball([.0055, .002, .0125], [sin(a) * .018, .0265, cos(a) * .018], 'dent', { rot: [.1, a, 0], lo: [7, 4], out: false }) }
  })
})
prop('beachPail', 'Pail and spade', [.18, .1, .12], k => {
  k.add(bakeShape('beachPail', () => new THREE.CylinderGeometry(1, .72, 1, 14)), [0, .038, 0], 'pail', { scale: [.05, .075, .05] }); k.ring(.05, .006, [0, .076, 0], 'rim', { rot: [PI / 2, 0, 0], out: false })
  k.ball([.044, .022, .044], [0, .07, 0], 'heap', { out: false }); k.stick([.006, .12], [.1, .02, .02], 'flag', { rot: [0, .5, PI / 2 - .15] })
})
prop('beachShell', 'Scallop on the sand', [.06, .02, .05], k => {
  for (let i = 0; i < 5; i++) k.ball([.009, .008, .024], [(i - 2) * .0095, .009, -.003 * (i - 2) ** 2], i % 2 ? 'shell' : 'shell2', { rot: [0, (i - 2) * -.28, 0], lo: [7, 5], out: i % 2 === 0 })
})

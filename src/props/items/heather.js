// The heather rocks' own pieces (docs/heather-rocks.md): soft stones stacked by hand, two of the stacks tall enough to climb, and the
// hillside's plants. Room units, base on y = 0. The plants take a `tier` (0 close, 1 middle, 2 far) like the vegetation kit's.
import * as THREE from 'three'
import { bakeShape, defineProp } from '../kit.js'

const { sin, cos, sqrt, abs, sign, PI } = Math, UP = [1, 1, 1]
const PAL = { rock: '#aaa595', rock2: '#b7b1a1', rock3: '#9d988a', rock4: '#c0b9a7', moss: '#8fa84e', moss2: '#aabf62', leaf: '#6b8c4a', leaf2: '#7a9a52', stem: '#6f9a4a', blade: '#6fa04c', bell: '#7f8fe4', bell2: '#98a7f0',
  lilac: '#b48ad4', lilac2: '#cfa6e3', lilac3: '#9b72bd', lilac4: '#d9b8ea', pink: '#e59ac0', pink2: '#f2b9d3', pink3: '#d27fa9', pink4: '#f7cfe0', white: '#fdf8f6', white2: '#f1e6ee', ribbon: '#e8604c', bush: '#6f9348', bush2: '#5f8443', gorse: '#f4cf55', gorse2: '#fbe08a', berry: '#f6a93d', berry2: '#fbc05c', berry3: '#ee9430', cloud: '#7faa52', cloud2: '#6c9947' }
const prop = (id, name, size, build, opts) => defineProp(id, { name, size, tags: ['outdoor'], pal: PAL, opts: { shadow: false, ...opts } }, build)
const lathe = (points, around) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), around)
const at = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...UP))

// ---- soft stones: a rounded box with a few slow dents, radius 1. `sq` is how boxy it is (1 a ball) ----
function dent(g, seed, sq) {
  const p = g.attributes.position, v = new THREE.Vector3(), box = q => sign(q) * abs(q) ** sq
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const l = v.length(); v.divideScalar(l)
    const d = l * (1 + .06 * sin(v.x * 3.1 + seed * 2) * cos(v.z * 2.7 + seed) + .05 * sin(v.y * 3.3 + v.x * 2 + seed * 3) + .035 * sin(v.z * 5 + seed * 5))
    p.setXYZ(i, box(v.x) * d, box(v.y) * d, box(v.z) * d)
  }
  g.computeVertexNormals(); return g
}
const lump = (seed, sq, fine) => bakeShape(`heathStone${seed}/${sq}/${fine}`, () => dent(fine ? new THREE.SphereGeometry(1, 24, 14) : new THREE.SphereGeometry(1, 13, 8), seed, sq))
// its moss: the same stone's skin, a little thicker, from the top down to a wavy hem
const skin = (seed, sq, wide) => bakeShape(`heathMoss${seed}/${sq}/${wide}`, () => {
  const P = [], I = [], n = 40, rows = [[0, 1.06], [.35, 1.07], [.7, 1.075], [.95, 1.06], [1, 1.02], [1, .97]]
  for (const [u, k] of rows) for (let i = 0; i <= n; i++) {
    const a = i / n * PI * 2, t = u * (.33 + .075 * sin(a * 3 + seed) + .05 * sin(a * 5 + seed * 2) + .03 * sin(a * 8 + seed)) * PI * wide
    P.push(sin(t) * sin(a) * k, cos(t) * k, sin(t) * cos(a) * k)
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1) }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I)
  return dent(g, seed, sq)
})
const ROCK = ['rock', 'rock2', 'rock3', 'rock4'], SQ = .72
/** a stone with its middle at [x,y,z], half sizes [a,h,b]; moss is how far down the moss hangs (1 to about the middle) */
function stone(k, seed, [x, y, z], [a, h, b], { moss = 0, tilt = [0, 0], fine = true } = {}) {
  k.within(at(x, y, z, tilt[0], seed, tilt[1]), () => {
    k.add(lump(seed, SQ, fine), [0, 0, 0], ROCK[seed % 4], { scale: [a, h, b], shade: .26, hi: .14 })
    if (!moss) return
    k.add(skin(seed, SQ, moss), [0, 0, 0], 'moss', { scale: [a, h, b], hi: .25, shade: .1 })
    for (let j = 0; j < 4; j++) { const t = j * 1.7 + seed, q = .35 + .12 * j; k.ball([a * .13 + .008, h * .1 + .006, b * .12 + .008], [sin(t) * a * q, h * (1.04 - q * q * .35), cos(t) * b * q], 'moss2', { lo: [8, 5], out: false }) }
  })
}
// Slabs piled up, and three lower stones round the side and the back that she hops up by (heatherLayout.js CLIMB holds their tops).
prop('heathTor', 'Tall stone stack', [1.2, .96, 1.1], k => {
  stone(k, 1, [0, .15, 0], [.4, .2, .36]); stone(k, 2, [-.03, .4, .02], [.33, .115, .3], { tilt: [.04, .05] }); stone(k, 3, [.03, .575, -.01], [.37, .09, .31], { tilt: [-.04, -.06], moss: .99 })
  stone(k, 5, [-.02, .72, .01], [.28, .08, .25], { tilt: [.05, .03] }); stone(k, 7, [.02, .855, 0], [.34, .085, .29], { moss: .95 })
  stone(k, 4, [.56, .08, .2], [.2, .115, .18], { moss: .9 }); stone(k, 6, [.48, .19, -.24], [.2, .22, .19], { moss: .9 }); stone(k, 10, [.08, .32, -.42], [.21, .34, .18], { moss: .7 })
  stone(k, 8, [-.44, .12, .12], [.2, .17, .2], { moss: .95 }); stone(k, 9, [-.2, .07, .4], [.13, .09, .12], { fine: false }); stone(k, 11, [.2, .06, .42], [.1, .075, .09], { moss: .8, fine: false })
})
prop('heathStack', 'Small stone stack', [.7, .47, .5], k => {
  stone(k, 3, [0, .1, 0], [.24, .14, .22]); stone(k, 6, [.02, .275, 0], [.27, .075, .22], { tilt: [.03, -.07] }); stone(k, 1, [-.01, .4, 0], [.2, .065, .18], { moss: .95, tilt: [0, .05] }); stone(k, 9, [.27, .055, .1], [.11, .08, .1], { moss: .85, fine: false })
})
prop('heathPebbles', 'Hillside pebbles', [.2, .1, .2], (k, o) => [[0, 0, .07], [.09, .04, .045], [-.04, .09, .035]].forEach(([x, z, s], i) => stone(k, i + 2 + o.seed % 5, [x, s * .55, z], [s, s * .75, s * .9], { moss: i ? 0 : .8, fine: false })), { seed: 0 })

// ---- heather: a low green cushion crowded with little flower spikes, lighter in shape the further away ----
const SPIKE = () => bakeShape('heathSpike', () => lathe([[.45, 0], [.95, .14], [.68, .27], [1, .42], [.7, .56], [.76, .68], [.42, .86], [.02, 1]], 5))
const SPIKE_LO = () => bakeShape('heathSpikeLo', () => lathe([[.6, 0], [.95, .35], [.7, .65], [.02, 1]], 4))
const COUNT = [32, 20, 9], LUMPS = [7, 4, 1]
const LILAC = ['lilac', 'lilac2', 'lilac3', 'lilac4'], PINK = ['pink', 'pink2', 'pink3', 'pink4']
// rim: only the spikes, inked: nothing but the outline that shows while she could pick them (world/growing.jsx)
function heather(k, { tier = 0, tall = 1, cols = LILAC, rim = false }) {
  const n = COUNT[tier], lumps = LUMPS[tier]
  if (rim) ; else if (lumps === 1) k.ball([.19, .1, .19], [0, .03, 0], 'leaf', { lo: [7, 4] })
  else for (let i = 0; i < lumps; i++) { const a = i * 2 * PI / (lumps - 1), q = i ? .105 : 0; k.ball([.092, .066, .088], [sin(a) * q, .04 + (i ? 0 : .018), cos(a) * q], i % 2 ? 'leaf2' : 'leaf', { lo: tier ? [7, 5] : [9, 6] }) }
  const wide = [.0165, .022, .046][tier]
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 1, q = .18 * sqrt((i + .4) / n), h = (.082 + .026 * abs(sin(i * 5.3 + 1))) * tall * (tier === 2 ? .92 : 1), t = q * 3.4
    k.add(tier ? SPIKE_LO() : SPIKE(), [sin(a) * q, .088 - q * q * 1.7, cos(a) * q], cols[(i * 7) % cols.length], { scale: [wide, h, wide], rot: [cos(a) * t, 0, -sin(a) * t], out: rim, shade: .12 })
  }
}
prop('heathHeather', 'Heather', [.42, .19, .42], (k, o) => heather(k, { tier: o.tier, cols: o.pink ? PINK : LILAC }), { tier: 0, pink: false })
// the ones she picks stand taller than the drift around them
prop('heathSprigs', 'Tall heather to pick', [.4, .26, .4], (k, { rim }) => heather(k, { rim, tall: 1.5, cols: ['lilac2', 'lilac', 'pink2', 'lilac3'] }), { rim: false })
prop('heathWhite', 'White heather', [.4, .26, .4], (k, { rim }) => heather(k, { rim, tall: 1.5, cols: ['white', 'white2', 'white'] }), { rim: false })

// ---- bluebells: nodding heads on bent stems. The bells carry the petal tint, so autumn and winter fold them away ----
const BELL = (n) => bakeShape('heathBell' + n, () => lathe([[.1, 1], [.72, .8], [.68, .25], [1.05, 0]], n))
const BLADE = () => bakeShape('heathBlade', () => { const g = new THREE.SphereGeometry(1, 5, 4); g.translate(0, 1, 0); return g })
prop('heathBluebell', 'Bluebells', [.2, .2, .2], (k, { tier }) => {
  for (let i = 0; i < [6, 5, 3][tier]; i++) k.add(BLADE(), [sin(i) * .012, 0, cos(i) * .012], 'blade', { scale: [.012, .062, .004], rot: [.75, i * 1.05 + .3, 0], order: 'YXZ', out: tier < 2 })
  const stems = [4, 3, 3][tier]
  for (let i = 0; i < stems; i++) {
    const a = i * 2 * PI / stems, H = .17 + .03 * sin(i * 3), X = q => sin(a) * (.02 + q), Z = q => cos(a) * (.02 + q), bells = [5, 4, 2][tier], big = tier === 2 ? 1.7 : 1
    k.add(BLADE(), [X(0), 0, Z(0)], 'stem', { scale: [.004, H / 2, .004], rot: [cos(a) * .1, 0, -sin(a) * .1], out: false })
    if (tier < 2) k.add(BLADE(), [X(.017), H - .003, Z(.017)], 'stem', { scale: [.0035, .034, .0035], rot: [cos(a) * 1.35, 0, -sin(a) * 1.35], out: false })
    for (let j = 0; j < bells; j++) {
      const q = .012 + j * .064 / (bells - 1 || 1), side = (j % 2 - .5) * .016
      k.add(BELL(tier ? 4 : 6), [X(q) + side * cos(a), H - .03 - (j ? 0 : .018) - .04 * q - (j % 2) * .008, Z(q) - side * sin(a)], j % 2 ? 'bell' : 'bell2', { scale: [.0135 * big, .028 * big, .0135 * big], rot: [-cos(a) * .25, 0, sin(a) * .25], out: false })
    }
  }
}, { tier: 0 })

prop('heathGorse', 'Gorse', [.42, .26, .42], (k, { tier }) => {
  const lo = [[12, 8], [8, 6], [6, 4]][tier], n = [44, 26, 14][tier], big = [1, 1.25, 1.7][tier]
  for (let i = 0; i < 7; i++) { const a = i * 1.05; k.ball([.11, .1, .105], [sin(a) * (i ? .1 : 0), .085 + (i ? 0 : .06), cos(a) * (i ? .1 : 0)], i % 2 ? 'bush' : 'bush2', { lo }) }
  for (let i = 0; i < n; i++) { const a = i * 2.4, u = .1 + .88 * (i / n), q = sqrt(1 - u * u); k.ball([.017 * big, .014 * big, .017 * big], [sin(a) * q * .195, .07 + u * .175, cos(a) * q * .195], i % 3 ? 'gorse' : 'gorse2', { lo: [6, tier ? 3 : 4], out: false }) }
}, { tier: 0 })

// ---- cloudberries: a low plant of round, folded leaves; the berries stand over it and go when she picks them ----
const LOBED = () => bakeShape('cloudLeaf', () => { // a round leaf with five soft lobes, cupped, tip along +z
  const n = 15, P = [0, .1, 0], I = []
  for (let ring = 1; ring <= 2; ring++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = ring / 2 * (1 - .17 * (ring - 1) * (.5 + .5 * cos(a * 5 + PI))) * (1 - .3 * (.5 - .5 * cos(a)) ** 3); P.push(sin(a) * r, .1 + .22 * r * r * (1 + .25 * cos(a * 5)), -cos(a) * r) }
  for (let i = 0; i < n; i++) { const b = (i + 1) % n; I.push(0, 1 + b, 1 + i, 1 + i, 1 + b, 1 + n + i, 1 + b, 1 + n + b, 1 + n + i) }
  const top = P.length / 3, m = I.length; for (let i = 0; i < top; i++) P.push(P[i * 3], P[i * 3 + 1] - .05, P[i * 3 + 2]); for (let i = 0; i < m; i += 3) I.push(I[i] + top, I[i + 2] + top, I[i + 1] + top)
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g
})
prop('cloudberryLeaves', 'Cloudberry plant', [.34, .12, .34], (k, { tier }) => {
  for (let i = 0; i < [9, 7, 5][tier]; i++) { const a = i * 2.4, q = i ? .05 + .075 * sqrt(i / 9) : 0, h = .075 - q * .28, s = .062 - .012 * (i % 3) * .6
    k.add(BLADE(), [sin(a) * q * .3, 0, cos(a) * q * .3], 'stem', { scale: [.004, h * .55, .004], rot: [cos(a) * q * 4, 0, -sin(a) * q * 4], out: false })
    k.add(LOBED(), [sin(a) * q, h, cos(a) * q], i % 2 ? 'cloud' : 'cloud2', { scale: [s, s, s], rot: [q * 2.6, a + PI, 0], order: 'YXZ', hi: .22, out: tier < 2 }) }
}, { tier: 0 })
prop('cloudberries', 'Cloudberries', [.2, .16, .2], k => {
  for (const [x, z, h, s] of [[0, .01, .125, 1], [.085, .045, .1, .85], [-.07, .065, .098, .9], [-.03, -.085, .105, .85]]) {
    k.stick([.004, h], [x, h / 2, z], 'stem', { out: false })
    for (let i = 0; i < 5; i++) k.ball([.012 * s, .005, .02 * s], [x + sin(i * 1.257) * .02 * s, h - .004, z + cos(i * 1.257) * .02 * s], 'cloud', { rot: [0, i * 1.257, 0], lo: [6, 4], out: false })
    let i = 0; for (const [m, q, y] of [[1, 0, .037], [5, .013, .029], [7, .0185, .013]]) for (let j = 0; j < m; j++) { const a = j / m * 2 * PI + q * 90; k.ball(.0112 * s, [x + sin(a) * q * s, h + y * s, z + cos(a) * q * s], ['berry', 'berry2', 'berry3'][i++ % 3], { lo: [7, 5], hi: .35 }) }
  }
})

// The boat pulled up on the coast and the driftwood beside it, drawn with the prop kit. The parts are lofted, so planks and
// branches curve and their ink stays whole up close. Local frame: y up, the boat's bow towards +z.
import * as THREE from 'three'

// a closed ring of points carried along `rings`; the first and last ring are capped
function loft(rings) {
  const m = rings[0].length, pos = rings.flat().flatMap(p => p.toArray()), index = []
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = i * m + (j + 1) % m
    index.push(a, b, a + m, b, b + m, a + m)
  }
  for (const [ring, flip] of [[0, true], [rings.length - 1, false]]) for (let j = 1; j < m - 1; j++) index.push(ring * m, ring * m + (flip ? j + 1 : j), ring * m + (flip ? j : j + 1))
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals()
  return g
}
const V = (x, y, z) => new THREE.Vector3(x, y, z)

// ---- boat ----
const LONG = .8, STEPS = 14
const at = (t) => { // t 0 stern .. 1 bow: half width at the rim, how far the rim rises, z
  const w = .185 * (t < .45 ? .74 + .26 * Math.sin(t / .45 * Math.PI / 2) : Math.sqrt(Math.max(0, 1 - ((t - .45) / .55) ** 2.4)))
  return { w: Math.max(.006, w), rise: .055 * Math.max(0, t - .4) ** 1.5 / .465 + .012 * (1 - t) ** 3, z: (t - .5) * LONG }
}
const BANDS = [[.6, .02], [.84, .068], [.96, .116], [1, .158]] // half width (of the rim's) and height where each plank meets the next
// one plank down one side: rounded edges, each a little outside the one below
function plank(side, j) {
  const [f0, h0] = BANDS[j], [f1, h1] = BANDS[j + 1], rings = []
  for (let i = 0; i <= STEPS; i++) {
    const { w, rise, z } = at(i / STEPS), lap = .005 * j, thick = Math.min(.018, w)
    const lo = V(w * f0 + lap, h0 - .006 + rise * (h0 / .158), z), hi = V(w * f1 + lap, h1 + .004 + rise * (h1 / .158), z)
    const up = hi.clone().sub(lo).setZ(0).normalize(), out = V(up.y, -up.x, 0), b = .006
    const ring = [[0, b, 0], [0, 0, -b], [0, 0, b - thick], [0, b, -thick], [1, -b, -thick], [1, 0, b - thick], [1, 0, -b], [1, -b, 0]]
      .map(([end, u, o]) => (end ? hi : lo).clone().addScaledVector(up, u).addScaledVector(out, o))
    ring.forEach(p => { p.x = Math.max(.001, p.x) * side })
    rings.push(side > 0 ? ring.reverse() : ring)
  }
  return loft(rings)
}
export function boat(k, paint = ['#5f8f9b', '#f1e4c4', '#c98a4b']) {
  // the inside of the bottom, the keel and the planks
  const floor = []; for (let i = 0; i <= STEPS; i++) { const { w, z } = at(i / STEPS), x = w * .62; floor.push([V(-x, .034, z), V(x, .034, z), V(x * .8, .006, z), V(-x * .8, .006, z)].reverse()) }
  k.add(loft(floor), [0, 0, 0], '#8a5d3f'); k.stick([.013, LONG * .96], [0, .004, 0], '#7b5039', { rot: [Math.PI / 2, 0, 0] })
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) k.add(plank(side, j), [0, 0, 0], paint[j])
    const rail = []; for (let i = 0; i <= STEPS; i++) { const { w, rise, z } = at(i / STEPS); rail.push(V(side * (w + .006), .165 + rise, z)) }
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 18, .012, 7), [0, 0, 0], '#e0ad6c'); k.ball(.0125, rail[0].toArray(), '#e0ad6c', { lo: [7, 5] })
  }
  // stern board, stem and benches
  const s = at(0), board = new THREE.Shape(); board.moveTo(-s.w * .6, .012); board.lineTo(s.w * .6, .012); board.quadraticCurveTo(s.w * .98, .07, s.w, .165); board.quadraticCurveTo(0, .195, -s.w, .165); board.quadraticCurveTo(-s.w * .98, .07, -s.w * .6, .012)
  k.add(new THREE.ExtrudeGeometry(board, { depth: .012, bevelEnabled: true, bevelThickness: .005, bevelSize: .005, bevelSegments: 2, curveSegments: 6 }), [0, 0, s.z - .012], paint[2])
  k.stick([.017, .24], [0, .112, LONG / 2 - .004], '#a36b41', { rot: [.1, 0, 0] })
  for (const t of [.2, .47, .72]) { const { w, z } = at(t); k.box([1.86 * w - .02, .018, .085], [0, .118, z], '#e0ad6c', { r: .007, seg: 2 }) }
}
// an oar: a round shaft and a flat blade that narrows into it, lying along z
export function oar(k) {
  k.stick([.011, .56], [0, 0, -.06], '#c79a62', { rot: [Math.PI / 2, 0, 0] }); k.stick([.015, .07], [0, 0, -.31], '#a36b41', { rot: [Math.PI / 2, 0, 0] })
  const rings = []; for (let i = 0; i <= 8; i++) { const t = i / 8, w = .012 + .027 * Math.sin(Math.PI * Math.min(1, t * 1.08) * .62), h = .009 - .004 * t; rings.push([V(-w, 0, .17 + t * .19), V(-w * .6, -h, .17 + t * .19), V(w * .6, -h, .17 + t * .19), V(w, 0, .17 + t * .19), V(w * .6, h, .17 + t * .19), V(-w * .6, h, .17 + t * .19)]) }
  k.add(loft(rings), [0, 0, 0], '#ecd8ac')
}

// ---- driftwood ----
// a bent branch through `points`, r0 thick at the start and r1 at the tip, a little lumpy
function branch(points, r0, r1, steps, sides) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), frames = curve.computeFrenetFrames(steps, false), rings = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, c = curve.getPoint(t), r = (r0 + (r1 - r0) * t) * (1 + .07 * Math.sin(t * 17 + r0 * 90)), ring = []
    for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, q = r * (1 + .06 * Math.sin(a * 3 + t * 5)); ring.push(c.clone().addScaledVector(frames.normals[i], Math.cos(a) * q).addScaledVector(frames.binormals[i], Math.sin(a) * q)) }
    rings.push(ring)
  }
  return loft(rings)
}
const WOOD = '#c9ae88', PALE = '#ead9b8', GRAIN = '#a88b68'
export function driftLog(k) {
  k.add(branch([[-.235, .036, .012], [-.1, .044, -.012], [.06, .038, .008], [.22, .028, -.018]], .04, .024, 12, 10), [0, 0, 0], WOOD)
  k.add(branch([[.07, .05, .004], [.125, .088, .02], [.15, .138, .022], [.195, .172, .044]], .02, .009, 7, 7), [0, 0, 0], '#c1a47d')
  k.add(branch([[-.085, .055, -.004], [-.105, .092, -.028], [-.098, .118, -.05]], .016, .01, 5, 7), [0, 0, 0], '#c1a47d')
  // the sawn end with its rings, a knot and the grain
  k.pill([.037, .012], [-.238, .036, .012], PALE, { rot: [0, .18, Math.PI / 2], seg: 14 }); k.ring(.019, .0022, [-.2455, .036, .011], GRAIN, { rot: [0, Math.PI / 2 + .18, 0], out: false })
  k.ring(.0105, .003, [0, .058, .031], GRAIN, { rot: [-.75, 0, 0], out: false })
  for (const [x, y, z, l, turn] of [[-.15, .066, .02, .1, -.06], [.12, .057, .014, .075, .1], [-.04, .034, .037, .11, -.04]]) k.ball([l / 2, .0035, .004], [x, y, z], GRAIN, { lo: [6, 4], rot: [0, turn, -.04], out: false })
}

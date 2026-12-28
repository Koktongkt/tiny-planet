// Things Sota and Ren hold while they are busy: net, bug jar and ball; sketchbook, easel, palette and bread basket.
// Same finish as their existing gear: wardrobe.js `batch` merges each item into one cel mesh and one ink hull.
// Units are rig space (root bone, y up, facing +z), as in ChibiPath.jsx.
import * as T from 'three'
import { batch } from '../../art/chibi/wardrobe.js'
import { RAMP } from '../../props/kit.js'

const wood = '#a8744c', woodDark = '#7d4a2c', cream = '#fff4e2', paper = '#fbf1dc'
const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z)
// small things in the hand: an oval with just enough sides for its size
const oval = (x, y, z, w, h, d, a = 0, n = 12) => new T.SphereGeometry(1, n, Math.round(n * 0.7)).scale(w, h, d).rotateZ(a).translate(x, y, z)
const rod = (a, b, r, n = 8) => new T.TubeGeometry(new T.LineCurve3(new T.Vector3(...a), new T.Vector3(...b)), 1, r, n, false)
const curve = (pts, r, closed = false, n = 32, sides = 6) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), n, r, sides, closed)
// flat paint on a sheet lying in the local xy plane
const paint = (pts, z) => new T.ShapeGeometry(new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)))).translate(0, 0, z)
const dab = (x, y, r, z) => new T.CircleGeometry(r, 14).translate(x, y, z)

/** Bug net. Origin at the lower hand, handle along +y; the hoop opens towards +z. size scales hoop and bag. */
export function netItem(size = 1) {
  const R = 0.052 * size, top = 0.235, parts = []
  parts.push([rod([0, -0.045, 0], [0, top, 0], 0.0052), wood], [rod([0, -0.047, 0], [0, 0.004, 0], 0.0068), '#c74630'])
  const c = [0, top + R, 0]
  parts.push([new T.TorusGeometry(R, 0.0048, 7, 28).translate(...c), woodDark])
  // the bag trails behind the hoop and droops a little at its closed end
  const ring = (u) => {
    const r = R * (u < 0.7 ? 1 - 0.25 * u : 0.825 * Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.3) ** 2)))
    return [c[0], c[1] - 0.034 * size * u * u, -0.105 * size * u, r]
  }
  const v = [], ix = [], nu = 11, nv = 24
  for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) {
    const [x, y, z, r] = ring(j / nu), a = (i / nv) * Math.PI * 2
    v.push(x + r * Math.cos(a), y + r * Math.sin(a), z)
    if (i && j) { const n = v.length / 3 - 1; ix.push(n - nv - 2, n - nv - 1, n, n - nv - 2, n, n - 1) }
  }
  const outer = new T.BufferGeometry()
  outer.setAttribute('position', new T.Float32BufferAttribute(v, 3)); outer.setIndex(ix.slice().reverse()); outer.computeVertexNormals()
  const inner = outer.clone(); inner.setIndex(ix); inner.computeVertexNormals()
  parts.push([outer, cream], [inner, '#f1dfc4', false])
  for (let k = 1; k < 5; k++) {
    const [x, y, z, r] = ring(k * 0.19)
    parts.push([new T.TorusGeometry(r + 0.0004, 0.0009, 3, 24).translate(x, y, z), '#d9bf9b', false])
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    parts.push([curve([0, 0.25, 0.5, 0.75, 0.93].map((u) => { const [x, y, z, r] = ring(u); return [x + (r + 0.0004) * Math.cos(a), y + (r + 0.0004) * Math.sin(a), z] }), 0.0009, false, 9, 3), '#d9bf9b', false])
  }
  return batch(parts)
}

const glass = new T.MeshToonMaterial({ color: '#cfeef0', gradientMap: RAMP, transparent: true, opacity: 0.34, depthWrite: false })
const glint = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 })
// a round of cloth, gathered into 16 soft folds; rows of [radius, y] from the top down
function gathered(rows) {
  const g = new T.LatheGeometry(new T.SplineCurve(rows.map(([x, y]) => new T.Vector2(x, y))).getPoints(14).map((p) => p.set(Math.max(0, p.x), p.y)).reverse(), 64), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const k = 1 + 0.03 * Math.cos(16 * Math.atan2(p.getX(i), p.getZ(i))); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
  g.computeVertexNormals()
  return g
}
/** Bug jar: cloth lid tied with string, a leaf and a round golden beetle inside. Origin at the middle of the glass. */
export function jarItem(size = 1) {
  const r = 0.031, h = 0.058, parts = []
  parts.push([gathered([[0, 0.0145], [0.022, 0.014], [0.029, 0.008], [0.0305, -0.002], [0.036, -0.008], [0, -0.009]]).translate(0, h / 2, 0), '#e9b64c'])
  parts.push([new T.TorusGeometry(0.0305, 0.0022, 5, 24).rotateX(Math.PI / 2).translate(0, h / 2, 0), '#c74630', false])
  for (const y of [-h / 2, h / 2 - 0.01]) parts.push([new T.TorusGeometry(r, 0.0016, 4, 24).rotateX(Math.PI / 2).translate(0, y, 0), '#6d8f8f', false])
  parts.push([new T.CylinderGeometry(r * 0.96, r * 0.96, 0.004, 28).translate(0, -h / 2 + 0.002, 0), '#b9dcd8', false])
  parts.push([oval(-0.006, -0.018, 0, 0.02, 0.0035, 0.012, 0.3), '#7fb84f'], [oval(0.012, -0.004, -0.008, 0.012, 0.003, 0.008, 1.1), '#5d9a3e'])
  // the beetle: two domed wing cases, a head and feelers
  parts.push([oval(0.002, -0.006, 0.006, 0.0125, 0.0095, 0.011, 0, 18), '#d98a1f'], [oval(0.002, -0.001, 0.0162, 0.0055, 0.005, 0.0045), '#4a3a35', false],
    [rod([0.002, 0.0038, -0.004], [0.002, 0.0025, 0.0145], 0.0008, 5), '#8a4b16', false])
  for (const s of [-1, 1]) parts.push([rod([0.002 + s * 0.002, 0.003, 0.018], [0.002 + s * 0.008, 0.01, 0.021], 0.0006, 5), '#4a3a35', false])
  const g = batch(parts)
  const shell = new T.Mesh(new T.CylinderGeometry(r, r, h - 0.006, 28, 1, true).translate(0, -0.003, 0), glass)
  shell.renderOrder = 3
  const shine = new T.Mesh(box(0.0035, 0.026, 0.001, 0.014, 0.001, 0.0285), glint)
  shine.renderOrder = 4
  g.add(shell, shine)
  g.scale.setScalar(size)
  return g
}

// a small painting of the lake at sunset, w x h, centred on the origin in the xy plane
function lakePainting(w, h, z, done = 1) {
  const X = w / 2, Y = h / 2, p = [], hill = []
  p.push([paint([[-X, -Y], [X, -Y], [X, Y], [-X, Y]], z), '#ffd9a0', false])
  p.push([paint([[-X, 0.18 * h], [X, 0.24 * h], [X, Y], [-X, Y]], z + 0.0003), '#f8b08c', false])
  p.push([dab(0.18 * w, 0.1 * h, 0.13 * h, z + 0.0006), '#fff0b8', false])
  for (let i = 0; i <= 12; i++) hill.push([-X + (w * i) / 12, -0.02 * h + 0.17 * h * Math.sin(0.5 + i * 0.52) ** 2])
  if (done > 0.4) p.push([paint([[-X, -Y], [X, -Y], ...hill.reverse()], z + 0.0009), '#7f9c5a', false])
  if (done > 0.7) {
    p.push([paint([[-X, -Y], [X, -Y], [X, -0.16 * h], [-X, -0.12 * h]], z + 0.0012), '#79b3c9', false])
    for (let i = 0; i < 4; i++) p.push([box(0.24 * w - i * 0.03 * w, 0.012 * h, 0.0002, 0.16 * w, -0.22 * h - i * 0.07 * h, z + 0.0014), '#ffe3ad', false])
  }
  return p
}
/** Sketchbook, open flat. Origin at the middle; pages face +z, top edge +y. page: 'lake' | 'face' | 'lines' */
export function sketchbookItem(page = 'lake') {
  const w = 0.132, h = 0.1, parts = [[box(w, h, 0.007), '#915437'], [box(w - 0.008, h - 0.008, 0.005, 0, 0, 0.0055), paper]]
  for (let i = 0; i < 8; i++) parts.push([new T.TorusGeometry(0.0052, 0.0011, 5, 12).rotateY(Math.PI / 2).translate(-0.049 + i * 0.014, h / 2, 0.003), '#56505c', false])
  if (page === 'lake') parts.push(...lakePainting(0.098, 0.066, 0.0084).map(([g, c, o]) => [g.translate(0, -0.003, 0), c, o]))
  else for (let i = 0; i < 4; i++) parts.push([curve([[-0.045, 0.022 - i * 0.014, 0.0085], [-0.01, 0.027 - i * 0.015, 0.0085], [0.03 + i * 0.004, 0.019 - i * 0.013, 0.0085]], 0.0009, false, 10, 4), '#867865', false])
  return batch(parts)
}
/** Closed sketchbook with a strap, for carrying. */
export function closedBookItem() {
  return batch([[box(0.132, 0.1, 0.006, 0, 0, 0.0075), '#915437'], [box(0.126, 0.095, 0.01), paper], [box(0.132, 0.1, 0.006, 0, 0, -0.0075), '#915437'],
    [box(0.008, 0.102, 0.0225, 0.043, 0, 0), '#e9b64c', false]])
}
export const pencilItem = () => batch([[rod([0, 0, 0], [0, 0.066, 0], 0.0034), '#e39a35'], [new T.ConeGeometry(0.0034, 0.01, 8).rotateX(Math.PI).translate(0, -0.005, 0), '#4a3a35', false]])
export const brushItem = () => batch([[rod([0, 0, 0], [0, 0.085, 0], 0.003), wood], [rod([0, -0.008, 0], [0, 0.002, 0], 0.0038), '#d8c6ae'], [oval(0, -0.0135, 0, 0.0045, 0.0085, 0.0045), '#f29a46']])
export function paletteItem() { // a rounded wooden board, thumb side towards +x
  const blobs = ['#c74630', '#ffb82c', '#7f9c5a', '#4d93c4', '#f7c4a8', '#fffaf2']
  const s = new T.Shape(); s.absellipse(0, 0, 0.056, 0.04, 0, Math.PI * 2)
  const hole = new T.Path(); hole.absellipse(0.032, -0.008, 0.009, 0.007, 0, Math.PI * 2); s.holes.push(hole)
  const g = new T.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 24 }).rotateX(-Math.PI / 2)
  return batch([[g, '#d8955a'], ...blobs.map((c, i) => { const a = 0.75 + i * 0.72; return [oval(0.041 * Math.cos(a) - 0.004, 0.0075, -0.027 * Math.sin(a), 0.0085, 0.0035, 0.0075), c, false] })])
}
/** Folding easel with a canvas; the painting faces -z (towards a painter standing at -z). size scales the canvas. */
export function easelItem(size = 1, top = 0.4, done = 1) {
  const w = 0.17 * size, h = 0.13 * size, y = top - h / 2 - 0.018, parts = []
  for (const s of [-1, 1]) parts.push([rod([s * 0.085, 0, -0.045], [s * 0.02, top + 0.028, 0.022], 0.0068), wood])
  parts.push([rod([0, 0, 0.115], [0, top, 0.03], 0.0062), woodDark], [rod([-0.07, y - h / 2 - 0.007, -0.022], [0.07, y - h / 2 - 0.007, -0.022], 0.007), woodDark])
  const canvas = [[box(w, h, 0.011), '#e8d3b2'], [box(w - 0.004, h - 0.004, 0.002, 0, 0, 0.006), cream, false], ...lakePainting(w - 0.02, h - 0.02, 0.0075, done)]
  for (const [g, c, o] of canvas) parts.push([g.rotateY(Math.PI).rotateX(0.14).translate(0, y, -0.012), c, o])
  return batch(parts)
}
/** The bread basket hung on one arm: the existing basket with a tall handle is built from pathProp('ren'). */
export const basketHandle = () => batch([[curve([[-0.062, 0.018, 0], [-0.052, 0.07, 0], [0, 0.098, 0], [0.052, 0.07, 0], [0.062, 0.018, 0]], 0.0055), '#8e4d1c']])

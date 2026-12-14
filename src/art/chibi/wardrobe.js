import * as T from 'three'
import { mkOutline } from '../../GhibliPerson.jsx'
import { batch as merge } from './ChibiNatsu.jsx'
const ink = mkOutline(false)
ink.uniforms.uT.value = 0.00115
function batch(parts) {
  const g = merge(parts)
  if (g.children[1]) g.children[1].material = ink
  return g
}
const oval = (x, y, z, w, h, d, a = 0) =>
  new T.SphereGeometry(1, 32, 20).scale(w, h, d).rotateZ(a).translate(x, y, z)
function loft(rows, fold = 0) {
  const v = [],
    idx = [],
    n = fold ? 96 : 32
  const curves = [0, 1, 2, 3, 4].map((i) => new T.SplineCurve(rows.map((r, j) => new T.Vector2(j, r[i]))))
  for (let j = 0; j <= 24; j++) {
    const [x, y, z, w, d] = curves.map((c) => c.getPoint(j / 24).y)
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        k = 1 + fold * Math.cos(16 * a),
        p = v.length / 3,
        b = p + ((i + 1) % n) - i
      v.push(x + w * Math.sin(a) * k, y, z + d * Math.cos(a) * k)
      if (j) idx.push(p, b, p - n, b, b - n, p - n)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export { batch, oval, loft }

// Follow the centreline through the curl, tapering each section perpendicular to the strand.
export function sweep(rows) {
  const path = new T.CatmullRomCurve3(rows.map(([x, y, z]) => new T.Vector3(x, y, z).multiplyScalar(0.001)))
  const radii = new T.SplineCurve(rows.map((r, i) => new T.Vector2(i, r[3])))
  const g = new T.TubeGeometry(path, 40, 0.001, 16, false)
  const { position, normal } = g.attributes
  for (let i = 0; i <= 40; i++) {
    const t = path.getUtoTmapping(i / 40)
    const c = path.getPoint(t),
      r = Math.max(0.04, radii.getPoint(t).y) * 0.001
    for (let j = 0; j <= 16; j++) {
      const n = i * 17 + j
      position.setXYZ(n, c.x + r * normal.getX(n), c.y + r * normal.getY(n), c.z + r * normal.getZ(n))
    }
  }
  g.computeVertexNormals()
  return g
}

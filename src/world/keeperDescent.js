import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { height, R } from '../world.js'
import { mulberry32 } from './scatter.js'
import { track, bend, coords } from './peakLayout.js'

const up = new T.Vector3(0, 1, 0)
let cached
export function descentGeometry() {
  if (cached) return cached
  const carve = mulberry32(730)
  const lines = [],
    plinths = [],
    platforms = [],
    abutments = [],
    lanterns = []
  function platform(d, s, w, len, top, yaw, i, plinth = false) {
    const n = track(d, s),
      along = track(d + 0.01, s)
        .projectOnPlane(n)
        .normalize(),
      side = along.clone().cross(n).normalize()
    const shape = new T.Shape()
    const loop = [
      [-0.98, -0.74],
      [-0.75, -0.98],
      [0.62, -1],
      [0.98, -0.76],
      [1, -0.35],
      [0.91, 0.06],
      [0.95, 0.54],
      [0.83, 0.82],
      [0.55, 1],
      [-0.78, 0.98],
      [-1, 0.68],
    ]
    const pts = loop.map(([a, b]) => [(a + 0.11 * (carve() - 0.5)) * len, (b + 0.068 * (carve() - 0.5)) * w])
    pts.forEach(([a, b], k) => shape[k ? 'lineTo' : 'moveTo'](a, b))
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape, { depth: 0.55, bevelSegments: 1, bevelSize: 0.008, bevelThickness: 0.008 })
      .rotateX(-Math.PI / 2)
      .translate(0, -0.558, 0)
    g.deleteAttribute('uv')
    const color = [],
      c = new T.Color(['#b2aa99', '#a29e92', '#bdb5a4', '#aca999'][i % 4])
    for (let k = 0; k < g.attributes.position.count; k++) {
      const p = g.attributes.position,
        x = p.getX(k),
        z = p.getZ(k),
        y = p.getY(k)
      const edge = Math.abs(z) / w + 0.14 * Math.sin(x * 26 + z * 7 + i)
      const moss = edge > 0.85 && i % 3 !== 0
      color.push(
        ...(moss ? new T.Color('#91aa58') : c)
          .clone()
          .multiplyScalar(y < -0.02 ? 0.69 : 1)
          .toArray(),
      )
    }
    g.rotateY(yaw)
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    const m = new T.Object3D()
    m.position.copy(n).multiplyScalar(R + top)
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(along, n, side))
    m.updateMatrixWorld()
    g.applyMatrix4(m.matrixWorld)
    // Skip both the silhouette pass and the front edge stroke on lantern bases.
    if (plinth) {
      plinths.push(g)
      return
    }
    platforms.push(g)
    const corners = pts.map(([a, b]) =>
      new T.Vector3(a, 0.0007, -b).applyAxisAngle(up, yaw).applyMatrix4(m.matrixWorld),
    )
    for (let k = 0; k < corners.length; k++) {
      const a = corners[k],
        b = corners[(k + 1) % corners.length],
        v = b.clone().sub(a)
      const radius = k >= 3 && k < 7 ? 0.0042 : 0.0025
      const stroke = new T.CylinderGeometry(radius, radius, v.length() + 0.003, 6, 1, true)
      stroke
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(up, v.normalize()))
        .translate(...a.clone().lerp(b, 0.5).toArray())
      lines.push(stroke)
    }
  }
  const levels = [
    [-0.045, 1.918],
    [0.084, 1.804],
    [0.211, 1.69],
    [0.337, 1.58],
    [0.575, 1.467],
    [0.82, 1.35],
    [0.949, 1.24],
    [1.077, 1.126],
    [1.205, 1.018],
  ]
  for (const [i, [d, h]] of levels.entries()) {
    platform(
      d,
      bend(d),
      i === 4 ? 0.43 : 0.366 + carve() * 0.032,
      i === 4 ? 0.216 : 0.089,
      h,
      i < 4 ? 0.24 : i === 4 ? 0.12 : 0.035,
      i,
    )
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const d = -0.055 + i * 0.208,
        s = bend(d) + sign * (0.482 + 0.045 * carve())
      const y = height(track(d, s))
      const top = 1.99 - 0.75 * d + 0.1 * carve() + (i === 0 ? 0.095 : 0) - (i === 6 ? 0.1 : 0)
      abutments.push([d, s, 0.19 + carve() * 0.07, 0.23 + carve() * 0.045, top - y + 0.18, -0.18, carve() * 0.34])
    }
    const d = 0.58,
      s = bend(d) + sign * 0.454,
      n = track(d, s),
      top = 1.765
    platform(d, s, 0.171, 0.188, top, 0.14, 12, true)
    lanterns.push({ n, lift: top - height(n) })
  }

  const stairBlocks = [
    ...abutments.map(([d, s]) => ({ n: track(d, s), r: 0.255 / R, what: 'lookout' })),
    ...lanterns.map(({ n }) => ({ n, r: 0.214 / R, what: 'lookout' })),
  ]
  cached = {
    carve,
    plinths: mergeGeometries(plinths),
    treads: mergeGeometries(platforms),
    ink: mergeGeometries(lines),
    lanterns,
    abutments,
    stairBlocks,
    levels,
  }
  return cached
}

// Use centre waypoints for the narrow turning flight. Join the ordinary
// obstacle router at either end, including when a schedule changes mid-flight.
export function descentRoute(from, to, route) {
  const [a, x] = coords(from),
    [b, y] = coords(to)
  const onCourt = (d, s) => d >= -2.5 && d <= -0.2 && Math.abs(s) < 1.35
  const onFlight = (d, s) => d > -0.2 && d < 1.45 && Math.abs(s - bend(d)) < 0.38
  const below = (d, s) => d >= 1.45 && d < 6.2 && Math.abs(s) < 5
  if (!onFlight(a, x) && !onFlight(b, y) && !((onCourt(a, x) && below(b, y)) || (onCourt(b, y) && below(a, x))))
    return route(from, to)
  const waypoints = [-0.29, -0.09, 0.22, 0.56, 0.98, 1.46].filter(
    (d) => d > Math.min(a, b) + 0.02 && d < Math.max(a, b) - 0.02,
  )
  if (b < a) waypoints.reverse()
  const path = []
  let prev = from
  for (const next of [...waypoints.map((d) => track(d, bend(Math.max(0, d)))), to]) {
    path.push(...route(prev, next))
    prev = next
  }
  return path
}

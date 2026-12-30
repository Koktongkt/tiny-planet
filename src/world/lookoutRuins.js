import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, height } from '../world.js'
import { column, plinth } from './keeperStone.js'
import { track } from './peakLayout.js'
import { mulberry32 } from './scatter.js'
import { memory } from '../memory/index.js'
import { indexPaintedBatch } from '../memory/paintedBatch.js'

// The broken pair sits outside the paving. The other two fragments sit on
// separate shelves above the water, away from the stream and the guest seat.
export const remnants = [
  { kind: 'court', d: 3.93, s: -4.22, scale: 1.36, angle: 0.4 },
  { kind: 'relic', d: 3.88, s: -3.73, scale: 1.2, angle: -1.91 },
  { kind: 'spire', d: 1.55, s: 2.53, scale: 1.25, angle: -0.25 },
  { kind: 'fallen', d: 3.13, s: 3.56, scale: 1.35, angle: 2.6 },
].map((piece) => ({ ...piece, n: track(piece.d, piece.s) }))

export const ruinBlocks = remnants.map(({ n, scale }) => ({ n, r: (0.205 * scale) / R, what: 'lookoutRuin' }))

function pose(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
    new T.Vector3(sx, sy, sz),
  )
}

// The cut stone is built triangle by triangle, so most corners are exact copies. Keep each once.
const pack = (g) => (memory.active ? indexPaintedBatch(g) : g)

// Bake all four into one stone batch. Keep the summit's shared
// limestone and wave carving untouched.
export function lookoutRuins(summit, disc, pieces = remnants) {
  const parts = [],
    outlines = [[], []],
    rng = mulberry32(1219)
  let site
  function add(g, m, tint, ink = true) {
    const p = g.attributes.position
    if (!g.attributes.color) g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.count * 3), 3))
    const colors = g.attributes.color,
      c = new T.Color(tint)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if (tint) colors.setXYZ(i, c.r, c.g, c.b)
      else {
        // Faint mineral staining concentrated near the base and along the cuts.
        const stain = 0.045 * (1 + Math.sin(65 * x + 22 * y) * Math.cos(54 * z - 32 * y)) + (y < 0.045 ? 0.075 : 0)
        colors.setXYZ(
          i,
          colors.getX(i) * (1 - stain),
          colors.getY(i) * (1 - 0.9 * stain),
          colors.getZ(i) * (1 - 1.32 * stain),
        )
      }
    }
    parts.push(g.applyMatrix4(m))
    if (ink) outlines[site].push(g)
  }
  function moss(root, x, y, z, size) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + rng() * 0.6,
        offset = i === 0 ? 0 : 0.025 + 0.025 * rng()
      const r = size * (i === 0 ? 0.042 : 0.01 + 0.019 * rng())
      const m = pose(
        x + offset * Math.cos(a),
        y - 0.004 * rng(),
        z + offset * Math.sin(a),
        0,
        a,
        0,
        r,
        r * (0.33 + 0.18 * rng()),
        r * (0.55 + 0.45 * rng()),
      )
      add(
        new T.DodecahedronGeometry(1).deleteAttribute('uv'),
        m.premultiply(root),
        ['#93af4f', '#799344', '#acbf61', '#91a64a'][i % 4],
        false,
      )
    }
  }
  for (const { kind, d, s, scale, angle, n, axis, level: radius } of pieces) {
    site = s > 0 ? 1 : 0
    const x = (axis ? axis.clone() : track(d + 0.01, s))
      .projectOnPlane(n)
      .normalize()
    const level = radius ?? (s > 0 ? summit(n) : R + height(n))
    const root = new T.Matrix4()
      .makeBasis(x, n, x.clone().cross(n))
      .setPosition(n.clone().multiplyScalar(level - 0.024))
    root.multiply(pose(0, 0, 0, 0, angle, 0, scale, scale, scale))
    if (kind === 'fallen' || kind === 'relic') {
      root.multiply(pose(0, 0, 0, 0, 0, kind === 'fallen' ? -0.11 : 0.07))
      const shaft = root
        .clone()
        .multiply(pose(0, 0.105, 0, 0.21, 0, -Math.PI / 2))
        .multiply(pose(0, -0.39, 0))
      add(column(true), shaft)
      add(plinth(), shaft.clone().multiply(pose(0, 0.507, 0, 0, 0, 0, 0.83, 0.85, 0.9)))
      add(disc.toNonIndexed().deleteAttribute('uv'), shaft.multiply(pose(0, 0.569, 0, -Math.PI / 2)), undefined, false)
      moss(root, -0.077, 0.195, 0.021, 1.22)
      moss(root, 0.072, 0.038, 0.094, 1.08)
    } else {
      const short = kind === 'court'
      add(plinth(), root)
      const shaft = root.clone().multiply(pose(0, 0.062, 0, 0.02, 0, short ? 0.11 : -0.085))
      add(
        new T.BoxGeometry(0.231, 0.036, 0.211).toNonIndexed().deleteAttribute('uv'),
        shaft.clone().multiply(pose(0, 0.017, 0)),
        '#c2b598',
      )
      const upright = shaft.clone().multiply(new T.Matrix4().makeTranslation(0, short ? -0.056 : -0.077, 0))
      upright.scale(new T.Vector3(1, short ? 1.04 : 1.32, 1))
      add(column(false), upright)
      moss(shaft, -0.052, short ? 0.292 : 0.326, 0.031, 0.97)
      moss(root, -0.098, 0.079, 0.081, 1.14)
      moss(root, 0.1, 0.069, -0.095, 0.8)
    }
  }
  // HorizonCull uses each outline mesh origin to estimate its projected width.
  // A planet-centred outline disappears even when standing beside a column.
  const ink = outlines.map((stones) => {
    const geometry = mergeGeometries(stones)
    const position = new T.Vector3()
    geometry.computeBoundingBox()
    geometry.boundingBox.getCenter(position)
    geometry.translate(-position.x, -position.y, -position.z)
    return { geometry: pack(geometry), position }
  })
  return { body: pack(mergeGeometries(parts)), ink }
}

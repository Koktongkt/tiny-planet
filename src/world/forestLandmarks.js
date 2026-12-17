import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { R, height } from '../world.js'
import { basin, planting, landmarkAxis } from './forestLayout.js'
import { stoneGeometry } from './keeperStone.js'

const limestone = ['#b7b098', '#d6cbb1', '#c9c1aa', '#ded4bc', '#b4ab91']
const pads = ['#73904e', '#90ad59', '#789c57']
const drum = new THREE.CylinderGeometry(1, 1, 1, 16)
const ball = new THREE.IcosahedronGeometry(1, 1)

// Local +Z faces up the slope towards the trail.
function build(site, add) {
  const slab = (x, y, z, w, h, d, i = 1, a = 0) =>
    add(new RoundedBoxGeometry(w, h, d, 1, Math.min(0.032, h * 0.24)), [x, y, z], limestone[i], [0, 0, a])
  const tuft = (x, y, z, r = 0.06) => {
    for (let j = 0; j < 6; j++)
      add(
        ball,
        [x + Math.cos(j * 2.4) * r * 0.68, y + r * 0.07, z + Math.sin(j * 2.4) * r * 0.43],
        ['#7b934a', '#92a958', '#a4b964'][j % 3],
        [0, j, 0],
        [r * (0.42 + 0.19 * Math.cos(j)), r * 0.24, r * 0.45],
      )
  }
  const line = (ps, r = 0.008, col = '#78684c') =>
    add(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(ps.map((p) => new THREE.Vector3(...p))),
        Math.max(12, ps.length * 2),
        r,
        5,
        false,
      ),
      [0, 0, 0],
      col,
      undefined,
      undefined,
      true,
    )
  const spiral = (x, y, z, r) =>
    line(
      Array.from({ length: 50 }, (_, j) => {
        let a = j * 0.258,
          k = r * (1 - j / 54)
        return [x + k * Math.cos(a), y + k * Math.sin(a), z]
      }),
      r * 0.076,
    )
  const disc = (x, y, z, r) => {
    add(drum, [x, y, z], limestone[0], [Math.PI / 2, 0, 0], [r, 0.018, r])
    spiral(x, y, z + 0.012, r * 0.79)
  }
  if (site === basin) {
    // A stepped, partially collapsed stone cistern.
    for (let i = 0; i < 3; i++)
      add(
        new THREE.CylinderGeometry(0.48 - i * 0.041, 0.49 - i * 0.04, 0.084, 12),
        [0, 0.022 + i * 0.073, 0],
        limestone[i],
      )
    add(drum, [0, 0.22, 0], '#77a99a', [0, 0, 0], [0.345, 0.022, 0.345])
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI) / 7,
        h = [0.062, 0.085, 0.16, 0.24, 0.285, 0.366, 0.44, 0.385, 0.38, 0.32, 0.24, 0.14, 0.09, 0.074][j]
      const x = 0.38 * Math.sin(a),
        z = 0.38 * Math.cos(a)
      add(new RoundedBoxGeometry(0.162, h, 0.122, 1, 0.018), [x, 0.202 + h / 2, z], limestone[(j * 3) % 5], [
        0,
        a,
        0,
      ])
      if (j % 3 === 0) tuft(x, h + 0.205, z, 0.057)
    }
    slab(0, 0.63, -0.334, 0.33, 0.54, 0.14, 2, -0.05)
    slab(0.01, 0.9, -0.334, 0.38, 0.066, 0.18, 1, -0.04)
    disc(0, 0.707, -0.25, 0.126)
    tuft(-0.082, 0.938, -0.31, 0.084)
    for (let i = 0; i < 3; i++)
      add(
        new THREE.CylinderGeometry(0.07, 0.07, 0.009, 10),
        [-0.21 + i * 0.068, 0.238, 0.01 + i * 0.071],
        pads[i],
      )
  } else {
    // B ruined planting relief
    slab(0, 0.095, 0, 0.95, 0.24, 0.31, 0)
    slab(0, 0.233, 0, 1.02, 0.08, 0.35, 2)
    for (const [k, h] of [
      [-1, 0.58],
      [0, 1.0],
      [1, 0.73],
    ]) {
      const x = k * 0.313
      slab(x, 0.264 + h / 2, 0, 0.304, h, 0.187, k + 2, -0.025 * k)
      slab(x, h + 0.272, 0, 0.31, 0.054, 0.206, 0, k * 0.04)
      tuft(x + 0.03, h + 0.3, 0, 0.079)
      if (k) spiral(x, 0.48, 0.096, 0.076)
    }
    disc(0, 1.092, 0.105, 0.112)
    for (const i of [-1, 1])
      line(
        [
          [i * 0.18, 0.34, 0.101],
          [i * 0.05, 0.47, 0.103],
          [0, 0.635, 0.105],
          [i * 0.181, 0.73, 0.105],
          [i * 0.313, 0.766 + 0.08 * i, 0.106],
        ],
        0.014,
      )
    for (const k of [-1, 1])
      for (let i = 0; i < 3; i++)
        add(
          ball,
          [k * (0.078 + i * 0.095), 0.857 + 0.054 * k - 0.013 * i, 0.112],
          ['#aca176', '#92895e', '#ab9d70'][i],
          [0, 0, k * (0.93 - i * 0.36)],
          [0.039, 0.078, 0.019],
        )
    tuft(0.39, 0.28, 0.121, 0.09)
    tuft(-0.28, 0.28, 0.12, 0.114)
  }
}

// Bake the two sites together. Keep the thin carvings out of the ink hull.
export function forestLandmarks() {
  const marks = []
  const body = stoneGeometry((tri) => {
    for (const site of [basin, planting]) {
      const { n, scale } = site
      const x = landmarkAxis(n).negate()
      const frame = new THREE.Matrix4()
        .makeBasis(x, n, x.clone().cross(n))
        .setPosition(n.clone().multiplyScalar(R + height(n)))
        .scale(new THREE.Vector3(scale, scale, scale))
      build(site, (g, at, color, rot = [0, 0, 0], size = [1, 1, 1], carved = false) => {
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(...at),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
          new THREE.Vector3(...size),
        )
        m.premultiply(frame)
        const p = g.attributes.position
        const points = Array.from({ length: p.count }, (_, i) =>
          new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m).toArray(),
        )
        const ids = g.index?.array
        for (let i = 0; i < (ids?.length ?? p.count); i += 3) {
          const a = points[ids ? ids[i] : i],
            b = points[ids ? ids[i + 1] : i + 1],
            c = points[ids ? ids[i + 2] : i + 2]
          if (carved) marks.push([a, b, c, color])
          else tri(a, b, c, color)
        }
        if (g !== drum && g !== ball) g.dispose()
      })
    }
  })
  return { body, carvings: stoneGeometry((tri) => marks.forEach((face) => tri(...face))) }
}

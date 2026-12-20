import { trimBatch } from './trimBatch.js'
import { visualGeometry } from '../../memory/visual.js'
import { LatheGeometry, Vector2, SphereGeometry, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { spec } from '../../GhibliPerson.jsx'
import { batch } from '../../art/chibi/wardrobe.js'

import { tailoring } from './bodyProfiles.js'

const ball = (x, y, z, w, h, d) => new SphereGeometry(1, 16, 10).scale(w, h, d).translate(x, y, z)
const piping = (pts, r) =>
  new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), 20, r, 6, false)
// Rows follow the surface from bottom to top. Optional fluting matches the pleat count.
function band(x, y, z, w, d, h, fold = 0) {
  const geo = new LatheGeometry(
    [
      [0.95, 0],
      [1, 0.13],
      [1, 0.87],
      [0.96, 1],
    ].map(([a, b]) => new Vector2(a, b * h)),
    fold ? 96 : 36,
  )
  const v = geo.attributes.position
  if (fold)
    for (let i = 0; i < v.count; i++) {
      const a = Math.atan2(v.getX(i), v.getZ(i)),
        s = 1 + fold * Math.cos(16 * a)
      v.setXYZ(i, v.getX(i) * s, v.getY(i), v.getZ(i) * s)
    }
  geo.scale(w, 1, d).translate(x, y, z)
  geo.computeVertexNormals()
  return geo
}
// The dress builders allocate fresh, merged meshes per instance. Deform both
// their colour and ink vertices, never the shared baked body or hair.
function reshape(bone, warp) {
  for (const g of bone.children) {
    if (!g.isGroup || !g.children[0]?.geometry?.attributes.color) continue
    const expanded = new Map()
    for (const mesh of g.children) {
      if (!mesh.isMesh) continue
      // This warp recomputes flat, per-triangle normals. Expand just these
      // deforming pieces before the first edit, keeping rigid pieces indexed.
      if (mesh.geometry.index) {
        const indexed = mesh.geometry
        // A complete ink hull follows the same deformation as its colour pass.
        if (expanded.has(indexed)) {
          mesh.geometry = expanded.get(indexed)
          continue
        }
        mesh.geometry = indexed.toNonIndexed()
        expanded.set(indexed, mesh.geometry)
        indexed.dispose()
      }
      const v = mesh.geometry.attributes.position
      for (let i = 0; i < v.count; i++) {
        const [x, y, z] = warp(v.getX(i), v.getY(i), v.getZ(i))
        v.setXYZ(i, x, y, z)
      }
      v.needsUpdate = true
      mesh.geometry.computeVertexNormals()
      mesh.geometry.computeBoundingSphere()
      visualGeometry(mesh.geometry)
    }
  }
}
export function addTailoring(g, cfg, name, level, combine = false) {
  if (!level) return
  const S = spec(cfg.body),
    p = tailoring[name],
    k = level / 2,
    t = S.bellyY,
    made = []
  const bone = (n) => g.getObjectByName(n)
  function add(n, parts, abs = false) {
    const b = bone(n),
      o = batch(parts.map(([mesh, col]) => [mesh, col, false]))
    if (abs) o.position.y = -b.userData.rest.y
    b.add(o)
    made.push(o)
  }
  const hip = []
  const trim = (geo, color) => hip.push([geo, color])
  if (p.flare) {
    const bottom = name === 'Mina' ? S.knY + 0.046 : 0.044
    reshape(bone('hips'), (x, y, z) => {
      const q = Math.max(0, Math.min(1, (t - y) / (t - bottom)))
      return [x * (1 + k * p.flare * q), y, z * (1 + 0.35 * k * p.flare * q)]
    })
  }
  if (name === 'Ren') {
    trim(band(0, t - 0.032, 0.005, 0.059, 0.054, 0.012 + 0.004 * k), '#1b3050')
    trim(band(0, t - 0.022, 0.005, 0.0596, 0.0546, 0.0015), '#526484')
    trim(ball(0, t - 0.025, 0.06, 0.0038, 0.0038, 0.0015), '#b89058')
  } else if (name === 'Mina') {
    trim(band(0, t + 0.013, 0.005, 0.068, 0.057, 0.012 + 0.004 * k), '#182e4c')
    trim(band(0, t + 0.021, 0.005, 0.0687, 0.0577, 0.0016), '#475c81')
    trim(
      band(
        0,
        S.knY + 0.052,
        0.004,
        0.086 * (1 + p.flare * k),
        0.068 * (1 + 0.35 * p.flare * k),
        0.0015 + 0.001 * k,
        0.078,
      ),
      '#40587d',
    )
  } else if (name === 'Sota') {
    trim(band(0, t - 0.022, 0.009, 0.085, 0.069, 0.009 + 0.004 * k), '#ee931d')
    trim(band(0, t - 0.023, 0.009, 0.0853, 0.0694, 0.0017), '#d67519')
  } else if (name === 'Jiro') {
    trim(band(0, t - 0.026, 0.011, 0.1114, 0.0775, 0.002 + 0.001 * k), '#d9ae7f')
    trim(band(0, t - 0.04, 0.008, 0.098, 0.068, 0.011), '#58522a')
  } else if (name === 'Ume') {
    trim(band(0, t + 0.002, 0.005, 0.0785, 0.0658, 0.008 + 0.003 * k), '#626c36')
    trim(
      band(0, 0.051, 0, 0.098 * (1 + p.flare * k), 0.083 * (1 + 0.35 * p.flare * k), 0.002 + 0.002 * k, 0.031),
      '#818848',
    )
    for (let i = 1; i <= 3; i++) {
      const y = t + 0.012 + i * 0.017
      // Place the button on the actual curved front.
      trim(ball(0, y, frontAt(S, y), 0.0026, 0.0026, 0.002), '#c6aa62')
    }
  } else {
    trim(band(0, t + 0.008, 0, 0.0647, 0.059, 0.002 + 0.001 * k), '#c9832b')
    trim(band(0, t + 0.042, 0, 0.0647, 0.059, 0.001 + 0.001 * k), '#ffda80')
    trim(band(0, 0.044, 0, 0.0651, 0.0575, 0.002 + 0.002 * k), '#55698f')
  }
  add('hips', hip, true)
  for (const side of ['L', 'R']) {
    const sign = side === 'R' ? 1 : -1,
      leg = 'sh' + side + 'n',
      ankle = S['an' + side].clone().sub(S['kn' + side])
    if (name === 'Ren') {
      reshape(bone(leg), (x, y, z) => [x * (1 - 0.07 * k * Math.max(0, Math.min(1, y / ankle.y))), y, z])
      add(leg, [
        [band(ankle.x, ankle.y + 0.004, ankle.z, 0.0286 * (1 - 0.065 * k), 0.0278, 0.004 + 0.003 * k), '#344967'],
      ])
    }
    if (name === 'Sota') {
      reshape(bone('th' + side), (x, y, z) => [x * (1 + 0.045 * k * Math.max(0, -y / 0.04)), y, z])
      add('th' + side, [[band(0, -0.04, 0, 0.0415 * (1 + 0.045 * k), 0.0457, 0.006 + 0.004 * k), '#824328']])
    }
    if (name === 'Jiro')
      add(leg, [[band(ankle.x, ankle.y + 0.016, ankle.z, 0.0476, 0.0476, 0.002 + 0.001 * k), '#645e34']])
    const shoe = []
    const w = S.fr.x,
      d = S.fr.z,
      y = S['ft' + side].y - S.anY,
      z = S['ft' + side].z - S['an' + side].z
    // Rounded soles taper into the foot even when the toes rotate off the ground.
    if (name === 'Shizuka') shoe.push([band(0, -0.032, 0.01, 0.0214, 0.0323, 0.003 + 0.002 * k), p.sole])
    else
      shoe.push([
        ball(0, y - S.fr.y * 0.54, z, w * (0.92 + 0.04 * k), S.fr.y * 0.46, d * (0.94 + 0.04 * k)),
        p.sole,
      ])
    if (name === 'Sota' || name === 'Ren') {
      for (let i = 0; i < 2; i++) {
        const a = z + d * (0.44 + 0.23 * i)
        shoe.push([
          piping(
            [
              [-w * 0.49, y + 0.006, a],
              [0, y + S.fr.y * (0.99 - 0.21 * i), a],
              [w * 0.49, y + 0.006, a],
            ],
            0.0015 + 0.0005 * k,
          ),
          p.shoe,
        ])
      }
    } else if (name === 'Mina' || name === 'Ume') {
      shoe.push([
        piping(
          [
            [-w * 0.82, y + 0.004, z + d * 0.48],
            [0, y + S.fr.y * 0.99, z + d * 0.51],
            [w * 0.82, y + 0.004, z + d * 0.48],
          ],
          0.003 + 0.001 * k,
        ),
        p.shoe,
      ])
      shoe.push([ball(sign * w * 0.7, y + 0.009, z + d * 0.53, 0.003, 0.003, 0.003), '#e5b766'])
    } else if (name === 'Jiro') {
      shoe.push([
        piping(
          [
            [-w * 0.69, y + 0.004, z + d * 0.68],
            [0, y + S.fr.y * 0.8, z + d * 0.72],
            [w * 0.69, y + 0.004, z + d * 0.68],
          ],
          0.0023,
        ),
        p.shoe,
      ])
    } else shoe.push([ball(0, -0.007, 0.028, 0.004, 0.003, 0.003), '#c96143'])
    add('ft' + side, shoe)
  }
  if (combine && made.length) return trimBatch(made)
  return () => {

    for (const part of made) {
      part.removeFromParent()
      part.children.forEach((m) => m.geometry.dispose())
    }
  }
}
function frontAt(S, y) {
  const [p, r] = S.belly
  return p.z + r.z * Math.sqrt(Math.max(0, 1 - ((y - p.y) / r.y) ** 2))
}

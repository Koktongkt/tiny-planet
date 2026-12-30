import {storeTop,STORE_BACK,STORE_FRONT,storeFloor} from '../../world/storeFit.js'
import {HOME_S} from '../../home/yard.js'
import { TEA_STOOLS, TEA_STOOL_TOP } from '../../world/teaFurniture.js'
import { STALL_STOOLS, STALL_STOOL_TOP } from '../../world/stallStools.js'
// Village market assets. Front is +Z and the base is y = 0, in the prop kit's room units.
import * as THREE from 'three'
import { CART_BURNER } from '../../world/cartBurner.js'
import { defineProp } from '../kit.js'
import './exterior.js' // wateringCan

const PI = Math.PI
const WOOD = '#916038', EDGE = '#b77b48', DARK = '#69442d', BACK = '#654b35'
const WALL = '#eac997', CREAM = '#f7dfaf', INK = '#393932', METAL = '#51443e', STONE = '#aba091'
const SAGE = '#80a485', TEAL = '#528f94', RED = '#c46350', GOLD = '#dc9f46', BLUE = '#4f6893'
const OLIVE = '#739442', LIME = '#a2ad55', CHALK = '#f2e7c8'
const LIGHT_TAGS = ['market', 'outdoor', 'light']
const TAGS = ['market', 'outdoor']
const ROUND = { r: 0.009 }
const PLAIN = { r: 0, out: false }
const SMALL = { lo: [6, 4], out: false }
const SQUARE = new THREE.BoxGeometry()
const CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 12)
const TAPERED_CYLINDER = new THREE.CylinderGeometry(1, 0.79, 1, 12)
const RING = new THREE.TorusGeometry(1, 0.13, 4, 12)
const ICE = new THREE.DodecahedronGeometry(1)
const BARREL = new THREE.LatheGeometry([
  [0, 0], [0.79, 0], [0.87, 0.11], [1, 0.45], [1, 0.57], [0.87, 0.89], [0.83, 1], [0, 1],
].map(([x, y]) => new THREE.Vector2(x, y)), 14)
const axis = new THREE.Vector3(0, 0, 1)

const bevels = new Map()
function block(k, size, pos, color, extra) {
  const opts = { ...ROUND, ...extra }
  const r = Math.min(opts.r, ...size.map(n => n * 0.27))
  if (r < 0.002) {
    k.add(SQUARE, pos, color, { ...opts, scale: size })
    return
  }
  const key = [...size, r].map(n => n.toFixed(5)).join(':')
  if (!bevels.has(key)) {
    const [x, y, z] = size.map(n => n / 2 - r)
    const face = new THREE.Shape().moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y)
    const geometry = new THREE.ExtrudeGeometry(face, { depth: 2 * z, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 1, steps: 1 })
    geometry.translate(0, 0, -z)
    bevels.set(key, geometry)
  }
  k.add(bevels.get(key), pos, color, opts)
}

function rod(k, from, to, width, color, out = false) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to)
  const dir = b.clone().sub(a)
  const length = dir.length()
  const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(axis, dir.normalize()))
  k.add(SQUARE, a.lerp(b, 0.5).toArray(), color, { scale: [width, width, length], rot: [rotation.x, rotation.y, rotation.z], out })
}

function stroke(k, points, width, color) {
  for (let i = 1; i < points.length; i++) rod(k, points[i - 1], points[i], width, color)
}

function cylinder(k, [r, h], pos, color, opts = {}) {
  const { tapered, ...rest } = opts
  k.add(tapered ? TAPERED_CYLINDER : CYLINDER, pos, color, { scale: [r, h, r], out: false, ...rest })
}

function shape(points, depth) {
  const profile = new THREE.Shape()
  profile.moveTo(...points[0])
  for (const p of points.slice(1)) profile.lineTo(...p)
  profile.closePath()
  return new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: false })
}

function frame(x, y, z, yaw = 0) {
  return new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
}

function flower(k, x, y, z, r, color, facing = false) {
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4
    const u = Math.cos(a) * r * 0.68, v = Math.sin(a) * r * 0.68
    const size = facing ? [r * 0.55, r * 0.55, r * 0.21] : [r * 0.55, r * 0.32, r * 0.55]
    k.ball(size, [x + u, y + (facing ? v : 0), z + (facing ? 0 : v)], color, SMALL)
  }
  k.ball(r * 0.34, [x, y + (facing ? 0 : r * 0.25), z + (facing ? r * 0.25 : 0)], '#e7b857', SMALL)
}

function barrel(k, x, y, z, r, h) {
  k.add(BARREL, [x, y, z], EDGE, { scale: [r, h, r] })
  for (const t of [0.18, 0.81]) cylinder(k, [r * 0.964, h * 0.1], [x, y + h * t, z], '#66605a', { out: true })
  for (let i = 0; i < 14; i++) {
    const a = i * PI / 7, dx = Math.sin(a), dz = Math.cos(a)
    const pt = (t, f) => [x + r * f * dx, y + h * t, z + r * f * dz]
    stroke(k, [pt(0.23, 0.925), pt(0.46, 1.006), pt(0.56, 1.006), pt(0.75, 0.931)], 0.003, DARK)
  }
}

function planter(k, x, y, z, r, flowers = false, woodenBarrel = false) {
  if (woodenBarrel) barrel(k, x, y, z, r, r * 1.39)
  else {
    cylinder(k, [r, r * 1.35], [x, y + r * 0.675, z], EDGE, { tapered: true, out: true })
    cylinder(k, [r * 1.035, r * 0.16], [x, y + r * 1.26, z], DARK)
    cylinder(k, [r * 1.065, r * 0.14], [x, y + r * 0.31, z], DARK)
  }
  cylinder(k, [r * 0.81, r * 0.04], [x, y + r * 1.34, z], BACK)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, e = r * (i % 2 ? 0.49 : 0.62)
    k.ball([r * 0.37, r * 0.73, r * 0.29], [x + Math.sin(a) * e, y + r * (1.7 + (i % 3) * 0.23), z + Math.cos(a) * e],
      i % 3 ? OLIVE : LIME, { ...SMALL, rot: [0.82, a, 0], order: 'YXZ' })
  }
  if (flowers) {
    const colors = ['#edb066', '#d38eb2', '#a28ab9', '#e8b5c2', '#8aa7d0']
    for (let i = 0; i < colors.length; i++) {
      const a = i * 2.4
      flower(k, x + Math.sin(a) * r * 0.66, y + r * (2.13 + (i % 3) * 0.26), z + Math.cos(a) * r * 0.66, r * 0.35, colors[i])
    }
  }
}

function window(k, x, y, z, yaw, lit = false) {
  k.within(frame(x, y, z, yaw), () => {
    block(k, [0.26, 0.23, 0.029], [0, 0, 0], DARK)
    block(k, [0.212, 0.182, 0.013], [0, 0, 0.02], lit ? '#ffba6c' : '#a7b9bb', { glow: lit, out: false })
    for (const side of [-1, 1]) {
      block(k, [0.024, 0.239, 0.036], [side * 0.123, 0, 0.017], EDGE)
      block(k, [0.249, 0.025, 0.039], [0, side * 0.112, 0.018], EDGE)
    }
    block(k, [0.018, 0.183, 0.028], [0, 0, 0.029], WOOD)
    block(k, [0.215, 0.018, 0.028], [0, 0, 0.03], WOOD)
    block(k, [0.278, 0.025, 0.064], [0, -0.125, 0.032], EDGE)
  })
}

function paperLantern(k, x, y, z, s, lit) {
  if (lit) k.halo([x, y, z], 0.18 * s, '#ffbd79')
  const r = 0.043 * s
  k.ball([r, 0.064 * s, r], [x, y, z], lit ? '#ffd496' : '#ebbc7c', { lo: [12, 8], glow: lit })
  for (const side of [-1, 1]) {
    cylinder(k, [r * 0.65, 0.013 * s], [x, y + side * 0.06 * s, z], METAL, { out: true })
  }
  for (let i = -2; i <= 2; i++) {
    const radius = r * Math.sqrt(1 - (i * 0.25) ** 2)
    k.add(RING, [x, y + i * 0.016 * s, z], lit ? '#c68d56' : '#ca9c60',
      { scale: [radius * 0.9, radius * 0.9, 0.009 * s], rot: [PI / 2, 0, 0], out: false })
  }
  rod(k, [x, y + 0.065 * s, z], [x, y + 0.095 * s, z], 0.009 * s, METAL)
}

const SHINGLES = ['#56535a', '#65626a', '#605d65']
const INDIGO = ['#405a81', '#48668e', '#45618a']
const GABLE = shape([[-1, 0], [1, 0], [0, 1]], 1).rotateY(PI / 2)
// The semicircular cloth tab is part of each stripe.
const SCALLOP = shape([[0, 0], [1, 0], [1, -0.22], [0.94, -0.55], [0.77, -0.86], [0.5, -1],
  [0.23, -0.86], [0.06, -0.55], [0, -0.22]], 1)

function roof(k, { w, d, eave, rise, stripe, tiles, ridgeCaps = true, closedGables = true }) {
  const reach = d / 2 + 0.075, angle = Math.atan2(rise, reach), length = Math.hypot(reach, rise)
  const width = w + 0.12, ridge = eave + rise
  for (const side of [-1, 1]) {
    const pitch = side * angle
    if (stripe) {
      const step = width / 7
      for (let col = 0; col < 7; col++) {
        const x = (col - 3) * step, color = col % 2 ? CREAM : stripe
        block(k, [step + 0.0005, 0.043, length + 0.012], [x, eave + rise / 2, side * reach / 2], color,
          { r: 0, rot: [pitch, 0, 0], out: false })
        k.add(SCALLOP, [x - step / 2, eave + 0.01, side * reach - 0.014], color,
          { scale: [step, 0.069, 0.027], out: false })
      }
    } else {
      block(k, [width, 0.044, length], [0, eave + rise / 2 - 0.014, side * reach / 2], tiles[0], { rot: [pitch, 0, 0] })
      const cols = w > 0.76 ? 7 : 5, rows = w > 0.76 ? 5 : 4
      const step = width / cols
      for (let row = 0; row < rows; row++) {
        const t = (row + 0.5) / rows, kick = t ** 4 * 0.02
        for (let col = 0; col < cols; col++) {
          const x = (col - (cols - 1) / 2) * step, z = side * t * reach, y = ridge - t * rise + kick + 0.018
          const color = tiles[(row * 2 + col * 5) % tiles.length]
          block(k, [step * 0.991, 0.046, length / rows * 1.1], [x, y, z], color,
            { r: 0.017, rot: [pitch - side * t ** 3 * 0.13, 0, 0], out: false })
          if (tiles === INDIGO && (row + col * 2) % 3 !== 2) {
            k.ball([0.007, 0.004, 0.007], [x, y + 0.023, z + side * 0.004], '#9aa8bb', SMALL)
          }
        }
      }
    }
    for (const x of [-w / 2, w / 2]) rod(k, [x, ridge - 0.022, 0], [x, eave - 0.021, side * reach], 0.046, WOOD, true)
  }
  block(k, [width + 0.012, 0.057, 0.064], [0, ridge + 0.021, 0], stripe ? EDGE : tiles[0])
  if (tiles && ridgeCaps) {
    for (const x of [-width / 2 + 0.025, width / 2 - 0.025]) {
      block(k, [0.073, 0.082, 0.08], [x, ridge + 0.04, 0], tiles[0])
      cylinder(k, [0.039, 0.02], [x * 1.065, ridge + 0.01, 0], tiles[1], { rot: [0, 0, PI / 2], out: true })
    }
  }
  if (!closedGables) return
  for (const side of [-1, 1]) {
    k.add(GABLE, [side * w / 2 - 0.008, eave - 0.012, 0], WALL, { scale: [0.016, rise - 0.01, d / 2], out: false })
    block(k, [0.028, rise - 0.027, 0.034], [side * w / 2, eave + rise / 2 - 0.025, 0], WOOD)
  }
}

function stoneBase(k, w, d, h) {
  block(k, [w + 0.064, h, d + 0.065], [0, h / 2, 0], STONE)
  const count = Math.round(w / 0.132)
  for (let i = 1; i < count; i++) {
    const x = (i / count - 0.5) * w
    block(k, [0.004, h * 0.74, 0.004], [x, h / 2, d / 2 + 0.033], '#82776c', PLAIN)
  }
}

function noren(k, x, y, z, w, h, color) {
  rod(k, [x - w / 2 - 0.033, y, z], [x + w / 2 + 0.033, y, z], 0.023, EDGE, true)
  for (const col of [-1, 0, 1]) {
    const px = x + col * w / 3
    block(k, [w / 3 - 0.006, h, 0.017], [px, y - h * 0.52, z + 0.015], color, { rot: [0.06 * col, 0, 0], r: 0.006 })
    block(k, [0.021, 0.034, 0.034], [px, y - 0.002, z + 0.005], color, { out: false })
  }
}

function garland(k, w, y, z, flags, lit, lanterns = false) {
  const height = t => y - 0.052 * 4 * t * (1 - t)
  const point = t => [(t - 0.5) * w, height(t), z]
  const ribbon = shape([[-0.5, 0], [0.5, 0], [0, -1]], 0.07)
  for (let i = 0; i < 10; i++) rod(k, point(i / 10), point((i + 1) / 10), 0.009, DARK)
  flags.forEach((color, i) => {
    const t = lanterns ? (i ? 0.66 : 0.34) : (i + 0.5) / flags.length
    k.add(ribbon, point(t), color, { scale: [0.09, lanterns ? 0.1 : 0.073, 0.17], rot: [0, 0, 0.1 * (i - 1)], out: false })
  })
  if (lanterns) for (const t of [0.16, 0.5, 0.84]) {
    const [x, top] = point(t)
    paperLantern(k, x, top - 0.12, z, 1.07, lit)
  }
  if (lit) for (const t of [0.075, 0.25, 0.43, 0.57, 0.75, 0.925]) {
    const [x, top] = point(t)
    k.ball(0.013, [x, top - 0.014, z + 0.009], '#ffda88', { ...SMALL, glow: true })
  }
}

function sign(k, x, z, type, yaw = 0) {
  k.within(frame(x, 0, z, yaw), () => {
    for (const side of [-1, 1]) {
      rod(k, [side * 0.091, 0.018, 0.066], [side * 0.091, 0.295, 0.013], 0.032, EDGE, true)
      rod(k, [side * 0.091, 0.018, -0.086], [side * 0.091, 0.295, 0.009], 0.026, WOOD, true)
    }
    block(k, [0.175, 0.248, 0.023], [0, 0.162, 0.039], EDGE, { rot: [-0.188, 0, 0] })
    const paper = type === 'notice'
    const board = new THREE.Matrix4().makeRotationX(-0.188).setPosition(0, 0.162, 0.052)
    k.within(board, () => {
      block(k, [0.147, 0.204, 0.012], [0, 0, 0], paper ? DARK : INK, PLAIN)
      if (paper) {
        block(k, [0.109, 0.149, 0.009], [-0.005, 0.008, 0.007], CREAM, { r: 0.003, out: false, rot: [0, 0, 0.04] })
        block(k, [0.04, 0.017, 0.006], [0, 0.079, 0.014], WOOD, PLAIN)
        for (let row = 0; row < 5; row++) block(k, [0.07 - row % 2 * 0.016, 0.003, 0.004], [-0.006, 0.049 - row * 0.022, 0.015], WOOD, PLAIN)
        return
      }
      const draw = pts => stroke(k, pts.map(([px, py]) => [px, py, 0.009]), 0.005, CHALK)
      if (type === 'seed') {
        draw([[0.002,-0.043],[0,0.025],[0.024,0.053]])
        draw([[0,0.017],[-0.031,0.025],[-0.047,0.052],[-0.02,0.049],[0,0.026],[0,0.017]])
        draw([[0.007,0.038],[0.014,0.064],[0.044,0.078],[0.036,0.048],[0.007,0.038]])
        draw([[-0.056,-0.054],[-0.018,-0.044],[0.001,-0.052],[0.038,-0.035],[0.051,-0.04],[0.017,-0.065],[-0.024,-0.069],[-0.056,-0.054]])
      } else if (type === 'fish') {
        draw([[-0.054,0],[-0.034,0.033],[0.004,0.04],[0.04,0.015],[0.063,0.032],[0.059,-0.022],[0.038,-0.005],[0.004,-0.032],[-0.034,-0.024],[-0.054,0]])
        draw([[-0.025,0.004],[-0.02,0.011],[-0.014,0.003],[-0.02,-0.002],[-0.025,0.004]])
        draw([[0.006,0.037],[0.013,0.057],[0.031,0.024]])
      } else if (type === 'soup') {
        draw([[-0.052,0.005],[0.052,0.005],[0.038,-0.026],[0.018,-0.043],[-0.018,-0.043],[-0.038,-0.026],[-0.052,0.005]])
        for (const d of [-0.02, 0.003, 0.026]) draw([[d,0.015],[d-0.008,0.03],[d+0.004,0.046],[d,0.059]])
      } else {
        draw([[-0.053,-0.032],[-0.039,0.015],[-0.017,0.034],[0.012,0.037],[0.037,0.017],[0.054,-0.024],[0.024,-0.011],[0,-0.015],[-0.023,-0.013],[-0.053,-0.032]])
        for (const d of [-0.019, 0.005, 0.026]) draw([[d,-0.01],[d-0.006,0.02]])
      }
    })
  })
}

function tub(k, x, y, z, w, d, h, metal = false) {
  const color = metal ? '#a4a8a3' : '#bf8e55', rim = metal ? '#c2c2b4' : '#d3a164'
  block(k, [w, 0.023, d], [x, y + 0.012, z], color)
  for (const side of [-1, 1]) {
    block(k, [w, h, 0.019], [x, y + h / 2, z + side * (d / 2 - 0.009)], color, { r: 0.005 })
    block(k, [0.019, h, d - 0.024], [x + side * (w / 2 - 0.009), y + h / 2, z], color, { r: 0.005 })
    block(k, [w + 0.006, 0.014, 0.025], [x, y + h, z + side * (d / 2 - 0.009)], rim, { out: false })
    block(k, [0.025, 0.014, d - 0.027], [x + side * (w / 2 - 0.009), y + h, z], rim, { out: false })
  }
  if (!metal) {
    block(k, [w * 0.97, 0.005, 0.004], [x, y + h * 0.53, z + d / 2], DARK, PLAIN)
    for (let i = -2; i <= 2; i++) block(k, [0.003, h * 0.77, 0.004], [x + i * w * 0.15, y + h / 2, z + d / 2], '#9e7149', PLAIN)
  }
}

function seeds(k, x, y, z, shade, size = 1) {
  const w = 0.164 * size, d = 0.133 * size
  tub(k, x, y, z, w, d, 0.053 * size)
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5; i++) {
    const n = row * 5 + i
    k.ball([0.013 * size, 0.011 * size, 0.016 * size],
      [x + (i - 2) * w * 0.15 + Math.sin(n * 4) * 0.005, y + (0.047 + (n % 3) * 0.004) * size, z + (row - 1.5) * d * 0.17],
      n % 3 ? shade : '#e5b86c', { ...SMALL, lo: [4, 3], rot: [0, n * 2.4, 0] })
  }
}

function bread(k, x, y, z, long = false, roll = 0) {
  const tone = roll % 2 ? '#db9a50' : '#c7803a', h = long ? 0.077 : 0.033
  k.ball([long ? 0.026 : 0.041, h, long ? 0.023 : 0.034], [x, y + h, z], tone, { lo: [8, 6] })
  for (let i = -1; i <= 1; i++) {
    const pts = long
      ? [[x - 0.013, y + h * (1.04 + i * 0.4), z + 0.019], [x + 0.011, y + h * (1.22 + i * 0.4), z + 0.023]]
      : [[x + i * 0.016 - 0.007, y + h * 1.76, z + 0.017], [x + i * 0.016 + 0.004, y + h * 1.92, z - 0.014]]
    rod(k, ...pts, 0.0045, '#efb968')
  }
}

function basketBread(k, x, y, z, long) {
  tub(k, x, y, z, 0.18, 0.145, 0.057)
  const layout = long ? [[-0.052, 0], [0.005, 0], [0.056, 0]] : [[-0.043, -0.026], [0.044, -0.025], [-0.033, 0.022], [0.042, 0.024]]
  layout.forEach(([dx, dz], i) => bread(k, x + dx, y + 0.038, z + dz, long, i))
}

function fish(k, x, y, z, size, color, yaw = 0, dried = false) {
  k.within(frame(x, y, z, yaw).scale(new THREE.Vector3(size, size, size)), () => {
    k.ball([0.093, 0.056, 0.035], [0, 0, 0], color, { lo: [10, 6], out: true })
    k.add(shape([[0.065, 0], [0.131, 0.046], [0.148, 0.039], [0.126, 0], [0.148, -0.039], [0.13, -0.045]], 0.026),
      [0, 0, -0.013], color, { out: true })
    k.add(shape([[-0.023, 0.036], [0.037, 0.079], [0.067, 0.034]], 0.018),
      [0, 0, -0.009], color, { out: false })
    for (const side of [-1, 1]) {
      const eye = dried ? '#79542e' : CREAM
      k.ball([0.017, 0.017, 0.009], [-0.052, 0.014, side * 0.028], eye, SMALL)
      if (!dried) k.ball([0.008, 0.008, 0.006], [-0.054, 0.015, side * 0.036], INK, SMALL)
      stroke(k, [[-0.029, 0.033, side * 0.029], [-0.018, 0, side * 0.036], [-0.026, -0.029, side * 0.031]], 0.003, dried ? WOOD : '#567788')
    }
  })
}

/** the row of dried fish under the front of Oharu's stall, in the stall's own frame */
export function driedFish(k, y = 0.305) {
  for (let i = 0; i < 4; i++) {
    const x = -0.308 + i * 0.135
    rod(k, [x, y + 0.335, 0.205], [x, y + 0.268, 0.225], 0.007, EDGE)
    const transform = frame(x, y + 0.239, 0.232).multiply(new THREE.Matrix4().makeRotationZ(-1.35 + i * 0.08))
    k.within(transform, () => fish(k, 0, 0, 0, 0.63, '#c39b60', 0, true))
  }
}

function fishStock(k, y, z) {
  // A side rack with a sagging knotted net and corks along the headline.
  const net = (along, down) => [.51 + .025 * down, .33 - .055 * Math.sin(Math.PI * along) - .17 * down, -.28 + .43 * along]
  for (const end of [0,1]) rod(k, [.51,0,net(end,0)[2]], net(end,0), .018, WOOD)
  for (let i=0;i<=6;i++) rod(k, net(i/6,0), net(i/6,1), .004, '#85795e')
  for (let row=0;row<=3;row++) for (let i=0;i<6;i++)
    rod(k, net(i/6,row/3), net((i+1)/6,row/3), .004, '#9b8b68')
  for (const t of [.1,.5,.9]) k.ball([.017,.019,.021], net(t,0), '#ce9354', SMALL)
  for (const [index, x] of [-0.223, 0.055].entries()) {
    tub(k, x, y, z, 0.241, 0.193, 0.07, true)
    for (let i = 0; i < 10; i++) {
      k.add(ICE, [x + (i % 5 - 2) * 0.036, y + 0.049, z + (i < 5 ? -0.052 : 0.035)], i % 3 ? '#a9cfe0' : '#d6e8eb',
        { scale: [0.031, 0.028, 0.028], rot: [i * 1.4, i * 2.4, i * 0.5], out: false })
    }
    fish(k, x - 0.038, y + 0.084, z + 0.027, 0.62, index ? '#dd804e' : '#8dbfd2', -0.62)
    fish(k, x + 0.052, y + 0.086, z - 0.03, 0.57, '#6197b3', 0.45)
  }
  barrel(k, 0.299, y, z, 0.077, 0.081)
  cylinder(k, [0.058, 0.004], [0.299, y + 0.083, z], DARK)
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4, r = 0.052 * Math.sqrt(i / 19)
    k.ball([0.008, 0.006, 0.011], [0.299 + Math.sin(a) * r, y + 0.087, z + Math.cos(a) * r],
      i % 3 ? '#bc8b51' : '#d3a566', SMALL)
  }
  // Four dried fish hang here too, until Oharu takes them down to tie on more (driedFish, world/StallKeep.jsx)
  for (let i = 0; i < 2; i++) {
    const x = 0.263 + i * 0.079
    rod(k, [x, y + 0.334, 0.205], [x, y + 0.252 - i * 0.03, 0.218], 0.006, EDGE)
    block(k, [0.07, 0.081, 0.018], [x, y + 0.223 - i * 0.03, 0.218], EDGE)
    block(k, [0.036, 0.041, 0.009], [x, y + 0.225 - i * 0.03, 0.231], CREAM, PLAIN)
  }
  k.within(frame(0.478, y + 0.225, 0.03, PI / 2), () => {
    rod(k, [0, 0.027, 0], [0, 0.167, 0], 0.013, WOOD)
    fish(k, 0, 0.018, 0.019, 0.95, '#7ca4b9')
  })
}

const seedLeaf = new THREE.BufferGeometry()
seedLeaf.setAttribute('position', new THREE.Float32BufferAttribute([
  0,0,0, .019,.6,-.013, .042,1,0, 0,0,0, .042,1,0, .019,.6,.013,
  .042,1,0, .019,.6,-.013, 0,0,0, .019,.6,.013, .042,1,0, 0,0,0
],3))
seedLeaf.computeVertexNormals()
// the keeper's own stool, with a cushion in the stall's colour
function stool(k, [x, z], cushion) {
  const top = STALL_STOOL_TOP
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) rod(k, [x + a * .058, 0, z + b * .054], [x + a * .038, top - .035, z + b * .036], .017, DARK, true)
  cylinder(k, [.068, .02], [x, top - .032, z], EDGE, { out: true })
  cylinder(k, [.062, .022], [x, top - .011, z], cushion, { out: true })
}

function seedStock(k, y, z) {
  block(k,[.32,.028,.60],[-.65,.015,.005],'#986f4a',{r:0,out:false})
  for (const side of [-1,1]) block(k,[.021,.041,.62],[-.65+side*.16,.025,.005],EDGE,{r:0,out:false})
  for (const end of [-1,1]) block(k,[.32,.041,.022],[-.65,.025,.005+end*.30],EDGE,{r:0,out:false})
  for (let row=0; row<2;row++) for(let plant=0;plant<5;plant++){
    const x=-.72+row*.14, z=-.21+plant*.115, h=.034+row*.016
    for(const side of [-1,1]) k.add(seedLeaf,[x,.035,z],row?OLIVE:LIME,{out:false,scale:[1,h,1],rot:[0,side<0?PI:0,0]})
  }
  block(k,[.012,.11,.014],[-.65,.07,.285],WOOD,{r:0,out:false})
  block(k,[.082,.052,.014],[-.65,.116,.285],CREAM,{r:0,out:false})
  seeds(k, -0.304, y, z, '#e6bb73')
  seeds(k, -0.116, y, z, '#c99453')
  planter(k, 0.056, y, z, 0.039)
  // Fuku's watering can stands between the pots until she takes it (world/StallKeep.jsx)
  stool(k, STALL_STOOLS.fuku, '#c9675a')
  tub(k, .47, 0, .43, .135, .115, .055) // her wool
  for (const [i, [dx, dz, color]] of [[-.03, .018, '#e9b64c'], [.032, .02, '#c74630'], [.002, -.026, '#fff4e2']].entries()) {
    const h = .058 + i * .004
    k.ball([.033, .031, .033], [.47 + dx, h, .43 + dz], color, { lo: [8, 6], out: true })
    for (const tilt of [.5, 1.2]) k.add(RING, [.47 + dx, h, .43 + dz], i === 2 ? '#e3c9a4' : i ? '#a53a28' : '#c98f2c', { scale: [.0325, .0305, .02], rot: [tilt, i + tilt, 0], out: false })
  }
  planter(k, 0.354, y, z - 0.034, 0.049)
  block(k, [0.413, 0.027, 0.152], [-0.224, y + 0.127, 0.12], EDGE)
  seeds(k, -0.319, y + 0.141, 0.13, '#d6a35b')
  seeds(k, -0.145, y + 0.141, 0.13, '#c89149')
  block(k, [0.398, 0.17, 0.026], [0.204, y + 0.233, 0.125], EDGE, { rot: [-0.28, 0, 0] })
  for (let i = 0; i < 3; i++) {
    const x = 0.084 + i * 0.12
    block(k, [0.086, 0.135, 0.013], [x, y + 0.239, 0.147], CREAM, { rot: [-0.28, 0, 0], r: 0.003 })
    block(k, [0.021, 0.031, 0.013], [x, y + 0.305, 0.137], SAGE, { rot: [-0.28, 0, 0], r: 0.003 })
    flower(k, x, y + 0.235, 0.158, 0.021, i === 2 ? GOLD : OLIVE, true)
  }
}

function table(k, x, y, z, w, d) {
  block(k, [w, 0.046, d], [x, y, z], EDGE)
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    block(k, [0.052, y, 0.056], [x + side * w * 0.39, y / 2, z + end * d * 0.34], WOOD, { rot: [0.09 * end, 0, -0.06 * side] })
  }
  for (const dz of [-d / 6, d / 6]) block(k, [w * 0.95, 0.002, 0.003], [x, y + 0.023, z + dz], WOOD, PLAIN)
}

function bowl(k, x, y, z, r, shell, liquid, handle = false) {
  cylinder(k, [r, r * 0.68], [x, y + r * 0.34, z], shell, { out: true, tapered: true })
  cylinder(k, [r * 0.88, 0.005], [x, y + r * 0.682, z], liquid)
  k.add(RING, [x, y + r * 0.685, z], shell,
    { scale: [r * 0.89, r * 0.89, r * 0.55], rot: [PI / 2, 0, 0], out: false })
  if (handle) k.add(RING, [x + r, y + r * 0.44, z], shell, { scale: [r * 0.36, r * 0.36, r * 0.42], out: true })
}

function soupStock(k, w, y, z, lit) {
  const { x, z: center, clearance } = CART_BURNER
  // A lowered iron-lined return: its open centre admits the live clay burner.
  const outer = .145, rail = outer-clearance, h = .15
  const cartSide = -w / 2
  const joinWidth = cartSide - (x + outer)
  const joinX = cartSide - joinWidth / 2
  block(k,[joinWidth,h,outer*2],[joinX,h/2,center],WOOD)
  block(k,[joinWidth,.016,outer*2],[joinX,h,center],METAL)
  for (const sign of [-1,1]) {
    block(k,[rail,h,outer*2],[x+sign*(clearance+rail/2),h/2,center],WOOD)
    block(k,[rail+.004,.016,outer*2+.004],[x+sign*(clearance+rail/2),h,center],METAL)
    block(k,[clearance*2,h,rail],[x,h/2,center+sign*(clearance+rail/2)],EDGE)
    block(k,[clearance*2,.016,rail],[x,h,center+sign*(clearance+rail/2)],METAL)
  }
  bowl(k, -.17, y, z, .067, CREAM, '#c78949')
  bowl(k, -.015, y, z + .015, .057, CREAM, '#cf8342')
  if (lit) bowl(k, -.27, y, z - .05, .035, WOOD, '#e9ae57')
  // his own red bowls, stacked, and a jar of chopsticks; the stool he sits on to eat
  for (let i = 0; i < 3; i++) {
    cylinder(k, [.058, .04], [.135, y + .02 + i * .019, z], '#c74630', { out: true, tapered: true })
    cylinder(k, [.0595, .006], [.135, y + .041 + i * .019, z], '#fff4e2')
  }
  cylinder(k, [.05, .004], [.135, y + .082, z], '#8f3324')
  cylinder(k, [.026, .056], [.245, y + .028, z - .01], BLUE, { out: true })
  for (let i = 0; i < 5; i++) rod(k, [.245 + (i - 2) * .006, y + .03, z - .01 + (i % 2) * .008], [.245 + (i - 2) * .016, y + .115 - (i % 2) * .008, z - .012 + (i % 2) * .014], .006, WOOD)
  stool(k, STALL_STOOLS.daikichi, '#c74630')
}

// Kiko's clay oven, built against the side of her stall: a stone hearth with its wood underneath, a round clay dome with
// a mouth to the front, a short chimney, and the long peel leaning beside it
function oven(k, x, z, lit) {
  const h = .205
  block(k, [.205, h, .215], [x, h / 2, z], '#a79979')
  block(k, [.13, .105, .02], [x, .078, z + .102], DARK, PLAIN)
  for (const [i, [dx, y]] of [[-.036, .045], [0, .05], [.036, .044], [-.018, .083], [.02, .085]].entries()) cylinder(k, [.018, .03], [x + dx, y, z + .108], i % 2 ? '#c08a5c' : EDGE, { rot: [PI / 2, 0, 0] })
  block(k, [.222, .022, .236], [x, h + .009, z], STONE)
  k.ball([.1, .104, .1], [x, h + .022, z - .006], '#d08a62', { lo: [14, 10], out: true })
  cylinder(k, [.054, .03], [x, h + .06, z + .078], '#b56f4c', { rot: [PI / 2 - .2, 0, 0], out: true })
  cylinder(k, [.04, .008], [x, h + .058, z + .094], lit ? '#ff9d4a' : '#4d332a', { rot: [PI / 2 - .2, 0, 0], glow: lit })
  cylinder(k, [.024, .07], [x + .01, h + .144, z - .034], '#b56f4c', { out: true })
  cylinder(k, [.031, .014], [x + .01, h + .18, z - .034], '#d08a62', { out: true })
  rod(k, [x + .128, .01, z + .06], [x + .112, .4, z - .06], .012, WOOD, true)
  block(k, [.062, .085, .01], [x + .11, .44, z - .072], EDGE, { rot: [-.3, 0, .05] })
}

function wheel(k, x, y, z) {
  k.add(RING, [x, y, z], EDGE, { scale: [0.118, 0.118, 0.125] })
  cylinder(k, [0.022, 0.035], [x, y, z], WOOD, { rot: [PI / 2, 0, 0], out: true })
  for (let n = 0; n < 8; n++) {
    const a = n * PI / 4
    rod(k, [x, y, z], [x + Math.cos(a) * 0.109, y + Math.sin(a) * 0.109, z], 0.015, WOOD)
  }
}

function stall(k, config, lit) {
  const {
    w, d, goods, stripe, signType, tiles, ridgeCaps,
    eave = goods === 'kiosk' ? 0.697 : 0.776,
    rise = goods === 'kiosk' ? 0.184 : 0.225,
    counterBoards = [WOOD, '#9a6840'],
  } = config
  const small = goods === 'kiosk', cart = goods === 'soup'
  const counterY = goods==='general'?storeTop(HOME_S)-.027:cart ? 0.312 : 0.278, shelfZ = d / 2 + 0.071
  const base = cart || goods === 'gear' || goods === 'fish' || goods === 'seed' ? 0.006 : 0.047
  if (base > 0.01) stoneBase(k, w, d + 0.11, base)
  const general=goods==='general'
  if(general){
    const floor=storeFloor()
    block(k,[.99,base,.195],[0,base/2,.478],STONE)
    block(k,[w-.04,floor-base,d],[0,(floor+base)/2,0],WOOD)
    block(k,[w-.04,counterY-base,.026],[0,(counterY+base)/2,.299],DARK)
    block(k,[w-.04,counterY-floor,.038],[0,(counterY+floor)/2,-.26],BACK)
  }else block(k, [w - 0.04, counterY - base, d], [0, (counterY + base) / 2, 0.015], DARK)
  const plankCount = Math.round(w / 0.073)
  for (let i = 0; i < plankCount; i++) {
    const x = ((i + 0.5) / plankCount - 0.5) * (w - 0.06)
    block(k, [(w - 0.065) / plankCount, counterY - base - 0.025, 0.014], [x, (base + counterY) / 2, d / 2 + 0.022],
      counterBoards[i % 3 ? 0 : 1], { r: 0.002, out: false })
  }
  block(k, [w, 0.042, d + 0.075], [0, base + 0.023, 0.036], WOOD)
  if(general)block(k,[w+.055,.054,STORE_FRONT-STORE_BACK],[0,counterY,(STORE_FRONT+STORE_BACK)/2],EDGE)
  else block(k, [w + 0.055, 0.053, d + 0.222], [0, counterY, 0.076], EDGE)
  const upper = eave - counterY
  if (!config.staffed) block(k, [w - 0.059, upper, 0.047], [0, counterY + upper / 2, -d / 2 + 0.031], BACK)
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.033)
    if(!general||side<0)block(k, [0.047, upper - 0.035, d - 0.077], [x, counterY + upper / 2, -0.01], WALL)
    for (const edge of [-1, 1]) {
      block(k, [0.06, eave - base, 0.065], [x, (eave + base) / 2, edge * (d / 2 - 0.01)], WOOD)
      block(k, [0.068, 0.047, 0.072], [x, base + 0.024, edge * (d / 2 - 0.01)], EDGE, { out: false })
    }
    block(k, [0.064, 0.052, d + 0.034], [x, eave - 0.014, 0], WOOD)
  }
  block(k, [w - 0.03, 0.038, 0.048], [0, eave - 0.039, d / 2 - 0.015], WOOD)
  roof(k, { w, d: d + 0.047, eave, rise, stripe, tiles: tiles ?? (small ? INDIGO : null), ridgeCaps })
  if (signType) {
    const onLeft = signType === 'seed' || (signType === 'bread' && config.id !== 'red-bakery-stall')
    const offset = config.id === 'red-bakery-stall' ? .23 : .115
    sign(k, (w / 2 + offset) * (onLeft ? -1 : 1), d / 2 + .1, signType, onLeft ? .18 : -.12)
  }

  const y = counterY + 0.027
  switch (goods) {
    case 'general':
      storeStock(k, w, d, eave, y, shelfZ, lit, config.working)
      break
    case 'seed':
      seedStock(k, y, shelfZ)
      planter(k, w / 2 + 0.066, 0, 0.079, 0.066)
      window(k, -w / 2 - 0.003, 0.492, -0.048, -PI / 2, lit)
      break
    case 'gear':
      gearStock(k,y,config.staffed)
      break
    case 'fish':
      fishStock(k, y, shelfZ)
      break
    case 'bread':
      basketBread(k, -0.244, y, shelfZ, false)
      basketBread(k, -0.045, y, shelfZ, false)
      basketBread(k, 0.153, y, shelfZ - 0.015, true)
      planter(k, 0.283, y, shelfZ + 0.022, 0.045, true)
      planter(k, -w / 2 - 0.07, 0, 0.075, 0.066)
      if (config.id === 'red-bakery-stall') oven(k, .50, -.03, lit)
      window(k, -w / 2, 0.493, -0.06, -PI / 2, lit)
      break
    case 'soup':
      soupStock(k, w, y, shelfZ, lit)
      garland(k, w - 0.05, 0.646, d / 2 + 0.095, [RED, RED, SAGE, TEAL, RED], lit)
      paperLantern(k, w / 2 - 0.014, 0.582, d / 2 + 0.039, 0.79, lit)
      wheel(k, -w * 0.294, 0.134, d / 2 + 0.023)
      wheel(k, -w * 0.294, 0.134, -d / 2 - 0.014)
      break
    case 'kiosk':
      noren(k, -0.022, 0.638, d / 2 + 0.019, 0.45, 0.092, '#506d95')
      paperLantern(k, w / 2 - 0.018, 0.468, d / 2 + 0.066, 1.07, lit)
      break
  }
}

const PARASOL = new THREE.ConeGeometry(1, 1, 12, 1, true)
const PARASOL_RIM = new THREE.CylinderGeometry(1, 1, 1, 12)
function parasol(k, x, z) {
  const top = 0.78, r = 0.415, h = 0.107
  block(k, [0.116, 0.05, 0.113], [x, 0.025, z], '#a79979')
  rod(k, [x, 0.047, z], [x + .22, top + h / 2, z], 0.025, WOOD, true)
  const center = x + .22
  k.add(PARASOL, [center, top, z], '#ca5545', { scale: [r, h, r], out: false })
  k.add(PARASOL_RIM, [center, top - h / 2, z], '#b14737', { scale: [r, 0.019, r], out: true })
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6
    rod(k, [center, top + h / 2 + 0.003, z], [center + Math.sin(a) * r, top - h / 2 + 0.002, z + Math.cos(a) * r], 0.004, '#c1513d')
  }
  cylinder(k, [0.027, 0.027], [center, top + h / 2 + 0.013, z], RED, { out: true })
}

function blossomTree(k, x, z) {
  block(k, [0.19, 0.157, 0.18], [x, 0.079, z], '#9b9385')
  block(k, [0.202, 0.047, 0.192], [x, 0.151, z], STONE)
  block(k, [0.157, 0.012, 0.152], [x, 0.178, z], OLIVE, { out: false })
  const p = (dx, y, dz) => [x + dx, y, z + dz]
  rod(k, p(0, 0.17, 0), p(-0.025, 0.517, -0.012), 0.046, WOOD, true)
  const branches = [[-0.035,0.29,0.023,-0.09,0.44,0.023], [0,0.347,0,0.103,0.483,0.037],
    [-0.016,0.43,-0.005,-0.035,0.59,-0.002], [0.054,0.421,0.019,0.134,0.55,0.066], [-0.04,0.334,0.024,-0.085,0.41,0.077]]
  branches.forEach(([ax, ay, az, bx, by, bz], i) => {
    rod(k, p(ax, ay, az), p(bx, by, bz), i % 2 ? 0.023 : 0.024, WOOD, true)
    flower(k, x + bx, by, z + bz + 0.014, i % 2 ? 0.044 : 0.05, i % 2 ? '#e29aa9' : '#f1aab4', true)
    k.ball(0.019, p(bx + 0.035, by - 0.028, bz), '#d78a91', SMALL)
  })
}

function teaHouse(k, lit) {
  const w = 0.796, d = 0.61, eave = 0.722
  stoneBase(k, w, d, 0.064)
  block(k, [w, eave - 0.06, d], [0, (eave + 0.06) / 2, 0], WALL, { r: 0.016 })
  for (const x of [-w / 2 + 0.014, w / 2 - 0.014]) for (const z of [-d / 2 + 0.013, d / 2 - 0.013]) {
    block(k, [0.059, eave - 0.065, 0.06], [x, (eave + 0.065) / 2, z], WOOD)
  }
  for (const side of [-1, 1]) for (const y of [0.112, eave - 0.031]) {
    block(k, [w + 0.039, 0.048, 0.048], [0, y, side * d / 2], WOOD)
    block(k, [0.05, 0.048, d + 0.031], [side * w / 2, y, 0], WOOD)
  }
  block(k, [0.4, 0.555, 0.048], [-0.008, 0.355, d / 2 + 0.008], DARK)
  block(k, [0.347, 0.507, 0.051], [-0.008, 0.351, d / 2 + 0.019], WOOD)
  block(k, [0.305, 0.241, 0.024], [-0.008, 0.476, d / 2 + 0.042], lit ? '#ebb77a' : '#af8155', { glow: lit, out: false })
  for (let i = -3; i <= 3; i++) {
    block(k, [0.013, 0.236, 0.019], [i * 0.043 - 0.008, 0.476, d / 2 + 0.057], DARK, PLAIN)
    block(k, [0.004, 0.218, 0.005], [i * 0.043 - 0.008, 0.223, d / 2 + 0.046], DARK, PLAIN)
  }
  block(k, [0.332, 0.025, 0.026], [-0.008, 0.381, d / 2 + 0.057], WOOD)
  noren(k, -0.018, 0.651, d / 2 + 0.095, 0.465, 0.193, '#4c5f95')
  rod(k, [0.311, 0.62, d / 2 + 0.015], [0.311, 0.62, d / 2 + 0.111], 0.018, WOOD, true)
  paperLantern(k, 0.311, 0.498, d / 2 + 0.111, 1.3, lit)
  window(k, w / 2, 0.454, 0.031, PI / 2, lit)
  window(k, -w / 2, 0.465, -0.07, -PI / 2, lit)
  roof(k, { w: w + 0.04, d: d + 0.049, eave, rise: 0.24, tiles: SHINGLES })
  parasol(k, -.24, .46)
  for (const [x,z] of Object.values(TEA_STOOLS)) {
    cylinder(k,[.072,.083],[x,.0415,z],WOOD)
    cylinder(k,[.085,.025],[x,TEA_STOOL_TOP-.0125,z],'#b86b55')
  }
  table(k, 0.008, 0.137, 0.547, 0.427, 0.199)
  bowl(k, -0.122, 0.162, 0.551, 0.042, CREAM, '#ad6837', true)
  bowl(k, 0.128, 0.162, 0.551, 0.039, CREAM, '#ad6837', true)
  block(k, [0.099, 0.015, 0.077], [0, 0.164, 0.549], '#ba9b77')
  for (const x of [-0.022, 0.021]) k.ball([0.014, 0.009, 0.017], [x, 0.176, 0.55], '#dfb389', SMALL)
  // Shizuka's flowers on the near corner of the table, and the paper lantern she keeps straight, hung from the parasol
  k.within(frame(.0705, .16, .592), () => {
    cylinder(k, [.017, .02], [0, .01, 0], '#7fa7b8', { out: true })
    k.ball([.03, .029, .03], [0, .035, 0], '#7fa7b8', { lo: [10, 8], out: true })
    cylinder(k, [.0155, .024], [0, .07, 0], '#7fa7b8', { out: true })
    k.add(RING, [0, .036, 0], CREAM, { scale: [.0295, .0295, .02], rot: [PI / 2, 0, 0], out: false })
    stroke(k, [[0, .075, 0], [-.012, .125, 0], [-.005, .16, .004], [-.028, .2, .004]], .006, DARK)
    rod(k, [-.006, .14, .003], [.022, .167, .004], .005, DARK)
    for (const [i, [x, y, z]] of [[-.028, .202, .006], [-.012, .178, .009], [.023, .17, .008], [.003, .148, .01], [-.013, .129, .008]].entries()) flower(k, x, y, z, .016, i % 2 ? '#f1aab4' : '#ffd3d8', true)
  })
  paperLantern(k, -.107, .397, .58, 1.12, lit)
  rod(k, [-.107, .5, .58], [-.107, .79, .58], .005, DARK)
  planter(k, -0.49, 0, 0.249, 0.076)
  planter(k, 0.428, 0, 0.389, 0.075)
  blossomTree(k, 0.477, 0.124)
}

function streetlamp(k, lit) {
  if (lit) k.halo([0, 0.574, 0], 0.215, '#ffba75')
  block(k, [0.133, 0.043, 0.133], [0, 0.022, 0], METAL)
  block(k, [0.105, 0.071, 0.105], [0, 0.069, 0], METAL)
  cylinder(k, [0.029, 0.396], [0, 0.271, 0], METAL, { tapered: true, out: true })
  for (const y of [0.118, 0.436, 0.478]) cylinder(k, [0.044, 0.034], [0, y, 0], METAL, { out: true })
  block(k, [0.129, 0.024, 0.129], [0, 0.504, 0], METAL)
  k.add(new THREE.CylinderGeometry(0.08, 0.054, 0.132, 4).rotateY(PI / 4), [0, 0.574, 0], lit ? '#f6d39b' : '#dcaf65', { glow: lit, out: !lit })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(k, [sx * 0.039, 0.51, sz * 0.039], [sx * 0.059, 0.644, sz * 0.059], 0.013, METAL, true)
  block(k, [0.164, 0.024, 0.164], [0, 0.655, 0], METAL)
  k.add(new THREE.CylinderGeometry(0.047, 0.112, 0.072, 4).rotateY(PI / 4), [0, 0.7, 0], METAL)
  cylinder(k, [0.037, 0.017], [0, 0.744, 0], METAL, { out: true })
  k.ball(0.026, [0, 0.77, 0], METAL, { lo: [8, 6] })
}

function coinBox(k) {
  block(k, [0.354, 0.349, 0.293], [0, 0.177, 0], WOOD)
  for (const ex of [-1, 1]) {
    for (const ez of [-1, 1]) block(k, [0.045, 0.347, 0.045], [ex * 0.168, 0.178, ez * 0.141], EDGE)
    block(k, [0.386, 0.048, 0.322], [0, 0.176 + ex * 0.15, 0], EDGE)
  }
  for (const x of [-0.103, -0.035, 0.042, 0.108]) {
    block(k, [0.004, 0.263, 0.004], [x, 0.177, 0.149], DARK, PLAIN)
  }
  block(k, [0.13, 0.005, 0.037], [0, 0.351, 0.006], INK, { r: 0.002, out: false })
  cylinder(k, [0.056, 0.015], [0, 0.163, 0.163], '#e2a645', { rot: [PI / 2, 0, 0], out: true })
  k.add(RING, [0, 0.163, 0.172], '#c38534', { scale: [0.04, 0.04, 0.018], out: false })
  block(k, [0.04, 0.091, 0.077], [0.199, 0.217, 0.016], RED)
  block(k, [0.004, 0.012, 0.048], [0.222, 0.232, 0.016], INK, PLAIN)
}

const STORE_TILES = ['#b76236', '#c67141', '#c06a3a']

function storeJar(k, x, y, z, h, color) {
  cylinder(k, [0.03, h], [x, y + h / 2, z], color, { out: true, tapered: true })
  cylinder(k, [0.029, 0.012], [x, y + h, z], CREAM)
  block(k, [0.03, 0.021, 0.004], [x, y + h * 0.53, z + 0.03], CREAM, PLAIN)
}

function storeBag(k, x, y, z, h, color) {
  block(k, [0.078, h, 0.065], [x, y + h / 2, z], color, { r: 0.016 })
  block(k, [0.049, 0.02, 0.005], [x, y + h * 0.54, z + 0.034], CREAM, PLAIN)
}

function storeStock(k, w, d, eave, y, shelfZ, lit, working) {
  const front = d / 2
  const back = -.162
  for (const row of [0.398, 0.504]) {
    block(k, [w - 0.21, 0.025, 0.17], [0, row, back], EDGE)
  }
  for (const x of [-0.425, 0.425]) {
    block(k, [0.028, 0.244, 0.108], [x, 0.422, back - 0.03], WOOD)
  }
  for (const [index, color] of [TEAL, '#d39457', '#b97766', '#829969'].entries()) {
    const x = -0.365 + index * 0.089
    storeJar(k, x, 0.517, back + 0.032, 0.062 + (index % 2) * 0.022, color)
    storeBag(k, x + 0.014, 0.411, back + 0.051, 0.067 - (index % 2) * 0.012, '#a98759')
  }
  for (let col = 0; col < 3; col++) for (let tier = 0; tier < 3; tier++) {
    const color = [CREAM, '#a8aa87', '#b97766'][(col + tier) % 3]
    block(k, [0.105 - tier * 0.005, 0.02, 0.093], [0.126 + col * 0.109, 0.42 + tier * 0.019, back + 0.026], color)
  }
  for (const [index, color] of ['#c49862', '#8e9a79', '#c79469'].entries()) {
    storeBag(k, 0.126 + index * 0.1, 0.517, back + 0.032, 0.076 + index * 0.009, color)
  }

  tub(k, -0.379, y, shelfZ - 0.014, 0.236, 0.142, 0.064)
  for (let i = 0; i < 8; i++) {
    const x = -0.379 + (i % 4 - 1.5) * 0.044, z = shelfZ - 0.014 + (i < 4 ? -0.03 : 0.023)
    k.ball([0.021, 0.024, 0.021], [x, y + 0.052, z], i % 3 ? '#bc6d48' : '#d4aa63', SMALL)
    block(k, [0.006, 0.013, 0.006], [x, y + 0.074, z], OLIVE, PLAIN)
  }
  // in the village his row of tins stands here instead (world/FarmKeep.jsx), for he takes them down to count
  if (!working) for (const [i, color] of ['#708e84', '#cb9655', '#bc7664'].entries()) {
    storeJar(k, -.095+i*.083,.629,back+.014,.078-i*.01,color)
  }
  for (const [i, color] of [CREAM, '#bb8b68', '#a3ac8c'].entries()) {
    block(k, [0.155 - i * 0.016, 0.027, 0.103], [0.335, y + 0.013 + i * 0.026, shelfZ - 0.016], color)
  }

  // A permanent wrapping station and a shelf of corked jars. Only loose
  // pieces being animated are omitted from the baked counter.
  block(k,[.32,.021,.12],[0,.618,back],EDGE)
  for(const x of [-.142,.142])block(k,[.014,.09,.084],[x,.562,back],WOOD)
  block(k,[.24,.02,.115],[.279,.618,back+.012],EDGE)
  for(const x of [.201,.326]){
    block(k,[.097,.055,.074],[x,.651,back+.035],'#e2b885')
    block(k,[.012,.056,.077],[x,.651,back+.035],RED,PLAIN)
    block(k,[.1,.008,.078],[x,.651,back+.035],CREAM,PLAIN)
  }
  cylinder(k,[.024,.048],[.447,y+.024,.39],RED)
  for(const dy of [.005,.044])cylinder(k,[.029,.008],[.447,y+dy,.39],WOOD)
  if(!working){
    block(k,[.24,.024,.085],[0,y+.012,.362],WOOD)
    for(const [i,c] of [TEAL,GOLD,RED].entries())storeJar(k,(i-1)*.073,y+.024,.362,.067,c)
    block(k,[.106,.046,.078],[.177,y+.023,.368],'#e3b881')
    block(k,[.01,.048,.081],[.177,y+.023,.368],RED,PLAIN)
  }

  // The shallow awning sits above the same open serving bay as the other market stalls.
  const stripeWidth = (w + 0.076) / 9
  for (let col = 0; col < 9; col++) {
    const x = (col - 4) * stripeWidth, shade = col % 2 ? '#f3ce82' : '#dead49'
    block(k, [stripeWidth + 0.0005, 0.028, 0.175], [x, eave - 0.058, front + 0.087], shade,
      { ...PLAIN, rot: [0.2, 0, 0] })
    k.add(SCALLOP, [x - stripeWidth / 2, eave - 0.067, front + 0.163], shade,
      { scale: [stripeWidth, 0.047, 0.018], out: false })
  }
  rod(k, [w / 2 - 0.022, eave - 0.133, front], [w / 2 - 0.022, eave - 0.133, front + 0.088], 0.016, DARK, true)
  paperLantern(k, w / 2 - 0.022, eave - 0.226, front + 0.088, 0.98, lit)
  // Leave the right bay open for the keeper.
  block(k,[.125,.05,.33],[w/2+.046,.025,.02],WOOD)
  window(k, -w / 2 + 0.004, 0.529, 0.016, -PI / 2, lit)
  planter(k, -w / 2 - 0.036, 0, front - 0.002, 0.073, true)
  barrel(k, w / 2 + 0.069, 0, -0.267, 0.071, 0.133)
}

const WELL_BLUE = ['#4b6696', '#5874a6', '#536d9e']
const WELL_STONE = ['#b4a58f', '#c3b49e', '#aea292', '#cbbba4']

// One bevelled stone wedge, reused around each course of the well.
function masonryWedge(inner, outer, height, count, bevel) {
  const halfAngle = PI / count - 0.009 - bevel / outer
  const points = (radius, direction) => Array.from({ length: 4 }, (_, i) => {
    const a = direction * (i / 3 * 2 - 1) * halfAngle
    return [radius * Math.cos(a), radius * Math.sin(a)]
  })
  const perimeter = [...points(outer - bevel, 1), ...points(inner + bevel, -1)]
  const outline = new THREE.Shape().moveTo(...perimeter[0])
  for (const p of perimeter.slice(1)) outline.lineTo(...p)
  outline.closePath()
  return new THREE.ExtrudeGeometry(outline, {
    depth: height - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
  }).rotateX(-PI / 2).translate(0, bevel, 0)
}

function wellCourse(k, inner, outer, y, height, count, stagger, colors, bevel) {
  const wedge = masonryWedge(inner, outer, height, count, bevel)
  for (let i = 0; i < count; i++) {
    k.add(wedge, [0, y, 0], colors[(i * 3 + (i >> 2)) % colors.length],
      { rot: [0, (i + stagger) * 2 * PI / count, 0], out: false })
  }
}

function wellGarden(k) {
  wellCourse(k, 0.535, 0.59, 0, 0.033, 22, 0.1, WELL_STONE, 0.004)
  k.add(new THREE.RingGeometry(0.355, 0.542, 30).rotateX(-PI / 2), [0, 0.022, 0], '#879a4c', { out: false })
  const flowers = [[-0.88, 0.46, '#ec9b9b'], [-0.53, 0.512, '#e4a0a7'], [-0.27, 0.459, CREAM], [0.08, 0.501, CREAM],
    [0.51, 0.481, '#e4a358'], [1, 0.48, '#e3b169'], [1.81, 0.485, '#e59897'], [2.5, 0.479, CREAM],
    [-2.64, 0.478, '#e3b169'], [-1.67, 0.468, CREAM]]
  for (let i = 0; i < 29; i++) {
    const a = i * 2 * PI / 29, r = 0.45 + Math.sin(i * 3.4) * 0.038
    const x = Math.sin(a) * r, z = Math.cos(a) * r
    const height = 0.075 + (i % 3) * 0.013
    k.ball([0.043, height * 0.47, 0.033], [x, height * 0.54, z], i % 3 ? OLIVE : LIME,
      { ...SMALL, rot: [0.7, a, (i % 2 - 0.5) * 0.6] })
    k.ball([0.031, 0.032, 0.024], [x * 1.09, 0.04, z * 1.09], i % 4 ? '#728e44' : '#91a552', SMALL)
  }
  for (const [a, r, color] of flowers) {
    const x = Math.sin(a) * r, z = Math.cos(a) * r
    rod(k, [x, 0.031, z], [x, 0.086, z], 0.007, OLIVE)
    flower(k, x, 0.088, z, 0.028 + Math.abs(Math.sin(a)) * 0.01, color)
  }
}

function buildBucket(k) {
  const y = 0.241, r = 0.104, h = 0.132
  const outside = [[0, 0], [0.74, 0], [0.79, 0.1], [1, 0.94], [1.02, 1], [0.85, 1]]
  const inside = [[0.85, 1], [0.67, 0.15], [0, 0.15]]
  for (const [profile, color] of [[outside, EDGE], [inside, DARK]]) {
    const bucket = new THREE.LatheGeometry(profile.map(([radius, height]) => new THREE.Vector2(radius * r, height * h)), 14)
    k.add(bucket, [0, y, 0.037], color, { out: profile === outside })
  }
  for (const [t, bandRadius] of [[0.22, 0.83], [0.82, 0.978]]) {
    k.add(RING, [0, y + h * t, 0.037], WOOD, { scale: [r * bandRadius, r * bandRadius, 0.053], rot: [PI / 2, 0, 0], out: false })
  }
  for (let i = 0; i < 14; i++) {
    const a = i * PI / 7
    const stave = (t, f) => [Math.sin(a) * r * f, y + h * t, 0.037 + Math.cos(a) * r * f]
    rod(k, stave(0.12, 0.795), stave(0.92, 1.002), 0.0025, DARK)
  }
  const handle = Array.from({ length: 11 }, (_, i) => {
    const a = PI * i / 10
    return [Math.cos(a) * 0.1, y + h * 0.9 + Math.sin(a) * 0.065, 0.037]
  })
  stroke(k, handle, 0.01, METAL)

}

function marketWell(k, { garden, movingBucket }) {
  if (garden) wellGarden(k)
  // Recessed water and a continuous dark inner wall behind the masonry joints.
  const liner = new THREE.LatheGeometry([new THREE.Vector2(0.304, 0.1055), new THREE.Vector2(0.304, -0.1055)], 40)
  k.add(liner, [0, 0.114, 0], '#726c61', { out: false })
  k.add(new THREE.CylinderGeometry(0.306, 0.306, 0.021, 36), [0, 0.103, 0], '#51767d', { out: false, hi: 0.11 })
  for (const [x, z, r] of [[0.052, 0.06, 0.135], [-0.114, -0.064, 0.062]]) {
    k.add(RING, [x, 0.115, z], '#78a0a0', { scale: [r, r * 0.7, 0.012], rot: [PI / 2, 0, 0], out: false })
  }
  wellCourse(k, 0.301, 0.395, 0.005, 0.114, 12, 0, WELL_STONE, 0.008)
  wellCourse(k, 0.301, 0.399, 0.115, 0.094, 12, 0.5, WELL_STONE, 0.009)
  wellCourse(k, 0.288, 0.419, 0.208, 0.077, 12, 0, ['#d2c4ad', '#cbbca6', '#dacdb6'], 0.009)

  const spindleY = 0.61, postX = 0.286, eave = 0.802
  for (const x of [-postX, postX]) {
    block(k, [0.067, 0.557, 0.075], [x, 0.52, 0], WOOD, { r: 0.013 })
    block(k, [0.089, 0.032, 0.108], [x, 0.768, 0], EDGE)
    for (const side of [-1, 1]) {
      rod(k, [x, 0.706, 0], [x, 0.804, side * 0.154], 0.027, WOOD, true)
    }
    cylinder(k, [0.029, 0.011], [x, spindleY, 0.041], EDGE, { rot: [PI / 2, 0, 0] })
  }
  rod(k, [-postX - 0.046, spindleY, 0], [postX + 0.058, spindleY, 0], 0.042, DARK, true)
  cylinder(k, [0.037, 0.187], [0, spindleY, 0], EDGE, { rot: [0, 0, PI / 2], out: true })
  for (let turn = -4; turn <= 4; turn++) {
    const angle = turn * 0.17
    k.add(RING, [turn * 0.017, spindleY, 0], turn % 3 ? '#c8a575' : '#ae8959',
      { scale: [0.042, 0.042, 0.035], rot: [angle, PI / 2, 0], out: false })
  }
  stroke(k, [[postX + 0.035, spindleY, 0], [0.385, spindleY, 0.011], [0.408, spindleY - 0.019, 0.042],
    [0.413, spindleY - 0.109, 0.116], [0.428, spindleY - 0.141, 0.126], [0.483, spindleY - 0.144, 0.126]], 0.017, METAL)
  cylinder(k, [0.018, 0.066], [0.471, spindleY - 0.144, 0.126], WOOD, { rot: [0, 0, PI / 2], out: true })
  if (!movingBucket) {
    buildBucket(k)
    rod(k, [0,.423,.037], [0,.594,.037], .011, '#b89361')
  }
  roof(k, { w: 0.67, d: 0.324, eave, rise: 0.154, tiles: WELL_BLUE, ridgeCaps: false, closedGables: false })
}

const STALLS = [
  { id: 'fuku-seed-stall', name: "Fuku's Seed Stall", w: 0.89, d: 0.492, stripe: SAGE, goods: 'seed', signType: 'seed' },
  { id: 'oharu-fish-stall', name: "Oharu's Fish Stall", w: 0.89, d: 0.492, stripe: TEAL, goods: 'fish', signType: 'fish' },
  { id: 'red-bakery-stall', name: 'Red Bakery Stall', w: 0.766, d: 0.451, stripe: RED, goods: 'bread', signType: 'bread' },
  { id: 'teal-bakery-stall', name: 'Teal Bakery Stall', w: 0.766, d: 0.451, stripe: TEAL, goods: 'bread' },
  { id: 'soup-cart', name: 'Soup Cart', w: 0.674, d: 0.43, stripe: GOLD, goods: 'soup', signType: 'soup' },
  { id: 'indigo-kiosk', name: 'Indigo Kiosk', w: 0.56, d: 0.412, goods: 'kiosk' },
]

export const MARKET_IDS = [
  'market-well',
  'market-general-store',
  'market-fuku-seed-stall', 'market-shizuka-tea-house', 'market-oharu-fish-stall',
  'market-red-bakery-stall', 'market-teal-bakery-stall', 'market-soup-cart', 'market-indigo-kiosk',
  'market-lantern-string', 'market-coin-box', 'market-notice-board', 'market-streetlamp', 'market-flower-barrel',
]

for (const spec of STALLS) {
  const w = spec.w + (spec.signType || spec.goods === 'bread' ? 0.39 : 0.18)
  defineProp('market-' + spec.id, { name: spec.name, size: [w, 1.07, 0.82], tags: TAGS, opts: { lit: false } },
    (k, { lit }) => stall(k, spec, lit))
}
defineProp('well-bucket', {name:'Wooden well bucket', size:[.22,.44,.22], tags:TAGS}, buildBucket)
defineProp('market-well', { name: 'Market Square Well', size: [1.18, 1.01, 1.18], tags: TAGS, opts: { garden: true } }, marketWell)
defineProp('market-general-store', { name: 'General Store', size: [1.48, 1.19, 1.03], tags: LIGHT_TAGS, opts: { lit: false } },
  (k, { lit, working=false }) => stall(k, {
    working, w: 1.104, d: 0.59, eave: 0.991, rise: 0.151, goods: 'general',
    tiles: STORE_TILES, ridgeCaps: false, counterBoards: ['#bd864c', '#c48d53'],
  }, lit))
defineProp('market-shizuka-tea-house', { name: "Shizuka's Tea House", size: [1.47, 1.06, 1.29], tags: LIGHT_TAGS, opts: { lit: false } },
  (k, { lit }) => teaHouse(k, lit))
defineProp('market-lantern-string', { name: 'Lantern String', size: [0.941, 0.79, 0.23], tags: LIGHT_TAGS, opts: { lit: false } }, (k, { lit }) => {
  for (const x of [-0.379, 0.379]) {
    block(k, [0.062, 0.773, 0.065], [x, 0.39, 0], EDGE)
    for (const dy of [0, 0.013]) k.add(RING, [x, 0.69 + dy, 0], DARK, { scale: [0.043, 0.044, 0.052], rot: [PI / 2, 0, 0], out: false })
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4
      k.ball([0.027, 0.057, 0.023], [x + Math.sin(a) * 0.044, 0.045, Math.cos(a) * 0.039],
        i % 2 ? OLIVE : LIME, { ...SMALL, rot: [0.8, a, 0], order: 'YXZ' })
    }
  }
  garland(k, 0.758, 0.702, 0.017, [GOLD, TEAL], lit, true)
})
defineProp('market-coin-box', { name: 'Market Coin Box', size: [0.45, 0.354, 0.33], tags: TAGS }, coinBox)
defineProp('market-notice-board', { name: 'Market Notice Board', size: [0.23, 0.324, 0.225], tags: TAGS }, k => sign(k, 0, 0, 'notice'))
defineProp('market-streetlamp', { name: 'Market Streetlamp', size: [0.17, 0.798, 0.17], tags: LIGHT_TAGS, opts: { lit: false } },
  (k, { lit }) => streetlamp(k, lit))
defineProp('market-flower-barrel', { name: 'Flower Barrel', size: [0.26, 0.34, 0.26], tags: TAGS },
  k => planter(k, 0, 0, 0, 0.118, true, true))

defineProp('market-feeder', {name:'Hanging seed feeder',size:[.32,.72,.46],tags:TAGS}, k=>{
  rod(k,[0,.64,0],[0,.68,.29],.035,WOOD)
  rod(k,[0,.54,0],[0,.67,.22],.023,EDGE)
  for(const x of [-.11,.11]) for(const z of [.18,.37])
    rod(k,[0,.675,.275],[x,.32,z],.006,'#b29568')
  block(k,[.265,.025,.22],[0,.304,.275],WOOD)
  for(const x of [-.128,.128]) block(k,[.012,.036,.22],[x,.32,.275],EDGE)
  for(const z of [.17,.38]) block(k,[.255,.036,.012],[0,.32,z],EDGE)
  for(let i=0;i<14;i++)k.ball([.009,.005,.006],[Math.sin(i*2.4)*.083,.323,.275+Math.cos(i*1.7)*.067],i%2?GOLD:CREAM,SMALL)
})

// Quayside catch counter. Use the fish shop's tubs, ice, net colours and fish.
export function prawn(k,x,z,yaw,y=.168){
  k.within(frame(x*.85,y,z*.85,yaw).scale(new THREE.Vector3(.83,.83,.83)),()=>{
    for(let i=0;i<6;i++){
      const a=.49*i
      k.ball([.031-i*.002,.026-i*.002,.024-i*.001],[-.048+.055*Math.sin(a),.002*i,-.048*Math.cos(a)],i%2?'#fd9c72':'#eb6947',{lo:[8,6],out:false})
    }
    for(const d of [-1,1]){
      k.ball(.005,[-.06,.014,-.048+d*.015],INK,{out:false})
      k.ball([.019,.008,.012],[-.038+d*.014,.015,.057],'#dd523c',{rot:[0,d*.51,0],out:false})
      rod(k,[-.065,0,-.049],[-.095,.012,-.048+d*.027],.003,WOOD)
    }
  })
}
defineProp('market-day-catch', {name:'Day catch',size:[1.06,1.01,.61],tags:TAGS},(k,{quayside=false})=>{
  const blue='#355b7a', sea='#517f8e', brass='#d09a48'
  k.within(frame(0,quayside?.161:.103,-.116),()=>{
  for(const x of [-.438,.438]){
    block(k,[.048,.842,.049],[x,.317,-.117],WOOD)
    block(k,[.057,.056,.055],[x,-.058,-.117],EDGE)
    rod(k,[x,.48,-.117],[x,.702,.172],.031,EDGE,true)
  }
  // Single pitched canvas with a dark split valance and a pale fish crest.
  for(let i=-4;i<=4;i++){
    block(k,[.117,.034,.588],[i*.116,.788,0],i%2?sea:blue,{rot:[.23,0,0],out:false})
  }
  for(const z of [-.284,.283]) block(k,[1.056,.025,.026],[0,.784-z*.23,z],CREAM)
  noren(k,0,.708,.277,.959,.14,blue)
  for(const x of [-.32,0,.32]){
    block(k,[.282,.008,.006],[x,.582,.301],CREAM,PLAIN)
    k.ball([.071,.032,.006],[x,.643,.305],CREAM,SMALL)
    k.add(shape([[.046,0],[.097,.031],[.097,-.031]],.006),[x,.643,.303],CREAM,SMALL)
    k.ball(.007,[x-.04,.649,.311],blue,SMALL)
  }
  })
  block(k,[.89,.172,.426],[0,.113,.012],WOOD)
  for(let i=-4;i<=4;i++) block(k,[.094,.164,.021],[i*.098,.112,.229],i%3?EDGE:'#bc8146')
  for(const y of [.032,.193])block(k,[.93,.036,.49],[0,y,.017],DARK)
  block(k,[.978,.037,.554],[0,.219,.035],'#b4ced1')
  if(quayside)block(k,[.4,.034,.19],[0,.262,-.261],WOOD)
  for(const x of [-.31,0,.31]){
    const colour=x<0?'#6388a5':x>0?'#5c9998':'#e48468'
    k.within(frame(x,quayside?.258:.288,.115,0).multiply(new THREE.Matrix4().makeRotationX(quayside?.145:.302)),()=>{
      tub(k,0,0,0,.301,.377,.067,true)
      block(k,[.26,.029,.33],[0,.043,0],'#c5e1eb',PLAIN)
      for(let i=0;i<24;i++){
        k.add(ICE,[(i%5-2)*.05,.058,(Math.floor(i/5)-2)*.068],'#e0f2f3',
          {scale:[.027,.021,.036],rot:[i*1.4,i*2.4,i*.5],out:false})
      }
      if(quayside&&x===0){
        for(const side of [-1,1])for(let j=-1;j<=1;j++)prawn(k,.073*side,.12*j,.27*j+(side<0?0:Math.PI),.087)
      }else for(let j=-1;j<=1;j++){
        const m=frame(-.018,.093,j*.102,.09+j*.11).multiply(new THREE.Matrix4().makeRotationX(-1.02))
        k.within(m,()=>fish(k,0,0,0,.91-.08*Math.abs(j),colour))
      }
      rod(k,[.095,.06,.165],[.095,.133,.165],.012,WOOD)
      block(k,[.096,.065,.012],[.095,.118,.178],'#264455')
      for(const a of [-1,0,1]) block(k,[.009,.024,.005],[.095+a*.018,.118,.186],CREAM,PLAIN)
    })
  }
  // An enamel weighing scale and the catch waiting behind the ice trays.
  block(k,[.25,.142,.156],[.266,.303,-.155],sea)
  block(k,[.13,.155,.119],[.266,.434,-.155],sea)
  for(const [r,z,c] of [[.091,-.094,brass],[.078,-.083,CREAM]])
    k.pill([r,.016],[.266,.441,z],c,{rot:[Math.PI/2,0,0]})
  for(let j=-4;j<=4;j++)block(k,[.006,.014,.005],[.266+.057*Math.sin(.49*j),.441+.057*Math.cos(.49*j),-.072],DARK,{rot:[0,0,-.49*j],out:false})
  if(!quayside)rod(k,[.266,.441,-.069],[.243,.485,-.069],.007,RED)
  k.pill([.125,.034],[.266,.554,-.158],'#b5c6c7',{taper:.28})
  tub(k,quayside?-.27:-.189,.231,-.163,quayside?.295:.406,.156,quayside?.082:.118)
  fish(k,quayside?-.321:-.242,quayside?.326:.36,-.155,quayside?.64:.83,'#89adbb',.05)
  fish(k,quayside?-.218:-.118,quayside?.325:.363,-.137,quayside?.51:.64,'#d88e71',-.3)
})
defineProp('market-dock-crates',{name:'Landing crates',size:[.29,.23,.235],tags:TAGS},k=>{
  tub(k,0,0,0,.276,.219,.101)
  k.within(frame(0,.111,0,.15),()=>{
    tub(k,0,0,0,.276,.211,.092)
    for(let j=-1;j<=1;j++) fish(k,-.01,.091,j*.051,.72,j===0?'#7da8b4':'#658eab',.08*j)
  })
})

defineProp('market-mooring',{name:'Cork float and hawser',size:[.4,.18,.24],tags:TAGS},(k,{counter=false})=>{
  for(let i=0;i<4;i++)k.add(new THREE.TorusGeometry(.105-i*.003,.015,counter?4:6,counter?14:24),[-.066,.016+i*.026,.009*Math.cos(i)],i%2?'#deb77b':'#e8c892',{rot:[PI/2,0,0]})
  k.ball([.076,.086,.076],[.106,.084,0],RED)
  k.pill([.077,.035],[.106,.084,0],CREAM,{seg:counter?10:24})
  k.add(new THREE.TorusGeometry(.021,.008,5,12),[.106,.176,0],DARK)
  rod(k,[-.064,.084,.09],[.107,.18,0],.014,CREAM)
})
defineProp('market-rinse',{name:'Enamel rinse pail',size:[.26,.28,.24],tags:TAGS},k=>{
  k.add(TAPERED_CYLINDER,[0,.087,0],CHALK,{scale:[.11,.087,.11]})
  k.pill([.108,.006],[0,.175,0],'#7ab4c0')
  k.add(new THREE.TorusGeometry(.11,.009,6,18),[0,.178,0],BLUE,{rot:[PI/2,0,0]})
  k.add(new THREE.TorusGeometry(.111,.005,4,20,PI),[0,.15,0],METAL,{rot:[-.78,0,0]})
  k.pill([.048,.043],[-.026,.192,.012],TEAL,{taper:.83})
  rod(k,[-.005,.2,.012],[.12,.285,.043],.018,EDGE)
})
defineProp('market-net',{name:'Folded seine',size:[.32,.14,.23],tags:TAGS},k=>{
  for(let i=0;i<3;i++) block(k,[.29,.039,.194],[.007*Math.sin(i*4),.022+i*.036,0],i%2?'#43666b':'#548284',{r:.017})
  for(let i=-3;i<=3;i++) for(const sign of [-1,1]){
    rod(k,[i*.035-.035*sign,.115,-.089],[i*.035+.035*sign,.115,.089],.006,'#9dc1b1')
  }
  for(const x of [-.092,.092])block(k,[.018,.127,.208],[x,.064,0],CREAM)
  for(let i=-2;i<=2;i++) k.ball(.025,[i*.055,.097,.097],i%2?GOLD:RED)
})

// The harbour uses Oharu's timber counter and canopy. Only its stock changes.
function gearStock(k,y,staffed){
  if(staffed)block(k,[.45,.034,.28],[0,.307,-.384],WOOD)
  // Two suspended cane rods, fastened clear of the walking aisle.
  for(const x of [-.3,.3])rod(k,[x,staffed?.94:.77,.34],[x,staffed?.735:.52,.34],.009,DARK)
  for(let j=0;j<2;j++){
    const h=(staffed?.744:.532)+.065*j,s=j?1:-1
    rod(k,[-.421*s,h,.352],[.411*s,h+.022,.352],.012,j?WOOD:GOLD)
    rod(k,[-.43*s,h,.352],[-.245*s,h+.005,.352],.024,j?RED:TEAL)
    cylinder(k,[.027,.019],[-.234*s,h-.017,.352],METAL,{rot:[PI/2,0,0]})
    cylinder(k,[.015,.022],[-.234*s,h-.017,.354],GOLD,{rot:[PI/2,0,0]})
    for(let i=0;i<4;i++)k.add(new THREE.TorusGeometry(.009,.003,4,8),[(.02+.123*i)*s,h+.004*i,.352],DARK,{out:false})
  }
  const prop=(id,x,z,s,yaw)=>k.use(id,frame(x,y,z,yaw).scale(new THREE.Vector3(s,s,s)),{shadow:false,lo:[7,5],counter:true})
  prop('market-mooring',staffed?-.291:-.207,.27,staffed?.68:.91,-.09)
  prop('market-net',staffed?.284:.194,.28,staffed?.72:.98,.09)
  if(staffed){
    for(const side of [-1,1]){
      const x=side*.295
      block(k,[.207,.025,.165],[x,y+.129,-.094],EDGE)
      for(const sign of [-1,1]){
        const a=x+sign*.046
        cylinder(k,[.036,.104],[a,y+.196,-.09],side<0?sign<0?RED:TEAL:sign<0?GOLD:BLUE)
        for(const h of [.15,.242])cylinder(k,[.043,.013],[a,y+h,-.09],CREAM)
      }
      k.add(new THREE.TorusGeometry(.052,.013,5,16),[x,y+.063,-.045],GOLD)
    }
  }else{
  block(k,[.75,.028,.167],[0,y+.158,-.094],EDGE)
  for(let i=0;i<5;i++){
    const x=(i-2)*.14
    cylinder(k,[.046,.127],[x,y+.237,-.089],[RED,TEAL,GOLD,BLUE,SAGE][i])
    for(const h of [.181,.293])cylinder(k,[.057,.018],[x,y+h,-.089],CREAM)
    for(const h of [.218,.24,.262])cylinder(k,[.047,.007],[x,y+h,-.089],CREAM)
  }
  for(const x of [-.25,0,.25]){
    k.add(new THREE.TorusGeometry(.068,.016,5,16),[x,y+.077,-.045],GOLD)
    block(k,[.021,.044,.039],[x,y+.138,-.045],CREAM,PLAIN)
  }
  }
  // A pair of painted paddle blades marks the end facing the seafood counter.
  k.within(frame(.446,.514,0,PI/2),()=>{
    cylinder(k,[.153,.022],[0,0,0],WOOD,{rot:[PI/2,0,0]})
    cylinder(k,[.135,.024],[0,0,.003],'#274f60',{rot:[PI/2,0,0]})
    for(const sign of [-1,1]){
      const z=.023+.006*sign
      rod(k,[-sign*.081,-.081,z],[sign*.074,.074,z],.014,CREAM)
      block(k,[.049,.093,.012],[sign*.075,.075,z],sign>0?GOLD:RED,{rot:[0,0,-sign*PI/4],out:false})
      block(k,[.05,.012,.006],[sign*.085,.085,z+.008],CREAM,{rot:[0,0,-sign*PI/4],out:false})
    }
  })
  // Cork floats below the eave and an anchor emblem on the striped counter.
  const points=[]
  for(let i=-5;i<=5;i++){
    const x=i*.071,h=(staffed?.864:.653)+.0021*i*i
    points.push([x,h,.259])
    k.ball([.019,.031,.019],[x,h,.259],i%2?RED:CHALK,SMALL)
  }
  stroke(k,points,.009,WOOD)
  block(k,[.213,.2,.024],[0,.146,.283],'#274f60')
  k.add(new THREE.TorusGeometry(.017,.006,5,12),[0,.207,.301],CREAM)
  stroke(k,[[0,.19,.302],[0,.082,.302]],.012,CREAM)
  stroke(k,[[-.043,.165,.302],[.043,.165,.302]],.012,CREAM)
  stroke(k,[[-.062,.133,.302],[-.054,.112,.302],[0,.082,.302],[.054,.112,.302],[.062,.133,.302]],.012,CREAM)
}
const supplies={...STALLS.find(s=>s.id==='oharu-fish-stall'),goods:'gear',signType:null}
defineProp('market-harbour-supplies',{name:'Net and tackle shop',size:[1.07,1.07,.82],tags:TAGS},
  (k,{lit,quayside})=>stall(k,quayside?{...supplies,staffed:true,eave:.945}:supplies,lit))

// Quayside work yards. Keep each assembly within its registered footprint.
defineProp('harbour-drying-rack',{name:'Float line and net loft',size:[1.12,.64,.43],tags:TAGS},k=>{
  for(const x of [-.483,.483]){
    block(k,[.046,.65,.048],[x,.29,-.07],WOOD)
    block(k,[.09,.093,.29],[x,.025,-.056],DARK)
    for(let j=0;j<3;j++)cylinder(k,[.036,.013],[x,.51+j*.016,-.07],CREAM)
  }
  block(k,[1.085,.041,.05],[0,.569,-.07],EDGE)
  const pt=(i,j)=>{const t=i/26;return [(t-.5)*(.903-.015*j),.506-.075*Math.sin(Math.PI*t)-.032*j,-.044+.018*Math.sin(i*.67+j*.4)]}
  for(let i=0;i<=26;i++){
    if(i<26)rod(k,pt(i,0),pt(i+1,0),.012,WOOD)
    if(i%2===0)k.ball([.021,.029,.02],pt(i,0),i%4?RED:CHALK,SMALL)
    for(let j=i%2;j<9;j+=2)for(const d of [-1,1])if(i+d>=0&&i+d<=26)rod(k,pt(i,j),pt(i+d,j+1),.007,'#326463')
  }
  k.use('market-mooring',frame(-.19,.01,.099,.06).scale(new THREE.Vector3(.8,.8,.8)),{shadow:false,counter:true,lo:[7,5]})
  barrel(k,.311,0,.093,.105,.212)
})
defineProp('harbour-loading-stage',{name:'Freight landing',size:[1.13,.66,.59],tags:TAGS},k=>{
  for(const x of [-.445,0,.445])block(k,[.09,.12,.52],[x,.005,0],DARK)
  for(let i=-3;i<=3;i++)block(k,[1.08,.033,.072],[0,.073,.075*i],i%2?WOOD:EDGE)
  function crate(x,y,z,turn){
    k.within(frame(x,y,z,turn),()=>{
      block(k,[.318,.244,.257],[0,.122,0],'#ad7545')
      for(const s of [-1,1]){
        for(const h of [.023,.218])block(k,[.332,.038,.274],[0,h,0],'#d8a264')
        for(const i of [-1,0,1])block(k,[.006,.18,.005],[i*.08,.121,s*.129],WOOD,PLAIN)
        rod(k,[-.14,.042,s*.139],[.14,.20,s*.139],.025,'#dfb779')
        block(k,[.023,.25,.286],[s*.11,.124,0],'#525e5b',PLAIN)
      }
      block(k,[.09,.056,.008],[.04,.16,.147],CHALK,PLAIN)
      for(const a of [0,1])block(k,[.05,.006,.005],[.04,.15+.017*a,.153],WOOD,PLAIN)
    })
  }
  crate(-.335,.091,-.066,.035);crate(.016,.091,-.072,-.04);crate(-.22,.34,-.06,.16)
  barrel(k,.335,.092,-.036,.135,.32)
  k.use('market-net',frame(.105,.092,.155,.04).scale(new THREE.Vector3(.91,.91,.91)),{shadow:false,lo:[7,5]})
})

// Shared fittings for the optional harbour asset review.
export {block,rod,cylinder,frame,fish,wheel,tub,shape}

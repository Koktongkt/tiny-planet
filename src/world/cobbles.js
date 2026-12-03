// The market square's paving (drawn by world/Square.jsx as one instanced mesh of tiles plus one of grass tufts; lazy, so
// not in the startup chunk): white tiles in rings round the well, laid by hand and walked on for years.
//
// Tiles vary in size and joint and sit a little twisted, sunk or rocked; some are cracked in two or gone (a tuft of grass
// in the hole). Colours run cream to weathered grey with the odd stain, and pick up moss toward the rim, where the tiles
// sink into the turf and the grass creeps into the joints (App.jsx squareEarth). The line most feet take, from the lantern
// gate to the well, is worn smooth: whole, level, paler tiles, no weeds.
import * as THREE from 'three'
import { R, place, distToCurve, pathDir } from '../world.js'
import { SLOTS, SQUARE_R, squareEdge, spot, underSlot } from './square.js'

const WHITES = ['#f4ede3', '#ece2d4', '#e4dccf', '#f1e6d3', '#dcd3c6'].map(c => new THREE.Color(c))
const MOSS = new THREE.Color('#aebb7a'), STAIN = new THREE.Color('#d9c39c'), POLISH = new THREE.Color('#f8f3ea')
const RING = 0.3 // ring depth (world units)
const onPlane = (x, y) => spot(Math.hypot(x, y), Math.atan2(y, x)) // the square's tangent plane: x east, y north, from the well
// the gate on the plane (between the two lantern posts), for the walked line gate -> well
const GX = Math.cos(SLOTS.gate.b) * SLOTS.gate.d, GY = Math.sin(SLOTS.gate.b) * SLOTS.gate.d
/** 0..1: how near (x, y) is to the walked line from the gate to the well */
function walked(x, y) {
  const L2 = GX * GX + GY * GY, t = Math.max(0, Math.min(1, (x * GX + y * GY) / L2)), d = Math.hypot(x - GX * t, y - GY * t)
  return Math.max(0, 1 - d / 0.55)
}

/** { tiles, tufts }, deterministic (same layout every load). tiles: { pos, q, sx, sy, sz, c } for a unit tile (1 x 1
 *  footprint, height 0 to 1); tufts: { pos, q, s } */
export function pavingLayout() {
  let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tiles = [], tufts = [], reach = SQUARE_R + 0.55, ax = new THREE.Vector3(), tq = new THREE.Quaternion()
  const X0 = new THREE.Vector3(1, 0, 0), Z0 = new THREE.Vector3(0, 0, 1), x0 = new THREE.Vector3(), z0 = new THREE.Vector3()
  const tuft = (x, y, s) => { if (underSlot(x, y, 0.04)) return; const n = onPlane(x, y); tufts.push({ ...place(n, -0.01, rnd() * 6.28), s }) }
  for (let r = 0.67; r < reach; r += RING + (rnd() - 0.5) * 0.025) { // the first ring starts outside the well's flower ring
    const n = Math.max(8, Math.round(2 * Math.PI * r / 0.35)), w = 2 * Math.PI * r / n, off = rnd() * w
    for (let k = 0; k < n; k++) {
      const v = Array.from({ length: 9 }, rnd) // drawn up front: the sequence never depends on what is kept
      const a = off / r + k * 2 * Math.PI / n + (v[0] - 0.5) * 0.01 / r, rr = r + (v[1] - 0.5) * 0.024
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr, nn = onPlane(x, y), e = squareEdge(nn)
      const edge = Math.max(0, Math.min(1, (rr - (e - 0.7)) / 0.8)), wk = walked(x, y) * (1 - edge) // 0 inside, 1 past the rim; the walked line
      if (underSlot(x, y, 0.06)) continue // nothing under the stalls, the tea house, the well and the props
      if (rr > e && v[2] > Math.pow(Math.max(0, 1 - (rr - e) / 0.35), 1.4)) { if (v[3] < 0.5 && rr < e + 0.35) tuft(x, y, 0.7 + v[4] * 0.4); continue } // the broken rim
      if (distToCurve(nn, pathDir, 300) * R < 0.28) continue // the main path keeps its own sand
      if (wk < 0.3 && v[2] < 0.025 + edge * 0.08) { tuft(x, y, 0.8 + v[4] * 0.4); continue } // a lost tile: grass in the hole
      const ww = w * (0.9 + v[5] * 0.08), ll = RING * (0.88 + v[6] * 0.08), twist = (v[7] - 0.5) * 0.12 * (1 - 0.6 * wk)
      const c = WHITES[Math.floor(v[8] * WHITES.length)].clone()
      if (v[4] < 0.12 && wk < 0.3) c.lerp(STAIN, 0.35)
      c.lerp(MOSS, edge * edge * 0.55 * (0.4 + v[3] * 0.6)).lerp(POLISH, wk * 0.45).multiplyScalar(0.96 + v[3] * 0.06)
      const sink = -0.012 - edge * 0.014 - v[3] * 0.004 // the outer tiles sit down into the turf
      const pieces = v[4] > 0.92 && wk < 0.3 ? [[-0.26, 0.47], [0.25, 0.48]] : [[0, 1]] // cracked in two
      const t = onPlane(x + Math.cos(a) * 0.01, y + Math.sin(a) * 0.01).sub(nn), b = place(nn, 0, 0).q // tile local z points out from the well
      x0.copy(X0).applyQuaternion(b); z0.copy(Z0).applyQuaternion(b)
      const yaw = Math.atan2(t.dot(x0), t.dot(z0)), ta = a + Math.PI / 2 // ta: along the ring
      for (const [s, f] of pieces) {
        const pl = place(onPlane(x + Math.cos(ta) * s * ww, y + Math.sin(ta) * s * ww), sink, yaw + twist + (pieces.length > 1 ? s * 0.15 : 0))
        ax.set(rnd() - 0.5, 0, rnd() - 0.5).normalize().applyQuaternion(pl.q); tq.setFromAxisAngle(ax, (0.01 + edge * 0.05) * (1 - wk) * rnd()) // a little rocked
        pl.q.premultiply(tq)
        tiles.push({ pos: pl.pos, q: pl.q, sx: ww * f - 0.024, sy: 0.034, sz: ll, c })
      }
      const jx = x + Math.cos(a + 1.6) * ww * 0.5, jy = y + Math.sin(a + 1.6) * ww * 0.5 // the joint beside it
      if (edge > 0.3 && v[6] < edge * 0.45) tuft(jx, jy, 0.45 + v[5] * 0.3) // grass in the joints near the rim
      else if (wk < 0.3 && v[6] < 0.04) tuft(jx, jy, 0.35) // the odd weed further in
    }
  }
  return { tiles, tufts }
}

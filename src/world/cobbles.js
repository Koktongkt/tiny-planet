// The market square's cobbles (drawn by world/Square.jsx as one instanced mesh; lazy, so not in the startup chunk).
import * as THREE from 'three'
import { R, place, distToCurve, pathDir } from '../world.js'
import { SQUARE_R, SQUARE_FADE, squareEdge, spot } from './square.js'

// The cobbles (drawn by Square.jsx as one instanced mesh): flattened pebbles on a jittered hex grid, dense inside the
// ragged edge and thinning out into the grass past it, so the square fades into the meadow instead of ending at a kerb.
const STONES = ['#aab4bc', '#bcc2c6', '#9fa9b1', '#cdbfa6', '#d9cdb7', '#c4b8a3'].map(c => new THREE.Color(c))
const STEP = 0.19 // grid spacing (world units) before jitter

/** the cobbles as { pos, q, sx, sy, sz, c }, deterministic (same layout every load) */
export function cobbleLayout() {
  let seed = 20261203; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const out = [], reach = SQUARE_R + SQUARE_FADE + 0.4
  for (let y = -reach; y <= reach; y += STEP * 0.87) {
    const row = Math.round((y + reach) / (STEP * 0.87))
    for (let x = -reach + (row % 2) * STEP / 2; x <= reach; x += STEP) {
      const jx = x + (rnd() - 0.5) * STEP * 0.55, jy = y + (rnd() - 0.5) * STEP * 0.55, d = Math.hypot(jx, jy)
      const keep = rnd(), sz = rnd(), tint = rnd(), yaw = rnd() * Math.PI * 2, squash = rnd() // drawn up front: the sequence never depends on what is kept
      if (d > reach) continue
      const n = spot(d, Math.atan2(jy, jx)), e = squareEdge(n)
      const p = d < e - 0.3 ? 0.93 : Math.pow(Math.max(0, Math.min(1, (e + 0.45 - d) / 0.75)), 1.6) // dense inside, thinning into the grass
      if (keep > p) continue
      if (distToCurve(n, pathDir, 300) * R < 0.3) continue // the main path keeps its own sand
      const big = d < e ? 1 : 0.8 // the strays out in the grass are a little smaller
      const r = (0.058 + sz * 0.026) * big, pl = place(n, -0.008, yaw)
      out.push({ pos: pl.pos, q: pl.q, sx: r, sy: r * (0.26 + squash * 0.1), sz: r * (0.72 + squash * 0.28), c: STONES[Math.floor(tint * STONES.length)].clone().multiplyScalar(0.94 + squash * 0.1) })
    }
  }
  return out
}


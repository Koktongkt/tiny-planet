// The market square's cobbles (drawn by world/Square.jsx as one instanced mesh; lazy, so not in the startup chunk).
import * as THREE from 'three'
import { R, place, distToCurve, pathDir } from '../world.js'
import { SQUARE_R, SQUARE_FADE, squareEdge, spot } from './square.js'

// The paving (drawn by Square.jsx as one instanced mesh): flat, soft-edged pale slabs like the stepping stones up to her
// door (props stepStone), on a jittered hex grid. Close-set inside the ragged edge, thinning out into the grass past it,
// so the square fades into the meadow instead of ending at a kerb.
const STONES = ['#f1e7df', '#ebddd3', '#f5eee6', '#e7d4cb', '#eee3d6'].map(c => new THREE.Color(c))
const STEP = 0.255 // grid spacing (world units) before jitter

/** the cobbles as { pos, q, sx, sy, sz, c }, deterministic (same layout every load) */
export function cobbleLayout() {
  let seed = 20261203; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const out = [], reach = SQUARE_R + SQUARE_FADE + 0.4
  for (let y = -reach; y <= reach; y += STEP * 0.87) {
    const row = Math.round((y + reach) / (STEP * 0.87))
    for (let x = -reach + (row % 2) * STEP / 2; x <= reach; x += STEP) {
      const jx = x + (rnd() - 0.5) * STEP * 0.3, jy = y + (rnd() - 0.5) * STEP * 0.3, d = Math.hypot(jx, jy)
      const keep = rnd(), sz = rnd(), tint = rnd(), yaw = rnd() * Math.PI * 2, squash = rnd() // drawn up front: the sequence never depends on what is kept
      if (d > reach) continue
      const n = spot(d, Math.atan2(jy, jx)), e = squareEdge(n)
      const p = d < e - 0.3 ? 0.93 : Math.pow(Math.max(0, Math.min(1, (e + 0.45 - d) / 0.75)), 1.6) // dense inside, thinning into the grass
      if (keep > p) continue
      if (distToCurve(n, pathDir, 300) * R < 0.3) continue // the main path keeps its own sand
      const big = d < e ? 1 : 0.8 // the strays out in the grass are a little smaller
      const r = (0.105 + sz * 0.02) * big, pl = place(n, -0.014, yaw)
      out.push({ pos: pl.pos, q: pl.q, sx: r, sy: 0.03, sz: r * (0.8 + squash * 0.15), c: STONES[Math.floor(tint * STONES.length)].clone().multiplyScalar(0.97 + squash * 0.05) })
    }
  }
  return out
}


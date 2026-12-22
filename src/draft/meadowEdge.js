// THROWAWAY DRAFT: the approved meadow grass and flowers, thinning and shortening from the meadow into the orchard.
import * as THREE from 'three'
import { place, R, height } from '../world.js'
import { mulberry32 } from '../world/scatter.js'
import { DRAFT, pt, wild, room } from './orchardLayout.js'
export function orchardGrass(GRASS_H) {
  if (!DRAFT) return []
  const rng = mulberry32(20261222), out = []
  for (let i = 0; i < 5200; i++) {
    const x = -3.7 + rng() * 3.6, y = -2.2 + rng() * 5.2, keep = rng(), a = rng(), shade = .9 + rng() * .12, f = rng(), kind = rng()
    const w = wild(x, y), k = room(x, y); if (keep > w * 1.05 || k < .12) continue
    if (y < -2.0) continue
    const family = f < .1 * (1 - .4 * w) ? [0, 2, 0, 3, 1, 0][Math.floor(kind * 6)] : -1
    out.push({ family, flowerScale: 1, ...place(pt(x, y), -.01, 0), s: (.8 + a * .35) * (.36 + .64 * w) * k * GRASS_H, c: new THREE.Color(1, 1, .93).multiplyScalar(shade) })
  }
  return out
}

// THROWAWAY DRAFT: the approved meadow grass and its six flowers, planted through the bee farm the way they grow in the field.
// On the farm only the flowers come in, straight out of the short lawn; the tall grass stays in the meadow. Families gather in
// loose overlapping drifts, daisies and salvia leading.
import * as THREE from 'three'
import { place, R, distToCurve, pathDir } from '../world.js'
import { mulberry32 } from '../world/scatter.js'
import { DRAFT, HIVES, BENCH, pt, wild, room, bloom } from './orchardLayout.js'
const SHARE = .66, SPOTS = 215 // share of spots in flower, spots per square unit
// daisy, cornflower, buttercup, cosmos, poppy, salvia: how common each is, then its own drift pattern
const LEAD = [.36, .1, .2, .12, -.12, .32], WAVE = [[1.7, .9, 0], [2.3, 2.1, 1.7], [2.9, 1.3, 3.1], [1.9, 2.7, 4.4], [3.3, 2.2, 5.2], [1.5, 1.9, 2.4]]
const TALL = [1, .95, .84, 1.02, .95, 1.16]
// no tall salvia right in front of a hive door or the bench
const short = (x, y) => HIVES.some(h => x > h.x && x < h.x + .5 && Math.abs(y - h.y) < .24) || Math.hypot(x - BENCH.x, y - BENCH.y) < .5
let made
export const orchardGrass = () => made ??= DRAFT ? build(.18) : [] // .18: meadowLayout GRASS_H
function build(GRASS_H) {
  const rng = mulberry32(20261222), out = [], X0 = -3.7, W = 8, Y0 = -2.6, H = 4.8
  for (let i = 0, N = Math.round(W * H * SPOTS); i < N; i++) {
    const x = X0 + rng() * W, y = Y0 + rng() * H, keep = rng(), a = rng(), shade = .9 + rng() * .12, f = rng(), mix = [rng(), rng(), rng(), rng(), rng(), rng()]
    const w = wild(x, y), g = bloom(x, y), d = Math.max(w * .85, g); if (d < .04 || keep > d * 1.05) continue
    const k = room(x, y); if (k < .1) continue
    const n = pt(x, y); if (distToCurve(n, pathDir, 400) * R < .24) continue
    const share = THREE.MathUtils.lerp(.03, SHARE, g) * (k > .45 ? 1 : .35)
    let halo = 0; for (const h of HIVES) halo = Math.max(halo, 1 - THREE.MathUtils.smoothstep(Math.hypot(x - h.x - .08, y - h.y), .3, .62)) // thickest round the hives
    let family = -1
    if (f < share + halo * .3 * (k > .3 ? 1 : 0)) { let top = -9; for (let j = 0; j < 6; j++) { const [p, q, o] = WAVE[j], v = LEAD[j] + .34 * Math.sin(x * p + 1.2 * Math.sin(y * q * .6 + o) + o) + .24 * Math.sin(y * q - x * .7 + o * 2) + .5 * mix[j]; if (j === 5 && short(x, y)) continue; if (v > top) { top = v; family = j } } }
    const lawn = w < .35 || g > w; if (family < 0 && lawn && w < rng()) continue // no tall grass on the farm; it thins out at the meadow's edge
    // plants just in front of a hive stay lower, so its door and the bees' landing board show
let front = 1; for (const h of HIVES) { const u = x - h.x, v = Math.abs(y - h.y); if (u > .06 && u < .62 && v < .27) front = Math.min(front, .46 + .4 * THREE.MathUtils.smoothstep(u, .3, .62)) }
    // and all round the bench, so it reads as a place to sit
    front = Math.min(front, .45 + .55 * THREE.MathUtils.smoothstep(Math.hypot((x - BENCH.x) * 1.1, (y - BENCH.y) * .72), .24, .56))
    const green = THREE.MathUtils.smoothstep(x, -1.6, 2.4)
    out.push({ family, bare: family >= 0 && w < .4, flowerScale: (family < 0 ? 1 : TALL[family]) * (.62 + .56 * Math.sqrt(a)) * front * (.7 + .3 * k), ...place(n, -.01, 0),
      s: family >= 0 && w < .4 ? .15 * (.8 + a * .4) : (.8 + a * .35) * (.4 + .6 * w) * k * GRASS_H, c: new THREE.Color(1 - .12 * green, 1, .93 - .1 * green).multiplyScalar(shade) })
  }
  return out
}

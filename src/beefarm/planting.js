// What grows on the bee farm (pure data, own seed). The flower sea is the meadow's own six flowers standing straight out of the short
// lawn, in loose overlapping drifts led by daisies and salvia and thickest round the hives. The tall meadow grass stops at the farm's
// west edge; that edge is returned too, and world/MeadowField.jsx draws it with the rest of the field.
import * as THREE from 'three'
import { place, R, distToCurve, pathDir } from '../world.js'
import { memory } from '../memory/index.js'
import { mulberry32 } from '../world/scatter.js'
import { blendEdge } from '../world/planting.js'
import { OLD_WORLD } from '../world/flag.js'
import { HIVES, BENCH, pt, wild, room, bloom } from './layout.js'
const SHARE = .66, SPOTS = 215 // share of spots in flower, spots per square unit
// daisy, cornflower, buttercup, cosmos, poppy, salvia: how common each is, then its own drift pattern
const LEAD = [.36, .1, .2, .12, -.12, .32], WAVE = [[1.7, .9, 0], [2.3, 2.1, 1.7], [2.9, 1.3, 3.1], [1.9, 2.7, 4.4], [3.3, 2.2, 5.2], [1.5, 1.9, 2.4]]
const TALL = [1, .95, .84, 1.02, .95, 1.16]
// no tall salvia right in front of a hive door or the bench
const short = (x, y) => HIVES.some(h => x > h.x && x < h.x + .5 && Math.abs(y - h.y) < .24) || Math.hypot(x - BENCH.x, y - BENCH.y) < .5
let made
const all = () => made ??= OLD_WORLD ? [] : build(.18) // .18: meadowLayout GRASS_H
// The meshes copy what they need, so the list is scratch: it goes at the next trim. The seed rebuilds the same one if the farm remounts.
memory.onTrim('bee farm:planting', phase => { if (phase !== 'scratch' || !made) return 0; const bytes = made.length * 400; made = undefined; return bytes }) // about 400 bytes a plant
/** the thinning edge of the meadow's tall grass (world/MeadowField.jsx draws it with the field) */
export const meadowEdge = () => all().filter(it => it.family < 0).map(it => ({ ...it, edge: true }))
/** the farm's flowers: { family (meadowPlants), pos, q, s, flowerScale }. None stand in the meadow's edge: KT wants the meadow to keep
 *  only its own, and strays there stretched the flower meshes until they were drawn from the village. */
export const farmFlowers = () => all().filter(it => it.bare)
/** approved lawn tufts (vegGrass / vegTallGrass) among the flowers, one to about every eight */
export const farmTufts = () => farmFlowers().filter((_, i) => i % 8 === 2).map((it, i) => ({ id: i % 5 === 1 ? 'vegTallGrass' : 'vegGrass', pos: it.pos, q: it.q, s: .85 + (i % 7) * .07, c: new THREE.Color().setScalar(.92 + (i % 4) * .04) }))
function build(GRASS_H) {
  const rng = mulberry32(20261222), out = [], mix = new Float64Array(6), X0 = -3.7, W = 8, Y0 = -2.6, H = 4.8
  for (let i = 0, N = Math.round(W * H * SPOTS); i < N; i++) {
    const x = X0 + rng() * W, y = Y0 + rng() * H, keep = rng(), a = rng(), shade = .9 + rng() * .12, f = rng(); for (let j = 0; j < 6; j++) mix[j] = rng()
    const w = wild(x, y), g = bloom(x, y), d = Math.max(w * .85, g); if (d < .04 || keep > d * 1.05) continue
    let k = room(x, y); if (k < .1) continue
    let n = pt(x, y); if (distToCurve(n, pathDir, 400) * R < .24) continue
    const share = THREE.MathUtils.lerp(.03, SHARE, g) * (k > .45 ? 1 : .35)
    let halo = 0; for (const h of HIVES) halo = Math.max(halo, 1 - THREE.MathUtils.smoothstep(Math.hypot(x - h.x - .08, y - h.y), .3, .62)) // thickest round the hives
    let family = -1
    if (f < share + halo * .3 * (k > .3 ? 1 : 0)) { let top = -9; for (let j = 0; j < 6; j++) { const [p, q, o] = WAVE[j], v = LEAD[j] + .34 * Math.sin(x * p + 1.2 * Math.sin(y * q * .6 + o) + o) + .24 * Math.sin(y * q - x * .7 + o * 2) + .5 * mix[j]; if (j === 5 && short(x, y)) continue; if (v > top) { top = v; family = j } } }
    const lawn = w < .35 || g > w; if (family < 0 && lawn && w < rng()) continue // no tall grass on the farm; it thins out at the meadow's edge
    // Two sweeps at the meadow end of the trail. Pull the tips towards the farm,
    // keeping the longer salvia bed behind the hives and a lower daisy bed by the cottage.
    // Work on accepted flowers only so every other plant and the meadow stay put.
    let taper = 1
    if (family >= 0 && w < .4 && x < -.3) {
      const cottage = y > 0
      const end = cottage ? blendEdge(.04, .73, Math.abs(y - .84)) : blendEdge(.12, 1.15, Math.abs(y + 1.25))
      const u = x + (-.3 - x) * (cottage ? .2 + .46 * end : .56 * end)
      // Leave the prize fruit's pocket open. Near the ladder the apricot settles
      // a step west of its seed point (fieldLayout.findBeds). Sweep those stems uphill.
      const v = Math.hypot(u + .45, y + 1.82) < .13 ? y + .28 : y
      const space = room(u, v), candidate = pt(u, v)
      if (space >= .45 && Math.hypot(u + 1.12, v + .81) > .13 && distToCurve(candidate, pathDir, 400) * R >= .24) {
        n = candidate
        k = space
      }
      const edge = blendEdge(.36, 1.15, -x)
      if (family === 5 && mix[0] < (cottage ? .94 : .52 * edge) * edge) family = 0
      taper -= edge * (.2 + .28 * end)
    }
    // plants just in front of a hive stay lower, so its door and the bees' landing board show
    let front = 1; for (const h of HIVES) { const u = x - h.x, v = Math.abs(y - h.y); if (u > .06 && u < .62 && v < .27) front = Math.min(front, .46 + .4 * THREE.MathUtils.smoothstep(u, .3, .62)) }
    // and all round the bench, so it reads as a place to sit
    front = Math.min(front, .45 + .55 * THREE.MathUtils.smoothstep(Math.hypot((x - BENCH.x) * 1.1, (y - BENCH.y) * .72), .24, .56))
    // A low patch at the edge of the flower beds where Koharu can sit.
    front = Math.min(front, .19 + .81 * THREE.MathUtils.smoothstep(Math.hypot(x - 2.62,y + 1.48), .22, .46))
    const green = THREE.MathUtils.smoothstep(x, -1.6, 2.4)
    out.push({ family, bare: family >= 0 && w < .4, flowerScale: (family < 0 ? 1 : TALL[family]) * (.62 + .56 * Math.sqrt(a)) * front * taper * (.7 + .3 * k), ...place(n, -.01, 0),
      s: family >= 0 && w < .4 ? .15 * (.8 + a * .4) : (.8 + a * .35) * (.4 + .6 * w) * k * GRASS_H, c: new THREE.Color(1 - .12 * green, 1, .93 - .1 * green).multiplyScalar(shade) })
  }
  return out
}

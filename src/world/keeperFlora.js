// Soft planting only. The stone, the walking surface and the tree footprints
// keep their original positions.
import { Color } from 'three'
import { height, place, waterAt } from '../world.js'
import { keeperLift } from './keeperFloor.js'
import { nearTrail, trailNormal } from './keeperTrail.js'
import { bend, track } from './peakLayout.js'
import { blendEdge, drift } from './planting.js'
import { mulberry32 } from './scatter.js'

// Each arc has its own seed. Space the centres along the arc, break up its
// width and keep the largest clumps in the shelter of the middle.
function sweep([seed, count, ...shape], plant) {
  const rng = mulberry32(seed)
  for (let i = 0; i < count; i++) {
    const t = 2 * (i + rng()) / count - 1
    const [x, z] = drift(...shape, t, 2 * rng() - 1)
    plant(x, z, .81 + .37 * rng() - .24 * t * t, rng)
  }
}

// Front approach in the shrine's x,z map. The water side follows the actual
// stair and waterfall shoulders, which stand well above height(n) in places.
// Rows are seed, count, x, z, bearing, half-length, half-width, bow.
const dry = [
  [77, 13, -3.48, 7.98, -.76, .39, .135, .08],
  [78, 7, -3.46, 7.21, .52, .22, .11, -.07],
  [79, 8, -3.26, 6.62, .1, .19, .1, -.08],
  [80, 18, -3.16, 5.50, 1.48, .39, .12, .06],
  [81, 9, -3.12, 4.98, 1.14, .2, .07, -.04],
]
const damp = [
  [82, 9, -.66, 8.45, -.28, .24, .082, -.045],
  [83, 6, .22, 8.15, .32, .22, .065, .042],
  [84, 10, -1.42, 7.76, .45, .30, .09, .05],
  [85, 8, -.69, 7.25, .2, .31, .09, -.046],
  [86, 9, -1.42, 6.51, -.56, .26, .115, -.079],
  [87, 8, -.38, 6.18, .64, .24, .065, .04],
  [88, 9, -1.11, 5.21, .63, .25, .08, -.06],
  [89, 5, -.55, 4.08, 1.13, .18, .045, .04],
  [90, 6, -1.83, 3.43, 1.99, .18, .055, .044],
  [91, 4, -1.57, 2.34, 1.4, .12, .047, -.025],
]

export function approachVerge() {
  const plants = []
  for (const group of [dry, damp]) {
    const wet = group === damp
    for (const arc of group) sweep(arc, (x, z, s, rng) => {
      const n = trailNormal(x, z)
      if (nearTrail(n, .2) || waterAt(n, -.06)) return
      const roll = rng()
      const id = wet ? (roll < .29 ? 'vegFern' : 'vegGrass')
        : roll < .44 ? 'vegTallGrass' : roll < .54 ? 'vegFlower' : 'vegGrass'
      const h = height(n) + keeperLift(n)
      const taper = wet ? .75 + .29 * blendEdge(2, 6.5, z) : 1.1
      const b = rng()
      plants.push({ x, z, h, id, s: s * taper, yaw: rng() * 2 * Math.PI, b: id === 'vegFlower' ? b / 3 : b })
    })
  }
  return plants
}

// Rear descent in track(distance, side). Grow from the mossy tops of the
// stair stones, not the hillside beneath them. Keep both lantern plinths bare.
const stair = [
  [121, 4, .20, .65, .22, .18, .046, -.04],
  [122, 3, .21, -.47, .08, .11, .039, -.02],
  [123, 6, 1.14, -.39, -.10, .28, .055, -.045],
  [124, 4, 1.20, .72, -.27, .18, .049, -.03],
]
// Groups tucked under the Stone Window, around the broken columns and on
// opposite sides of the spring. The court paving and the water stay exposed.
const shade = [
  [131, 4, 1.62, -.91, .75, .22, .058, .035],
  [132, 3, 2.01, -1.52, 1.33, .16, .057, -.04],
  [133, 4, 3.18, -1.4, -.24, .21, .058, -.04],
  [134, 3, 3.58, -3.22, -.69, .11, .049, -.05],
  [135, 5, 4.18, -3.44, .19, .24, .067, -.043],
  [136, 4, 3.69, -4.62, 1.65, .16, .042, -.045],
  [137, 6, 1.92, 1.26, -.45, .34, .086, .076],
  [138, 5, 2.77, .78, -.33, .26, .077, .07],
  [139, 3, 3.59, .31, -.51, .12, .046, .05],
]

// Flowers start at the spring turn, then follow one wall at a time.
// Continue in broken sweeps into the meadow, with a gap in front of the seat.
const verge = [
  [141, 14, 1.63, -.48, .45, .21, .083, -.04],
  [142, 17, 2.44, .62, -.22, .32, .10, .06],
  [143, 12, 2.84, .13, -.07, .20, .09, .06],
  [144, 29, 3.76, -1.09, .14, .48, .125, -.08],
  [145, 18, 4.41, -.91, .39, .39, .097, .05],
  [146, 10, 3.94, -.016, .15, .14, .075, .04],
  [147, 32, 4.85, -.43, .81, .44, .14, -.075],
  [148, 25, 5.37, 1.12, -.49, .35, .132, .073],
  [149, 44, 6.28, -.34, .51, .49, .19, .094],
  [150, 24, 6.63, 1.28, -.20, .42, .13, -.124],
  [151, 30, 7.26, -.47, -.63, .54, .152, .083],
  [152, 19, 7.55, .84, -.15, .37, .109, -.09],
]

export function lookoutVerge(summit) {
  const grassy = [], bloom = [], bracken = []
  for (const group of [stair, shade]) {
    for (const arc of group) sweep(arc, (d, s, size, rng) => {
      const n = track(d, s)
      const at = place(n, -.01, 6 * rng())
      if (group === stair) at.pos.setLength(Math.max(at.pos.length(), summit(n) - .011))
      bracken.push({ ...at, s: size * 1.31 })
    })
  }
  for (const arc of verge) sweep(arc, (d, s, size, rng) => {
    if (Math.abs(s - bend(d)) < .286) return
    const n = track(d, s), scale = size * (.87 + .41 * blendEdge(3.2, 6.4, d))
    if (d > 2 && rng() < .30) {
      const c = new Color(rng() < .72 ? '#fff9d9' : '#ffce55')
      bloom.push({ ...place(n, 0, 6 * rng()), s: scale, c })
    } else grassy.push({ ...place(n, -.006, 6 * rng()), s: scale })
  })
  return { grassy, bloom, bracken }
}

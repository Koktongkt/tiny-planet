// Short sweeps in the gaps between gathering sites. Use the same ground plants
// on both sides of a walk, but change the height, colour and length of each patch.
import { dir, height, waterAt } from '../world.js'
import { site } from './site.js'
import { drawnGround } from './groundGeo.js'
import { insideBlocker } from './blockers.js'
import { drift } from './planting.js'
import { mulberry32 } from './scatter.js'

const grass = 'vegGrass', tall = 'vegTallGrass', fern = 'vegFern', bush = 'vegBush'
// Petal indices in the existing wildflower palette. No collectible lookalikes.
const cream = 0, gold = 1, lilac = 3, sky = 5

// Latitude, longitude, bearing from east, half length, half width, bow,
// scale and the planting order along the curve. Leave the tips short.
const beds = [
  // Beyond the last birches, let the daisies and cornflowers run out at
  // different heights. Stay on the shoulders of the sunny walk to the rocks.
  [.155, 1.395, .84, .46, .14, .115, 1.24, [grass, fern, tall, sky, grass, sky, sky, tall, grass]],
  [.191, 1.582, 1.98, .43, .14, -.12, 1.27, [grass, sky, tall, fern, fern, tall, sky, grass]],
  [.268, 1.346, .48, .36, .1, -.08, 1.12, [grass, fern, tall, grass, sky, grass]],
  [.234, 1.525, 2.33, .27, .095, .076, 1.08, [grass, sky, tall, sky, grass]],
  // A little lilac before the first heather. The break between the two
  // sweeps frames the low stone and the entrance to the picking ground.
  [.361, 1.361, .97, .54, .15, -.13, 1.32, [grass, tall, lilac, sky, fern, lilac, lilac, tall, grass, lilac, grass]],
  [.359, 1.55, -.25, .39, .12, -.082, 1.15, [grass, lilac, tall, lilac, lilac, grass, fern, grass]],
  // The shady edge turns back towards the fir and camphor roots.
  [.349, 1.626, 2.35, .54, .18, .15, 1.21, [grass, fern, sky, fern, bush, fern, tall, lilac, grass]],
  [.279, 1.681, 1.15, .33, .09, -.08, 1.34, [grass, fern, fern, tall, fern]],

  // The low corner below the gorse, then drier grass by the hut. Repeat
  // the pale flowers on the paddy banks before the path reaches the rice.
  [.371, 1.272, -.55, .47, .126, .115, 1.18, [grass, lilac, tall, fern, tall, grass, grass]],
  [.458, 1.103, .27, .31, .12, -.06, 1.21, [grass, tall, gold, tall, grass, grass]],
  [.622, 1.148, 1.77, .429, .157, .09, 1.23, [grass, fern, tall, gold, tall, tall, cream, grass]],
  [.667, 1.109, 1.35, .24, .11, -.064, 1.09, [grass, cream, tall, grass]],
  [.813, 1.116, .27, .37, .114, -.11, 1.14, [grass, tall, cream, gold, tall, grass]],
  [.86, 1.216, .91, .34, .13, .082, 1.2, [grass, tall, tall, grass, fern, grass]],
  [.928, 1.322, .32, .22, .09, -.045, 1.29, [grass, fern, fern, grass]],

  // From the last apple to the farm crossing, leave breaks for Sota
  // and the sunflower approach. Carry cream into taller grass.
  [.138, -.777, .52, .354, .13, .063, 1.17, [grass, cream, tall, gold, cream, tall, grass, grass]],
  [.202, -.695, .99, .426, .158, -.1, 1.3, [grass, cream, grass, tall, gold, tall, tall, cream, grass]],
  [.242, -.769, 1.41, .205, .04, .045, 1.03, [grass, gold, tall, grass]],

  // Past the birch boulders the broad lawn swings south around a group
  // of trees. Start with blue tips and end with fronds under the canopy.
  [-.203, 1.865, -.1, .31, .11, .058, 1.2, [grass, sky, tall, sky, grass, fern, grass]],
  [-.341, 1.866, -.14, .51, .15, .14, 1.3, [grass, tall, fern, bush, tall, grass, sky, grass]],
  [-.188, 1.916, .3, .32, .12, -.078, 1.19, [grass, fern, tall, sky, fern, grass]],
  [-.328, 1.954, 1.21, .33, .11, -.093, 1.15, [grass, fern, fern, tall, grass]],
  [-.116, 2.007, .96, .38, .15, .13, 1.31, [grass, tall, fern, fern, tall, grass]],

  // Behind the quay, short dry grass gives way to deeper greens on
  // the shady side of the firs. Stop well before the fairy ring.
  [-.526, 2.318, .92, .42, .125, -.123, 1.2, [grass, grass, tall, cream, tall, grass, grass]],
  [-.57, 2.472, .67, .56, .15, .11, 1.26, [grass, cream, grass, tall, tall, bush, fern, grass, grass]],
  [-.41, 2.408, -.15, .47, .15, -.14, 1.15, [grass, tall, cream, grass, fern, tall, grass, grass]],
  [-.495, 2.568, .09, .44, .147, -.12, 1.34, [grass, fern, tall, bush, fern, fern, grass]],
  [-.531, 3.18, .76, .32, .09, .084, 1.13, [grass, tall, fern, tall, grass]],

  // Inland of the meadow railway, follow the trees and leave the open
  // plot and the view from the train down to the sand untouched.
  [-.312, 3.62, -.46, .54, .138, -.15, 1.24, [grass, fern, tall, fern, fern, tall, grass, grass]],
  [-.397, 3.68, .17, .28, .086, .068, 1.1, [grass, grass, tall, grass, grass]],
  [-.31, 3.81, .62, .53, .14, -.14, 1.25, [grass, tall, cream, tall, gold, tall, cream, grass, grass]],
]

export function transitionPlants() {
  const plants = []
  for (const [lat, lon, angle, length, width, bow, scale, row] of beds) {
    const point = site(dir(lat, lon)), rng = mulberry32(Math.round(lon * 1e5))
    for (const [i, kind] of row.entries()) {
      const t = 2 * (i + .2 + .6 * rng()) / row.length - 1
      const n = point(...drift(0, 0, angle, length, width, bow, t, 2 * rng() - 1))
      if (waterAt(n) || insideBlocker(n, { grow: kind === bush ? .2 : .09 })) continue
      const s = scale * (1 - .34 * t * t), lift = drawnGround(n) - height(n) - .005
      if (typeof kind === 'number') plants.push({ n, id: 'vegFlower', petal: kind, s, lift })
      else plants.push({ n, id: kind, s, lift })
    }
  }
  return plants
}

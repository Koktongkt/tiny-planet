// Outside the cottage gate, carry cream flowers from the crop side to the
// village lane. No tall plants on Pip's side or across the stepping stones.
import { R } from '../world.js'
import { onHouse } from './village.js'
import { ORCHARD } from './orchardLayout.js'
import { drift } from './planting.js'

const lane = (x, z) => onHouse(0, x, z)
const verge = lane(-.88, 2.65)
const keep = (n) => n.distanceToSquared(verge) > (1.15 / R) ** 2 && n.distanceToSquared(ORCHARD) > (2.01 / R) ** 2

// Leave a break between the two beds and keep a last flower by the bend.
// Each row is [progress along the curve, across, size, flower].
export function villageVerge() {
  const items = []
  function bed(x, z, angle, length, bow, members) {
    for (const [t, offset, s, flower] of members) {
      const [u, v] = drift(x, z, angle, length, .059, bow, t, offset)
      items.push({ id: flower ? 'vegFlower' : 'vegGrass', n: lane(u, v), s })
    }
  }
  bed(-1.36, 2.07, .56, .29, .017, [
    [-1, 0, .83], [-.6, .62, .95, true], [-.32, -.86, .89], [.15, .6, 1.04, true], [.8, -.37, .71],
  ])
  bed(-.61, 2.70, .95, .185, -.03, [
    [-1, 0, .82], [-.22, -.62, .78, true], [1, 0, .64],
  ])
  return { items, keep }
}

// Only the cottage side of the bridge gets garden flowers. Curl a short
// cream verge behind the path lantern, leaving the post and letterbox free.
export function bridgeFlowers({ c, tan, side }) {
  return [
    [-1.73, -.033, 1.01, true], [-1.68, -.117, .83], [-1.6, -.076, .86, true],
  ]
    .map(([x, z, s, flower]) => ({
      n: c.clone().multiplyScalar(R).addScaledVector(tan, x).addScaledVector(side, z).normalize(),
      id: flower ? 'vegFlower' : 'vegGrass', s,
    }))
}

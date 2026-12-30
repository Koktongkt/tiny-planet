// Only the soft margins change. Existing flower bushes, benches, tree trunks and
// the lighthouse keep their footprints in harbourPlan. Distances are world units.
import { R, dir, height, waterAt } from '../world.js'
import { insideBlocker } from './blockers.js'
import { cottages, deckLevel } from './harbourPlan.js'
import { trestleThrift, wearDistance } from './coastWalk.js'
import { railOff } from './railway.js'
import { drawnGround } from './groundGeo.js'
import { drift } from './planting.js'
import { mulberry32 } from './scatter.js'

// The two lawns on the ends of the footbridge have their own planting. Remove
// wild clumps here only after the rest of the world has received its turns.
export function keepHarbourScatter(n) {
  if (n.y > -.613 || n.x < .39) return true
  const lon = Math.atan2(n.x, n.z)
  return !(lon > .947 && lon < 1.384 || lon > 2.06 && lon < 2.363)
}

const flower = 'vegFlower', grass = 'vegGrass', shrub = 'vegFlowerBush'
// Unequal groups beside the keeper, fisher and market cottages. x is across
// each wall and z grows towards its door. Leave the work strips open.
const gardens = [
  [[-.74, .065, 1.05], [-.682, .267, .73]],
  [[.214, -.706, .92], [.405, -.704, .67], [-.68, -.14, .8]],
  [[-.242, -.7, .74], [-.03, -.635, .98], [.218, -.675, .65]]
]

// lon, lat, bearing, half length, width, bow, number, size and flower colour.
// Follow the cottage bends with cream and lilac. Only short turf reaches
// the end of the apron and the two shoulders of the beacon.
const margins = [
  [1.173, -.707, 1.37, .166, .068, .036, 5, .98, 0],
  [.997, -.753, -.34, .174, .044, -.059, 5, .83, 3],
  [1.205, -.787, .18, .192, .041, .038, 5, .81, 0],
  [1.156, -.807, .48, .172, .066, .061, 4, .82, 3],
  [1.235, -.786, -.44, .184, .079, -.062, 5, .71],
  [1.334, -.825, -1.34, .218, .063, .044, 5, .72],
  [1.244, -.887, .034, .162, .066, .028, 4, .62],
  [1.352, -.855, .89, .214, .062, -.065, 6, .73],
  [2.29, -.776, -.25, .17, .063, -.043, 5, .88, 0],
  [2.31, -.767, -.95, .195, .065, .026, 5, .87, 3],
  [2.255, -.828, .12, .17, .048, .053, 5, .73],
  [2.155, -.881, -.77, .157, .06, .048, 4, .65],
  [2.17, -.894, -.6, .142, .053, -.023, 4, .68],
  // Short grass under bent pines, thinning toward each sandy clearing.
  [2.741, -.644, .49, .25, .082, .048, 6, .87],
  [2.543, -.645, -.6, .192, .06, .043, 5, .91],
  [-.073, -.691, -.52, .196, .062, .047, 5, .82],
  [-1.87, -.668, -.32, .155, .067, -.027, 4, .84],
]

// Work out the local tangent at each arc. Sea thrift stays in the existing
// baked coastal stretches. Wind and season follow the shared kit on land.
export function harbourBeds() {
  const plants = []
  function plant(n, id, s, petal) {
    const r = id === shrub ? .144 : .057
    if (insideBlocker(n, { grow: r }) || deckLevel(n, -.14) !== null ||
        waterAt(n) || wearDistance(n) < .11 + r || Math.abs(railOff(n)) * R < .32 + r) return
    const lift = drawnGround(n) - height(n) - .004
    plants.push({ n, id, s, petal, lift })
  }
  gardens.forEach((row, i) => {
    const { n, fwd } = cottages[i], side = n.clone().cross(fwd)
    for (const [x, z, s] of row) plant(n.clone().multiplyScalar(R).addScaledVector(side, x).addScaledVector(fwd, z).normalize(), shrub, s)
  })
  for (const [lon, lat, angle, length, width, bow, count, scale, petal] of margins) {
    const rng = mulberry32(Math.round(lon * 1e5))
    for (let i = 0; i < count; i++) {
      const t = 2 * (i + .2 + rng() * .6) / count - 1
      const [x, y] = drift(0, 0, angle, length, width, bow, t, 2 * rng() - 1)
      const n = dir(lat + y / R, lon + x / (R * Math.cos(lat)))
      const s = scale * (1.13 - .34 * t * t + .11 * rng())
      plant(n, petal != null && i > 0 && i % 3 ? flower : grass, s, petal)
    }
  }
  return { plants }
}

export function harbourThrift() {
  const thrift = []
  // On the lee of the two granite points, leave the wet lip and the find
  // on the sand below the lighthouse uncovered.
  for (const [lat, lon, s] of [
    [-.905,1.294,.068], [-.91,1.306,.052], [-.899,1.282,.048],
    [-.887,1.344,.062], [-.877,1.354,.078], [-.869,1.36,.054], [-.879,1.335,.044],
    [-.912,2.182,.06], [-.905,2.169,.073], [-.897,2.166,.052]
  ]) {
    const n = dir(lat, lon)
    if (!insideBlocker(n, { grow: .065 }) && !waterAt(n) && wearDistance(n) > .146 && deckLevel(n, -.14) === null)
      thrift.push({ n, sea: dir(lat - .1, lon).projectOnPlane(n).normalize(), s, seed: Math.round(lon * 1e5) })
  }
  for (const [i, n] of trestleThrift.entries()) {
    const sea = dir(-1.2, Math.atan2(n.x, n.z)).projectOnPlane(n).normalize()
    thrift.push({ n, sea, s: [.046,.061,.039,.043,.063,.05,.037][i] ?? .046, seed: 21900 + i })
  }
  return thrift
}

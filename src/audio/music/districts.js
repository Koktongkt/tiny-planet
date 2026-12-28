import { R, ZONES, harbourSpan, zv } from '../../world.js'
import { FARM_C, inFarm } from '../../beefarm/layout.js'
import { forestEdge } from '../../world/forestGround.js'
import { nearTrail, summit } from '../../world/keeperTrail.js'
import { FIELD_RADIUS, fieldDistance } from '../../world/meadowRelief.js'
import { outsideGrove } from '../../world/peakLayout.js'
import { region } from '../../world/regions.js'
import { SQUARE_C, MARKET_LANDSCAPE_R } from '../../world/square.js'

// Music follows the walkable district, independently of the range of its ambient sounds.
// Precompute the circular boundaries in world units for a unit listener direction.
const circle = (center, radius) => {
  const edge = Math.cos(radius / R)
  return n => n.dot(center) > edge
}
const farm = circle(FARM_C, 2.31)
const peak = circle(summit, region('peak').r * R + 1.05)
const terraces = circle(ZONES.terraces, ZONES.terraces.r * R + 1.35) // hut seats, paddies and watermill
const harbour = circle(ZONES.harbour, ZONES.harbour.r * R + .81)
const quay = circle(harbourSpan.east.n, 2.8)
const headland = circle(harbourSpan.west.n, 2.8)
const square = circle(SQUARE_C, MARKET_LANDSCAPE_R)
const lake = circle(ZONES.lake, ZONES.lake.r * R + 1) // dock and dry museum shore
const meadow = zv(ZONES.meadow)

export function musicDistrict(n) {
  if (farm(n) || inFarm(n)) return 'farm'
  // The Hidden Court, spring and lookout share the path from the shrine. The
  // grass field overlaps the lookout, so resolve the grove before the meadow.
  if (peak(n) || (n.dot(summit) > .6 && (!outsideGrove(n) || nearTrail(n, .2)))) return 'peak'
  if (terraces(n)) return 'terraces'
  if (harbour(n) || quay(n) || headland(n)) return 'harbour'
  if (square(n)) return 'village'
  if (forestEdge(n, R) < 1) return 'forest'
  if (lake(n)) return 'lake'
  return fieldDistance(n, n.angleTo(meadow)) < FIELD_RADIUS ? 'meadow' : null
}

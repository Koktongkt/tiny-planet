import { R } from '../world.js'
import { OLD_WORLD } from '../world/flag.js'
import { SLOTS } from '../world/square.js'
import { stalls } from '../world/harbourPlan.js'
import { halts } from '../world/railReview.js'
import { railTerrain, railBehind, railPoint, padOffset } from '../world/railway.js'

// Small open-sided roofs. Cache their directions once and fade through the
// eaves, including the accessible edge in front of a counter.
const roofs = []
function roof(n, inner, outer) {
  roofs.push({ n, inner, outer, edge: Math.cos(outer/R) })
}
if (!OLD_WORLD) {
  for (const slot of Object.values(SLOTS)) {
    if (slot.kind === 'stall') roof(slot.n,.32 * slot.scale,.86 * slot.scale)
  }
  for (const stall of stalls) roof(stall.n, .24, stall.hd + .31)
  // Same along-track offsets as the shelter frames in railStations.
  if (railTerrain) for (const {lon,side,access} of halts) {
    const centre = railBehind(lon,-side*(access === 0 ? -.31 : .162))
    roof(railPoint(centre,side*padOffset),.15,.43)
  }
}

export function coverAt(u) {
  let cover = 0
  for (const { n, inner, outer, edge } of roofs) {
    const dot = u.dot(n)
    if (dot <= edge) continue
    const distance = R * Math.acos(Math.min(1,dot))
    const k = Math.min(1,(outer-distance)/(outer-inner))
    cover = Math.max(cover,k*k*(3-2*k))
  }
  return cover
}

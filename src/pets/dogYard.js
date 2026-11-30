// Pip's cottage activities use the same house frame as the baked yard art.
import { HOME_S, YARD } from '../home/yard.js'
import { GATE_POINTS } from '../home/fence.js'

const d = YARD.dogHouse
export const dogHousePoint = (z) => [d.x + Math.sin(d.yaw) * z * HOME_S, d.z + Math.cos(d.yaw) * z * HOME_S]
export const DOG_YARD = {
  side: [0.42, YARD.outZ + 0.04], // doghouse side, clear of the doorway and her silhouette
  garden: [[-0.78, 1.13], [-1.78, 0.57], [-1.07, -0.18]],
  scarecrow: [YARD.scarecrow[0] + 0.22, YARD.scarecrow[1] + 0.18],
  porch: dogHousePoint(0.29),
  bed: dogHousePoint(0.015),
  gate: GATE_POINTS.in,
  gateOut: GATE_POINTS.out,
}
export const YARD_STATES = new Set(['yardSide', 'yardPlay', 'yardGate', 'yardToBed', 'yardEnter', 'yardTurn', 'yardSleep', 'yardExit'])
export const IN_DOGHOUSE = new Set(['yardEnter', 'yardTurn', 'yardSleep', 'yardExit'])
// Avoid repeating the last activity. Gate waiting is an option when she is away,
// but never the only option, even if she stays away for a long time.
export function yardActivity(last, away, random = Math.random) {
  const choices = (away ? ['yardToBed', 'yardPlay', 'yardGate'] : ['yardSide', 'yardToBed', 'yardPlay']).filter(s => s !== last)
  return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))]
}
export function yardIntent(dogInside, playerInside, cottageInside, gatePassable) {
  if (!dogInside) return cottageInside || playerInside ? 'return' : 'follow'
  if (cottageInside) return 'home'
  if (playerInside) return 'home'
  return gatePassable ? 'follow' : 'stay'
}

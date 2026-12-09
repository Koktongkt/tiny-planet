import { OLD_WORLD } from './flag.js'
import { riverDir } from './river.js'
import { summit, nearTrail } from './keeperTrail.js'
export { summit }

const banks = Array.from({length:10}, (_, i) => riverDir(i * .009))
// Trees and plants keep off the shrine court, the river banks below it and the carved approach.
export function outsideKeeperRocks(n) {
  if (OLD_WORLD) return true
  if (summit.dot(n) > Math.cos(.182)) return false
  if (nearTrail(n, .6)) return false
  return banks.every(bank => bank.dot(n) < Math.cos(.125))
}

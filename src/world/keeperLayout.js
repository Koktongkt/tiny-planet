import { OLD_WORLD } from './flag.js'
import { riverDir } from './river.js'
import { summit, nearTrail } from './keeperTrail.js'
export { summit }

const banks = Array.from({length:10}, (_, i) => riverDir(i * .009))
// Trees and plants keep off the shrine court, the river banks below it and the carved approach.
// 0..1: how far into the peak's rocky river reach n is (1 inside the rock banks, fading to 0 over a short margin)
export function keeperRockiness(n) {
  if (OLD_WORLD) return 0
  if (summit.dot(n) > Math.cos(.182)) return 1
  let c = 0; for (let i = 0; i < banks.length; i++) c = Math.max(c, banks[i].dot(n)) // called for every bank vertex: no garbage
  if (c >= 1) return 1
  const a = Math.acos(Math.min(1, c)), t = Math.min(1, Math.max(0, (.17 - a) / .045))
  return t * t * (3 - 2 * t)
}
export function outsideKeeperRocks(n) {
  if (OLD_WORLD) return true
  if (summit.dot(n) > Math.cos(.182)) return false
  if (nearTrail(n, .6)) return false
  return banks.every(bank => bank.dot(n) < Math.cos(.125))
}

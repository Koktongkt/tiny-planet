import { Vector3 } from 'three'
import { OLD_WORLD } from './flag.js'
import { region } from './regions.js'
import { riverDir } from './river.js'

const peak = region('peak')
export const summit = new Vector3(Math.cos(peak.lat)*Math.sin(peak.lon), Math.sin(peak.lat), Math.cos(peak.lat)*Math.cos(peak.lon))
const banks = Array.from({length:10}, (_, i) => riverDir(i * .009))
export function outsideKeeperRocks(n) {
  if (OLD_WORLD) return true
  if (summit.dot(n) > Math.cos(.182)) return false
  return banks.every(bank => bank.dot(n) < Math.cos(.125))
}

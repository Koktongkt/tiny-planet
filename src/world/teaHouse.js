import { R } from '../world.js'
import { HOME_S } from '../home/yard.js'
import { SLOTS } from './square.js'
import { TEA_STOOLS, TEA_STOOL_TOP } from './teaFurniture.js'

const shop = SLOTS.tea, scale = HOME_S * shop.scale
const forward = shop.fwd.clone().projectOnPlane(shop.n).normalize()
const right = shop.n.clone().cross(forward).normalize()
function point(x,z) {
  return shop.n.clone().addScaledVector(right,x*scale/R)
    .addScaledVector(forward,z*scale/R).normalize()
}
export const teaTable = point(.008,.55)
export const teaService = point(.005,.72)
function seat([x,z]) {
  const n=point(x,z)
  return {n,bench:shop.n,top:.012+scale*TEA_STOOL_TOP,
    fwd:teaTable.clone().projectOnPlane(n).normalize(),approach:point(x,z+.28),
    label:'the tea-house stool'}
}
// Two stools, either for the player or a villager on a tea break (world/teaSeats.js says who has which). The names
// are the old defaults: the player used to have only the left one, the guests the right.
export const teaPlayerSeat=seat(TEA_STOOLS.player)
export const teaGuestSeat=seat(TEA_STOOLS.guest)
export const teaSeats=[teaPlayerSeat,teaGuestSeat]
// where a guest waits for a stool when both are taken: beside the table, clear of the stools
export const teaWait=point(.62,.80)

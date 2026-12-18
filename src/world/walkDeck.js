// Tangent-plane measurements match the planks in lakeProps and the Frame in Lakeside.
import {R,LAKE_W,ZONES,zv,around,height,SEA_LAT,SEA_W} from '../world.js'
import {OLD_WORLD} from './flag.js'
import {deckLevel} from './harbourPlan.js'
import {LAKE_DOCK_B} from './zoneLayout.js'

const lake=zv(ZONES.lake)
export const landing=around(lake,ZONES.lake.r*1.06,LAKE_DOCK_B)
export const forward=lake.clone().projectOnPlane(landing).normalize()
const side=landing.clone().cross(forward)
export const halfWidth=.39
const top=R+LAKE_W+.133
export function pierLevel(n){
  const dot=n.dot(landing)
  if(OLD_WORLD || dot<.98)return null
  const r=top/dot, z=n.dot(forward)*r
  return z>=-.12 && z<=1.22 && Math.abs(n.dot(side)*r)<=halfWidth-.055 ? r-R : null
}
export function pierLift(n){
  const level=pierLevel(n)
  return level===null?0:Math.max(0,level-height(n))
}
export function overSea(n){
  return !OLD_WORLD && n.y<Math.sin(SEA_LAT+.05) && deckLevel(n)===null && height(n)<SEA_W+.055
}

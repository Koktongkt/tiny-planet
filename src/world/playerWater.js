import {overSea,pierLevel} from './walkDeck.js'
import {deckLevel} from './harbourPlan.js'
// The player and trolley test the same shoreline, including while the player is airborne.
import {Vector3} from 'three'
import {R,waterAt,onBridgeDeck,ZONES,zv,around} from '../world.js'
import {insideBakeryPond} from './bakeryPondSite.js'
import {OLD_WORLD} from './flag.js'
import {WATERFALL} from './zoneLayout.js'

const clearance=.055
const sample=new Vector3(), nearest=new Vector3()
function offset(n,toward,angle){
  return n.clone().multiplyScalar(Math.cos(angle)).addScaledVector(toward.clone().projectOnPlane(n).normalize(),Math.sin(angle)).normalize()
}
const cliff=zv(ZONES.cliff), lake=zv(ZONES.lake)
const pool=WATERFALL || {foot:offset(cliff,lake,ZONES.cliff.r+.075),poolR:.32/R}
const creeks=OLD_WORLD ? [
  [pool.foot,offset(lake,cliff,ZONES.lake.r*.92),.16],
  [around(cliff,.02,1),offset(cliff,lake,ZONES.cliff.r+.02),.14]
].map(([a,b,width])=>({a,b,width,normal:a.clone().cross(b).normalize()})) : []

export function wet(n){
  if(deckLevel(n)!==null || pierLevel(n)!==null || onBridgeDeck(n))return false
  if(overSea(n)||waterAt(n,-clearance)||(!OLD_WORLD&&insideBakeryPond(n,clearance)))return true
  if(n.dot(pool.foot)>Math.cos(pool.poolR+clearance/R))return true
  return creeks.some(({a,b,width,normal})=>{
    if(Math.abs(n.dot(normal))*R>width+clearance)return false
    nearest.copy(n).projectOnPlane(normal).normalize()
    return Math.min(nearest.dot(a),nearest.dot(b))>=a.dot(b)
  })
}
export function entersWater(from,to){
  const distance=from.distanceTo(to)*R
  if(distance<1e-7)return false
  const steps=Math.ceil(distance/.04)
  // An old save may start in water. Let it walk ashore under its own control.
  let dry
  for(let i=1;i<=steps;i++){
    const point=i===steps?to:sample.copy(from).lerp(to,i/steps).normalize()
    if(wet(point)){
      dry ??= !wet(from)
      if(dry)return true
    }else dry=true
  }
  return false
}

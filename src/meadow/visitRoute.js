import {commute} from '../npc/northDays.js'
import {fieldRoute} from '../npc/fieldRoute.js'
import {entersWater} from '../world/playerWater.js'
import {crossesMarketFence} from '../world/square.js'
import {crossesYardFence} from '../home/fenceWorld.js'

/** One of Hana's own stops is at the very edge of the stream: stepping out of the damp is fine, and so is stepping back. */
export const soaked=(a,b)=>entersWater(a,b)&&entersWater(b,a)
function open(from,path){
  let n=from
  for(const next of path){
    if(soaked(n,next)||crossesMarketFence(n,next)||crossesYardFence(n,next))return false
    n=next
  }
  return true
}
/** To the meadow or home from it: straight over the grass when the way is dry, otherwise by the road and its bridges. */
export function meadowRoute(from,to,nav){
  const lake=(a,b)=>fieldRoute(a,b,nav)
  const turned=path=>[...path.slice(0,-1).reverse(),to] // back the way they came
  const ways=[
    ()=>nav(from,to),
    ()=>commute(from,to,nav),
    ()=>turned(commute(to,from,nav)),
    ()=>commute(from,to,lake),
  ]
  for(const way of ways){
    const path=way()
    if(open(from,path))return path
  }
  return commute(from,to,nav)
}

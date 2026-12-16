import { R, around, height } from '../world.js'
import { HOUSES, onHouse } from './village.js'
import { insideBlocker } from './blockers.js'
import { nearWalk } from './forestLayout.js'

export const cottageWings=[
  {n:onHouse(10,-.435,.06),r:.398/R},
  {n:onHouse(10,.45,.092),r:.36/R},
  {n:onHouse(10,.066,.514),r:.13/R}
]

// Run after the forest trees and blockers are fixed. Never reseed the world
// or change an item's ID when moving it out from underneath the cottage.
export function clearCottageForage(spots,blocked){
  const centre=HOUSES[10]
  for(const spot of spots){
    if(spot.water || spot.n.angleTo(centre)*R>1.1)continue
    const hit=insideBlocker(spot.n,{grow:.11})
    if(hit?.kind!=='apothecary' && hit?.id!=='house#10')continue
    for(let i=0;i<144;i++){
      const n=around(spot.n,(.22+.008*i)/R,i*2.39996)
      if(n.angleTo(centre)*R<.87 || nearWalk(n,.21) || blocked(n) || insideBlocker(n,{grow:.14}))continue
      if(spots.some(s=>s!==spot && n.distanceToSquared(s.n)<(.19/R)**2))continue
      spot.n=spot.stand=n
      spot.pos=n.clone().multiplyScalar(R+height(n))
      spot.standPos=spot.pos.clone()
      break
    }
  }
}

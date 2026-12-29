import {MUSEUM_DOOR,R,around,height,zv,ZONES} from '../world.js'
import {museumPoint,fossilBed} from './museumSite.js'
import {RUIN_WATCH} from './zoneLayout.js'

const desk=MUSEUM_DOOR&&{n:museumPoint(0,.23),at:MUSEUM_DOOR,stage:'museumDesk',act:'look'}
/** a morning at the museum desk instead of the dig */
export const deskDay=day=>day%2===0
export function scholarStop(plan,day,busy){
  return desk && plan.stage==='excavation' && deskDay(day) && !busy ? desk : plan
}

const lake=zv(ZONES.lake)
// Irregular bearings and setbacks are fixed, so a new day never moves a solid.
export const shoreFragments=[
  ['fallen',1.22,.335,.95,1.09],
  ['court',3.49,.326,1.19,-.43],
  ['spire',4.74,.347,1.04,2.17],
].map(([kind,b,d,scale,angle],i)=>{
  const n=around(lake,d+ZONES.lake.r-.30,b)
  return {kind,n,scale,angle,axis:lake,level:R+height(n),s:i===0?-1:1}
})
export const fragmentBlocks=shoreFragments.map(({n,scale,kind})=>({
  n,r:(kind==='fallen'?.34:.205)*scale/R,what:'lakeFragment'
}))

// Approach from the side so the centre of the trench remains available to the player.
export function fieldPlan(){
  const stop=(n,at,study)=>({n,at,act:'look',study,stage:study})
  return {
    morning:stop(museumPoint(2.53,-.16),fossilBed,'excavation'),
    day:stop(RUIN_WATCH.day,shoreFragments[1].n,'inscription'),
    evening:stop(RUIN_WATCH.stand,zv(ZONES.ruins),'ring'),
    night:stop(museumPoint(.81,.268),museumPoint(.89,-.07),'ammonite'),
  }
}

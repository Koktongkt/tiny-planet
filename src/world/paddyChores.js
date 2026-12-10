// Where the paddy farmers work. Paddy units: x along the terrace (-1..1), y across it; the five planted rows run
// along x at y = -.64, -.32, 0, .32, .64 (RiceFarm.jsx), and the lanes between them at y = -.48, -.16, .16, .48.
import {PADDIES} from '../world.js'
import {farmPoint} from './millLayout.js'
import {bankRadius,paddyInspections,OUTLET_X} from './paddyInspections.js'

export const ROWS=[-.64,-.32,0,.32,.64]
export const paddyPoint=(k,x,y)=>{const p=PADDIES[k];return farmPoint(p.x+p.width*x,p.y+p.depth*y)}
// A point on paddy k's bank at angle t and profile radius r (1.052 = the crest).
export function bankPoint(k,t,r=1.052){
  const p=PADDIES[k], radius=bankRadius(k,t,r)
  return farmPoint(p.x+p.width*radius*Math.cos(t),p.y+p.depth*radius*Math.sin(t))
}
// Wade in from the bank at the lane's end, so the walk in runs between the rows instead of through them.
const entryOf=(k,x,y)=>paddyPoint(k,Math.sign(x||1)*Math.sqrt(Math.max(0,1.12-y*y)),y)
// Standing in a lane, facing along it toward the middle of the paddy (the hoe bites the lane in front).
export function laneSpot(k,y,x){
  return {n:paddyPoint(k,x,y),at:paddyPoint(k,x-Math.sign(x)*.3,y),entry:entryOf(k,x,y)}
}
// Standing in a lane, facing the planted row beside it (to look at or cut the plants).
export function rowSpot(k,y,x,row){
  return {n:paddyPoint(k,x,y),at:paddyPoint(k,x,row),entry:entryOf(k,x,y)}
}
// On the bund, looking along it (the way it runs at angle t).
export function bundSpot(k,t){
  return {n:bankPoint(k,t),at:bankPoint(k,t+.23*Math.sign(Math.sin(t)||1))}
}
// On the bank beside the spill gap to the terrace below (sin t < 0 side), watching the water run through it.
export function gateSpot(k,side=1){
  const p=PADDIES[k], gapT=-Math.acos((OUTLET_X-p.x)/(p.width*1.02))
  const t=gapT+side*.15
  return {n:bankPoint(k,t),at:bankPoint(k,gapT,.93)}
}
export const gaugeSpot=i=>({n:paddyInspections[i].water.n,at:paddyInspections[i].water.at})

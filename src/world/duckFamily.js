import {around} from '../world.js'
import {lake} from './lakeRide.js'

// Clear of the jumping fish and the sanctuary, including when avoiding a boat.
export const centre=around(lake,.218,4.19)
export const facing=around(lake,.38,4.19).projectOnPlane(centre).normalize()
export const side=centre.clone().cross(facing)

// Distances in the tangent plane of the swimming lane, in world units.
// Each chick traces the same bend a little later, with its own paddling rhythm.
export const family = [
  {lag:0, lane:0, size:.78},
  {lag:.282, lane:.066, size:.49},
  {lag:.503, lane:-.064, size:.46},
  {lag:.734, lane:.025, size:.47}
]
// Head movement is relative to the neck. The swim path and buoyancy stay independent.
export function duckPose(out,index,t){
  const beat=t*(3.1+.19*index)+index*2.4
  const glance=Math.max(0,Math.cos(t*.92+index*2))**6
  const dip=Math.max(0,Math.sin(t*1.42+index*1.83))**10
  out.bob=.0055*Math.sin(beat)
  out.nod=.038*Math.cos(beat)+.32*dip-.09*glance
  out.glance=(index%2?1:-1)*(.35*glance+.055*Math.sin(beat*.38))
  out.tilt=(index===2?-1:1)*(.055*Math.sin(beat*.52)+(index?.25:.12)*glance)
  return out
}

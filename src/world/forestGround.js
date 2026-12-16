// East/north coordinates on the forest's tangent plane. The plot for foraging
// stays put. Only terrain paint and planting use this wider, west-shifted oval.
import { Vector3, MathUtils } from 'three'
import { region } from './regions.js'

const { x, y, z } = region('forest')
const giant = region('giant')
const centre = new Vector3(x,y,z)
const east = new Vector3(0,1,0).cross(centre).normalize()
const north = centre.clone().cross(east)
export const forestPoint = (u,v,r) => centre.clone().multiplyScalar(Math.sqrt(r*r-u*u-v*v))
  .addScaledVector(east,u).addScaledVector(north,v).normalize()
const oval = (u,v) => ((u+.5)/5.2)**2 + (v/4.2)**2
export function forestEdge(n,r) {
  return n.dot(centre)<.85 ? 2 : oval(n.dot(east)*r,n.dot(north)*r)
}
// Soft banks beside the lower walk and a shallow hollow. No change under
// the giant's roots, the main road, or outside the woodland.
const bank = d => Math.max(0,1-d)**3
export function forestRelief(n,r) {
  if (n.dot(centre)<.85) return 0
  const u=n.dot(east)*r, v=n.dot(north)*r
  const relief = .19*bank(((u+3.4)/1.26)**2+((v+.45)/1.32)**2)
    + .22*bank(((u-.55)/1.47)**2+((v-.75)/1.26)**2)
    + .15*bank(((u-2.23)/1.13)**2+((v+.53)/1.34)**2)
    - .10*bank(((u+.75)/1.55)**2+((v+1.65)/1.3)**2)
  if (!relief) return 0
  const dot = n.x*giant.x + n.y*giant.y + n.z*giant.z
  return relief * (1-MathUtils.smoothstep(dot,Math.cos(2.1/r),Math.cos(1.48/r)))
}

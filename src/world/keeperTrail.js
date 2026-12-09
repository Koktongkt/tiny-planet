// Survey stations use a tangent-plane map at the shrine. Projecting through the
// planet centre keeps the lower flight and the player's foot height in agreement.
import { Vector3, MathUtils } from 'three'
import { region } from './regions.js'
import { riverDir } from './river.js'

const peak=region('peak')
export const summit=new Vector3(Math.cos(peak.lat)*Math.sin(peak.lon),Math.sin(peak.lat),Math.cos(peak.lat)*Math.cos(peak.lon))

export const axisZ=riverDir(0).projectOnPlane(summit).normalize(), axisX=summit.clone().cross(axisZ)
export const datum=12.34976657482907
// How far the shrine court stands above the dome; the top flight climbs the extra height to meet it.
export const COURT_RAISE=.12
const controls=[
  [8.15,-2.50,.59],[7.45,-2.48,.65],[6.65,-2.43,.73],[5.78,-2.29,.89],
  [5.12,-2.06,1.07],[4.48,-1.77,1.25],[3.88,-1.24,1.44],
  [3.05,-1.03,1.57],[2.45,-.79,1.67+COURT_RAISE*.25],[1.85,-.76,1.76+COURT_RAISE*.5],[1.47,-.48,1.82+COURT_RAISE*.7],
  // the top flight turns onto the shrine's axis and climbs straight through the gate
  [1.22,-.10,1.87+COURT_RAISE*.85],[.98,0,1.91+COURT_RAISE]
]
export const stations=[]
for(let i=1;i<controls.length;i++){
  // Space the treads along the path itself, so the risers stay low where the flight turns across the slope.
  const a=controls[i-1],b=controls[i],count=Math.max(2,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.27))
  for(let j=0;j<count;j++){
    const t=j/count, z=MathUtils.lerp(a[0],b[0],t)
    stations.push({z,x:MathUtils.lerp(a[1],b[1],t),h:MathUtils.lerp(a[2],b[2],t),w:.30+.025*Math.sin(4*z)+.018*Math.sin(11*z)})
  }
}
const [z,x,h]=controls.at(-1)
stations.push({x,z,h,w:.34})
export const flights=stations.slice(1).map((b,i)=>({a:stations[i],b,h:(stations[i].h+b.h)/2}))
// The ground under the carved steps sits just below each tread (she stands on the tread itself: keeperFloor.js).
export function trailHeight(n,base){
  const up=summit.dot(n)
  if(up<.79)return base
  const z=axisZ.dot(n)*datum/up
  if(z<stations.at(-1).z||z>stations[0].z)return base
  const x=axisX.dot(n)*datum/up
  if(x> .4||x< -3.3)return base
  const {a,b,h}=flights.find(s=>z>=s.b.z)
  const t=(z-a.z)/(b.z-a.z),edge=Math.abs(x-MathUtils.lerp(a.x,b.x,t))-MathUtils.lerp(a.w,b.w,t)
  if(edge>.30)return base
  const blend=1-MathUtils.smoothstep(edge,-.025,.30)
  return MathUtils.lerp(base,h-.10,blend)
}
export function trailNormal(x,z){return summit.clone().multiplyScalar(datum).addScaledVector(axisX,x).addScaledVector(axisZ,z).normalize()}
export function localPoint(x,z,h,R){
  const p=new Vector3(x,datum,z).setLength(R+h)
  return [p.x,p.y-datum,p.z]
}
// Within margin of a tread's edge, anywhere along the flight (or just below its foot): kept clear of trees and plants.
export function nearTrail(n,margin){
  const up=summit.dot(n)
  if(up<.6)return false
  const z=axisZ.dot(n)*datum/up
  if(z<stations.at(-1).z||z>stations[0].z+margin+.35)return false // .35: the landing stone below the first step
  const x=axisX.dot(n)*datum/up
  const {a,b}=flights.find(s=>z>=s.b.z)??flights[0]
  const t=MathUtils.clamp((z-a.z)/(b.z-a.z),0,1)
  return Math.abs(x-MathUtils.lerp(a.x,b.x,t))<MathUtils.lerp(a.w,b.w,t)+margin
}
const OPEN_HILLSIDE=4.6 // below this the steps climb open grass on their west side
// A tree that would stand on the approach is moved out onto the open hillside beside it (the west side: the
// rock and the river lie east of the steps), at the same height along the flight.
export function besideTrail(n,margin){
  if(!nearTrail(n,margin))return n
  const up=summit.dot(n),z=axisZ.dot(n)*datum/up
  if(z<OPEN_HILLSIDE)return n // the upper flights run between bank slabs: nowhere beside them for a tree
  const {a,b}=flights.find(s=>z>=s.b.z)??flights[0]
  const t=MathUtils.clamp((z-a.z)/(b.z-a.z),0,1)
  const x=MathUtils.lerp(a.x,b.x,t)-MathUtils.lerp(a.w,b.w,t)-margin-.1
  return summit.clone().multiplyScalar(datum).addScaledVector(axisX,x).addScaledVector(axisZ,z).normalize()
}

// Survey stations use a tangent-plane map at the shrine. Projecting through the
// planet centre keeps the lower flight and the player's foot height in agreement.
import { Vector3, MathUtils } from 'three'
import { summit } from './keeperLayout.js'
import { riverDir } from './river.js'

export const axisZ=riverDir(0).projectOnPlane(summit).normalize(), axisX=summit.clone().cross(axisZ)
export const datum=12.34976657482907
const controls=[
  [8.15,-2.50,.59],[7.45,-2.48,.65],[6.65,-2.43,.73],[5.78,-2.29,.89],
  [5.12,-2.06,1.09],[4.48,-1.77,1.28],[3.88,-1.24,1.52],
  [3.05,-1.03,1.57],[2.45,-.79,1.67],[1.85,-.76,1.76],[1.39,-.69,1.83],[1.01,-.22,1.91]
]
export const stations=[]
for(let i=1;i<controls.length;i++){
  const a=controls[i-1],b=controls[i],count=Math.max(2,Math.round((a[0]-b[0])/.28))
  for(let j=0;j<count;j++){
    const t=j/count, z=MathUtils.lerp(a[0],b[0],t)
    stations.push({z,x:MathUtils.lerp(a[1],b[1],t),h:MathUtils.lerp(a[2],b[2],t),w:.245+.025*Math.sin(4*z)+.018*Math.sin(11*z)})
  }
}
const [z,x,h]=controls.at(-1)
stations.push({x,z,h,w:.30})
export const flights=stations.slice(1).map((b,i)=>({a:stations[i],b,h:(stations[i].h+b.h)/2}))
export function trailHeight(n,base,walking=false){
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
  return MathUtils.lerp(base,walking?h-.008:h-.10,blend)
}
export function trailNormal(x,z){return summit.clone().multiplyScalar(datum).addScaledVector(axisX,x).addScaledVector(axisZ,z).normalize()}
export function localPoint(x,z,h,R){
  const p=new Vector3(x,datum,z).setLength(R+h)
  return [p.x,p.y-datum,p.z]
}

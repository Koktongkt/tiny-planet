import {Vector3} from 'three'
import { northTimber, northCaps } from './northWood.js'
import {place,zv,ZONES} from '../world.js'
import {onHouse} from './village.js'
import {woodAt,timber,woodland} from './forestLayout.js'
import {roots} from '../art/trees/elder.js'

export function seatPose(B,t,w){
  for(const k of ['L','R'])B['sh'+k+'n'].rotation.x+=w*.15*Math.sin(t*2.3+(k==='L'?0:2))
}
export function rootPose(B,t,w){
  B.chest.rotation.x-=w*.14
  B.head.rotation.x-=w*(.21+.16*Math.sin(t*.52))
  B.head.rotation.y+=w*.29*Math.sin(t*.38)
}
export const giantFrame=place(zv(ZONES.giant))
export function shelfPoint(x,z){
  return new Vector3(x,0,z).applyQuaternion(giantFrame.q).add(giantFrame.pos).normalize()
}
const [bearing]=roots[6]
const n=shelfPoint(.84*Math.sin(bearing),.84*Math.cos(bearing))
const fwd=new Vector3(.72,0,.69).applyQuaternion(giantFrame.q).projectOnPlane(n).normalize()
export const rootSeat={n,bench:n,fwd,top:.19,label:'the camphor root',forest:'root',pose:rootPose,
  companion:{n:shelfPoint(-.215,.994),at:n}}
export const forestSeats=woodland?[rootSeat,...[...timber,...northTimber].map(({a,b,r})=>{
  const n=a.clone().lerp(b,.5).normalize()
  const fwd=a.clone().cross(b).normalize()
  if(fwd.dot(giantFrame.n)<0)fwd.negate()
  return {n,fwd,bench:n,top:r*1.62,label:'the fallen log',forest:'log',pose:seatPose}
})]:[]
export const caps=[woodAt(2.83,-1.68),woodAt(-4.57,-1.47),woodAt(-1.49,-2.41),woodAt(2.27,.49),...northCaps] // the last two: the north wood's logs
export const beds=[['moonleaf',-.94,.9],['lavender',-.629,.94],['sunpetal',.556,.57]]
  .map(([id,x,z])=>({id,n:onHouse(10,x,z)}))
export const counter=onHouse(10,-.405,.515)
export const pendingRemedy=taken=>taken['ume-bench']>(taken['ume-mixed']??-1)
export const requestFor=day=>day%2 ? beds[Math.floor(day/2)%beds.length].id : null

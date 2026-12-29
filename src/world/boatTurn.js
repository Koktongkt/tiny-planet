// She fishes over the side of a boat. She turns on her seat and the hull stays as it lies, so the rod and line never
// cross the deck. While she is turned the boat (p.rowing or p.skiff) keeps `bow`, the way its hull points.
import {Vector3} from 'three'
export const vessel=p=>p.rowing||(p.sailing&&p.skiff)||null
export function turnAside(p){const boat=vessel(p);if(boat){boat.bow??=p.fwd.clone();boat.aside=true}}
export function faceBow(p){const boat=vessel(p);if(boat)boat.aside=false}
const cross=new Vector3()
/** Brings her round to the bow again once she has put the rod away. True until she faces it. */
export function turnBack(p,boat,dt){
  if(!boat.bow)return false
  if(boat.aside)return true
  const k=1-Math.exp(-7*dt),dot=p.fwd.dot(boat.bow)
  if(dot>.9995){p.fwd.copy(boat.bow);boat.bow=null;return false}
  const turn=Math.atan2(cross.crossVectors(p.fwd,boat.bow).dot(p.n),dot)
  p.fwd.applyAxisAngle(p.n,turn*k).projectOnPlane(p.n).normalize()
  return true
}

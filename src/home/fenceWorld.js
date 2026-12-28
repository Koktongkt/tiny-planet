// Adapter from the spherical world to the same house frame used to place the fence art.
import { HB, onHouse } from '../world/village.js'
import { fenceBlocked, gateOccupied, insideYard, dogYardWaypoint, GATE_POINTS } from './fence.js'
import * as THREE from 'three'
let frame
function local(n) {
  if (!frame) { const p = HB(0); frame = { up: p.pos.clone().normalize(), r: p.pos.length(), x: new THREE.Vector3(1,0,0).applyQuaternion(p.q), z: new THREE.Vector3(0,0,1).applyQuaternion(p.q) } }
  const d = n.dot(frame.up)
  // Far-side points aren't in the house's tangent projection. Keep their bearing outside the yard.
  const scale = frame.r / Math.max(0.01,d)
  return [n.dot(frame.x)*scale,n.dot(frame.z)*scale]
}
export function inYard(n) { return n.dot(HOME_N()) > 0.9 && insideYard(local(n)) }
function HOME_N() { if (!frame) local(HB(0).pos.clone().normalize()); return frame.up }
export function gateHasBody(n,radius) { return n && n.dot(HOME_N()) > 0.9 && gateOccupied(local(n),radius) }
export function resolveFence(from,to,open,radius) {
  if (from.dot(HOME_N()) < 0.9 && to.dot(HOME_N()) < 0.9) return false
  const a=local(from), b=local(to)
  if (!fenceBlocked(a,b,open,radius)) return false
  // Slide along the fence rather than locking both movement axes.
  const options = [[b[0],a[1]],[a[0],b[1]]].sort((u,v)=>Math.hypot(v[0]-a[0],v[1]-a[1])-Math.hypot(u[0]-a[0],u[1]-a[1]))
  const slide=options.find(p=>!fenceBlocked(a,p,open,radius))
  if (slide) to.copy(onHouse(0,...slide)); else to.copy(from)
  return true
}
export function routeDogYard(from,to,open) {
  if (from.dot(HOME_N()) < 0.9 && to.dot(HOME_N()) < 0.9) return to
  if (to.dot(HOME_N()) < 0.9 && !inYard(from)) return to
  if (from.dot(HOME_N()) < 0.9 && inYard(to)) return onHouse(0,...GATE_POINTS.out)
  const a=local(from), b=to.dot(HOME_N()) < 0.9 ? GATE_POINTS.out : local(to), goal=dogYardWaypoint(a,b,open)
  return goal===b && b!==GATE_POINTS.out ? to : onHouse(0,...goal)
}
/** Continuous segment test. Villagers always treat the gate as closed. */
export function crossesYardFence(a, b, radius = 0.1, open = false) {
  return a.dot(HOME_N()) > 0.9 && b.dot(HOME_N()) > 0.9 && fenceBlocked(local(a), local(b), open, radius)
}

import {R, height, FARM_TRAIL} from '../world.js'
import {farmPoint} from './millLayout.js'
export {farmPoint}

const last=FARM_TRAIL.at(-1), approach=FARM_TRAIL.at(-5)
export const hutNormal=farmPoint(last.x,last.y)
export const hutForward=farmPoint(approach.x,approach.y).projectOnPlane(hutNormal).normalize()
export const hutSide=hutNormal.clone().cross(hutForward)
const radius=R+height(hutNormal)+.012
export function hutPoint(x,z){
  return hutNormal.clone().multiplyScalar(radius).addScaledVector(hutSide,x).addScaledVector(hutForward,z).normalize()
}
export const hutSeatTop=.012+.204
export const hutSeats=[-.405,.10,.405,-.151].map(x=>({
  n:hutPoint(x,-.10), bench:hutNormal, fwd:hutForward, top:hutSeatTop, approach:hutPoint(x,.49)
}))
// Segment against the deck footprint, including the posts and the player's clearance.
export function crossesHut(a,b,padding){
  if(a.dot(hutNormal)<.98 && b.dot(hutNormal)<.98)return false
  let enter=0,exit=1
  for(const [axis,half] of [[hutSide,.53],[hutForward,.29]]){
    const start=a.dot(axis)*radius, delta=(b.dot(axis)-a.dot(axis))*radius, edge=half+padding
    if(Math.abs(delta)<1e-9){if(Math.abs(start)>=edge)return false;continue}
    const l=(-edge-start)/delta,r=(edge-start)/delta
    enter=Math.max(enter,Math.min(l,r));exit=Math.min(exit,Math.max(l,r))
    if(enter>exit)return false
  }
  // Allow existing saves inside the footprint to walk out.
  return Math.abs(a.dot(hutSide)*radius)>=.53+padding || Math.abs(a.dot(hutForward)*radius)>=.29+padding
}

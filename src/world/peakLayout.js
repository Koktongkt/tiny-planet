import * as T from 'three'
import {R} from '../world.js'
import {trailNormal} from './keeperTrail.js'
import {region} from './regions.js'

export const peak={site:null}
export const start=trailNormal(-.75,-1.4),r=region('mills'),end=new T.Vector3(r.x,r.y,r.z)
export const cross=start.clone().cross(end).normalize(),forward=cross.clone().cross(start)
export function coords(n){
 const d=R*Math.atan2(n.dot(forward),n.dot(start)), x=n.dot(cross)
 return [d,R*x/Math.sqrt(1-x*x)]
}
export function outsideGrove(n){
 const [d,s]=coords(n)
 return d<-.95||d>6.3||s< -6.85||s>5.1
}

export function track(d,s=0){
 const n=start.clone().multiplyScalar(Math.cos(d/R)).addScaledVector(forward,Math.sin(d/R))
 return n.addScaledVector(cross,s/R).normalize()
}
export const bend=d=>.38*Math.sin(1.28*d)-.26*Math.sin(.64*d)
export const lookoutSeatN = track(3.91, .815)

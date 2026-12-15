import {Vector3} from 'three'
import {R,ZONES,zv,around,height,LAKE_W} from '../world.js'
import {LAKE_DOCK_B} from './zoneLayout.js'
import {WATER_DROP} from './shoreSetting.js'

export const lake=zv(ZONES.lake), ruins=zv(ZONES.ruins)
export const landing=around(lake,ZONES.lake.r*1.06,LAKE_DOCK_B)
export const forward=lake.clone().projectOnPlane(landing).normalize()
const side=landing.clone().cross(forward)
export const waterRadius=R+LAKE_W-WATER_DROP
export const berth=landing.clone().multiplyScalar(waterRadius).addScaledVector(forward,.91).addScaledVector(side,.56).normalize()
// Push off beyond the outer post before extending the blades.
const launch=landing.clone().multiplyScalar(waterRadius).addScaledVector(forward,1.15).addScaledVector(side,.94).normalize()
const candidate=new Vector3(), heading=new Vector3()

export function navigable(n){
  if(n.dot(lake)<Math.cos(ZONES.lake.r-.064)||n.dot(ruins)>Math.cos(1.65/R))return false
  return Math.abs(n.dot(side))*waterRadius>.90 || n.dot(forward)*waterRadius>1.97
}

export function board(p){
  const entry=p.n.clone(), facing=p.fwd.clone()
  p.n.copy(launch)
  p.fwd.copy(forward).projectOnPlane(p.n).normalize()
  p.face.copy(p.fwd)
  p.target=null
  p.move=p.gs=p.vy=0
  p.h=waterRadius-R-height(p.n)+.09
  p.rowing={
    moving:false,
    leave(){
      p.n.copy(entry);p.fwd.copy(facing);p.face.copy(facing)
      p.target=null;p.h=p.vy=p.gs=p.move=0;p.rowing=null
    },
    step(dt,input){
      this.moving=false
      if(input)p.target=null
      if(input||p.target){
        heading.copy(input||p.target).projectOnPlane(p.n)
        if(heading.lengthSq()<1e-6){p.target=null;return}
        heading.normalize()
        candidate.copy(p.n).addScaledVector(heading,dt*.76/waterRadius).normalize()
        if(navigable(candidate)){
          p.n.copy(candidate)
          p.fwd.copy(heading).projectOnPlane(p.n).normalize()
          this.moving=true
        }else p.target=null
      }
      p.h=waterRadius-R-height(p.n)+.09
      p.vy=p.gs=p.move=0
    }
  }
}

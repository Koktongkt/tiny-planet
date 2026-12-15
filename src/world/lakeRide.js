import {wingBlocks} from './museumSite.js'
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
// Side-facing bench leaves the pier tip clear for the resident angler.
const seatPos=landing.clone().multiplyScalar(R+LAKE_W+.246).addScaledVector(forward,.327).addScaledVector(side,-.133)
const seatN=seatPos.clone().normalize()
export const dockSeat={n:seatN,bench:seatN,top:seatPos.length()-R-height(seatN),
  fwd:side.clone().negate(),approach:landing,label:'the fishing pier'}
// A dry, shore-side rest spot beside the landward end of the seat.
export const dockCompanion={n:landing.clone().addScaledVector(forward,-.015).addScaledVector(side,-.029).normalize(),at:lake}
export const echo={value:-10}
// Push off beyond the outer post before extending the blades.
const launch=landing.clone().multiplyScalar(waterRadius).addScaledVector(forward,1.15).addScaledVector(side,.94).normalize()
const candidate=new Vector3(), heading=new Vector3()

const museumClearance=wingBlocks.map(b=>({n:b.n,limit:Math.cos(b.r+.72/waterRadius)}))

export function navigable(n){
  // The gallery projects over the shallows. Reserve the full oar span.
  for(const b of museumClearance)if(n.dot(b.n)>b.limit)return false
  if(n.dot(lake)<Math.cos(ZONES.lake.r-.064)||n.dot(ruins)>Math.cos(1.65/R))return false
  return Math.abs(n.dot(side))*waterRadius>.90 || n.dot(forward)*waterRadius>1.97
}

export function board(p,animate=false){
  const entry=p.n.clone(), facing=p.fwd.clone()
  p.n.copy(animate?berth:launch)
  p.fwd.copy(forward).projectOnPlane(p.n).normalize()
  p.face.copy(p.fwd)
  p.target=null
  p.move=p.gs=p.vy=0
  p.h=waterRadius-R-height(p.n)+.09
  p.rowing={
    moving:false, castOff:animate?0:1, power:0, phase:0,
    leave(){
      p.n.copy(entry);p.fwd.copy(facing);p.face.copy(facing)
      p.target=null;p.h=p.vy=p.gs=p.move=0;p.rowing=null
    },
    step(dt,input){
      this.moving=false
      if(this.castOff<1){
        this.castOff=Math.min(1,this.castOff+dt/.65)
        const t=this.castOff
        p.n.copy(berth).lerp(launch,t*t*(3-2*t)).normalize()
        p.fwd.copy(forward).projectOnPlane(p.n).normalize()
        p.h=waterRadius-R-height(p.n)+.09
        return
      }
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
      this.power+=((this.moving?1:0)-this.power)*(1-Math.exp(-8*dt))
      this.phase+=dt*3.85*this.power
      p.vy=p.gs=p.move=0
    }
  }
}

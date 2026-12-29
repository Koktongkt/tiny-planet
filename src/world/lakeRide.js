import {wingBlocks} from './museumSite.js'
import {Vector3} from 'three'
import {R,ZONES,zv,height,LAKE_W} from '../world.js'
import {landing,forward,pierLift,pierLevel} from './walkDeck.js'
import {WATER_DROP} from './shoreSetting.js'
import {turnBack} from './boatTurn.js'

export const lake=zv(ZONES.lake), ruins=zv(ZONES.ruins)
export {landing,forward}
const side=landing.clone().cross(forward)
// Plan dimensions only. Preserve the seat height and vertical blade travel.
export const rowboatScale=.8
export const waterRadius=R+LAKE_W-WATER_DROP
export const berth=landing.clone().multiplyScalar(waterRadius).addScaledVector(forward,.91).addScaledVector(side,.70).normalize()
// Side-facing bench leaves the pier tip clear for the resident angler.
const seatPos=landing.clone().multiplyScalar(R+LAKE_W+.246).addScaledVector(forward,.327).addScaledVector(side,-.247)
const seatN=seatPos.clone().normalize()
export const dockSeat={n:seatN,bench:seatN,top:seatPos.length()-R-height(seatN),
  fwd:side.clone().negate(),approach:landing,label:'the fishing pier'}
// A dry, shore-side rest spot beside the landward end of the seat.
export const dockCompanion={n:landing.clone().addScaledVector(forward,-.015).addScaledVector(side,-.029).normalize(),at:lake}
export const echo={value:-10}
// Push off beyond the outer post before extending the blades.
export const launch=landing.clone().multiplyScalar(waterRadius).addScaledVector(forward,1.15).addScaledVector(side,.94).normalize()
const candidate=new Vector3(), heading=new Vector3(),cross=new Vector3()
export const atSeal=p=>!!p.rowing && p.n.dot(ruins)>Math.cos(1.9/R)
export const atRest=p=>p.rowing?.castOff===1 && p.rowing.speed===0 && !p.target
export function canInspect(p,time){
  return atSeal(p)&&atRest(p)&&time-p.rowing.inspected>=9
}
export function inspect(p,time){
  if(!canInspect(p,time))return false
  p.rowing.inspected=time
  return true
}

const museumClearance=wingBlocks.map(b=>({n:b.n,limit:Math.cos(b.r+.72/waterRadius)}))

export function navigable(n){
  // The gallery projects over the shallows. Reserve the full oar span.
  for(const b of museumClearance)if(n.dot(b.n)>b.limit)return false
  if(n.dot(lake)<Math.cos(ZONES.lake.r-.064)||n.dot(ruins)>Math.cos(1.65/R))return false
  return Math.abs(n.dot(side))*waterRadius>.90 || n.dot(forward)*waterRadius>1.97
}

export const pierAnchor=landing.clone().multiplyScalar(R+LAKE_W+.133).addScaledVector(forward,.84).addScaledVector(side,.27)
export const boatAnchor=berth.clone().multiplyScalar(waterRadius)
const aim=new Vector3()
export function canBoard(p){
  if(p.rowing || pierLevel(p.n)===null || p.n.distanceTo(berth)*R>1.21 ||
     Math.abs(p.h-pierLift(p.n))>.05)return false
  return aim.copy(berth).projectOnPlane(p.n).normalize().dot(p.face)>.54
}
export function canLand(p){
  return p.rowing?.castOff===1 && p.n.distanceTo(berth)*waterRadius<.56
}
// Local +Z is the bow. Increasing yaw sweeps both blades aft.
// Clear the surface on recovery and while folding alongside the hull.
export function oarPose(out,row){
  const fold=row?Math.max(1-row.castOff,row.fold):1
  const power=row?Math.min(1,row.power*3)*(1-fold):0
  out.swing=1.62*fold+.49*power*Math.sin(row?.phase||0)
  out.dip=.17-.13*fold+power*(.24+.26*Math.cos(row?.phase||0))
  return out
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
    speed:0, idle:0, fold:0, inspected:-Infinity, moving:false, castOff:animate?0:1, power:0, phase:0,
    entry,
    leave(force=false){
      if(!force&&!canLand(p))return false
      if(!force)globalThis.__tpAudio?.boat?.('dock',.49)
      p.n.copy(entry);p.fwd.copy(facing);p.face.copy(facing)
      p.target=null;p.h=pierLift(entry);p.vy=p.gs=p.move=0;p.rowing=null
      return true
    },
    step(dt,input,pressure=1){
      this.moving=false
      if(this.castOff<1){
        this.castOff=Math.min(1,this.castOff+dt/.65)
        const t=this.castOff
        p.n.copy(berth).lerp(launch,t*t*(3-2*t)).normalize()
        p.fwd.copy(forward).projectOnPlane(p.n).normalize()
        p.h=waterRadius-R-height(p.n)+.09
        return
      }
      if(turnBack(p,this,dt))input=p.target=null
      if(input)p.target=null
      const target=p.target
      const gap=target?p.n.angleTo(target)*waterRadius:Infinity
      let drive=0,slip=0
      if(input||target){
        heading.copy(input||target).projectOnPlane(p.n)
        if(heading.lengthSq()<1e-10||gap<.028){
          p.target=null
          this.speed=0
        }else{
          heading.normalize()
          const turn=Math.atan2(cross.crossVectors(p.fwd,heading).dot(p.n),p.fwd.dot(heading))
          // Carry a little of the previous heading through a powered turn.
          slip=-.11*Math.sin(turn)*this.speed
          p.fwd.applyAxisAngle(p.n,turn*(1-Math.exp(-9*dt)))
          drive=Math.max(0,p.fwd.dot(heading))*Math.min(1,pressure,gap*5)
        }
      }
      // Feather the oars on release. The hull coasts briefly, then comes to rest.
      // The blade drives the hull hardest during the submerged sweep.
      // Keep the average pace and release drag of the analog controller.
      const stroke=1+.074*drive*this.power*Math.cos(this.phase)
      this.speed+=(drive*.76*stroke-this.speed)*(1-Math.exp(-(drive?9:4.7)*dt))
      if(this.speed<.006&&!drive)this.speed=0
      if(this.speed){
        const stride=Math.min(gap,dt*this.speed)/waterRadius
        candidate.copy(p.n).addScaledVector(p.fwd,stride)
          .addScaledVector(cross.crossVectors(p.n,p.fwd),slip*stride).normalize()
        if(navigable(candidate)){
          p.n.copy(candidate)
          this.moving=true
        }else{
          this.speed=drive=0
          p.target=null
        }
      }
      p.fwd.projectOnPlane(p.n).normalize()
      this.idle=this.moving||input||p.target?0:this.idle+dt
      this.fold+=((this.idle>1?.72:0)-this.fold)*(1-Math.exp(-dt*4))
      p.h=waterRadius-R-height(p.n)+.09
      this.power+=(drive-this.power)*(1-Math.exp(-8*dt))
      this.phase+=dt*3.85*this.power
      p.vy=p.gs=p.move=0
    }
  }
}

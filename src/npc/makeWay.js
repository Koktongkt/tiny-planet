import {Vector3} from 'three'
import {R} from '../world.js'
// Walkers look a few seconds ahead and drift over before anyone has to be
// pushed. The shared body check (physics/actorSpace.js) stays the last word.
const side=new Vector3(),away=new Vector3(),probe=new Vector3()
const HORIZON=3.5, REACH=1.35, GAP=.29

// Sideways speed wanted now, in world units/s toward +X (their left).
// others: [{n, velocity}] with velocity in world units/s, or null at rest.
// left: distance still to walk. Someone standing beyond the mark is no threat.
export function makeWay(owner,n,heading,speed,others,valid,left=9){
  side.crossVectors(n,heading).normalize()
  let soonest=HORIZON,threat=null,miss=0,follow=false
  for(const other of others){
    if(!other.n||other.n===owner.n||other===owner.companion||n.distanceToSquared(other.n)>(REACH/R)**2)continue
    away.subVectors(other.n,n).multiplyScalar(R)
    const x=away.dot(side),z=away.dot(heading)
    if(z<-.05||Math.abs(x)>.7||z>left+.05)continue
    const v=other.velocity
    const vx=v?v.dot(side):0,ahead=v?v.dot(heading):0,vz=ahead-speed
    // Seconds until the two are closer than a comfortable gap.
    const a=vx*vx+vz*vz,b=x*vx+z*vz,c=x*x+z*z-GAP*GAP
    if(a<1e-6||b>=0)continue
    const root=b*b-a*c
    if(c>0&&root<=0)continue
    const t=c<=0?0:(-b-Math.sqrt(root))/a
    if(t>=soonest)continue
    soonest=t;threat=other;miss=x-vx*b/a
    follow=ahead>speed*.5
  }
  // Behind someone going the same way: drop back a little instead of pressing.
  owner.wayBrake=threat&&follow&&soonest<1.2?.6:1
  if(!threat){owner.wayTo=null;return 0}
  if(owner.wayTo!==threat){
    // Head on, both keep right. Otherwise widen the side they already have.
    // Choose once per meeting. Changing sides midway reads as a dither.
    owner.wayTo=threat
    owner.waySide=Math.abs(miss)>.04?-Math.sign(miss):-1
    if(!clear(owner,n,valid)){
      owner.waySide*=-1
      if(!clear(owner,n,valid))owner.waySide=0
    }
  }
  if(!owner.waySide||!clear(owner,n,valid))return 0
  const need=GAP+owner.waySide*miss
  return owner.waySide*Math.min(speed*.75,Math.max(0,need)/Math.max(.3,soonest+.3))
}
function clear(owner,n,valid){
  return valid(probe.copy(n).addScaledVector(side,owner.waySide*.1/R).normalize())
}

// Someone standing in the way is an obstacle, not a passer-by. Give the router
// a box for each one near the leg, unless the leg ends beside them.
export function standing(owner,from,to,others){
  const boxes=[],span=from.distanceTo(to)
  for(const other of others){
    if(!other.n||other.n===owner.n||other===owner.companion||other.velocity?.lengthSq()>.0009)continue
    const a=other.n.distanceTo(from),b=other.n.distanceTo(to)
    if(a+b>span+.5/R||a<.21/R||b<.3/R)continue
    // Facing the walker, so someone already shoulder to shoulder can still plan a way out.
    const fwd=new Vector3().subVectors(other.n,from).projectOnPlane(other.n).normalize()
    boxes.push({n:other.n.clone(),fwd,side:new Vector3().crossVectors(other.n,fwd),hw:.168,hd:.168})
  }
  return boxes
}

// Is someone standing on this point? A corner of the route nobody can reach is skipped.
export function occupied(owner,p,others){
  for(const other of others){
    if(other.n&&other.n!==owner.n&&!(other.velocity?.lengthSq()>.0009)&&other.n.distanceToSquared(p)<(.25/R)**2)return true
  }
  return false
}

// A clock-driven walker may fall behind. Walk back to the clock's point at a
// brisk pace. Returns true while the clock should wait.
export function catchUp(n,from,speed,dt){
  const gap=n.distanceTo(from)*R,most=speed*1.6*dt
  if(gap<=most||gap>1.5)return false
  n.lerpVectors(from,n,most/gap).normalize()
  return gap>.5
}

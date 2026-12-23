import {Vector3} from 'three'
import {R} from '../world.js'
import {SLOTS,crossesMarketFence} from '../world/square.js'
import {steer} from './makeWay.js'
import {COMPANY,hurry} from './neighbours.js'
import {aligned,easePace,headingGap} from '../animation/pivot.js'
import {actors,bodyRadius,pushOut,insideBlocker,nearCache,nearList,navRoute} from '../world/blockers.js'

function spot(s,x,z,face=s.fwd){
  const n=s.n.clone().addScaledVector(s.fwd,z/R)
    .addScaledVector(new Vector3().crossVectors(s.n,s.fwd),x/R).normalize()
  return {n,face}
}
const store=SLOTS.store
const visit=(s,z)=>spot(s,0,z,s.fwd.clone().negate())
export const stops={
  counter:spot(store,0,.151),aisle:spot(store,.16,.035),door:spot(store,.64,.035),
  sweep:spot(store,-.26,.72),front:spot(store,.13,.69),watch:spot(store,.39,.91),
  bench:spot(SLOTS.bench2,0,.032),daikichi:visit(SLOTS.daikichi,.84),
  tea:spot(SLOTS.tea,.43,1.14,SLOTS.tea.fwd.clone().negate()),fuku:visit(SLOTS.fuku,1.09),
  kiko:visit(SLOTS.kiko,.83),board:visit(SLOTS.board,.55),home:visit(SLOTS.aframe3,.88)
}
const radius=bodyRadius.villager
// Only the keeper can use the passage through the store's solid footprint.
// Finish a passage before changing direction if the weather changes mid-step.
export function shopWalker(){
  const cache=nearCache(),next=new Vector3(),heading=new Vector3()
  const n=new Vector3(),face=new Vector3()
  let target,passage=false,path=[],pending=null,waiting=0,avoidBench=false
  const valid=p=>!crossesMarketFence(n,p)&&!insideBlocker(p,{who:'villager',list:nearList(cache,n)})
  function route(to){
    target=to
    const end=to==='counter'?stops.door:stops[to]
    path=navRoute(n,end.n,{who:'villager'})
    pending=to==='counter'?'inside':null
  }
  const easing={},round=(a,b,extra)=>navRoute(a,b,{who:'villager',extra})
  // self: the person walking, once they are connected to the others (npc/neighbours.js).
  let self=null
  function step(to,dt,speed){
    if(to!=='bench')avoidBench=false
    if(to==='bench'){
      if(!actors.available(stops.bench.n,radius,n))avoidBench=true
      if(avoidBench)to='front'
    }
    if(!target){
      target=actors.available(stops[to].n,radius,n)?to:'counter'
      n.copy(stops[target].n);face.copy(stops[target].face)
    }
    if(!passage&&to!==target){
      if(target==='counter'&&!path.length&&!pending){
        passage=true;path=[stops.aisle.n,stops.door.n];pending='outside'
      }else route(to)
    }
    if(!path.length&&pending){
      if(pending==='inside'){
        passage=true;path=[stops.aisle.n,stops.counter.n];pending=null
      }else{
        passage=false;route(to)
      }
    }
    if(!path.length&&passage)passage=false
    const point=path[0]
    let ds=0
    if(point){
      const distance=n.distanceTo(point)*R
      if(self?.facing){
        // Face the way first, then set off over a step.
        next.copy(point).projectOnPlane(n)
        const cadence=self.st.pilot?.pace
        const clear=next.lengthSq()>1e-12
        if(clear)heading.copy(next).normalize() // turn there even before the first step
        speed*=easePace(easing,(clear?aligned(headingGap(self.facing,next,n)):1)*hurry(cadence),dt,cadence)
      }
      next.copy(n).lerp(point,Math.min(1,speed*dt/Math.max(distance,1e-9))).normalize()
      if(passage){
        if(!actors.available(next,radius,n))return 0
        actors.remove(n)
      }else{
        if(self)steer(self,next,path,speed,COMPANY,valid,dt,round)
        pushOut(next,{who:"villager",list:nearList(cache,n)})
        if(!valid(next))next.copy(n)
        actors.place(n,next,radius,valid)
      }
      ds=n.distanceTo(next)*R
      if(ds>1e-6)heading.subVectors(next,n).normalize()
      n.copy(next)
      if(n.distanceTo(point)*R<.001)path.shift()
      waiting=ds<.0001&&!(self&&easing.pace<.2)?waiting+dt:0
      if(!passage&&waiting>2){waiting=0;route(to)}
    }else{
      easing.pace=0
      if(target!=='counter')actors.place(n,n,radius,valid)
      heading.copy(stops[target].face)
    }
    face.applyAxisAngle(n,Math.max(-dt*6,Math.min(dt*6,Math.atan2(next.crossVectors(face,heading).dot(n),face.dot(heading)))))
      .projectOnPlane(n).normalize()
    return ds
  }
  return {n,face,step,connect(person){self=person},get at(){return path.length||pending||passage?null:target},
    get inside(){return passage||target==='counter'&&!path.length&&!pending},
    dispose(){actors.remove(n)}}
}

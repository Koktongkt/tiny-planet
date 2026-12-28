// Outdoor collision checks for the requested stride, a slide and passing another actor.
import {Vector3} from 'three'
import {R,guideBridge} from '../world.js'
import {nearCache,nearList,depth} from './blockers.js'
import {entersWater} from './playerWater.js'
import {crossesMarketFence} from './square.js'
import {crossesHut} from './farmHut.js'
import {crossesYardFence} from '../home/fenceWorld.js'
import {PLAYER_RADIUS} from '../home/fence.js'
import {OLD_WORLD} from './flag.js'
import {summit} from './keeperLayout.js'

// Try the smallest deflection first. A degree of extra clearance at a right
// angle keeps a flat wall from alternating sides on the curved planet.
const turns=Array.from({length:10},(_,i)=>{
  const angle=(i===5?91:(i+1)*15)*Math.PI/180
  const speed=1-.06*Math.min(6,i+1)
  return {along:speed*Math.cos(angle),across:speed*Math.sin(angle)}
})
export function playerWalk(ignoreWater=false){
  const cache=nearCache(),sample=new Vector3(),delta=new Vector3(),side=new Vector3(),trial=new Vector3()
  let list,origin,gate,keeper,foot,sign=0,goal=null,best=Infinity,stalled=0,straight=0

  function clear(to){
    const steps=Math.max(1,Math.ceil(origin.distanceTo(to)*R/.024))
    for(let i=1;i<=steps;i++){
      const p=i===steps?to:sample.lerpVectors(origin,to,i/steps).normalize()
      for(const b of list){
        if(b.who&&!b.who.includes('player'))continue
        const pad=b.hw!==undefined&&(b.kind==='coast'||b.kind==='lookout') ? .03 : 0
        const d=depth(b,p,pad)
        // A saved position or an interaction can start slightly inside. Allow escape.
        if(d>1e-8 && d>depth(b,origin,pad)+1e-9)return false
      }
    }
    if(!ignoreWater&&entersWater(origin,to))return false
    if(crossesYardFence(origin,to,PLAYER_RADIUS,gate))return false
    if(OLD_WORLD)return true
    if(crossesHut(origin,to,PLAYER_RADIUS)||crossesMarketFence(origin,to))return false
    return summit.dot(to)<=.76 || (keeper?!keeper.keeperBlocked(origin,to,foot):summit.dot(to)<=summit.dot(origin))
  }

  function turn(n,{along,across},s){
    trial.copy(origin).addScaledVector(delta,along).addScaledVector(side,s*across).normalize()
    guideBridge(trial)
    if(origin.distanceToSquared(trial)<1e-16||!clear(trial))return false
    sign=s
    n.copy(trial)
    return true
  }

  function move(from,p,open,floor,steer){
    origin=from;gate=open;keeper=floor;foot=p.h;list=nearList(cache,from)
    const n=p.n
    if(goal!==p.target||!steer){sign=0;goal=p.target;stalled=0;best=Infinity}
    guideBridge(n)
    if(clear(n)){
      straight+=n.distanceTo(from)*R
      if(straight>.12)sign=0
      return
    }
    straight=0
    delta.subVectors(n,from).projectOnPlane(from)
    side.crossVectors(from,delta)
    n.copy(from)
    if(!steer||delta.lengthSq()<1e-16)return
    // Taps beyond a corner keep pulling back towards the centre of the object.
    // Hold the chosen side until clear. Manual input can switch immediately.
    const first=sign||1,limit=goal?turns.length:6
    for(let i=0;i<limit;i++){
      if(turn(n,turns[i],first)||(!(goal&&sign)&&turn(n,turns[i],-first)))return
    }
  }
  // Measure real progress after moving actors have also had their say.
  function finished(p,dt){
    if(!goal||p.target!==goal)return
    const d=p.n.distanceTo(goal)*R
    if(d<best-.015){best=d;stalled=0}
    else if((stalled+=dt)>3){p.target=null;p.gs=p.footSpeed=0}
  }
  return {move,clear,finished}
}

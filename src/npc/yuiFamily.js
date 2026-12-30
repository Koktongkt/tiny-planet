import {SLOTS} from '../world/square.js'
import {insideBlocker,legBlocked} from '../world/blockers.js'
import {R,height} from '../world.js'
import {WATER_LIFT} from '../world/paddyInspections.js'
import {hutNormal,hutPoint,hutSeats} from '../world/farmHut.js'
import {bankPoint} from '../world/paddyChores.js'

const banks=[.5,.95].map(angle=>{
  const at=bankPoint(1,angle,.87)
  return {n:bankPoint(1,angle),at,act:'yuiRipple',waterPoint:at.clone().multiplyScalar(R+height(at)+WATER_LIFT+.002)}
})
const seat=hutSeats[3]
const rest={n:seat.n,at:seat.approach,bench:hutNormal,act:'sit',snap:true}
const home={n:hutPoint(-.60,.58),at:hutNormal,act:'look'}
export const yuiPlan={morning:home,day:banks[0],evening:banks[1],night:rest}
const children=new Set(['toddler','big sister','basket girl'])
const near=(a,b,d)=>a && b && a.distanceToSquared(b)<(d/R)**2

// Beside her mother as she walks: on one side of her or the other, or behind her where the stalls leave no room.
const besides=[[.25,-.065],[-.25,-.065],[0,-.3]], who='villager'
export function familyStop(state,people,period,day,time){
  const mom=people.find(p=>p.key==='farm wife'), dad=people.find(p=>p.key==='farmer')
  const lesson=mom?.farmStop?.act==='pullSeedlings', repair=dad?.farmStop?.act==='repairScarecrow'
  const parent=repair?dad:lesson?mom:null
  if(parent){
    const stop=parent.farmStop
    if(state.work!==stop){
      const side=stop.n.clone().cross(stop.at.clone().projectOnPlane(stop.n)).normalize()
      // Match the fitted pair, turning along the contour beside the scarecrow.
      if(repair)side.applyAxisAngle(stop.n,-.45)
      const n=stop.n.clone().addScaledVector(side,.298/(R+height(stop.n))).normalize()
      const front=stop.n.clone().cross(side).normalize()
      const childFace=front.clone().applyAxisAngle(stop.n,.48)
      const parentFace=front.clone().applyAxisAngle(stop.n,-.48)
      state.childStop={n,at:stop.n,childFace,parentFace,work:stop,
        act:'look',familyAct:repair?'yuiStraw':'yuiSeed',parent}
      state.work=stop
    }
    return state.childStop
  }
  state.work=null
  state.completed=null
  const trip=mom?.n && ((period==='evening' && day%3===1 && mom.farmStop?.act!=='sit') || (period==='day' && mom.trip && day%2===1))
  if(trip){
    if(!near(state.lead,mom.n,.10) || state.host!==mom.visitHost){
      const face=mom.farmHeading
      if(face?.lengthSq()){
        const side=mom.n.clone().cross(face).normalize()
        state.lead=mom.n.clone();state.host=mom.visitHost
        const host=mom.visitHost && people.find(p=>p.key===mom.visitHost && p.ready)
        // Through the gate she falls in behind the cart, clear of the fence posts.
        const gate=near(mom.n,SLOTS.gate.n,.68)
        let n
        for(const [x,z] of gate?[[.04,-.21]]:besides){
          n=mom.n.clone().addScaledVector(side,x/R).addScaledVector(face,z/R).normalize()
          if(!insideBlocker(n,{who,grow:.05}) && !legBlocked(mom.n,n,{who}))break
        }
        state.escort={n,at:host?.n??mom.n,act:host?'wave':'look',parent:mom,escort:true}
      }
    }
    if(state.escort)return state.escort
  }else {state.lead=null;state.escort=null}
  // What she is busy with is seen through before she moves on by herself.
  if(state.quiet && people.find(p=>p.w?.familyChild)?.st?.hobby)return state.quiet
  return state.quiet=quietStop(dad,mom,period,time)
}
function quietStop(dad,mom,period,time){
  if(period==='night' || [dad,mom].some(p=>p?.farmStop?.act==='sit' && near(p.n,p.farmStop.n,.09)))return rest
  return period==='morning'?home:banks[Math.floor(time/24)%banks.length]
}

export function familyAction(person,stop,local,people,t,dt,talking){
  const parent=stop?.parent
  const together=!talking && stop?.familyAct && near(person.n,stop.n,.035) && near(parent.n,parent.farmStop?.n,.035) && !parent.w.talking
  if(together && stop.work===parent.farmStop && local.completed!==parent.farmStop){
    if(local.session!==parent.farmStop){
      local.session=parent.farmStop
      local.elapsed=0
      const link={child:person,parent,stop}
      person.st.familyLink=parent.st.familyLink=local.link=link
    }

    local.elapsed+=dt
    parent.familyCue={kind:stop.familyAct,time:local.elapsed,at:t,to:stop.parentFace,work:stop.work}
    local.link.time=local.elapsed
    if(local.elapsed>=5.2)local.completed=parent.farmStop
    return {act:stop.familyAct,time:local.elapsed}
  }
  if(local.link){
    const {child,parent:adult}=local.link
    child.st.familyLink=adult.st.familyLink=null
    adult.familyCue=null
    local.link=null
  }
  local.session=null
  if(talking || !person.ready || !person.n || stop?.familyAct || stop?.bench)return null
  if((local.nextPlay??0)<=t){
    local.nextPlay=t+.5
    let other=null,closest=(.52/R)**2
    for(const kid of people){
      if(!children.has(kid.key) || !kid.ready || !kid.n || kid.w.talking || ['sit','nap','eat'].includes(kid.st.act))continue
      const distance=person.n.distanceToSquared(kid.n)
      if(distance<closest){other=kid;closest=distance}
    }
    if(other){
      const cue={start:t,until:t+2.5,child:other.key}
      person.playCue={...cue,other};other.playCue={...cue,other:person}
      local.nextPlay=t+35
    }
  }
  return null
}

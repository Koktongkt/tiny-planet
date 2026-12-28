// A single optional guest. The visitor owns navigation, the host owns the greeting.
import {R} from '../world.js'
import {actors,bodyRadius,legBlocked} from '../world/blockers.js'
import {pt,facing} from './layout.js'
import {farmPeriod} from './daily.js'
import {playSession} from './visits.js'

const pipDays={1:'F7',4:'F7',5:'F8',9:'F6',11:'F8'}
const visitors={0:['grandma','F3'],8:['farm wife','F4'],6:['toddler','F5']}
/** who drops by on this day, as [villager key or 'pip', scene], or null */
export const guestSlot=day=>visitors[day%12]||(pipDays[day%12]?['pip',pipDays[day%12]]:null)
const chaseStart=pt(1.54,-.87)
const flowers=pt(1.88,-.98),stand=pt(1.826,-.58),host=pt(1.56,-.58)
const chaseEnd=pt(2.22,-.58),along=pt(2.19,-.87)
const close=(a,b,d)=>a.distanceToSquared(b)<(d/R)**2
const dayTime=p=>p==='day'||p==='afternoon'
const walkable=(n,r,owner)=>actors.available(n,r,owner)
function free(person,now,own){
  return person.ready&&person.farmOpen&&person.n&&!person.w.talking&&!person.beeGuest&&
    !person.familyCue&&!person.keeperCue&&!person.st.cart&&!person.st.holdBale&&
    !person.st.teaGuest&&(!person.playCue||person.playCue.until<=now||person.playCue===own)
}
export function farmCompany(pair,record){
  const game=playSession(pair[1].n)
  let current=null,scan=0
  function stop(){
    if(!current)return
    const {guest,cue,walk,joining}=current
    if(guest.farmInvite===cue)delete guest.farmInvite
    game.stop()
    if(joining&&walk.joined)walk.leave()
    current=null
  }
  function invite(day,people,dog,now){
    const slot=guestSlot(day)
    if(!slot)return
    const [who,id]=slot,pip=who==='pip'
    const guest=pip?dog:people.find(o=>o.key===who)
    if(!guest||guest.farmInvite)return
    const goal=id==='F8'?chaseStart:stand
    if(pip){
      if(!dog.farmOpen||!dog.n||!close(dog.n,goal,1.25)||legBlocked(dog.n,goal,{who:'pet'}))return
    }else if(!free(guest,now))return
    const index=Number(pip||id==='F5'),walk=pair[index]
    if(!walk.free)return
    if(!walkable(goal,pip?bodyRadius.dog:index?bodyRadius.child:bodyRadius.villager,guest))return
    const cue={n:goal,at:flowers,act:'look',stage:'beeGarden',id,t:0,face:walk.n,target:goal}
    guest.farmInvite=cue
    record.guestDay=day
    current={guest,cue,walk,index,pip,id,day,age:0,browse:0,joining:false,t:0,wait:0}
  }
  function tick(dt,sky,people,dog){
    const {day,now}=sky
    if(!dayTime(farmPeriod(sky))||sky.busy||sky.rain>.08||/rain|storm|drizzle/.test(sky.kind)){
      stop();return null
    }
    if(!current){
      if(record.guestDay===day||now<scan)return null
      scan=now+1
      invite(day,people,dog,now)
      return null
    }
    const c=current,{guest,cue,walk,index,pip,id}=c
    c.age+=dt
    if(day!==c.day||guest.farmInvite!==cue||c.age>(pip?30:240)||
       (pip?dog!==guest||!dog.farmOpen:!people.includes(guest)||!free(guest,now,c.game))){
      stop();return null
    }
    const arrived=close(guest.n,cue.n,pip?.048:.024)
    if(!c.joining){
      if(!close(guest.n,cue.n,pip?1.25:.93))return null
      c.wait+=dt
      if(c.wait>30){stop();return null}
      if(!walk.free||!walkable(host,index?bodyRadius.child:bodyRadius.villager,walk.n))return null
      walk.join({id,n:host,face:facing(1.56,-.58,1.83,-.63)})
      c.joining=true
    }
    if(!walk.joined){stop();return null}
    if(!c.t){
      if(!index&&arrived){
        c.browse+=dt
        // Fuku inspects the blooms. Sachi looks up from the bed to wave.
        if(id==='F4'&&c.browse>1.35){cue.at=walk.n;cue.act='farmWave'}
        if(c.browse<(id==='F3'?3.2:2.5))return null
        cue.act='look'
      }
      if(!arrived||walk.mode!=='paired'||(!pip&&guest.st.move>.1))return null
      if(id==='F5'){
        game.begin(guest,now)
        c.game=guest.playCue
      }
    }
    if(id!=='F8'&&!arrived){stop();return null}
    c.t+=dt
    cue.t=c.t
    const t=c.t
    if(id==='F5'&&!game.active(now)){stop();return null}
    if(id==='F8'){
      // Two parallel lanes. Pip trails the child, then sits at her side.
      if(t>.85&&t<4.25){
        const gap=walk.n.distanceTo(chaseEnd)*R
        if(gap>.004)walk.stride(chaseEnd,Math.min(gap,.211*dt))
      }
      if(cue.target===cue.n)cue.target=cue.n.clone()
      cue.target.copy(cue.n).lerp(along,Math.max(0,Math.min(1,(t-1.42)/3.15))).normalize()
      if(!close(guest.n,walk.n,.73)){stop();return null}
    }else if(!pip){
      const talk=t>1.8&&t<4.4
      cue.act=index?'play':talk?'chat':'look'
      cue.at=index||talk||t>5.6||id==='F4'?walk.n:flowers
    }
    if(id!=='F8'||t>4.24)walk.turn(!pip&&!index&&t>4.4&&t<5.6?flowers:guest.n,dt)
    if(t>(id==='F5'?4.2:id==='F8'?7.4:pip?4.6:7)){
      stop();return null
    }
    return c
  }
  return {tick,stop}
}

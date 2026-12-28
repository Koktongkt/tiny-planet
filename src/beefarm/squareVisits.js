import {R} from '../world.js'
import {actors,insideBlocker,legBlocked} from '../world/blockers.js'
import {SLOTS,slotPoint,crossesMarketFence} from '../world/square.js'
import {marketPartner} from '../npc/marketCompany.js'
import {mulberry32} from '../world/scatter.js'

// Stand on the customer side. Never use the vendor's work position.
function stall(id,host,x,z){
  const n=slotPoint(SLOTS[id],x,z)
  return {id,host,n,face:SLOTS[id].n.clone().projectOnPlane(n).normalize(),duration:6}
}
export const counters=[
  stall('kiko','baker',-.14,.94),
  stall('fuku','grandma',-.07,1.09),
  stall('daikichi','cook',-.09,1.04),
  stall('oharu','fishwife',.18,.83)
]
const vendors=new Set([...counters.map(o=>o.host),'masaru','yukata lady'])
const customer=(o,host)=>o.visitHost===host&&o.ready&&o.n
const reach=(.62/R)**2
const free=(o,now)=>o.ready&&o.n&&o.availableForChat&&!o.w?.talking&&!o.keeperCue&&
  !o.atExchange&&!o.familyCue&&!o.st?.teaGuest&&!o.st?.cart&&!o.st?.lakeActivity&&!(o.playCue?.until>now)
export function openCounter(stop,n,radius,people){
  return actors.available(stop.n,radius+.04,n)&&!insideBlocker(stop.n,{who:'villager'})&&
    !people.some(o=>customer(o,stop.host)&&o.n.distanceToSquared(stop.n)<(.65/R)**2)
}
/** Today's rolls: does this visitor stop for a chat, and which stall do they look at first (-1 for none)? */
export function marketRolls(day,kid){
  const roll=mulberry32(Math.imul(day+1,7919)+(kid?47:11))
  return {chat:roll()<.65,stall:roll()>.78?-1:Math.floor(roll()*counters.length)}
}
// Stable rolls for the current trip. Never keep retrying until a roll succeeds.
export function marketVisit(kid,n,radius){
  const cue={n,t:0}
  let partner,chatTime=0,scan=0,allow=false
  function release(){
    if(partner?.beeGuest===cue)delete partner.beeGuest
    partner=null
  }
  function choose(day,people,now){
    const {chat,stall:start}=marketRolls(day,kid)
    allow=chat
    scan=0
    if(start<0)return null
    for(let j=0;j<counters.length;j++){
      const stop=counters[(start+j)%counters.length]
      if(!openCounter(stop,n,radius,people))continue
      const host=people.find(o=>o.key===stop.host)
      if(host&&host.ready&&host.n&&!host.w?.talking&&!host.beeGuest&&
         !host.keeperCue&&!(host.playCue?.until>now)&&host.n.distanceTo(stop.n)*R<.8)return stop
    }
    return null
  }
  function eligible(o,people,now,host){
    if(!free(o,now)||(o.beeGuest&&o.beeGuest!==cue))return false
    if(o.key!==host&&(vendors.has(o.key)||o.key==='toddler'||o.w?.vendor||o.visitHost==='yukata lady'))return false
    const d=n.distanceTo(o.n)*R
    if(marketPartner(o,people,reach)||d<.27||d>(host ? .8 : .56)||crossesMarketFence(n,o.n))return false
    return host||!legBlocked(n,o.n,{who:'villager'})
  }
  function start(people,now,host){
    if(!host&&(!allow||now<scan))return false
    scan=now+.5
    const friend=people.find(o=>(!host||o.key===host)&&eligible(o,people,now,host))
    if(!friend)return false
    if(!host)allow=false
    partner=friend
    cue.t=chatTime=0
    friend.beeGuest=cue
    return true
  }
  function step(dt,people,now,host){
    chatTime+=dt
    if(!partner||partner.beeGuest!==cue||chatTime>=3.8||!people.includes(partner)||
      !eligible(partner,people,now,host)){release();return null}
    cue.t=chatTime
    return partner.n
  }
  return {choose,release,start,step}
}

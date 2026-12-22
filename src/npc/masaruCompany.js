import {R} from '../world.js'
import {SLOTS} from '../world/square.js'
import {Vector3} from 'three'

// The public edge of the counter stays reachable even while he checks the rear shelf.
const store=SLOTS.store,side=new Vector3().crossVectors(store.n,store.fwd).normalize()
export function talkDistance(at,n,player){
  const p=player?.n
  if(!p||!n||!at)return Infinity
  if(at!=='counter')return p.distanceTo(n)*R
  const z=p.dot(store.fwd)*R,x=Math.abs(p.dot(side))*R
  if(p.dot(store.n)<.98||z<.3||z>1.13||x>.52)return Infinity
  // Prioritise the serving strip over nearby pickups, within the shared
  // 0.4 talk threshold. Seats still win through talkWins.
  return Math.min(.39,Math.hypot(Math.max(0,z-.59),Math.max(0,x-.29)))
}

// Each host continues their own schedule. The gesture stops if either gets busy.
const partners={
  kiko:['baker','bread'],daikichi:['cook','noodles'],tea:['yukata lady','tea'],
  fuku:['grandma','seeds']
}
function match(at,o){
  if(at==='counter'||at==='front'){
    if(o.visitHost!=='masaru')return
    if(o.key==='farm wife')return 'produce'
    if(o.key==='toddler')return 'curiosity'
  }
  if(partners[at]?.[0]===o.key)return partners[at][1]
}
export function company(){
  let guest=null,until=0,next=0,recent='',scan=0
  function release(){
    if(guest)delete guest.keeperCue
    guest=null
  }
  function step(at,n,people,now,busy){
    if(busy||!at){release();return null}
    const distance=at==='counter'?.92:.88
    const free=o=>o.ready&&o.n&&!o.w.talking&&!o.st.cart&&!o.st.teaGuest&&
      (o.availableForChat||o.key==='yukata lady'&&(o.st.act==='teaIdle'||o===guest&&o.st.act==='teaWelcome')&&o.st.move<.05)&&
      o.n.distanceToSquared(n)<(distance/R)**2
    if(guest&&(now>=until||!free(guest)||!match(at,guest)))release()
    if(!guest&&now>=next&&now>=scan){
      scan=now+.6
      for(const o of people){
        const kind=match(at,o)
        if(!kind||!free(o)||o.keeperCue||people.some(p=>p!==o&&p.visitHost===o.key&&p.availableForChat&&p.n?.distanceToSquared(o.n)<(.68/R)**2))continue
        if(recent===o.key&&now<next+85)continue
        guest=o;recent=o.key;until=now+5.6;next=now+56
        guest.keeperCue={kind,n,other:o.n,t:0}
        break
      }
    }
    if(!guest)return null
    guest.keeperCue.t=5.6-(until-now)
    return guest.keeperCue
  }
  return {step,release}
}

// Personal beats share one cooldown and run between jobs, never during a lift.
export function surprises(random=Math.random){
  let next=45,last=''
  return (m,now,wet,previous)=>{
    if(now<next||wet||m<480||m>1110)return
    if(random()>.15)return
    const name=previous==='wrap'?'extra':previous==='straighten'?'perfect':
      m>=780&&m<975?'sleepy':'glasses'
    if(name===last)return
    next=now+155;last=name
    return name
  }
}

export function shopStage(at,job){
  if(at==='bench')return 'break'
  if(at==='sweep')return 'sweep'
  if(at!=='counter')return 'stroll'
  if(job==='closing'||job==='wrap')return job
  if(['ledger','pencil','inventory'].includes(job))return 'ledger'
  if(['straighten','restock','delivery'].includes(job))return 'stock'
  return 'counter'
}

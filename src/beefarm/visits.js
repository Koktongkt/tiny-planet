// These are optional detours. Neither visitor owns the other villager's route.
import {Vector3} from 'three'
import {R} from '../world.js'
import {SLOTS,spot,crossesMarketFence} from '../world/square.js'
import {pt} from './layout.js'
import {legBlocked} from '../world/blockers.js'

const store=SLOTS.store
const right=new Vector3().crossVectors(store.n,store.fwd).normalize()
export const counterX=-.117
const delivery=store.n.clone().addScaledVector(store.fwd,.427/R).addScaledVector(right,counterX/R).normalize()
const clearing=spot(1.28,1.54)
export const entrance=pt(4.53,-4.98)
export const visits=[
  {id:'delivery',n:delivery,face:store.fwd.clone().negate(),duration:5.6},
  {id:'outing',n:clearing,face:spot(.95,1.55).projectOnPlane(clearing).normalize(),duration:32}
]
// Zero-based save days. Momo's regular market round is on odd indices.
export function outingDay(day,kid){
  return Number.isInteger(day)&&day>=0&&day%(kid?6:3)===1
}
export function playPartner(n,people,now){
  const m=people.find(o=>o.key==='toddler')
  if(!m?.ready||!m.n||!m.st||m.w.talking||m.keeperCue||m.familyCue||m.playCue?.until>now||
    m.st.move>.1||m.st.teaGuest||m.visitHost||!['play','look'].includes(m.st.act))return null
  if(n.distanceTo(m.n)*R>.52||crossesMarketFence(n,m.n)||legBlocked(n,m.n,{who:'villager'}))return null
  return m
}
export function playSession(n){
  const child={key:'koharu',n,w:{talking:false}}
  let partner=null,cue=null
  function stop(){
    if(partner&&partner.playCue===cue)delete partner.playCue
    if(partner&&partner.st.koharuGame===cue)delete partner.st.koharuGame
    partner=cue=null
  }
  function begin(m,now){
    partner=m
    cue={start:now,until:now+4.2,child:'toddler',other:child}
    m.playCue=cue
    m.st.koharuGame=cue
  }
  function active(now){
    if(!partner||partner.playCue!==cue||!partner.ready||partner.keeperCue||partner.familyCue||partner.w.talking||!partner.n||
       partner.n.distanceTo(n)*R>.58||now>=cue.until){stop();return null}
    return partner
  }
  return {begin,active,stop}
}

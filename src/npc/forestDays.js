import { R,zv,ZONES } from '../world.js'
import { onHouse } from '../world/village.js'
import { woodland,woodAt,basin,planting,timber } from '../world/forestLayout.js'

// Shared clock windows let walkers approach independently. Gestures wait for
// both partners. Outside the windows each stop is timed from arrival.
const giant=zv(ZONES.giant)
const door=onHouse(10,.08,.78), porch=onHouse(10,-.39,.73)
const childDoor=onHouse(9,-.11,.69)
const stop=(n,at,stage,dur=18,act='look')=>({n,at,stage,dur,act})
const child=(n,at,stage,dur)=>stop(n,at,stage,dur,'play')
const herbs=woodAt(2,.32), low=woodAt(1,-2.2), slab=woodAt(-3.54,-1.74)
const listening=woodAt(-1.4,.49)
const tea=stop(door,giant,'tea',24), sort=stop(porch,onHouse(10,-.39,.37),'sort')
const pick=stop(herbs,woodAt(1.91,.17),'gather',23)
const brush=stop(low,basin.n,'brush')
const trace=stop(slab,planting.n,'trace',22)
const bow=stop(listening,giant,'listen',35)
const acorn=child(woodAt(1.58,-1.23),door,'acorn',23)
const rest=stop(woodAt(-1.08,.74),giant,'nap',31,'nap')
const log=child(woodAt(3,-1.47),timber[2].a,'balance',14)
const water=child(woodAt(.58,-2.19),basin.n,'reach',17)
const home=stop(door,onHouse(10,0,0),'inside')
const bed=stop(childDoor,onHouse(9,0,0),'inside')
export const umePlan={
  morning:[stop(door,giant,'stretch',9),pick,brush,stop(herbs,giant,'relief',13),sort,tea],
  day:[pick,brush,trace,stop(listening,giant,'rest',25),sort,tea],
  evening:[bow,stop(listening,giant,'rest',26),sort,tea], night:home
}
export const momoPlan={
  morning:[child(childDoor,door,'acorn',10),acorn,log,water],
  day:[log,water,rest,acorn],evening:[rest,acorn],night:bed
}
const lesson=child(woodAt(2.22,.06),herbs,'apprentice')
const story=child(woodAt(-2.86,-1.36),planting.n,'copy')
const gift=child(onHouse(10,.09,1.07),door,'gift')
const teach=stop(herbs,lesson.n,'teach'), tale=stop(slab,planting.n,'story')
const accept=stop(door,gift.n,'pat')
const notes={...stop(woodAt(.62,-2.11),basin.n,'fieldNotes'),study:'inscription'}
const consult=stop(low,notes.n,'compare')
const bug=child(woodAt(2.88,-1.32),timber[2].a,'bug')
export const insectStop=stop(woodAt(3.29,-1.41),bug.n,'watchInsects',35)
const rain=[sort,tea]
export const forestRounds={
  'old lady':[tea,teach,consult,tale,bow,accept,home],
  toddler:[bed,lesson,story,bug,gift,bed],
  scholar:[notes], 'cap boy':[insectStop]
}
export function installForestDays(walkers){
  if(!woodland)return
  for(const w of walkers){
    if(w.key==='old lady')Object.assign(w,{mode:'anchor',plan:umePlan,resident:true})
    if(w.key==='toddler')Object.assign(w,{plan:momoPlan,resident:true})
    if(w.follow==='toddler')Object.assign(w,{n:onHouse(9,.21,.68),range:0})
    if(forestRounds[w.key])w.forestRound=forestRounds[w.key]
  }
}
// A four-day insect visit and a six-day field visit. Day two avoids the
// scholar's every-third-day tea visit. The siblings keep market and lake days.
export function forestSlot(key,day,per,angle,wet){
  if(!forestRounds[key])return null
  const a=((angle%(2*Math.PI))+2*Math.PI)%(2*Math.PI)
  const elder=key==='old lady', kid=key==='toddler'
  if(per==='night')return elder && !wet && day%5===3 && a<2.13 ? bow : null
  if(wet)return elder ? rain : kid ? acorn : null
  if(per==='morning' && a>5.05 && a<5.36)return elder?teach:kid?lesson:null
  if(per==='evening' && a>1.67)return elder?accept:kid?gift:null
  if(per!=='day')return null
  if(day%6===2 && a>.46 && a<.75)return elder?consult:key==='scholar'?notes:null
  if(day%2===0 && day%6!==4 && a<.37)return elder?tale:kid?story:null
  if(day%4===0 && day%6!==4 && a>.85 && a<1.21)return kid?bug:key==='cap boy'?insectStop:null
  return null
}
export function forestAction(npc,actors,stage){
  const partner={pat:'toddler',teach:'toddler',story:'toddler',gift:'old lady',copy:'old lady',apprentice:'old lady',compare:'scholar'}[stage]
  if(!partner)return stage
  const other=actors.find(o=>o.key===partner)
  return other?.ready && !other.w.talking && other.st.move<.15 && other.n && npc.n &&
    other.n.distanceToSquared(npc.n)<((stage==='story'||stage==='copy'?.96:.58)/R)**2 ? stage : null
}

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
const door9=(x,z)=>onHouse(9,x,z)
const yard=(x,z)=>onHouse(10,x,z)
const waterBed=stop(yard(.56,.84),yard(.4,.71),'water',20)
const mix=stop(porch,yard(-.39,.37),'mix',20)
const teaGuest=child(yard(-.08,1.1),door,'snack',24)
const serve=stop(door,teaGuest.n,'serve')
const collect=stop(yard(.09,1.07),door,'remedy')
const dispense=stop(door,collect.n,'dispense')
const shelter=child(door9(-.1,.64),door9(.12,.63),'shelter',25)
const flowers=stop(door9(.18,.65),door9(.17,.37),'flowers')
const carving=stop(woodAt(-3.64,-1.16),planting.n,'carving')
const family=stop(yard(.29,1.04),door,'family')
const coveredPorch=stop(door9(.21,.68),shelter.n,'shelter')
export const sisterRounds=[flowers,carving,family,coveredPorch]
export const umePlan={
  morning:[stop(door,giant,'stretch',9),waterBed,pick,brush,stop(herbs,giant,'relief',13),sort,tea],
  day:[pick,brush,trace,stop(listening,giant,'rest',25),sort,mix,tea],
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
const rain=[sort,mix,tea]
const admire=stop(yard(.56,.84),yard(.556,.57),'admire')
const inspect=stop(woodAt(2.88,-1.32),woodAt(2.83,-1.68),'lens')
const dry=stop(porch,yard(-.39,.37),'dry')
const dust=stop(woodAt(3.06,-1.13),bug.n,'dust')
const still=stop(listening,giant,'contemplate',32,'sit')
const sketch={...stop(slab,planting.n,'fieldNotes'),study:'carving'}
const guide=stop(woodAt(-3.64,-1.16),sketch.n,'compare')
sisterRounds.push(dust)
umePlan.morning.splice(-1,0,dry)
umePlan.day.splice(1,0,inspect)

export const forestRounds={
  'old lady':[tea,teach,consult,guide,tale,bow,accept,serve,dispense,home],
  toddler:[bed,lesson,story,bug,gift,teaGuest,shelter,bed],
  grandpa:[still], 'basket girl':[admire], scholar:[notes,collect,sketch], 'cap boy':[insectStop]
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
export function forestSlot(key,day,per,angle,wet,delivery=false){
  const sister=key==='big sister'
  if(!sister && !forestRounds[key])return null
  const a=((angle%(2*Math.PI))+2*Math.PI)%(2*Math.PI)
  const elder=key==='old lady', kid=key==='toddler'
  if(per==='night')return elder && !wet && day%5===3 && a<2.13 ? bow : null
  // Honour scheduled guests before starting a workbench delivery.
  if(wet)return elder ? (delivery?mix:rain) : kid ? shelter : sister ? coveredPorch : null
  if(sister && per==='morning' && a<5.05)return flowers
  if(per==='morning' && a>5.05 && a<5.36)return elder?teach:kid?lesson:null
  if(per==='evening' && key==='grandpa' && day%5===2)return still
  if(per==='evening' && day%3===1 && a<=1.67)
    return elder?serve:kid?teaGuest:sister?family:null
  if(per==='evening' && a>1.67)return elder?accept:kid?gift:null
  if(per!=='day')return elder && delivery?mix:null
  if(key==='basket girl' && day%4===1 && a>.12 && a<.87)return admire
  if((elder||key==='scholar') && day%6===2 && a>.75 && a<1.22)return elder?guide:sketch
  if(day%6===5 && a>.38 && a<1.03)return elder?dispense:key==='scholar'?collect:null
  if(day%6===2 && a>.46 && a<.75)return elder?consult:key==='scholar'?notes:null
  if(day%2===0 && day%6!==4 && a<.37)return elder?tale:kid?story:sister?carving:null
  // Ume and Momo share a viewing spot by the log. Keep her at the
  // workshop during his visit, including the approach along the trail.
  if(day%4===0 && day%6!==4 && a>.85 && a<1.21)
    return elder?mix:kid?bug:key==='cap boy'?insectStop:sister?dust:null
  return elder && delivery?mix:null
}
export function forestAction(npc,actors,stage){
  const partner={showInsect:'toddler',dust:'toddler',family:'old lady',dispense:'scholar',remedy:'old lady',serve:'toddler',snack:'old lady',pat:'toddler',teach:'toddler',story:'toddler',gift:'old lady',copy:'old lady',apprentice:'old lady',compare:'scholar'}[stage]
  if(!partner)return stage
  const other=actors.find(o=>o.key===partner)
  return other?.ready && !other.w.talking && other.st.move<.15 && other.n && npc.n &&
    other.n.distanceToSquared(npc.n)<((stage==='story'||stage==='copy'?.96:.58)/R)**2 ? stage : null
}

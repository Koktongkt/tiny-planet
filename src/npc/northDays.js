import {forestRounds} from './forestDays.js'
import {due} from './trips.js'
import {entranceRoad,inSquare,SLOTS,spot} from '../world/square.js'
import {R,pathDir} from '../world.js'
import {northWalks,northWood,northTimber,SHRINE_CLEARING,at} from '../world/northWood.js'
import {auditSpots,legBlocked} from '../world/blockers.js'

// Keep these visits separate from the planting inputs. Reusing forestRounds
// here would move seeded trees whenever a villager changes her itinerary.
const trail=new Map()
function stop(lane,u,focus,stage,act='look'){
  if(!northWood)return null
  const curve=northWalks[lane],n=curve.getPointAt(u).normalize()
  const steps=Math.ceil(curve.getLength()*R*(lane?1-u:u)/.85)
  const start=lane?1:0
  trail.set(n,Array.from({length:steps},(_,i)=>curve.getPointAt(start+(u-start)*i/steps).normalize()))
  return {n,at:focus,stage,act,dur:31}
}
const west=stop(1,.62,at(-7.4,5),'gather')
const moss=stop(1,.37,at(-5.6,7.6),'lens')
const acorn=stop(2,.73,at(5.7,4.7),'acorn','play')
const sister=stop(2,.77,acorn?.n,'flowers')
const log=stop(2,.43,northTimber[1]?.a,'bug','play')
const watch=stop(2,.47,log?.n,'carving')
const insects=stop(2,.62,at(5.5,6),'watchInsects')
const flowers=stop(1,.81,at(-7,2.8),'admire')
const notes=stop(0,.67,SHRINE_CLEARING,'fieldNotes')
if(notes)notes.study='carving'
const quiet=stop(0,.86,SHRINE_CLEARING,'contemplate','sit')
auditSpots('villager','Northern paths',[...new Set([...trail.keys(),...[...trail.values()].flat()])])

// A long straight chord can cut through the market fence or across water.
// Join the same audited road as the regular walkers, in either direction.
// Step away from the well and the other elder before heading for the gate.
const wellExit=spot(.97,2.02),gateTurn=spot(1.28,1.26)
let road
const through=new WeakSet()
// Keep the last destination precise. Intermediate road samples are not
// stops. A passerby can occupy one while the way ahead is still clear.
export function passedRoadSample(from,path){
  return path.length>1&&through.has(path[0])&&
    from.distanceToSquared(path[0])<(.29/R)**2&&
    !legBlocked(from,path[1],{who:'villager',grow:.03})
}
export function commute(from,to,route){
  road??=Array.from({length:240},(_,j)=>pathDir(j*Math.PI/120).normalize())
  function nearest(point){
    let k=0
    for(let j=1;j<road.length;j++)if(point.distanceToSquared(road[j])<point.distanceToSquared(road[k]))k=j
    return k
  }
  const leaving=inSquare(from,.25),arriving=inSquare(to,.25)
  const a=nearest(leaving?entranceRoad:from),b=nearest(arriving?entranceRoad:to)
  const dir=(b-a+road.length)%road.length>road.length/2?-1:1
  const out=[]
  if(leaving){
    if(from.distanceToSquared(SLOTS.well.n)<(.78/R)**2)
      out.push(...route(from,wellExit),...route(wellExit,gateTurn))
    out.push(...route(out.at(-1)||from,SLOTS.gate.n),entranceRoad)
  }
  out.push(...route(out.at(-1)||from,road[a]))
  for(let j=a;j!==b;){
    j=(j+dir+road.length)%road.length
    through.add(road[j]);out.push(road[j])
  }
  if(arriving)out.push(entranceRoad,SLOTS.gate.n)
  return out.concat(route(out.at(-1),to))
}
const remote=[flowers,quiet,insects].filter(Boolean)
const garden=forestRounds['basket girl'][0].n
// A market stop can change before the long walk home is over. Keep the
// remaining journey on the road even if the itinerary chooses another stall.
export function marketReturn(from,to,route){
  if(!northWood||from.angleTo(to)*R<6)return null
  return commute(from,to,route)
}
// Enter along the painted path. For a second stop on the same loop start
// at the nearest sample, without doubling back to the road.
export function northernRoute(from,to,route){
  const path=trail.get(to)
  if(!path){
    if(to===garden||from.distanceToSquared(garden)<(.06/R)**2)
      return marketReturn(from,to,route)
    for(const stop of remote){
      if(from.distanceToSquared(stop.n)>(.06/R)**2)continue
      const back=trail.get(stop.n).slice().reverse()
      return back.concat(commute(back.at(-1),to,route))
    }
    return null
  }
  let best=from.distanceToSquared(to),start=path.length
  for(let i=0;i<path.length;i++){
    const d=from.distanceToSquared(path[i])
    if(d<best){best=d;start=i}
  }
  if(best>(1.4/R)**2)start=0
  const result=[]
  let last=from
  for(let i=start;i<path.length;i++){
    if(i===0&&remote.some(s=>s.n===to)&&last.angleTo(path[i])*R>6)
      result.push(...commute(last,path[i],route))
    else if(last.distanceToSquared(path[i])>(.04/R)**2)result.push(...route(last,path[i]))
    last=path[i]
  }
  return result.concat(route(last,to))
}

// Only fill unclaimed time. The lake, market, remedies and lessons take
// priority. The two children stop separately, within sight of one another.
// Ishi leaves early, for his shorter stride on the long road from the square.
const ume='old lady',momo='toddler',natsu='big sister'
export const northTrips=[
  ['shrine','day',d=>d%6===5,.05,1.17,{grandpa:quiet}],
  ['west path','day',d=>d%6===3,.4,.68,{[ume]:west}],
  ['moss','day',d=>d%6===3,.68,.94,{[ume]:moss}],
  ['acorns','day',d=>d%6===0,.4,.61,{[momo]:acorn,[natsu]:sister}],
  ['log','day',d=>d%6===0,.61,.82,{[momo]:log,[natsu]:watch}],
  ['northern insects','day',d=>d%6===1,.4,1.17,{'cap boy':insects}],
  ['northern flowers','day',d=>d%6===4,.4,.82,{'basket girl':flowers}],
  ['shrine notes','day',d=>d%6===1,.68,1.17,{scholar:notes}],
]
export function northSlot(key,day,period,angle,wet){
  if(!northWood||wet||period!=='day')return null
  return due(northTrips,key,day,period,((angle%(2*Math.PI))+2*Math.PI)%(2*Math.PI))
}

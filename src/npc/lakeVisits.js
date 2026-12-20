import {R,around,zv,ZONES} from '../world.js'
import {fossilBed,museumPoint} from '../world/museumSite.js'
import {shoreFragments} from '../world/lakeField.js'
import {teaVisitDays} from './teaHost.js'

const lake=zv(ZONES.lake)
const stop=(n,at,stage,dur,act='look')=>({n,at,stage,dur,act})
export const stops={
  'tall teen':stop(around(lake,ZONES.lake.r+.042,4.88),zv(ZONES.ruins),'sketch',39),
  'cap boy':stop(around(lake,ZONES.lake.r+.035,5.23),around(lake,.23,5.18),'watchInsects',22),
  grandpa:stop(around(lake,ZONES.lake.r+.075,3.42),shoreFragments[1].n,'compareCarving',35),
  toddler:stop(museumPoint(2.52,-.138),fossilBed,'fossilVisit',30,'play'),
}
// Ren's west-bank viewpoint is 4.59 units from the closest part of the main loop.
export const approachRange={'tall teen':4.95,'cap boy':2.85}
export const sisterSpot=museumPoint(2.86,-.37)
const onTrip=(key,d)=>d%teaVisitDays[key].visitEvery===teaVisitDays[key].visitOn
// One slot per eligible day. The clock uses the same day / period as the main walker.
export function lakeGuest(day,period,wet){
  if(wet)return null
  if(period==='day'){
    if(day%6===1 && !onTrip('grandpa',day) && !onTrip('scholar',day))return 'grandpa'
    if(day%6===4 && day%2===0)return 'toddler'
  }
  if(period==='evening' && day%4===0 && day%6!==4)return 'tall teen'
  if(period==='morning' && day%6===5)return 'cap boy'
  return null
}

// A stop is timed from arrival, with a safety timeout for interrupted approaches.
// Leave the underlying plan and its timers intact. Never replace an existing override.
export function fieldTrip(mem,key,day,eligible,held,dt){
  if(!eligible || !mem.cur){mem.lakeStop=null;return null}
  if(!mem.lakeStop && mem.lakeDay!==day && !held){
    mem.lakeDay=day
    mem.lakeStop=stops[key]
    mem.lakeStay=0
    mem.lakeTravel=0
  }
  const spot=mem.lakeStop
  if(!spot || held)return spot ?? null
  if(mem.cur.angleTo(spot.n)*R<.025)mem.lakeStay+=dt
  else mem.lakeTravel+=dt
  if(mem.lakeStay>=spot.dur || mem.lakeTravel>160)mem.lakeStop=null
  return mem.lakeStop
}

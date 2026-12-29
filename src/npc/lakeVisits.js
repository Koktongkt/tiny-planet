import {R,around,zv,ZONES} from '../world.js'
import {fossilBed,museumPoint} from '../world/museumSite.js'
import {shoreFragments} from '../world/lakeField.js'

const lake=zv(ZONES.lake)
const stop=(n,at,stage,dur,act='look')=>({n,at,stage,dur,act})
export const stops={
  'tall teen':stop(around(lake,ZONES.lake.r+.042,4.88),zv(ZONES.ruins),'sketch',84),
  'cap boy':stop(around(lake,ZONES.lake.r+.035,5.23),around(lake,.23,5.18),'watchInsects',44),
  grandpa:stop(around(lake,ZONES.lake.r+.075,3.42),shoreFragments[1].n,'compareCarving',35),
  toddler:stop(museumPoint(2.52,-.138),fossilBed,'fossilVisit',30,'play'),
}
export const sisterSpot=museumPoint(2.86,-.37)
// One guest group a day at most, clear of Ishi's and Hoshino's market and tea days (teaHost.js).
export const lakeTrips=[
  ['old stones','day',d=>d%6===1,0,2,{grandpa:stops.grandpa}],
  ['fossils','day',d=>d%6===4,0,2,{toddler:stops.toddler}],
  ['lake sketch','evening',d=>d%4===0&&d%6!==4,0,2,{'tall teen':stops['tall teen']}],
  ['lake insects','morning',d=>d%6===5,0,2,{'cap boy':stops['cap boy']}],
]
/** whose day it is at the lake. The clock uses the same day / period as the main walker. */
export function lakeGuest(day,period,wet){
  if(!wet)for(const t of lakeTrips)if(t[1]===period&&t[2](day))return Object.keys(t[5])[0]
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

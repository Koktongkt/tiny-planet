import {R} from '../world.js'
import {stationPlatforms} from '../world/stationFloor.js'
import {halts} from '../world/railReview.js'
import {due} from './trips.js'
import {railBehind,railPoint} from '../world/railway.js'

// Replace only a solo activity. The caller has already resolved deliveries,
// paired work, social plans and weather. Return control to the normal market commute at .54.
// Here `from` and `until` count through that part of the day (harbourLife's fraction), and a stop is a station.
export const railTrips=[
  ['morning train','morning',d=>d%3===0,.48,.54,{fishwife:2}],
  ['night train','night',d=>d%2===1,.31,.59,{scholar:1}],
]
const alone={fishwife:'mendNet',scholar:'ammonite'}
export function visitIndex(key,stage,period,day,f,wet){
  return !wet && alone[key] && stage===alone[key] ? due(railTrips,key,day,period,f) ?? -1 : -1
}
const visits=[]
export function railVisit(index){
  if(visits[index])return visits[index]
  const sign=index===2?1:-1,lon=halts[index].lon
  const stairs=stationPlatforms()[index].boards.filter(b=>b.run===sign).map(b=>b.n)
  return visits[index]={index,stairs,n:railPoint(railBehind(lon,-sign*.51),.322),
    at:railPoint(lon,0),stage:'railVisit',act:'look'}
}

export function visitRoute(from,to,previous,route){
  if(to.stairs){
    const path=to.stairs.slice().reverse()
    return [...route(from,path[0]),...path.slice(1),to.n]
  }
  // A change of weather may interrupt the approach on any tread.
  if(previous?.stairs){
    const path=[previous.n,...previous.stairs]
    let nearest=0
    for(let i=1;i<path.length;i++)if(from.distanceToSquared(path[i])<from.distanceToSquared(path[nearest]))nearest=i
    if(from.distanceToSquared(path[nearest])<(.15/R)**2)
      return [...path.slice(nearest+1),...route(path.at(-1),to.n)]
  }
  return route(from,to.n)
}

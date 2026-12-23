import {R} from '../world.js'
import {stationPlatforms} from '../world/stationFloor.js'
import {halts} from '../world/railReview.js'
import {railBehind,railPoint} from '../world/railway.js'

// Replace only a solo activity. The caller has already resolved deliveries,
// paired work, social plans and weather. Return control to the normal market commute at .54.
export function visitIndex(key,stage,period,day,f,wet){
  if(wet)return -1
  if(key==='fishwife' && stage==='mendNet' && period==='morning' && day%3===0 && f>=.48 && f<.54)return 2
  if(key==='scholar' && stage==='ammonite' && period==='night' && day%2===1 && f>=.31 && f<.59)return 1
  return -1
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

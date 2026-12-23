import {count,emit,G,toast} from '../game/store.js'
import {HOME} from '../home/state.js'
import {wind} from '../world.js'
import {halts} from '../world/railReview.js'
import {railTour,passenger,lonAtArc} from '../world/railway.js'
import {atPlatform,createPreview,stopIds} from '../world/ridePreview.js'

export const stations=halts.map((h,i)=>({...h,id:stopIds[i]}))

// One service owns the clock, fare, destination, arrival and UI lock.
// A platform prompt may open the timetable before the train arrives.
export function startService(ride,ts){
  const j=createPreview(0)
  passenger.current=j
  j.live=true
  j.initialised=true
  j.time=wind.time.value
  j.at=id=>{
    const p=window.__player
    return !HOME.inside&&!HOME.alt&&p&&!p.sailing&&!p.rowing&&!p.marketSeat&&!p.moveTrolley&&
      !window.__bike?.RIDE?.mounted&&!p.vy&&atPlatform(p.n,stopIds.indexOf(id))
  }
  const tick=j.advance,board=j.board
  j.close=()=>{
    j.menu=false
    if(G.ui.lock==='timetable')G.ui.lock=null
    j.refresh?.()
    emit()
  }
  j.open=id=>{
    if(!j.at(id)||j.mode!=='platform'||G.ui.panel||G.ui.lock||G.ui.fish||G.ui.cook||j.arrived)return false
    j.station=stopIds.indexOf(id)
    j.destination=(j.station+1)%stations.length
    j.near=true
    j.menu=true
    G.ui.lock='timetable'
    window.__player.target=null
    tick(0)
    emit()
    return true
  }
  j.board=()=>{
    const id=stopIds[j.station],cost=j.cost
    if(!j.menu || G.ui.lock!=='timetable'||!j.at(id)||!board())return false
    Object.assign(ride,{riding:true,from:id,to:stopIds[j.destination],cost,car:2,progress:0})
    j.menu=false
    G.ui.lock='ride'
    emit()
    return true
  }
  j.advance=dt=>{
    tick(dt)
    ts.lon=lonAtArc(railTour.position(j.time))
    ts.stop=stopIds[j.stop]??null
    ts.dwellLeft=j.remaining
    ts.progress=j.progress
    if(j.menu && (!j.near || G.ui.lock!=='timetable'))j.close()
    if(!ride.riding)return
    ride.progress=j.progress
    if(j.mode!=='platform')return
    Object.assign(ride,{riding:false,from:null,to:null,progress:0,cost:0})
    if(G.ui.lock==='ride')G.ui.lock=null
    window.__snap=1
    toast(stations[j.station].name+' · Arrived','leaf',2200)
  }
  j.prompt=id=>{
    const i=stopIds.indexOf(id)
    if(i<0)return null
    const eta=Math.ceil(((railTour.legs[i].start-j.time)%railTour.period+railTour.period)%railTour.period)
    const ready=j.stop===i && j.door===1 && j.remaining>.74 && !j.arrived
    const fare=G.s.train.rides?(count('coin')?'1 coin':'Need 1 coin'):'first ride free'
    const detail=ready?fare:j.stop===i?'Stand clear':'Next train in '+eta+'s'
    return {icon:'coin',verb:'Train',name:stations[i].name+' · '+detail,ready,act:()=>j.open(id)}
  }
  j.advance(0)
  return j
}

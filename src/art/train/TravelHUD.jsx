import {armAudio} from '../../audio/arm.js'
import React,{useEffect,useState} from 'react'
import {createPreview} from '../../world/ridePreview.js'
import {halts} from '../../world/railReview.js'
import {passenger,railTour,travelActive} from '../../world/railway.js'
import {count} from '../../game/store.js'
import {Card} from '../../ui/pocket/Card.jsx'
import './travel.css'

// Zone reviews do not mount GameUI, which normally arms the shared audio engine.
if(travelActive)armAudio({chip:false})

const names=halts.map(h=>h.name)
export default function TravelHUD({service}){
  const [j]=useState(()=>{
    if(service)return service
    const i=Number(new URLSearchParams(location.search).get('station')??1)
    return createPreview(Number.isInteger(i)&&halts[i]?i:1)
  })
  const [,render]=useState(0)
  useEffect(()=>{
    passenger.current=j
    let key=''
    j.refresh=()=>{
      if(j.live && !j.menu && j.mode==='platform' && key==='hidden')return
      const value=j.live && !j.menu && j.mode==='platform'?'hidden':[j.mode,j.menu,j.station,j.destination,j.near,j.stop,j.leg,j.arrived,j.canBoard,j.canExit,Math.floor(j.progress*100),Math.ceil(j.remaining)].join('/')
      if(key!==value){key=value;render(x=>x+1)}
    }
    j.refresh()
    return ()=>{j.refresh=null;if(!j.live){passenger.current=null;j.dispose()}}
  },[j])
  if(j.live && j.mode==='platform' && !j.menu)return null
  const next=(j.leg+1)%names.length
  const station=names[j.station]
  const onBoard=j.mode==='riding'
  const canPay=count('coin')>=j.cost
  const dock=j.stop===j.station
  const title=onBoard?(j.stop>=0?names[j.stop]:'Next · '+names[next]):station
  const status=j.mode==='boarding'?'Boarding coach 2':j.mode==='alighting'?'Alighting':onBoard?
    (j.stop>=0?(j.canExit?'At the platform':'On board'):'Travelling')+' · '+names[j.destination]:
    j.arrived?'Arrived · Platform':!j.near?'Walk to coach 2':!dock?'Waiting for the train':j.canBoard?(j.cost?'1 coin':'First ride free'):'Stand clear'
  const pick=k=>{j.select(k);j.refresh()}
  if(j.mode==='platform'&&!j.arrived&&j.near)return <Card id="rail-travel" className="rail-menu" side label={station+' timetable'} title={title} note={status} close={j.live?j.close:undefined}
    foot={<button className="pk-pill" disabled={!j.canBoard||!canPay} onClick={()=>{j.board();j.refresh()}}>{canPay?'Board train':'Need 1 coin'}</button>}>
    <div role="group" aria-label="Destination">{railTour.legs.slice(1).map((_,i)=>{const k=(j.station+i+1)%names.length
      return <button key={k} className="pc-row" aria-pressed={k===j.destination} onClick={()=>pick(k)}><span>{names[k]}</span></button>})}</div>
  </Card>
  return <div id="rail-travel" className="rail-strip">
    <div><b>{title}</b><small>{status}</small>
      {onBoard && j.stop<0 && <div className="rail-way"><i style={{width:Math.round(100*j.progress)+'%'}}/></div>}
    </div>
    {j.canExit&&<button onClick={()=>{j.exit();j.refresh()}}>Alight here</button>}
  </div>
}

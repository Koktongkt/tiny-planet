import {armAudio} from '../../audio/arm.js'
import React,{useEffect,useState} from 'react'
import {createPreview} from '../../world/ridePreview.js'
import {halts} from '../../world/railReview.js'
import {passenger,railTour,travelActive} from '../../world/railway.js'
import {count} from '../../game/store.js'

// Zone reviews do not mount GameUI, which normally arms the shared audio engine.
if(travelActive)armAudio({chip:false})

const button={border:'1px solid #c49154',font:'bold 15px system-ui',borderRadius:24,padding:'11px 17px',background:'#ffdf94',color:'#382819',cursor:'pointer',minHeight:44}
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
  const title=onBoard?(j.stop>=0?names[j.stop]:'Next   ·   '+names[next]):station
  const status=j.mode==='boarding'?'Boarding coach 2':j.mode==='alighting'?'Alighting':onBoard?
    (j.stop>=0?(j.canExit?'At the platform':'On board'):'Travelling')+'   ·   '+names[j.destination]:
    j.arrived?'Arrived   ·   Platform':!j.near?'Walk to coach 2':!dock?'Waiting for the train':j.canBoard?(j.cost?'1 coin':'First ride free'):'Stand clear'
  return <div id="rail-travel" style={{position:'fixed',inset:0,zIndex:9999,pointerEvents:'none',fontFamily:'system-ui'}}>
    <div style={{position:'absolute',bottom:'max(16px,env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',color:'#fff4d6',background:'#183f37f5',border:'2px solid #c79f66',borderRadius:23,padding:'10px 14px',display:'flex',flexWrap:'wrap',gap:'8px 16px',alignItems:'center',justifyContent:'center',width:'max-content',maxWidth:'90vw',boxShadow:'0 4px 12px #27190340',pointerEvents:'auto'}}>
      <div style={{minWidth:158}}><strong style={{font:'bold 18px Georgia,serif'}}>{title}</strong>
        <div style={{fontSize:13,color:'#ffe2a6',marginTop:3}}>{status}</div>
        {onBoard && j.stop<0 && <div style={{background:'#ffffff38',height:3,marginTop:6}}><div style={{background:'#efbd6c',width:Math.round(100*j.progress)+'%',height:3}}/></div>}
      </div>
      {j.mode==='platform'&&!j.arrived&&j.near&&<>
        {j.live && <button aria-label="Close timetable" style={{...button,padding:'6px 12px'}} onClick={j.close}>×</button>}
        <select aria-label="Destination" style={{...button,background:'#fff2d0',fontSize:14,padding:'8px 10px'}} value={j.destination} onChange={e=>{j.select(Number(e.target.value));j.refresh()}}>
          {railTour.legs.slice(1).map((_,i)=>{const k=(j.station+i+1)%names.length;return <option key={k} value={k}>{names[k]}</option>})}
        </select>
        <button style={{...button,opacity:j.canBoard&&canPay?1:.68}} disabled={!j.canBoard||!canPay} onClick={()=>{j.board();j.refresh()}}>{canPay?'Board train':'Need 1 coin'}</button>
      </>}
      {j.canExit&&<button style={button} onClick={()=>{j.exit();j.refresh()}}>Alight here</button>}
    </div>
  </div>
}

import React,{useLayoutEffect,useState} from 'react'
import {G,emit} from '../../game/store.js'
import {newReel,REEL} from '../../systems/fish.js'
import Angling from './Angling.jsx'
import {makeWaterView} from '../../art/fish/waterView.js'

export default function FishingSession({cast,live,finish,cancel,freeze}){
  const [{roll,session}]=useState(()=>{
    const roll=live.rollFor(cast.spot)
    const session=newReel(roll.fishId,Math.floor(Math.random()*1e6),roll.size)
    session.quiet=!!G.s.settings.quietFishing
    session.toggle=!!G.s.settings.toggleReel
    session.gentle=!!G.s.settings.gentleTiming
    session.activityAudio=true
    session.t=Math.min(REEL.castS,(performance.now()-(cast.castStart??performance.now()))/1000)
    if(freeze!=null){session.state='reel';session.prog=Number(freeze)||.6;session.t=0}
    return {roll,session}
  })
  useLayoutEffect(()=>{
    const view=makeWaterView(roll.fishId,roll.size)
    cast.companion?.join()
    cast.waterView=view
    cast.reel=session
    window.__fishSt=session
    return ()=>{
      view.dispose()
      cast.companion?.leave()
      delete cast.waterView
      delete cast.reel
      if(window.__fishSt===session)delete window.__fishSt
    }
  },[cast,session,roll])
  return <Angling session={session} saveQuiet={on=>{G.s.settings.quietFishing=on;emit()}} freeze={freeze!=null} cancel={cancel} finish={ok=>finish(ok,roll)}/>
}

import React,{useLayoutEffect,useState} from 'react'
import {G} from '../../game/store.js'
import {OCC,planetRef} from '../../common.jsx'
import Handline from './Handline.jsx'
import {handSession} from '../../systems/handline.js'
import {makeWaterView} from '../../art/fish/waterView.js'
import {makeFishingCamera} from '../../world/fishingCamera.js'

export default function FishingSession({cast,live,finish,cancel}){
  const [{roll,session}]=useState(()=>{
    const roll=live.rollFor(cast.spot),session=handSession(roll.fishId,Math.floor(Math.random()*1e6),roll.size)
    session.quiet=!!G.s.settings.quietFishing
    session.gentle=!!G.s.settings.gentleTiming
    session.auto=!!G.s.settings.autoFish
    session.activityAudio=true
    return {roll,session}
  })
  useLayoutEffect(()=>{
    const view=makeWaterView(roll.fishId,roll.size)
    cast.companion?.join()
    cast.waterView=view
    cast.view=makeFishingCamera({P:window.__player,world:planetRef.current,walls:OCC})
    cast.reel=session
    window.__fishSt=session
    return ()=>{
      view.dispose()
      cast.companion?.leave()
      delete cast.waterView
      delete cast.view
      delete cast.reel
      if(window.__fishSt===session)delete window.__fishSt
    }
  },[cast,session,roll])
  return <Handline cast={cast} session={session} cancel={cancel} finish={ok=>finish(ok,roll)}/>
}

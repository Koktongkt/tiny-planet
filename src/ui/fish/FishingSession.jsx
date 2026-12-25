import React,{useLayoutEffect,useState} from 'react'
import {G,emit} from '../../game/store.js'
import {q} from '../../common.jsx'
import {newReel,REEL} from '../../systems/fish.js'
import Angling from './Angling.jsx'
import Handline from './Handline.jsx'
import {handSession} from '../../systems/handline.js'
import {makeWaterView} from '../../art/fish/waterView.js'
import {makeHandWater} from '../../art/fish/handWater.js'

// Try-out only: ?fishset=minnow:7,koi:64 gives these fish in turn, to feel small and big ones without luck.
let turn=0
function trySet(roll){
  const set=q.get('fishset')?.split(',')
  if(!set)return roll
  const [fishId,size]=set[turn++%set.length].split(':')
  return {...roll,fishId,size:+size}
}
export default function FishingSession({cast,live,finish,cancel,freeze}){
  const [{roll,session}]=useState(()=>{
    const roll=cast.hands?trySet(live.rollFor(cast.spot)):live.rollFor(cast.spot)
    const session=(cast.hands?handSession:newReel)(roll.fishId,Math.floor(Math.random()*1e6),roll.size)
    session.quiet=!!G.s.settings.quietFishing
    session.toggle=!!G.s.settings.toggleReel
    session.gentle=!!G.s.settings.gentleTiming
    session.auto=cast.hands&&!!G.s.settings.autoFish
    session.activityAudio=true
    if(cast.hands)return {roll,session}
    session.t=Math.min(REEL.castS,(performance.now()-(cast.castStart??performance.now()))/1000)
    if(freeze!=null){session.state='reel';session.prog=Number(freeze)||.6;session.t=0}
    return {roll,session}
  })
  useLayoutEffect(()=>{
    const view=(cast.hands?makeHandWater:makeWaterView)(roll.fishId,roll.size)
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
  if(cast.hands)return <Handline cast={cast} session={session} cancel={cancel} finish={ok=>finish(ok,roll)}/>
  return <Angling session={session} saveQuiet={on=>{G.s.settings.quietFishing=on;emit()}} freeze={freeze!=null} cancel={cancel} finish={ok=>finish(ok,roll)}/>
}

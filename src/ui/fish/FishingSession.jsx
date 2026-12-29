import React,{useLayoutEffect,useState} from 'react'
import {G} from '../../game/store.js'
import {OCC,planetRef} from '../../common.jsx'
import Handline from './Handline.jsx'
import {handSession,hookFish} from '../../systems/handline.js'
import {makeWaterView} from '../../art/fish/waterView.js'
import {makeFishingCamera} from '../../world/fishingCamera.js'
import pictures from '../bag/catches.webp'
import {turnAside,faceBow} from '../../world/boatTurn.js'
import {forgetScenery} from '../../world/fishingScenery.js'

// The catch card's pictures, fetched and decoded when a cast starts, so the card never opens on an empty space.
let ready
function warmPictures(){
  if(ready)return
  ready=new Image();ready.src=pictures
  ready.decode?.().catch(()=>{ready=null}) // offline: the next cast asks again
}

const q=new URLSearchParams(location.search) // ?chase: a bigger fish always comes, to try it
export default function FishingSession({cast,live,finish,cancel}){
  // `got` is the fish on the line. With shadows in the water (world/Shoal.jsx) that is whichever one takes the bait;
  // without them it is rolled here, before the cast.
  const [{got,session}]=useState(()=>{
    const roll=live.rollFor(cast.spot),session=handSession(roll.fishId,Math.floor(Math.random()*1e6),roll.size)
    session.quiet=!!G.s.settings.quietFishing
    session.gentle=!!G.s.settings.gentleTiming
    session.auto=!!G.s.settings.autoFish
    session.lure=G.shoal?.lure??null
    return {got:{roll},session}
  })
  useLayoutEffect(()=>{
    warmPictures()
    let view=null,shown=null,next=null
    const hear=(name,size,side)=>{try{window.__tpAudio?.fishing?.hit(name,size,session.quiet?.32:1,side)}catch{/* Optional audio. */}}
    // Built while the fish is still swimming over, so the bite itself never stalls a frame.
    cast.prepare=roll=>{if(shown===roll)return;view?.dispose();view=makeWaterView(roll.fishId,roll.size,hear);shown=roll}
    cast.hook=roll=>{cast.prepare(roll);got.roll=roll;hookFish(session,roll.fishId,roll.size);session.lurker=live.chaserFor(roll,q.has('chase'));cast.waterView=view}
    // A bigger one is drawn as it circles, and takes the line when it takes the small one.
    cast.lurk=roll=>{next??=makeWaterView(roll.fishId,roll.size,hear)}
    cast.snatch=roll=>{cast.lurk(roll);view.dispose();view=next;next=null;shown=got.roll=roll;cast.waterView=view}
    cast.companion?.join()
    if(!session.lure)cast.hook(got.roll)
    turnAside(window.__player)
    cast.view=makeFishingCamera({P:window.__player,world:planetRef.current,walls:OCC})
    cast.reel=session
    window.__fishSt=session
    return ()=>{
      view?.dispose();next?.dispose()
      forgetScenery()
      faceBow(window.__player)
      cast.companion?.leave()
      for(const key of ['waterView','view','reel','prepare','hook','lurk','snatch','facing'])delete cast[key]
      if(window.__fishSt===session)delete window.__fishSt
    }
  },[cast,session,got])
  return <Handline cast={cast} session={session} cancel={cancel} finish={ok=>finish(ok,got.roll)}/>
}

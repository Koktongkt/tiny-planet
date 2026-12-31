// The round buttons outside the talk box: things to do with whoever she is talking to. Which ones show: things() in
// systems/social.js. Loaded by Talk.jsx once a talk opens. `turn(fn)` steps aside from the talk and comes back to it
// when the card closes, `leave(fn)` ends the talk first.
import React,{useMemo} from 'react'
import {G,emit} from '../../game/store.js'
import {GAME} from '../../game/World.jsx'
import {Icon} from '../../game/icons.jsx'
import {things} from '../../systems/social.js'
import {bank,castTogether} from './place.js'

export default function Things({actor,person,turn,leave}){
  const npc=actor.key,canFish=useMemo(()=>!!bank(GAME.P,npc),[npc])
  if(!G.fieldBook)return null
  const list=things(G.s,npc,person,G.fieldBook,{canFish})
  const card=page=>turn(()=>{G.ui.visit={actor,day:G.s.day,page};G.ui.panel='together';emit()})
  const go={
    gift:()=>turn(()=>window.__sb?.openGift(npc)),
    fish:()=>leave(()=>castTogether(actor)),
    wares:()=>turn(()=>{G.ui.panel='wares';emit()}), // Masaru's shelf, and Suzu's forecast: stories/things/after.js
    gossip:()=>turn(()=>{G.ui.panel='gossip';emit()}), // Granny Ume pays in it: stories/things/after.js
    race:()=>leave(()=>window.__stories?.race()), // Kenta, to the lamp and back: stories/things/race.js
    tomorrow:()=>window.__stories?.tomorrow(npc),
    museum:()=>leave(()=>{G.ui.donate={mode:'desk'};G.ui.panel='donate';emit()}),
  }
  if(!list.length)return null
  return <div className="tk-things" role="group" aria-label={'Things to do with '+person} onPointerDown={e=>e.stopPropagation()}>
    {list.map(({id,label,art,ready})=>{
      const says=id==='gift'?'Give a gift':ready?label+', ready now':label
      return <button key={id} type="button" className="tk-thing" aria-label={says} title={id==='gift'?says+' (G)':says}
        onClick={e=>{e.stopPropagation();(go[id]||(()=>card(id)))()}}>
        <span className="tk-pic"><Icon id={art} size={40}/>{ready&&<i className="tk-ready"/>}</span><span className="tk-word">{label}</span></button>
    })}
  </div>
}

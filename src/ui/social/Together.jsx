// One card from the round buttons beside the talk box: a dish to share, a lesson, or the note they put on the board.
// G.ui.visit = {actor, day, page: 'meal' | 'learn' | 'favour'}. The talk waits behind it (src/talk/aside.js).
import React,{useEffect,useState} from 'react'
import {G,emit} from '../../game/store.js'
import {GAME} from '../../game/World.jsx'
import {PROFILES} from '../../talk/profiles.js'
import {TALK,talkActor} from '../../talk/state.js'
import {SB} from '../../systems/live.js'
import {lessonStep,nearby,options,shareMeal} from '../../systems/social.js'
import {name} from '../bag/inventory.js'
import {please} from '../gifts/thanks.js'
import {picnicAt} from './place.js'
import Visit from './Visit.jsx'

export default function Together({visit}){
  const {actor,day,page}=visit,npc=actor.key,person=PROFILES[npc].name
  const valid=()=>G.ui.visit===visit&&G.ui.panel==='together'&&G.s.day===day&&talkActor(npc)===actor&&nearby(actor,GAME.P)
  const [busy,setBusy]=useState(()=>!valid())
  function close(){
    if(G.ui.visit!==visit)return
    G.ui.visit=null
    if(G.ui.panel==='together')G.ui.panel=null
    emit()
  }
  useEffect(()=>{
    if(!valid()){setBusy(true);return}
    actor.w.talking=true
    let held=true
    function release(){
      if(held&&TALK.open!==actor&&TALK.aside?.npc!==actor)actor.w.talking=false
      held=false
    }
    const timer=setInterval(()=>{if(!valid()){release();setBusy(true);clearInterval(timer)}},500)
    return ()=>{clearInterval(timer);release()}
  },[visit])
  function act(kind,id){
    if(!valid()||busy){setBusy(true);return}
    const s=G.s,book=G.fieldBook,data=options(s,npc,person,book)
    let line
    if(kind==='give'){
      if(!data.lessons.some(r=>r.held===id&&lessonStep(s,npc,r)==='give'))return
      const r=SB.giveGift(npc,id)
      if(!r)return
      close()
      window.__sbReact?.(r.kind)
      window.__sbSay?.(npc,r)
      return
    }
    if(kind==='study'){
      const r=data.lessons.find(row=>row.id===id)
      if(!r||lessonStep(s,npc,r)!=='study')return
      book.study(r.study)
      line='Take this sketch of the '+r.name.toLowerCase()+'. You can make one of your own now.'
    }
    if(kind==='meal'&&shareMeal(s,npc,id,book)){
      const label=name(id).toLowerCase()
      line=picnicAt(GAME.P)?'There’s room for both of us on this blanket. I’ll split the '+label+'.':'Shall we split the '+label+'? I saved you the first taste.'
      please(actor)
    }
    const request=data.requests.find(e=>e.id===id)
    if(kind==='accept'&&request&&!request.accepted){SB.acceptErrand(id);return}
    if(kind==='deliver'&&request?.ready&&SB.deliverErrand(id))line='That’s everything I needed. Thank you for coming by!'
    if(line){close();window.__sbSay?.(npc,{line})}
  }
  return <Visit s={G.s} book={G.fieldBook} npc={npc} person={person} page={page} close={close} act={act}
    busy={busy} picnic={picnicAt(GAME.P)}/>
}

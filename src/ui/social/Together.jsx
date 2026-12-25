import React,{useEffect,useState} from 'react'
import {G,emit,toast} from '../../game/store.js'
import {GAME} from '../../game/World.jsx'
import {PROFILES} from '../../talk/profiles.js'
import {TALK,talkActor} from '../../talk/state.js'
import {SB} from '../../systems/live.js'
import {nearby,options,shareMeal,finishOuting} from '../../systems/social.js'
import {castSite} from '../../game/castSites.js'
import {ZONES,R} from '../../world.js'
import {planetRef} from '../../common.jsx'
import {lake} from '../../world/lakeRide.js'
import {lookoutSeatN} from '../../world/peakLayout.js'
import {name} from '../bag/inventory.js'
import Visit from './Visit.jsx'

function bank(P,npc){
  if(!P||P.rowing||P.sailing||!G.s.tools.rod||!['angler','fisherman'].includes(npc))return
  for(const i of [0,1,-1,2,-2,3,-3,4]){
    const sp=castSite({...P,fwd:P.fwd.clone().applyAxisAngle(P.n,i*Math.PI/4)},planetRef.current)
    if(sp&&sp.zone==='lake'&&npc==='angler')return sp
  }
  // The harbour uses marked pier casts rather than free casting.
  if(npc==='fisherman'){
    const sp=window.__layout?.spots.find(x=>x.water&&x.zone==='harbour'&&x.stand.angleTo(P.n)*R<.78)
    if(sp)return {...sp,id:'fish-harbour-companion',freeCast:true}
  }
}
const picnicAt=P=>!!(G.s.inv.blanket&&P&&(P.n.angleTo(lake)<ZONES.lake.r+.105||P.n.angleTo(lookoutSeatN)*R<1.25))
export default function Together({visit}){
  const {actor,day}=visit,npc=actor.key,person=PROFILES[npc].name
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
      if(held&&TALK.open!==actor&&G.ui.fish?.companion?.actor!==actor)actor.w.talking=false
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
      if(!data.lessons.some(r=>!r.known&&!r.study&&r.held===id))return
      const r=SB.giveGift(npc,id)
      if(!r)return
      close()
      window.__sbReact?.(r.kind)
      window.__sbSay?.(npc,r)
      return
    }
    if(kind==='study'){
      const r=data.lessons.find(row=>row.id===id&&!row.known&&row.study)
      if(!r||!(s.inv[r.study]>0||s.museum.donated[r.study]!=null))return
      book.study(r.study)
      line='Take this sketch of the '+r.name.toLowerCase()+'. You can make one of your own now.'
    }
    if(kind==='meal'&&shareMeal(s,npc,id,book)){
      const label=name(id).toLowerCase()
      line=picnicAt(GAME.P)?'There’s room for both of us on this blanket. I’ll split the '+label+'.':'Shall we split the '+label+'? I saved you the first taste.'
      if(actor.st)actor.st.gift=true
    }
    if(kind==='fish'&&!data.fished){
      const sp=bank(GAME.P,npc)
      if(!sp)return
      let active=true
      sp.companion={
        actor,
        join(){active=true;actor.w.talking=true},
        land(id){
          if(active&&day===G.s.day&&talkActor(npc)===actor&&nearby(actor,GAME.P)&&finishOuting(s,npc,id))
            toast(person+' · A catch together!','heart')
        },
        leave(){if(active){active=false;actor.w.talking=false}}
      }
      close()
      GAME.actions.act(sp)
      if(G.ui.fish?.companion===sp.companion)actor.w.talking=true
      return
    }
    const request=data.requests.find(e=>e.id===id)
    if(kind==='accept'&&request&&!request.accepted){SB.acceptErrand(id);return}
    if(kind==='deliver'&&request?.ready&&SB.deliverErrand(id))line='That’s everything I needed. Thank you for coming by!'
    if(line){close();window.__sbSay?.(npc,{line})}
  }
  return <Visit s={G.s} book={G.fieldBook} npc={npc} person={person} close={close} act={act}
    busy={busy} canFish={!!bank(GAME.P,npc)} picnic={picnicAt(GAME.P)}/>
}

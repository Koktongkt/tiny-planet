// What the place she stands in lets two people do together: a cast from the bank, a picnic on her blanket.
import {G,toast} from '../../game/store.js'
import {GAME} from '../../game/World.jsx'
import {PROFILES} from '../../talk/profiles.js'
import {talkActor} from '../../talk/state.js'
import {nearby,finishOuting} from '../../systems/social.js'
import {castSite} from '../../game/castSites.js'
import {ZONES,R} from '../../world.js'
import {planetRef} from '../../common.jsx'
import {lake} from '../../world/lakeRide.js'
import {lookoutSeatN} from '../../world/peakLayout.js'

/** open water Jiro or Gonta would fish with her, or undefined */
export function bank(P,npc){
  if(!P||P.rowing||P.sailing||!G.s.tools.rod||!['angler','fisherman'].includes(npc))return
  for(const i of [0,1,-1,2,-2,3,-3,4]){
    const sp=castSite({...P,fwd:P.fwd.clone().applyAxisAngle(P.n,i*Math.PI/4)},planetRef.current)
    if(sp&&(npc==='angler'?sp.zone==='lake':['harbour','coast','rocks'].includes(sp.zone)))return sp
  }
}
export const picnicAt=P=>!!(G.s.inv.blanket&&P&&(P.n.angleTo(lake)<ZONES.lake.r+.105||P.n.angleTo(lookoutSeatN)*R<1.25))
/** One cast side by side. They stay for as long as her line is out. */
export function castTogether(actor){
  const npc=actor.key,day=G.s.day,sp=bank(GAME.P,npc)
  if(!sp||talkActor(npc)!==actor||!nearby(actor,GAME.P))return
  let active=true
  sp.companion={
    actor,
    join(){active=true;actor.w.talking=true},
    land(id){
      if(active&&day===G.s.day&&talkActor(npc)===actor&&nearby(actor,GAME.P)&&finishOuting(G.s,npc,id))
        toast(PROFILES[npc].name+' · A catch together!','heart')
    },
    leave(){if(active){active=false;actor.w.talking=false}}
  }
  GAME.actions.act(sp)
  if(G.ui.fish?.companion===sp.companion)actor.w.talking=true
}

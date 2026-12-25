import React from 'react'
import { G, emit, setPanel, toast } from '../../game/store.js'
import { startPlace } from '../../game/World.jsx'
import { TALK, talkActor } from '../../talk/state.js'
import { PROFILES } from '../../talk/profiles.js'
import Pocket from '../pocket/Pocket.jsx'

/** Her satchel, field guide, recipes and journal, joined to the live game. `start` is the page it opens on. */
export default function BagSatchel({ sbm, album, start = 'satchel', onReset }) {
  const npc = TALK.near?.key
  function give(id) {
    const result = sbm.m.giveGift(npc, id)
    if (!result) return false
    setPanel(null)
    window.__sbReact?.(result.kind)
    window.__sbSay?.(npc, result)
    const actor = talkActor(npc)
    if (actor && result.kind !== 'dislike') actor.st.gift = true
    return result.kind
  }
  return <Pocket key={start} start={start} s={G.s} change={emit} close={() => setPanel(null)} reset={onReset}
    eat={id => sbm.m.eatFood(id)} buff={id => sbm.m?.buffFor(id)} place={startPlace} neighbour={sbm.m && PROFILES[npc]?.name} gift={give}
    release={G.releaseFly && (() => { if (G.releaseFly()) { setPanel(null); toast('Off it goes, blinking into the dusk.', 'firefly') } })}
    preferences={() => setPanel('settings')} making={G.making} photos={() => album?.journal('photos') || []} removePhoto={id => album?.removePhoto(id)}/>
}

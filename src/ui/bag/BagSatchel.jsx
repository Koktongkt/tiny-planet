import React, { useState } from 'react'
import { G, emit, setPanel } from '../../game/store.js'
import { startPlace } from '../../game/World.jsx'
import { TALK } from '../../talk/state.js'
import { thanks } from '../gifts/thanks.js'
import { PROFILES } from '../../talk/profiles.js'
import { useLiveGuidance } from './liveGuidance.js'
import Pocket from '../pocket/Pocket.jsx'

/** Her satchel, field guide, recipes and journal, joined to the live game. `start` is the page it opens on. */
export default function BagSatchel({ sbm, album, start = 'satchel', onReset }) {
  const guidanceEnv = useLiveGuidance()
  const [npc] = useState(() => TALK.beside?.key) // whoever she stood beside when she opened it
  function give(id) {
    const result = sbm.m.giveGift(npc, id)
    if (!result) return false
    return thanks(npc, result)
  }
  return <Pocket key={start} start={start} s={G.s} guidanceEnv={guidanceEnv} change={emit} close={() => setPanel(null)} reset={onReset}
    eat={id => sbm.m.eatFood(id)} buff={id => sbm.m?.buffFor(id)} place={startPlace} neighbour={sbm.m && PROFILES[npc]?.name} gift={give}
    release={G.releaseFly && (() => { if (G.releaseFly()) setPanel(null) })}
    preferences={() => setPanel('settings')} making={G.making} photos={() => album?.journal('photos') || []} removePhoto={id => album?.removePhoto(id)}/>
}

import React from 'react'
import { G, emit, setPanel, openJournal, toast } from '../../game/store.js'
import { startPlace } from '../../game/World.jsx'
import { TALK, talkActor } from '../../talk/state.js'
import { PROFILES } from '../../talk/profiles.js'
import { openRecipes } from '../journal/book/openRecipes.js'
import { usePocket } from '../pocket/fits.js'
import Satchel from './Satchel.jsx'
import Pocket from '../pocket/Pocket.jsx'

/** The desktop satchel, or the phone's Cloud pocket pages. `start` opens the phone's journal instead. */
export default function BagSatchel({ sbm, album, start, onReset }) {
  const pocket = usePocket()
  const npc = TALK.near?.key
  function give(id) {
    const result = sbm.m.giveGift(npc, id)
    if (!result) return false
    setPanel(null)
    window.__sbReact?.(result.kind)
    window.__sbSay?.(npc, result)
    const actor = talkActor(npc)
    if (actor && result.kind !== 'dislike') actor.st.gift = true
    return true
  }
  const shared = { s: G.s, change: emit, close: () => setPanel(null), reset: onReset, eat: id => sbm.m.eatFood(id), buff: id => sbm.m?.buffFor(id),
    place: startPlace, neighbour: sbm.m && PROFILES[npc]?.name, gift: give,
    release: G.releaseFly && (() => { if (G.releaseFly()) { setPanel(null); toast('Off it goes, blinking into the dusk.', 'firefly') } }),
    preferences: () => setPanel('settings') }
  if (pocket || start) return <Pocket key={start} start={start} {...shared} making={G.making} photos={() => album?.journal('photos') || []} removePhoto={id => album?.removePhoto(id)}/>
  return <Satchel {...shared} kitchen={G.making?.cookbook} workshop={G.making?.browse} recipes={() => openRecipes()}
    journal={(tab, pick) => { if (!tab || !openJournal('discoveries', { sub: tab, pick })) setPanel('journal') }}/>
}

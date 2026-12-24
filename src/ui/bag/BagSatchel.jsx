import React from 'react'
import { G, emit, setPanel, openJournal } from '../../game/store.js'
import { startPlace } from '../../game/World.jsx'
import { TALK, talkActor } from '../../talk/state.js'
import { PROFILES } from '../../talk/profiles.js'
import { openRecipes } from '../journal/book/openRecipes.js'
import { RECIPE_TABS } from '../../systems/journalPages.js'
import Satchel from './Satchel.jsx'

export default function BagSatchel({ sbm, onReset }) {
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
  return <Satchel s={G.s} change={emit} close={() => setPanel(null)}
    reset={onReset} eat={id => sbm.m.eatFood(id)} buff={id => sbm.m?.buffFor(id)}
    place={startPlace} kitchen={G.making?.cookbook} workshop={G.making?.browse} neighbour={sbm.m && PROFILES[npc]?.name}
    gift={give} recipes={recipe => openRecipes(recipe?.live ? {
      sub: Object.keys(RECIPE_TABS).find(key => RECIPE_TABS[key].includes(recipe.shelf)),
      pick: recipe.id.slice(5)
    } : {})}
    journal={(tab, pick) => { if (!tab || !openJournal('discoveries', { sub: tab, pick })) setPanel('journal') }} />
}

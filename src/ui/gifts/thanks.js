// After a gift, from the satchel or the gift picker: the neighbour waits while the little face shows (play.js handOver),
// then the menu closes and they answer in the talk box.
import { G, setPanel } from '../../game/store.js'
import { talkActor } from '../../talk/state.js'

export function thanks(npc, result) {
  const actor = talkActor(npc), panel = G.ui.panel, pleased = result.kind !== 'dislike'
  if (actor) actor.w.talking = true
  return { who: npc, pleased, after() {
    if (G.ui.panel === panel) { G.ui.gift = null; setPanel(null) }
    window.__sbSay?.(npc, result)
    if (actor && pleased) actor.st.gift = true
  } }
}

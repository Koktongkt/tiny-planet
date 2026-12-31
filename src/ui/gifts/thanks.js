// After a gift, from the satchel or the gift picker: the neighbour waits while the little face shows (play.js handOver),
// then the menu closes and they answer in the talk box.
import { G, setPanel } from '../../game/store.js'
import { talkActor } from '../../talk/state.js'

// `st.gift` is their pleased pose. Only Gonta has one and ends it himself, so it is ended here for everybody else.
export function please(actor) {
  if (!actor?.st) return
  actor.st.gift = true
  setTimeout(() => { actor.st.gift = false }, 3400)
}
export function thanks(npc, result) {
  const actor = talkActor(npc), panel = G.ui.panel, pleased = result.kind !== 'dislike'
  if (actor) actor.w.talking = true
  return { who: npc, pleased, after() {
    if (G.ui.panel === panel) { G.ui.gift = null; setPanel(null) }
    window.__sbSay?.(npc, result)
    if (pleased) please(actor)
  } }
}

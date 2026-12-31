// In the middle of a talk she can turn to a gift, a dish or a lesson. The neighbour waits, and when the card closes the
// talk is where she left it. Kept: { npc, lines, page, choice }. Loaded with the talk box, not at startup.
import { TALK } from './state.js'

export function stepAside(kept) { TALK.aside = kept; kept.npc.w.talking = true }
export function dropAside() { if (TALK.aside) TALK.aside.npc.w.talking = false; TALK.aside = null }
/** the talk to pick up again, once. `busy`: a menu is still open. Whoever has gone by then is let go. */
export function comeBack(busy) {
  const kept = TALK.aside
  if (!kept || busy || TALK.open) return null
  if (!kept.npc.ready || TALK.beside !== kept.npc) { dropAside(); return null }
  TALK.aside = null
  return kept
}

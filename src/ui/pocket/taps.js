// One short recorded contact per gesture. Opening and closing the menu itself
// belongs to the game panel hook. Net, cooking and eating own their action sounds.
import { group } from '../bag/inventory.js'
import { sound } from './play.js'
const notes = { Fish: .75, Materials: .84, Food: 1, Ingredients: 1.122, Furniture: .667, Tools: 1.26, Foraging: 1.335, Keepsakes: 1.5 }
export const noteOf = id => notes[group(id)] || 1
export function tapSound(e) {
  const b = e.target.closest('button')
  if (!b || b.disabled) return
  if (b.matches('.pp-track button,.pp-star,.pp-saved,.pp-acts [aria-pressed]'))
    return sound('ui_pin', b.getAttribute('aria-pressed') === 'true' ? .88 : 1.1)
  if (b.matches('.pp-back:not(.pp-more)')) return sound('ui_back')
  if (b.matches('.pk-dock button,.pp-switch button,.pp-rail button,.mu-tabs button')) {
    if (b.getAttribute('aria-pressed') === 'true') return
    return b.closest('.pp-rail,.mu-tabs') ? sound('ui_pop', .89) : sound('ui_turn')
  }
  if (b.matches('.pp-album button,.pp-quests button,.pp-finds .pk-item:has(.pp-new)')) return sound('ui_turn')
  if (b.matches('.pk-item,.pp-open,.pp-folk button,.tpg-item,.pp-tool,.pp-more'))
    sound('ui_pop', b.dataset.id ? noteOf(b.dataset.id) : 1)
}

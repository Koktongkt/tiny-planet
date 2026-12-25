// A soft pop for every picture she taps. Each kind of thing has its own note, from one five-note scale.
import { group } from '../bag/inventory.js'
import { sound } from './play.js'
const notes = { Fish: .75, Materials: .84, Food: 1, Ingredients: 1.122, Furniture: .667, Tools: 1.26, Foraging: 1.335, Keepsakes: 1.5 }
export const noteOf = id => notes[group(id)] || 1
/** onClickCapture for a menu */
export function tapSound(e) {
  const thing = e.target.closest('.pk-item,.pp-open,.pp-folk button,.tpg-item')
  if (thing) sound('ui_pop', thing.dataset.id ? noteOf(thing.dataset.id) : 1)
  else if (e.target.closest('.pk-dock button,.pp-rail button,.mu-tabs button')) sound('ui_pop', .89)
}

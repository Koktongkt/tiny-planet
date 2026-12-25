// What stands between her and one recipe, wherever she is reading about it. Pure.
import { dishFor, meals, learnedMeal, cooksHere, portions } from '../kitchen/meals.js'
import { projects, learned, most, single } from './projects.js'

export const dishOf = id => meals.find(r => r.id === id) || dishFor(id)
export const projectOf = id => projects.find(r => r.id === id)
/** -> { dish, locked, owned, here, max, single } for a plan id; `near` is { atStove, atBench, stations } */
export function standing(s, id, near = {}) {
  const dish = dishOf(id)
  if (dish) return { dish: true, locked: !learnedMeal(s, dish), owned: false, here: cooksHere(dish, near), max: portions(s, dish), single: false }
  const r = projectOf(id)
  if (!r) return null
  return { dish: false, locked: !learned(s, r), owned: !!s.tools[r.id] || (r.id === 'bridge' && !!s.unlocked.bridge),
    here: !!near.stations?.includes(r.station), max: most(s, r), single: single(r) }
}

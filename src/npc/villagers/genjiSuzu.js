// Genji and Suzu run the mill together. Their rounds share one clock (npc/millFamily.js), loaded after startup.
import { SLOTS } from '../../world/square.js'
import { browse, sqSpot } from '../spots.js'

/** `pair`: the two walkers, Genji first. Either one loads the rounds for both. */
export function millFamily(pair) {
  let pending
  const load = () => pending ??= import('../millFamily.js').then(({ millWalkers }) => {
    const plans = millWalkers(browse(SLOTS.kiko, .13, .91, 'baker', 12), sqSpot(.95, 1.55))
    pair.forEach((w, i) => Object.assign(w, plans[i]))
  })
  for (const w of pair) { w.loadMill = load; w.keeps = 'mill' }
  return pair
}

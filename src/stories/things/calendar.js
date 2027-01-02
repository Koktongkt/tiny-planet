// Which day somebody comes to a place, for the quest guide's "in 3 days, in the evening". It reads the village's own tables
// (npc/trips.js, npc/teaHost.js) and moves nobody. tests/unit/story-calendar.test.mjs holds it against the village record.
import { quietEvening } from '../../npc/trips.js'
import { teaVisitDays } from '../../npc/teaHost.js'
import { isRainDay } from '../../systems/weather.js'
import { dailySkyKind } from '../../talk/state.js'

const dry = day => !isRainDay(day) && dailySkyKind(day) !== 'drizzle' // nobody takes the forest paths in the wet
/** name -> [part of the day, which days] */
export const turns = {
  quiet: ['evening', day => quietEvening(day) && dry(day)],
  mend: ['day', day => day % 4 === 2], // Tetsuo sees to the scarecrow's shoulder
  herring: ['day', day => day % 2 === 0 && dry(day)], // Jiro is down at the harbour (npc/harbourLife.js), and it isn't for bait
  cart: ['evening', day => day % 3 !== 1], // Sachi is out with the cart, and Yui has nobody to feed the ducks with
  ...Object.fromEntries(Object.entries(teaVisitDays).map(([key, { visitEvery, visitOn }]) => ['tea ' + key, ['day', day => day % visitEvery === visitOn]])),
}
export const PARTS = ['morning', 'day', 'evening', 'night']
/** -> { days, period }: how many days from now, 0 while it is on or still to come today */
export function next(name, day, now, table = turns) {
  if (!table[name]) return null
  const [period, on] = table[name], from = PARTS.indexOf(now) > PARTS.indexOf(period) ? 1 : 0
  for (let days = from; days < 60; days++) if (on(day + days)) return { days, period }
  return null
}

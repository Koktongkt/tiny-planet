// What the calendar asks of a villager at one moment: which outing, visit, delivery or ordinary plan comes first.
// Pure choices, no walking. The shared walker in App.jsx follows them and the village record writes them down
// (docs/characters/village-record.md), so a change to a day is always seen by both.
import { woodland } from '../world/forestLayout.js'
import { dayFromPhase } from '../save/schema.js'
import { forestSlot } from './forestDays.js'
import { northSlot } from './northDays.js'

const WET = /rain|drizzle|storm/
/** does this weather keep people off the forest and lake paths? A drizzle day counts before any rain falls. */
export const isWet = (rain, kind) => rain > .08 || WET.test(kind)
/** how hard it rains as far as the harbour is concerned */
export const harbourRain = (rain, kind) => Math.max(rain || 0, kind === 'storm' ? 1 : kind === 'drizzle' ? .4 : 0)
/** The save rolls over at sunrise, partway through the morning. The harbour's morning already belongs to the new day. */
export const coastDay = (per, a, day) => per === 'morning' ? dayFromPhase(a + .42) : day

/** a forest or northern stop due now, or something falsy */
export const forestStop = (w, key, day, per, a, wet, remedy = false) => woodland && (w.forestRound || w.follow === 'toddler') &&
  (forestSlot(key, day, per, a, wet, remedy) || northSlot(key, day, per, a, wet))
/** a day in the market square, or a tea break */
export const marketDay = (w, day, per) => !!w.marketVisit && per === 'day' && day % (w.visitEvery ?? 3) === (w.visitOn ?? 0)
export const repairDay = (w, day, per) => !!w.repairRound && per === 'day' && day % 4 === 2
export const deliveryEvening = (w, day, per) => !!w.fishRoute && per === 'evening' && day % 3 === 1
/** Gonta may take the boat out: every second day, in this part of it (f, harbourLife's fraction) */
export const seaTripTime = (day, per, f) => per === 'day' && f >= .43 && f < .5 && day % 2 === 0

/** The stop, or the list of stops, that wins. The order of these lines is the order of importance. */
export function itinerary(w, per, farmDay, dock, visiting, repair, delivery, forest) {
  if (dock) return dock
  if (w.fishRoute && w.key === 'fishwife' && per === 'morning') return w.plan.day
  if (delivery && w.eveningDelivery) return w.eveningDelivery
  if (!delivery && per === 'evening' && w.quietEvening) return w.quietEvening
  if (repair) return w.repairRound
  if (visiting) return w.marketVisit
  return forest || (w.farmDay ? w.farmDay(farmDay, per) : w.plan[per])
}

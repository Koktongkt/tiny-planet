// The village diary: what each person already has on, and the visits booked into the time that is left. Loaded with the
// meadow, so none of it is in the first download. Guide: docs/characters/village-diary.md
import { periodAt } from '../talk/state.js'
import { forestStop, marketDay, repairDay, deliveryEvening } from './dayChoice.js'
import { lakeGuest } from './lakeVisits.js'
import { lookoutVisitor, ishiCourtStage } from '../world/lookoutEvents.js'
import { guestSlot } from '../beefarm/company.js'
import { dayFromPhase } from '../save/schema.js'

// Minutes are game minutes after 06:00, when a day begins. A game minute lasts 2.5 seconds at the usual speed.
export const phaseAt = (day, m) => day * 2 * Math.PI - Math.PI / 2 + m / 720 * Math.PI
export const minuteAt = a => (a + Math.PI / 2 - dayFromPhase(a) * 2 * Math.PI) / Math.PI * 720
const kid = 'toddler', sis = 'big sister', sachi = 'farm wife'

export const STAY = 48 // minutes on the spot
export const SLACK = 8 // spare minutes for a chat on the way
// Who comes to the meadow: the people, how many days in a row of ten they would like to come, and what they may do there
// with the minutes to walk to it (__planAudit in debug/footprints.js measures the real way). Every party books for itself,
// so a new one, or a change to somebody's day, moves nobody else's visits. Each needs spots of its own.
export const parties = [
  { who: [kid, sis], keen: 10, visits: [['momo', 32], ['discover', 32], ['kite', 24]] },
  { who: ['basket girl'], keen: 6, visits: [['butterfly', 26]] },
  { who: ['old lady'], keen: 6, visits: [['herbs', 40]] },
  { who: ['scholar'], keen: 6, visits: [['notes', 42]] },
  { who: [sachi, 'yui'], keen: 10, visits: [['family', 40]] },
  { who: ['grandpa'], keen: 6, visits: [['ridge', 22]] },
]
const OPEN = 90, CLOSE = 800, STEP = 10 // between 07:30 and 19:20, in steps of ten minutes
const dice = (a, b) => { const h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263), k = Math.imul(h ^ (h >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296 }
/** `keen` days out of every ten, dealt afresh for each ten */
function willing(day, id, keen) {
  const ten = Math.floor(day / 10), mine = dice(day, id); let before = 0
  for (let d = ten * 10; d < ten * 10 + 10; d++) if (d !== day && dice(d, id) < mine) before++
  return before < keen
}

/** `walkers`: everyone on the shared walker (npc/routines.js), or anything with their `key` and flags */
export function diary(walkers, groups = parties) {
  const by = new Map(walkers.map(w => [w.key, w])), days = new Map()

  /** what this person has on at a minute of a dry day, or null when they are only following their usual habits */
  function engagement(key, day, minute) {
    const w = by.get(key), a = phaseAt(day, minute), per = periodAt(a)
    if (per === 'night') return 'home'
    const forest = forestStop(w, key, day, per, a, false)
    if (forest) return 'forest'
    if (marketDay(w, day, per)) return 'market'
    if (repairDay(w, day, per)) return 'repair'
    if (deliveryEvening(w, day, per)) return 'delivery'
    if (lakeGuest(day, per, false) === key) return 'lake'
    if (lookoutVisitor(day, per, 0) === key || key === 'grandpa' && ishiCourtStage(day, per, 0, 0) || key === 'scholar' && per === 'morning' && day % 7 === 2) return 'lookout'
    if (key === 'scholar' && per === 'morning' && day % 2 === 0) return 'museum'
    if (per === 'day' && guestSlot(day)?.[0] === key) return 'bee garden'
    // Sachi's paddy comes first: the morning's cut, the planting until 14:00 and the evening's bales.
    if (key === sachi && (per !== 'day' || minute < 480)) return 'paddy'
    if (key === sis) return engagement(kid, day, minute) // she goes where Momo goes
    if (key === 'yui') return engagement(sachi, day, minute) || engagement('farmer', day, minute)
    return null
  }

  const free = (who, day, from, back) => {
    for (let m = from; m < back; m += 2) if (who.some(key => engagement(key, day, m))) return false
    return !who.some(key => engagement(key, day, back))
  }
  function book(day) {
    const list = []
    for (const { who, keen, visits } of groups) {
      const id = [...who[0]].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 0) // their own dice, wherever they are in the list
      if (!willing(day, id, keen)) continue
      const [name, walk] = visits[(day + Math.floor(day / 12)) % visits.length], long = 2 * walk + STAY + SLACK, open = []
      for (let from = OPEN; from + long <= CLOSE; from += STEP) if (free(who, day, from, from + long)) open.push(from)
      if (!open.length) continue
      const from = open[Math.floor(dice(day, id + 2) * open.length)]
      list.push({ name, who, walk, day, from, back: from + long })
    }
    return list.sort((a, b) => a.from - b.from)
  }
  /** the day's bookings, earliest first. The same day always has the same ones. */
  function visitsOn(day) {
    if (!days.has(day)) { if (days.size > 8) days.clear(); days.set(day, book(day)) }
    return days.get(day)
  }
  return { engagement, visitsOn }
}

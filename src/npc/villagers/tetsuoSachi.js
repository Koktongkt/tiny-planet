// Tetsuo and Sachi work the terraces, and Yui keeps near them (npc/yuiFamily.js). The day's work follows the rice year
// (npc/farmDays.js). `plan` is a fixed round over the same chores, for the line-ups and the checks.
import { PADDIES } from '../../world.js'
import { SLOTS } from '../../world/square.js'
import { ROWS, laneSpot, rowSpot, bundSpot, gateSpot, gaugeSpot } from '../../world/paddyChores.js'
import { scarecrowWorkSpot, scarecrowSite } from '../../world/millLayout.js'
import { farmPoint, hutSeats, hutNormal } from '../../world/farmHut.js'
import { A, browse, teaBreak } from '../spots.js'
import { farmDayPlans } from '../farmDays.js'
import { teaVisitDays } from '../teaHost.js'
import { yuiPlan } from '../yuiFamily.js'

// Hoeing and harvesting stand in the water between the rows; bund and water checks are on the banks, at the gauges and
// at the spill gaps between terraces.
const chore = (spot, act, dur) => A(spot.n, spot.at, act, { dur, entry: spot.entry, stage: act === 'hoe' ? 'tend' : act })
const hoe = (k, lane, x) => chore(laneSpot(k, lane, x), 'hoe', 13)
const rice = (k, lane, x, row) => chore(rowSpot(k, lane, x, row), 'inspectRice', 8.5)
const cut = (k, x, lane = .48) => chore(rowSpot(k, lane, x, ROWS[3]), 'harvest', 14)
const bund = (k, t) => chore(bundSpot(k, t), 'inspectBund', 8.5)
const water = spot => chore(spot, 'checkWater', 8.5)
const mend = () => A(scarecrowWorkSpot, scarecrowSite, 'repairScarecrow', { dur: 7, stage: 'repairScarecrow' })

function farmer(i) {
  const seat = hutSeats[i], p = PADDIES[i + 1], edge = .87
  const rest = A(seat.n, seat.approach, 'sit', { bench: hutNormal, stage: 'rest', snap: true, sitTalk: i ? -.22 : .22, dur: 32 })
  const survey = A(farmPoint(p.x + p.width * (edge + .06), p.y), farmPoint(p.x + p.width * (edge - .07), p.y), 'look', { dur: 12, stage: 'survey' })
  const farmDay = farmDayPlans({ survey, rest, scarecrow: mend() })(i)
  return { rest, survey, common: { mode: 'anchor', keeps: 'paddy', farm: true, homeRow: survey.n, farmDay, ...teaVisitDays['farm wife'] } }
}
export const tetsuo = () => {
  const { rest, survey, common } = farmer(0)
  return { ...common, repairRound: [survey, mend()], marketVisit: null, plan: {
    morning: [bund(1, -.42), hoe(0, .16, .45), water(gaugeSpot(0)), hoe(1, -.48, -.40), survey, bund(2, -2.45), cut(1, -.35), hoe(3, .16, .35)],
    day: [hoe(2, -.16, -.42), water(gateSpot(1, -1)), bund(3, .55), cut(2, .30), hoe(0, -.48, -.30), survey, bund(0, -1.1), hoe(1, .16, .50), rest],
    evening: rest, night: rest,
  } }
}
export const sachi = () => {
  const { rest, survey, common } = farmer(1)
  // The paddy comes first: the morning's cut, the planting until 14:00 and the evening's bales.
  return { ...common, freeAt: (per, minute) => per === 'day' && minute >= 480, visitsBees: true, repairRound: null,
    marketVisit: [teaBreak, browse(SLOTS.kiko, -.12, .82, 'baker', 13), browse(SLOTS.fuku, -.22, .90, 'grandma', 14),
      browse(SLOTS.daikichi, -.24, .94, 'cook', 13), browse(SLOTS.store, .12, .72, 'masaru', 15), browse(SLOTS.oharu, .06, .85, 'fishwife', 14)],
    plan: {
      morning: [bund(2, .70), water(gaugeSpot(1)), rice(2, -.16, -.30, 0), rice(1, .16, .42, ROWS[3]), survey, cut(2, -.25), bund(1, 2.55), water(gateSpot(2, -1))],
      day: [rice(3, -.16, .20, -.32), cut(1, .30), water(gateSpot(3)), bund(0, 1.95), rice(0, .16, -.35, 0), survey, bund(3, -2.3), rest],
      evening: rest, night: rest,
    } }
}
export const yui = () => ({ mode: 'anchor', familyChild: true, plan: yuiPlan })

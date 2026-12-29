// Hoshino studies the fossils, the shore stones and the ruins, and works at the museum desk every other morning
// (world/lakeField.js). Market days go by way of tea, Ishi, Fuku and Daikichi.
import { SLOTS } from '../../world/square.js'
import { fieldPlan } from '../../world/lakeField.js'
import { A, CHAT_A, CHAT_B, browse, teaBreak } from '../spots.js'
import { teaVisitDays } from '../teaHost.js'

const meetIshi = A(CHAT_A, CHAT_B, 'look', { stage: 'visiting', host: 'grandpa', dur: 75 })
export const fieldMarket = () => [meetIshi, browse(SLOTS.fuku, .42, .76, 'grandma', 22), meetIshi, browse(SLOTS.daikichi, -.59, 1.12, 'cook', 22)]
export const hoshino = () => ({ ...teaVisitDays.scholar, mode: 'anchor', teaVisit: true, fieldWork: true,
  marketVisit: [teaBreak, ...fieldMarket()], plan: fieldPlan() })

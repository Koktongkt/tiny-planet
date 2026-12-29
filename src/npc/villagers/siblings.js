// Natsu and Momo, by the great tree. Every other day Momo spends the middle of the day in the village square: the bread
// at Kiko's, the seedlings at Fuku's, the noodles at Daikichi's cart and a chat with each (the shopkeeper pairs up:
// npc/marketCompany.js), with play by the well in between. The stall spots sit beside the ones Hana, Tanabe, Ishi and
// Hoshino use, at other times of day or a step along. Natsu goes wherever Momo goes, a few steps behind.
import { R, around, zv, ZONES } from '../../world.js'
import { SLOTS } from '../../world/square.js'
import { onHouse } from '../../world/village.js'
import { A, SQ, browse, sqSpot, tangentAt } from '../spots.js'
import { momoPlan } from '../forestDays.js'

const tree = zv(ZONES.giant)
export const natsu = (n = onHouse(9, .21, .68), range = 0) => ({ mode: 'pace', follow: 'toddler', n, tan: tangentAt(tree, 2.0), range, w: 0.3,
  work: { act: 'look', on: 5, off: 8, periods: ['morning', 'day', 'evening', 'night'] } })

const well = sqSpot(0.95, 1.55), play = dur => A(well, SQ, 'play', { dur, stage: 'play' })
export const momo = (plan = momoPlan, resident = true) => ({ mode: 'anchor', plan, resident, leads: true, visitsBees: true, visitEvery: 2, visitOn: 1,
  marketVisit: [browse(SLOTS.kiko, -.27, .87, 'baker', 20), play(22), browse(SLOTS.fuku, .28, .96, 'grandma', 20),
    browse(SLOTS.daikichi, -.33, 1.0, 'cook', 20), browse(SLOTS.store, -.11, .74, 'masaru', 14), play(16)] })

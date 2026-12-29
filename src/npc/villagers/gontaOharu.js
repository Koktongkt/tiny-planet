// Gonta fishes from the pier and Oharu sells the catch in the square. They meet to hand it over in the morning, and on
// every third evening at Oharu's stall. The harbour's own hours (npc/harbourLife.js) come first.
import { HARBOUR_FOLK as HF } from '../../world/zoneLayout.js'
import { SLOTS, slotPoint } from '../../world/square.js'
import { east as dock } from '../../world/harbourPlan.js'
import { A } from '../spots.js'

// Two dry standing places by the pier, clear of the house and the harbour collider.
const quay = dock.at(.71, .30), guest = dock.at(.71, .04)
const stall = SLOTS.oharu, counter = slotPoint(stall, -.08, .44), delivery = slotPoint(stall, .165, .44)
const meet = (n, at) => A(n, at, 'look', { stage: 'catchExchange', exchange: true })

export const pierDay = ({ pierEnd, pierSeat, sea }) => ({
  morning: A(pierEnd, sea, 'fish', { stage: 'fish' }),
  day: [A(pierEnd, sea, 'fish', { dur: 26, stage: 'fish' }), A(pierSeat, sea, 'eat', { dur: 14, stage: 'eat' })],
  evening: [A(pierSeat, sea, 'look', { dur: 18, stage: 'mend' }), A(pierEnd, sea, 'fish', { dur: 14, stage: 'fish' })],
  night: A(pierSeat, sea, 'sit', { stage: 'rest' }),
})
export const gonta = () => {
  const plan = pierDay(HF)
  plan.morning = [meet(guest, quay), plan.morning]
  return { mode: 'anchor', keeps: 'harbour', fishRoute: true, plan, eveningDelivery: [meet(delivery, counter), plan.evening[0]] }
}
export const oharu = () => {
  const work = A(counter, stall.n, 'sell', { stage: 'fishCounter' }), close = A(counter, stall.n, 'sell', { stage: 'fishCounter', dur: 12 })
  const home = A(quay, HF.sea, 'look', { stage: 'rest' })
  return { mode: 'anchor', keeps: 'harbour', fishRoute: true, quietEvening: [close, home],
    plan: { morning: [meet(quay, guest), work], day: work, evening: [meet(counter, delivery), close, home], night: home } }
}

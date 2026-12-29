// Daikichi cooks at his stove, looks out for customers in front of the stall, strolls the square with
// his spatula, or sits down to a bowl of his own on the cart's stool.
import { A, SQ, COOK, onStool } from '../spots.js'

function cookPlan() {
  const cook = (dur) => A(COOK.n, COOK.stove, 'cook', { dur, stage: 'cook', snap: true })
  const tout = (dur, extra) => A(COOK.tout, SQ, 'tout', { dur, stage: 'tout', ...extra })
  const stroll = (n, dur) => A(n, SQ, 'tout', { dur, stage: 'stroll', tool: 'spatula' }) // walks over with the spatula, looks round there
  const eat = dur => onStool('daikichi', 'eat', dur)
  return {
    morning: [cook(58), tout(14), stroll(COOK.strollA, 12), cook(46), tout(12, { tool: 'spatula' })],
    day: [cook(66), tout(16), stroll(COOK.strollB, 12), cook(52), tout(14, { tool: 'spatula' }), eat(16)],
    evening: [cook(58), tout(18), eat(14), stroll(COOK.strollB, 10), cook(42)],
    night: [tout(16), cook(42)], // late-night noodles
  }
}
export const daikichi = () => ({ mode: 'anchor', keeps: 'stall', plan: cookPlan() })

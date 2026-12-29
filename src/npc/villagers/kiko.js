// Kiko kneads and sells at the bakery, and steps out front now and then.
import { A, SQ, OVEN, STALL, BAKERY_FRONT, prepTop, bakeryFacing } from '../spots.js'

export const kiko = (kneading = prepTop) => {
  const knead = dur => A(OVEN, kneading, 'knead', { dur, stage: 'knead' })
  const sell = dur => A(STALL, bakeryFacing, 'sell', { dur, stage: 'sell' })
  return { mode: 'anchor', keeps: 'stall', plan: {
    morning: [knead(54), sell(34)],
    day: [sell(48), knead(36), A(BAKERY_FRONT, SQ, 'greet', { dur: 10 })],
    evening: [knead(28), sell(40), A(BAKERY_FRONT, SQ, 'eat', { dur: 12 })],
    night: A(BAKERY_FRONT, SQ, 'look', { stage: 'rest' }),
  } }
}

// Grandma Fuku keeps the seedling stall. Grandpa Ishi chats, browses and sits with her on the bench in the evening.
// They take their tea breaks on alternate free days (npc/teaHost.js).
import { SLOTS, slotPoint } from '../../world/square.js'
import { A, SQ, BENCH, CHAT_A, CHAT_B, benchSeat, browse, onStool, sqSpot, teaBreak } from '../spots.js'
import { teaVisitDays } from '../teaHost.js'

const teaBreaks = key => ({ ...teaVisitDays[key], teaVisit: true, singleTeaBreak: true, marketVisit: [teaBreak] })
const beforeBench = BENCH.n.clone().addScaledVector(BENCH.fwd, 1).normalize() // a point in front of the bench
const seat = (x, extra) => A(benchSeat(x), beforeBench, 'sit', { ...extra, bench: BENCH.n, snap: true })

export const fuku = (tea = teaBreaks('grandma')) => {
  const stall = SLOTS.fuku, counter = slotPoint(stall, .08, .72), seedlings = slotPoint(stall, -.76, .06)
  const serve = dur => A(counter, SQ, 'sell', { dur, stage: 'sell' })
  const check = dur => A(seedlings, slotPoint(stall, -.3, .06), 'look', { dur, stage: 'look' }) // beside the seedling bed
  const front = dur => onStool('fuku', 'front', dur) // her stool by the stall: knitting, a nap (npc/moments.js)
  return { ...tea, mode: 'anchor', keeps: 'stall', visitsBees: true, plan: {
    morning: [check(24), serve(46), front(14)],
    day: [serve(56), check(22), front(14)],
    evening: [serve(35), seat(-.165, { dur: 17, sitTalk: .45, stage: 'chat' }), check(18), front(14)],
    night: onStool('fuku', 'rest'),
  } }
}
export const ishi = (stretch = sqSpot(1.07, 2.7), tea = teaBreaks('grandpa')) => ({ ...tea, mode: 'anchor', farForest: true, plan: {
  morning: [A(stretch, SQ, 'stretch', { dur: 44 }), seat(.165, { dur: 36, stage: 'bench' })],
  day: [A(CHAT_B, CHAT_A, 'chat', { seed: 1.7, dur: 78 }), seat(.165, { dur: 36, stage: 'bench' }), browse(SLOTS.daikichi, -.24, .94, 'cook', 22)],
  evening: seat(.165, { sitTalk: -.45, stage: 'bench' }), night: seat(.165, { stage: 'bench' }),
} })

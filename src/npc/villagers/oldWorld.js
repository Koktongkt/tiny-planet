// The days of the comparison views, each kept as it was: the old planet (?world=old), the old trees (?trees=old) and the
// old figures (?chibi=0, ?char=old). Nothing here is part of the game people play.
import { R, rnd, around } from '../../world.js'
import { PEOPLE } from '../../peopleData.js'
import { Zc, LAKE_DOCK_B } from '../../zones.jsx'
import { VILLAGE } from '../../world/village.js'
import { SLOTS, slotPoint } from '../../world/square.js'
import { OLD_WORLD } from '../../world/flag.js'
import { HARBOUR_FOLK, TERRACE_FOLK, RUIN_WATCH } from '../../world/zoneLayout.js'
import { A, SQ, COOK, sqSpot, tangentAt } from '../spots.js'
import { fuku, ishi } from './fukuIshi.js'
import { kiko } from './kiko.js'
import { teaVisitDays } from '../teaHost.js'
import { pierDay } from './gontaOharu.js'
import { fieldMarket } from './hoshino.js'
import { natsu, momo } from './siblings.js'

const HF = OLD_WORLD ? null : HARBOUR_FOLK
const RW = OLD_WORLD ? { stand: around(Zc.ruins, 0.25 / R, 4.0), day: around(Zc.ruins, 0.32 / R, 3.2) } : RUIN_WATCH // the ruins visitor's spots
// the miller girl's carrying line by the mills: it used to run through the first windmill's base (centred in it, 1.4
// either way); now it is the clear stretch beside it (docs/blocking-framework.md, checked by __planAudit)
const MILL_LINE = () => { const tan = tangentAt(Zc.mills, 1.0); return { n: around(Zc.mills, 0.06, 1.0).addScaledVector(tan, 0.77 / R).normalize(), tan, range: 0.6 } }
export function buildWalkers() {
  const W = [], P_ = PEOPLE
  const pathers = [1, 2, 3, 6, 7, 10, 4, 9, 5, 11]
  pathers.forEach((k, i) => W.push({ cfg: P_[k], mode: 'path', t0: (i / pathers.length) * Math.PI * 2 + rnd() * 0.3, sp: (0.045 + rnd() * 0.025) * (i % 2 ? -1 : 1) * (P_[k].elder ? 0.6 : 1), off: (rnd() - 0.5) * 0.1 }))
  const sq = around(VILLAGE, 0.0, 0)
  ;[2, 7, 5].forEach((k, j) => { const n = around(sq, 0.9 / R, j * 2.1); W.push({ cfg: P_[k], mode: 'idle', n, fwd: sq.clone().sub(n), wave: j === 1 }) })
  const pier = around(Zc.harbour, 0.22 * 1.35, 1.6)
  W.push(HF ? { cfg: P_[8], mode: 'pace', n: HF.quay.n, tan: HF.quay.tan, range: HF.quay.range, w: 0.25 } : { cfg: P_[8], mode: 'pace', n: pier, tan: tangentAt(pier, 0.4), range: 0.9, w: 0.25 })
  W.push(HF ? { cfg: P_[10], mode: 'pace', n: HF.west.n, tan: HF.west.tan, range: HF.west.range, w: 0.2 } : { cfg: P_[10], mode: 'pace', n: around(Zc.harbour, 0.22 * 1.45, 3.0), tan: tangentAt(Zc.harbour, 1.2), range: 1.2, w: 0.2 })
  W.push({ cfg: { ...P_[8], top: '#d9655b', hat: 'straw', hatC: '#e2c27a', name: 'angler' }, mode: 'idle', n: (() => { const sh = around(Zc.lake, 0.2 * 1.06, LAKE_DOCK_B); const f = Zc.lake.clone().addScaledVector(sh, -sh.dot(Zc.lake)).normalize(); return sh.clone().addScaledVector(f, 1.15 / R).normalize() })(), fwd: Zc.lake.clone(), lift: () => 0, dock: true })
  W.push({ cfg: P_[3], mode: 'pace', n: around(Zc.terraces, 0.07, 0.5), tan: tangentAt(Zc.terraces, 0.5), range: 0.8, w: 0.18 })
  W.push({ cfg: { ...P_[4], name: 'planter' }, mode: 'pace', ...(OLD_WORLD ? { n: around(Zc.terraces, 0.11, 2.5), tan: tangentAt(Zc.terraces, 2.0), range: 0.6 } : TERRACE_FOLK.planter), w: 0.12 })
  W.push({ cfg: P_[9], mode: 'idle', n: RW.stand, fwd: Zc.ruins.clone(), look: -0.35 })
  W.push({ cfg: P_[6], mode: 'pace', ...MILL_LINE(), w: 0.35 })
  W.push({ cfg: P_[1], mode: 'pace', n: around(Zc.giant, 1.6 / R, 0.5), tan: tangentAt(Zc.giant, 2.0), range: 0.7, w: 0.3 })
  W.push({ cfg: P_[11], mode: 'pace', n: around(Zc.giant, 1.75 / R, 0.8), tan: tangentAt(Zc.giant, 2.0), range: 0.4, w: 0.3 })
  return W
}

const pace = (n, tan, range, w, extra) => ({ mode: 'pace', n, tan, range, w, ...extra })
/** what differs from the game's own days (./index.js), by name. `now`: today's figures. `woods`: today's trees and planet. */
export function oldDays(now, woods) {
  const tree = Zc.giant, days = {}
  if (!now) {
    const stall = COOK.tout, sweep = slotPoint(SLOTS.daikichi, -.60, 1.24)
    const broom = dur => A(sweep, SQ, 'sweep', { drift: 0.16, dur, stage: 'sweep' }), sell = dur => A(stall, SQ, 'sell', { dur, stage: 'sell' })
    days.cook = () => ({ hold: { R: 'broom' }, mode: 'anchor', plan: { morning: [broom(22), sell(18)], day: [sell(26), A(stall, SQ, 'eat', { dur: 10, stage: 'eat' })], evening: [broom(18), sell(14)], night: A(stall, SQ, 'sit', { stage: 'rest' }) } })
  }
  if (!now || OLD_WORLD) days['miller girl'] = () => { const { n, tan, range } = MILL_LINE()
    return pace(n, tan, range, 0.35, { speeds: { morning: 1.2, day: 1, evening: 0.8, night: 0.4 }, carry: true, work: { act: 'stretch', on: 4, off: 12, periods: ['evening'] } }) }
  if (!woods) {
    const play1 = around(tree, 1.75 / R, 0.8), play2 = around(tree, 1.95 / R, 1.3), nap = around(tree, 1.45 / R, 0.4)
    const at = (n, act, dur) => A(n, tree, act, { dur, stage: act })
    days['old lady'] = null
    days['big sister'] = () => natsu(around(tree, 1.6 / R, 0.5), 0.7)
    days.toddler = () => momo({ morning: [at(play1, 'play', 14), at(play2, 'play', 12)], day: [at(play2, 'play', 14), at(nap, 'nap', 24)], evening: [at(play1, 'play', 12), at(nap, 'eat', 12)], night: A(nap, tree, 'nap', { stage: 'nap' }) }, false)
  }
  if (OLD_WORLD) {
    const bay = Zc.harbour, pier = around(bay, 0.22 * 1.35, 1.6), out = (b, d) => pier.clone().addScaledVector(tangentAt(pier, b), d / R).normalize()
    days['yukata lady'] = null
    days.grandma = () => fuku({})
    days.grandpa = () => ishi(sqSpot(1.07, 2.52), {})
    days.baker = () => kiko(SQ)
    days.fisherman = () => ({ mode: 'anchor', plan: pierDay({ pierEnd: out(0.4, 0.7), pierSeat: out(0.4, -0.5), sea: out(0.4 + 1.57, 1) }) })
    days.fishwife = () => pace(around(bay, 0.22 * 1.2, 2.3), tangentAt(bay, 2.3), 0.5, 0.16, { carry: true, work: { act: 'chat', on: 6, off: 9, periods: ['day', 'evening'] } })
    days['sailor girl'] = () => pace(around(bay, 0.22 * 1.45, 3.0), tangentAt(bay, 1.2), 1.2, 0.2, { work: { act: 'look', on: 6, off: 10, periods: ['evening', 'night'] } })
    days['dock boy'] = () => pace(around(bay, 0.22 * 1.3, 2.7), tangentAt(bay, 2.0), 0.6, 0.45, { speeds: { morning: 1.3, day: 1.15, evening: 0.9, night: 0.5 }, carry: true, work: { act: 'play', on: 5, off: 11, periods: ['morning', 'day', 'evening'] } })
    const hills = Zc.terraces, rowA = around(hills, 0.07, 0.5), rowB = around(hills, 0.1, 1.4), hut = around(hills, 0.13, 3.3), work = (n, act, dur, stage) => A(n, hills, act, { dur, stage })
    days.farmer = () => ({ hold: { R: 'hoe' }, mode: 'anchor', plan: { morning: [work(rowA, 'hoe', 22, 'tend'), work(rowB, 'hoe', 22, 'tend')], day: [work(rowB, 'hoe', 20, 'tend'), work(hut, 'eat', 16, 'eat')], evening: [work(rowA, 'look', 18, 'survey'), work(hut, 'sit', 14, 'rest')], night: A(hut, hills, 'sit', { stage: 'rest' }) } })
    days['farm wife'] = () => pace(around(hills, 0.11, 2.5), tangentAt(hills, 2.0), 0.6, 0.12, { work: { act: 'hoe', on: 7, off: 5, periods: ['morning', 'day'] } })
    days.scholar = () => ({ ...teaVisitDays.scholar, mode: 'anchor', marketVisit: fieldMarket(), plan: { morning: A(RW.stand, Zc.ruins, 'stretch'), day: A(RW.day, Zc.ruins, 'look'), evening: A(RW.stand, Zc.ruins, 'look'), night: A(RW.stand, Zc.ruins, 'look') } })
  }
  return days
}

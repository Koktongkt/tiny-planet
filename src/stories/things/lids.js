// The last test of the explorer club: nine jars on a shelf by Sota's wall, and all the lids come off on the same day. She
// takes four from her end and he takes four from his, one at a time. If she goes home in the middle, the lids go back on.
// Drawn by Remains.jsx (`state`). The story: ../sota.js
import { G, emit } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { R } from '../../world.js'
import { blip } from '../../act.js'
import { told } from '../live.js'
import { SITES } from './sites.js'
import { leave, stand } from './scenes.js'
import { STRIPY, visitors } from './after.js'

const HERS = [4, 8, 3, 7], HIS = [0, 5, 1, 6] // the last one, in the middle, is Stripy's
const ALL = 511
export const LIDS = { on: null, away: 0 }
/** which jars have no lid, as bits */
const bits = list => list.reduce((b, i) => b | 1 << i, 0)
export function begin() {
  if (!LIDS.on) LIDS.on = { n: 0, his: 0, cast: stand({ 'cap boy': { n: SITES.jars.boy, at: SITES.jars.at, act: 'look' } }) }
  emit()
}
/** one from her end, and then one from his -> how many are left for her */
export function takeOne(then) {
  const on = LIDS.on; if (!on || on.n > on.his) return
  on.n++; blip('place'); emit()
  setTimeout(() => { if (LIDS.on !== on) return; on.his = on.n; blip('pick'); emit(); if (on.n === HERS.length) then() }, 620)
}
export function end() { if (!LIDS.on) return; leave(LIDS.on.cast); LIDS.on = null; emit() }
/** they stand on the edge for a second, and then they go up past the lantern */
export function away() { end(); LIDS.away = performance.now(); emit() }
export const FLIGHT = 7.5 // seconds
export function tick() {
  const P = window.__player
  if (LIDS.on && (HOME.inside || HOME.alt || P.n.distanceTo(SITES.jars.n) * R > 3)) end()
  if (LIDS.away && performance.now() - LIDS.away > FLIGHT * 1000) { LIDS.away = 0; emit() }
}
/** what stands on the shelf now: `open` jars without a lid, `home` jars with somebody in, both as bits */
export function state() {
  const e = told('club'); if (e.ch < 2) return null
  if (e.done != null) return { open: ALL, home: bits(visitors(G.s.day).map(v => v.jar)) }
  if (e.ch < 3 || e.step < 1) return { open: 0, home: ALL }
  if (e.step === 1) return { open: LIDS.on ? bits([...HERS.slice(0, LIDS.on.n), ...HIS.slice(0, LIDS.on.his)]) : 0, home: ALL }
  return { open: ALL, home: e.step === 2 && !LIDS.away ? ALL : e.step === 3 && G.s.day > e.day ? 1 << STRIPY : 0 } // off they went, and one is back in the morning
}

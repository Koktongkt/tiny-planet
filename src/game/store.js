import { noteActivity } from '../talk/state.js'
import { recordGain } from '../ui/bag/records.js'
// Game state + persistence (localStorage) + tiny pub/sub. No React here; UI subscribes via useGame().
import { ITEMS, TOOLS } from './items.js'
import { fresh, migrate, TAU } from '../save/schema.js'
import { OLD_WORLD } from '../world/flag.js'
// the storage key keeps its historic name; the format version lives in the save's own `v` field (see save/schema.js)
const KEY = 'tinyplanet.save.v1'
const q = new URLSearchParams(location.search)
const NOSAVE = q.has('nosave') || OLD_WORLD // ?world=old is dev-only: never reads or writes the save
let S = fresh()
try { if (!q.has('reset') && !NOSAVE) { const raw = localStorage.getItem(KEY); if (raw) S = migrate(JSON.parse(raw)) } } catch (e) { S = fresh() }
if (q.has('reset') && !OLD_WORLD) localStorage.removeItem(KEY)
export const G = { s: S, ui: { panel: q.get('ui') || null, notice: null, hint: null, bagCue: null, feedbackEpoch: 0, fish: null, place: null, crafting: null, fly: [] }, near: null, phase: 0, night: 0 }
const subs = new Set()
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
let dirty = false
const redraw = () => { for (const f of subs) f() }
export const emit = () => { redraw(); if (!dirty) { dirty = true; setTimeout(() => { dirty = false; save() }, 400) } }
// the Clock keeps G.s.clock.a current each frame; persist it now and then and when the tab goes away
if (typeof window !== 'undefined' && !NOSAVE) { setInterval(() => save(), 15000); addEventListener('pagehide', () => save()); document.addEventListener('visibilitychange', () => { if (document.hidden) save() }) }
export const save = () => { if (NOSAVE) return; try { localStorage.setItem(KEY, JSON.stringify(G.s)) } catch (e) {} }
export const reset = () => { if (!OLD_WORLD) localStorage.removeItem(KEY); G.s = S = fresh(); const rot = window.__rot; if (rot) { rot.a = ((rot.a + Math.PI / 2) % TAU + TAU) % TAU - Math.PI / 2; S.clock.a = rot.a } // day 1 again, same time of day
  clearFeedback(); emit() }

// One live cue per location. No queue, no replay and no save writes for display changes.
let serial = 0
const timers = {}
function clear(slot) {
  clearTimeout(timers[slot])
  G.ui[slot] = null
}
function clearFeedback() {
  G.ui.feedbackEpoch++
  clear('notice')
  clear('hint')
  clear('bagCue')
}
function show(slot, data, ms) {
  clear(slot)
  G.ui[slot] = { ...data, id: ++serial }
  timers[slot] = setTimeout(() => {
    G.ui[slot] = null
    redraw()
  }, ms)
  redraw()
}
// Reserved for authored speech, deliberate reads and failures without a nearby target.
export function toast(text, icon, ms = 2600, face) {
  show('notice', { text, icon, face }, ms)
}
export function bagCue(icon, amount = 1) {
  if (G.ui.panel || G.ui.fish || G.ui.place || G.ui.lock || G.ui.cook) return
  const previous = G.ui.bagCue
  show('bagCue', { icon, amount: amount + (previous?.icon === icon ? previous.amount : 0) }, 1200)
}
export function actionHint(text, icon) {
  if (!G.near || G.near.quiet || G.ui.panel || G.ui.lock) return toast(text, icon, 2000)
  show('hint', { target: G.near.id, text, icon }, 2200)
}
// Called by the existing target picker. The anchor may move every frame.
export function setNear(next) {
  const changed = next?.id !== G.near?.id || (G.ui.hint && next?.verb !== G.near?.verb)
  G.near = next
  if (changed) {
    if (G.ui.hint) clear('hint')
    emit()
  }
}
export const count = (id) => G.s.inv[id] || 0
// Quiet credits skip activity logging. World pickups still show the amount at deposit.
export function add(id, n = 1, quiet = false) {
  if (TOOLS.includes(id)) G.s.tools[id] = true; else G.s.inv[id] = count(id) + n
  if (n > 0) recordGain(G.s, id)
  G.fieldBook?.find(id)
  G.s.seen[id] = true
  if (quiet === 'pickup' && n > 0) bagCue(id, n)
  if (!quiet && n > 0) {
    const name = ITEMS[id]?.name || id
    noteActivity(/fish/i.test(name) ? 'fish' : 'gather', name.toLowerCase())
  }
  emit()
}
export function take(id, n = 1) { G.s.inv[id] = Math.max(0, count(id) - n); if (!G.s.inv[id]) delete G.s.inv[id] }
// daily respawn: a spot taken on day d is back on day d+1
export const available = (spotId) => { const d = G.s.taken[spotId]; return d === undefined || d < G.s.day }
export const markTaken = (spotId) => { G.s.taken[spotId] = G.s.day }
// Stage B systems (lazy) hook new mornings here: garden growth, gift + errand reset
export const DAY_HOOKS = []
export function newDay(d) { if (d <= G.s.day) return; clearFeedback(); G.s.day = d; for (const f of DAY_HOOKS) f(d); emit() }
// closing (p null, or the same panel again) also forgets that the journal was opened from the bench
export const setPanel = (p) => { if (p) clearFeedback(); G.ui.panel = G.ui.panel === p ? null : p; if (!G.ui.panel) G.ui.atBench = false; emit() }

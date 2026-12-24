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
export const G = { s: S, ui: { panel: q.get('ui') || null, toasts: [], prompt: null, fish: null, place: null, crafting: null, fly: [] }, near: null, phase: 0, night: 0 }
const subs = new Set()
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
let dirty = false
export const emit = () => { for (const f of subs) f(); if (!dirty) { dirty = true; setTimeout(() => { dirty = false; save() }, 400) } }
// the Clock keeps G.s.clock.a current each frame; persist it now and then and when the tab goes away
if (typeof window !== 'undefined' && !NOSAVE) { setInterval(() => save(), 15000); addEventListener('pagehide', () => save()); document.addEventListener('visibilitychange', () => { if (document.hidden) save() }) }
export const save = () => { if (NOSAVE) return; try { localStorage.setItem(KEY, JSON.stringify(G.s)) } catch (e) {} }
export const reset = () => { if (!OLD_WORLD) localStorage.removeItem(KEY); G.s = S = fresh(); const rot = window.__rot; if (rot) { rot.a = ((rot.a + Math.PI / 2) % TAU + TAU) % TAU - Math.PI / 2; S.clock.a = rot.a } // day 1 again, same time of day
  toast('A fresh start — the planet is yours again.', 'leaf'); emit() }

let tid = 0
export function toast(text, icon, ms = 2600) { const t = { id: ++tid, text, icon }; G.ui.toasts = [...G.ui.toasts.slice(-3), t]; emit(); setTimeout(() => { G.ui.toasts = G.ui.toasts.filter(x => x !== t); emit() }, ms) }
export const count = (id) => G.s.inv[id] || 0
export function add(id, n = 1, quiet = false) {
  if (TOOLS.includes(id)) G.s.tools[id] = true; else G.s.inv[id] = count(id) + n
  if (n > 0) recordGain(G.s, id)
  G.fieldBook?.find(id)
  const first = !G.s.seen[id]; G.s.seen[id] = true
  if (!quiet) toast(first ? `New: ${ITEMS[id].name}!` : `+${n} ${ITEMS[id].name}`, id)
  emit()
}
export function take(id, n = 1) { G.s.inv[id] = Math.max(0, count(id) - n); if (!G.s.inv[id]) delete G.s.inv[id] }
// daily respawn: a spot taken on day d is back on day d+1
export const available = (spotId) => { const d = G.s.taken[spotId]; return d === undefined || d < G.s.day }
export const markTaken = (spotId) => { G.s.taken[spotId] = G.s.day }
// Stage B systems (lazy) hook new mornings here: garden growth, gift + errand reset
export const DAY_HOOKS = []
export function newDay(d) { if (d <= G.s.day) return; G.s.day = d; for (const f of DAY_HOOKS) f(d); toast(`A new morning — Day ${d + 1}. Everything has grown back.`, 'sun', 3600); emit() }
// closing (p null, or the same panel again) also forgets that the journal was opened from the bench
export const setPanel = (p) => { G.ui.panel = G.ui.panel === p ? null : p; if (!G.ui.panel) G.ui.atBench = false; emit() }
// Open the journal book at a place, e.g. openJournal('recipes', { sub: 'food', pick: 'onigiri' }). Only once the Stage C
// chunk is loaded (it draws the book); -> false so callers fall back (the Bag / bench open the old Recipe Book).
export function openJournal(tab, at = {}) {
  if (typeof window === 'undefined' || !window.__scReady) return false
  G.ui.journalAt = { tab, ...at }; G.ui.panel = 'journal'; emit(); return true
}

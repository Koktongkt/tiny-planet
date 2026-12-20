// Boot sequencing + progress reporting to the inline loader in index.html (window.__loader).
// Stages: js -> fonts -> world -> bake -> shaders -> frame -> ready. Each is reported when it really completes.
import { useEffect, useState } from 'react'
import { memory } from './memory/index.js'
import { takeJob } from './memory/scheduler.js'
export const BOOT = { done: {}, bakePlayer: false, marks: {} }
const subs = {}
const t0 = performance.timeOrigin ? 0 : performance.now()
export function bootStage(name, p = 1) {
  window.__loader && window.__loader.stage(name, p)
  if (p >= 1 && !BOOT.done[name]) {
    BOOT.done[name] = true; BOOT.marks[name] = Math.round(performance.now() - t0); window.__loadMarks = BOOT.marks
    memory.stage(name, BOOT.marks[name])
    if (name === 'bakePlayer') BOOT.bakePlayer = true
    ;(subs[name] || []).splice(0).forEach(f => f())
  }
}
export function onBoot(name, f) {
  if (BOOT.done[name]) { f(); return () => {} }
  const l = (subs[name] = subs[name] || []); l.push(f); return () => { const k = l.indexOf(f); if (k >= 0) l.splice(k, 1) }
}
// A loader can be absent in tools/tests. Never require an extra gesture to resume background work.
export function afterReveal(f, w = window) {
  if (!w.document?.getElementById('ld')) { f(); return () => {} }
  w.addEventListener('tp:revealed', f, { once: true })
  return () => w.removeEventListener('tp:revealed', f)
}
// React commits the actual lazy subtree before signaling readiness (not just its Suspense fallback).
export function BootMark({ name }) { useEffect(() => { bootStage(name, 1) }, [name]); return null }
export const nextPaint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))
// Opt-in (?fastboot, or ?fastboot=1). Absent, 0, false and off leave the player path alone.
export function fastBootOn(search = '') {
  const q = new URLSearchParams(search[0] === '?' ? search.slice(1) : search)
  if (!q.has('fastboot')) return false
  const v = q.get('fastboot')
  return v !== '0' && v !== 'false' && v !== 'off'
}
// Both mobile indoor startup and explicit fastboot wait for every critical
// stage. Only the model mounts move to the other side of the reveal.
export function indoorReadyStages({ fastboot = false, oldWorld = false, vegOld = false, gameOn = true } = {}) {
  const stages = ['criticalIdle', 'edgeveg', 'dog', 'villagers', ...(!oldWorld ? ['ground', 'shore'] : []), ...(!vegOld ? ['veg'] : []), ...(gameOn ? ['game', 'talk', 'systems', 'panelsB', 'panelsC', 'worldB', 'season', 'train'] : [])]
  return fastboot ? stages.filter(n => n !== 'villagers') : stages
}
// ?fastboot, loader still up, and the next idle job is a villager (prio >= 0): leave it queued until reveal.
export function deferVillagerBakes({ fastboot, loaderUp, nextPrio }) {
  return !!(fastboot && loaderUp && nextPrio >= 0)
}
// Smoke boots that start indoors (the path that waits on villager bakes). Outdoor, placed and special views stay as given.
const SPECIAL_VIEW = ['orbit', 'detail', 'lineup', 'zone', 'hero', 'charstudio']
export function withFastBoot(qs) {
  const prefixed = qs.startsWith('?') ? qs : (qs ? '?' + qs : '')
  const q = new URLSearchParams(prefixed.startsWith('?') ? prefixed.slice(1) : prefixed)
  const indoor = !SPECIAL_VIEW.includes(q.get('view') || '') && !q.has('nogame') && !q.has('at') && !q.has('out') && !q.has('petsdemo')
  if (!indoor || q.has('fastboot')) return prefixed
  return (prefixed.length > 1 ? prefixed + '&' : '?') + 'fastboot'
}
// The renderer supplies a live distance function only for staged phone starts.
let distance, exiting, urgent = false
export function prepareNearbyFirst(rank, isExiting) {
  distance = rank
  exiting = isExiting
}
export function prioritizeExit() {
  urgent = !!distance && !BOOT.done.villagers
  return urgent
}
// Villagers bake one at a time in idle slots after the first frame (lowest prio first).
const Q = []; let running = false
const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 250 }) : setTimeout(f, 16))
function pump() {
  if (running || !BOOT.done.frame) return; running = true
  const step = () => {
    if (!Q.length || Q[0].prio >= 0) bootStage('criticalIdle', 1)
    if (!Q.length) {
      running = false
      urgent = false
      bootStage('villagers', 1)
      return
    }
    const search = typeof location !== 'undefined' ? location.search : ''
    const loaderUp = typeof document !== 'undefined' && !!document.getElementById('ld')
    if (deferVillagerBakes({ fastboot: !!distance || fastBootOn(search), loaderUp, nextPrio: Q[0].prio })) {
      running = false
      afterReveal(() => pump())
      return
    }
    const job = takeJob(Q, distance)
    job.go()
    // During a covered startup the committed subtree is our readiness
    // signal. Yield to input without waiting for a hidden paint and idle slot.
    const next = () => {
      if ((urgent && exiting()) || (job.mark && window.__loader?.loading && window.__loader.interactive)) setTimeout(step, 0)
      else requestAnimationFrame(() => idle(step))
    }
    if (job.mark) onBoot(job.mark, next); else next()
  }
  idle(step)
}
onBoot('frame', pump)
export function useIdleSlot(prio = 0, mark = null) {
  const [ok, set] = useState(false)
  useEffect(() => { const j = { prio, mark, go: () => set(true) }; Q.push(j); Q.sort((a, b) => a.prio - b.prio); pump(); return () => { const k = Q.indexOf(j); if (k >= 0) Q.splice(k, 1) } }, [])
  return ok
}

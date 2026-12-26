// Touch controls: virtual stick + Jump / Action, one-finger camera drag, pinch zoom.
// Shown on touch / coarse-pointer devices, or forced with ?touch=1 (?touch=0 forces them off).
// The stick feeds PAD (read by stepPlayer next to the keyboard); the buttons send the same key events the
// keyboard would (Space / E), so jumping, gathering, fishing, placing and the bench all share one code path.
// Planet view (V) lives in the phone Menu, in the lazy game HUD, so the pad stays two action buttons + the stick.
// Run is analog: push the stick to the rim and hold briefly.
// The stick and buttons themselves are drawn by touchPad.jsx, which only touch devices download.
import { useEffect } from 'react'
import { q, VIEW } from './common.jsx'
import { emitStick } from './signals.js'
import './touch.css'
import { ZOOM0, zoomStep, ZMIN, ZMAX } from './camInput.js'
const tq = q.get('touch')
export const TOUCH = tq === '1' || (tq !== '0' && typeof matchMedia !== 'undefined' && (matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches)))
export const PAD = { x: 0, y: 0, mag: 0, run: false, active: false }
export const CAM = { yaw: 0, pitch: 0.12, zoom: ZOOM0, zoomAt: -Infinity, drag: false, look: false } // look: a finger / mouse is steering the camera (not the stick; the lazy follow waits for it). yaw: radians the camera orbits by (consumed by the outdoor / indoor camera); pitch / zoom scale the follow camera
if (TOUCH && typeof document !== 'undefined') document.documentElement.classList.add('tp-touch')
export const FLOAT = { id: null } // pointerId the stick owns: the orbit camera ignores that finger's drag
export const SLOP = 8 // px the finger must travel before this counts as a stick drag (and not a tap-to-walk)
export const PADUI = { hideStick: false } // set by the dialogue box: stick unmounts (releasing PAD) while she is talking
export function setHideStick(v) { if (PADUI.hideStick === v) return; PADUI.hideStick = v; emitStick(v) }
// The orbit camera's input. Drag on the canvas (one finger, or the mouse with either button) orbits sideways and tilts up and
// down; two fingers pinch to zoom; the mouse wheel zooms. A drag (or a second finger) cancels the pending tap-to-walk,
// so only clean taps / clicks walk. Photo mode keeps its own wheel.
const photoOn = () => typeof window !== 'undefined' && window.__game?.G?.ui?.lock === 'photo'
export function useTouchCamera(el) {
  useEffect(() => {
    if (!el) return
    if (TOUCH) el.style.touchAction = 'none'
    const pts = new Map(); let start = null, pinch0 = 0, zoom0 = 1, last = null
    const dn = (e) => { if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 1) { start = { x: e.clientX, y: e.clientY, t: performance.now() }; last = { x: e.clientX, y: e.clientY }; CAM.drag = false }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = CAM.zoom; CAM.drag = true; CAM.look = true } }
    const mv = (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size >= 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 10 && d > 0) { CAM.zoom = Math.min(ZMAX, Math.max(ZMIN, zoom0 * pinch0 / d)); CAM.zoomAt = performance.now() } return }
      if (!start) return
      if (!CAM.drag && Math.hypot(e.clientX - start.x, e.clientY - start.y) > (e.pointerType === 'mouse' ? 6 : 10)) CAM.drag = true
      if (CAM.drag && e.pointerId !== FLOAT.id) CAM.look = true
      if (CAM.drag && VIEW.mode === 'follow' && !photoOn() && e.pointerId !== FLOAT.id) { const dx = e.clientX - last.x, dy = e.clientY - last.y; CAM.yaw += dx * 0.008; CAM.pitch = Math.min(1, Math.max(-0.5, CAM.pitch + dy * 0.004)) }
      last = { x: e.clientX, y: e.clientY } }
    const up = (e) => { pts.delete(e.pointerId); if (![...pts.keys()].some(id => id !== FLOAT.id)) CAM.look = false; if (!pts.size) { start = null; setTimeout(() => { CAM.drag = false }, 0) } }
    const wheel = (e) => { if (photoOn()) return; e.preventDefault(); const z = zoomStep(CAM.zoom, e.deltaY, e.deltaMode); if (z !== CAM.zoom) { CAM.zoom = z; CAM.zoomAt = performance.now() } }
    const menu = (e) => e.preventDefault() // right-drag orbits: no context menu on the canvas
    el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('contextmenu', menu)
    return () => { el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); el.removeEventListener('contextmenu', menu) }
  }, [el])
}
// Tap helper for 3D targets: waits for the finger / mouse button to lift and only fires on a clean tap or click (no drag,
// no second finger), so camera drags never walk you somewhere. Only the main mouse button walks or gathers.
export function onTap(e, fn) {
  if (e.button !== 0 || e.isPrimary === false) return
  const { pointerId, clientX, clientY } = e
  const slop = e.pointerType === 'touch' ? SLOP : 6
  const moved = u => Math.hypot(u.clientX - clientX, u.clientY - clientY) > slop
  const listeners = new AbortController()
  const cancel = () => listeners.abort()
  const options = { capture: true, signal: listeners.signal }
  addEventListener('pointerdown', cancel, options)
  addEventListener('blur', cancel, options)
  addEventListener('pointercancel', cancel, options)
  addEventListener('pointermove', u => {
    if (u.pointerId === pointerId && moved(u)) cancel()
  }, options)
  addEventListener('pointerup', u => {
    if (u.pointerId !== pointerId) return
    cancel()
    if (!moved(u) && !CAM.drag && u.timeStamp - e.timeStamp < 600) fn()
  }, options)
}
if (typeof window !== 'undefined') { window.__pad = PAD; window.__cam = CAM }

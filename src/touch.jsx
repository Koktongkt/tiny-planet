// Touch controls: virtual stick + Jump / Action, one-finger camera drag, pinch zoom.
// Shown on touch / coarse-pointer devices, or forced with ?touch=1 (?touch=0 forces them off).
// The stick feeds PAD (read by stepPlayer next to the keyboard); the buttons send the same key events the
// keyboard would (Space / E), so jumping, gathering, fishing, placing and the bench all share one code path.
// Planet view (V) lives in the phone Menu, in the lazy game HUD, so the pad stays two action buttons + the stick.
// Run is analog: push the stick to the rim and hold briefly.
import React, { useEffect, useRef, useState } from 'react'
import { q, VIEW, subscribeView, subscribeStick } from './common.jsx'
import { emitStick, subscribeNear } from './signals.js'
import { G, subscribe } from './game/store.js'
import { TALK } from './talk/state.js'
import './touch.css'
import { ZOOM0, zoomStep, ZMIN, ZMAX, RUN_ON, runNext, stickMayStart, stickVec, STICK_TOP_BAND as TOP_BAND } from './camInput.js'
import { PAD_GL } from './ui/glass/glyphs.js'
const Glyph = ({ id }) => <span className="g-pg" dangerouslySetInnerHTML={{ __html: PAD_GL[id] }} />
const tq = q.get('touch')
export const TOUCH = tq === '1' || (tq !== '0' && typeof matchMedia !== 'undefined' && (matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches)))
export const PAD = { x: 0, y: 0, mag: 0, run: false, active: false }
export const CAM = { yaw: 0, pitch: 0.12, zoom: ZOOM0, zoomAt: -Infinity, drag: false, look: false } // look: a finger / mouse is steering the camera (not the stick; the lazy follow waits for it). yaw: radians the camera orbits by (consumed by the outdoor / indoor camera); pitch / zoom scale the follow camera
const buzz = (ms = 8) => { try { const v = typeof navigator !== 'undefined' ? navigator.vibrate : null; if (typeof v === 'function') v.call(navigator, ms) } catch {} } // iOS Safari has no vibrate; never throw
const key = (type, k, code) => window.dispatchEvent(new KeyboardEvent(type, { key: k, code, bubbles: true, cancelable: true }))
const tapKey = (k, code) => { key('keydown', k, code); setTimeout(() => key('keyup', k, code), 60) }
if (TOUCH && typeof document !== 'undefined') document.documentElement.classList.add('tp-touch')

// Floating glass stick. A touch that starts on the canvas in the left half puts the base under the finger and it stays there: past the
// rim the knob just clamps (camInput.stickVec), the base never follows the thumb. On release it dissolves and a faint hint ring returns to the bottom-left rest spot.
// Everything per-frame is imperative (one rAF while touching, CSS transforms / opacity only), so React never re-renders.
// The stick may only START in the lower-left quadrant (camInput.stickMayStart); the top-left and the whole right side orbit the camera.
// Thresholds (camInput): dead zone 0.12, full walk at 0.9, run at >= RUN_ON held RUN_HOLD_MS, off below RUN_OFF.
const SMOOTH_S = 0.04 // direction smoothing time constant (s): ~120 ms to settle, enough to hide finger jitter
const SLOP = 8 // px the finger must travel before this counts as a stick drag (and not a tap-to-walk)
export const FLOAT = { id: null } // pointerId the stick owns: the orbit camera ignores that finger's drag
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export function Stick({label='Move: touch and drag on the left side, push to the rim to run'}) {
  const base = useRef(), knob = useRef(), arc = useRef()
  useEffect(() => {
    const el = base.current, kn = knob.current, ar = arc.current
    const S = { id: null, bx: 0, by: 0, tx: 0, ty: 0, x0: 0, y0: 0, sx: 0, sy: 0, ms: 0, last: 0, raf: 0, moved: false, runAt: 0, off: { x: 0, y: 0 }, rest: { x: 0, y: 0 }, w: 100, rel: 0, drag: false, q: { a: 1e9, s: 0, o: -1, kx: 1e9, ky: 1e9 } }
    const safe = { t: 0, r: 0, b: 0, l: 0 }
    const measure = () => { // rest centre, base size and safe-area insets; only called when the stick is not in use
      const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'
      document.body.appendChild(pr); const cs = getComputedStyle(pr); safe.t = parseFloat(cs.paddingTop) || 0; safe.r = parseFloat(cs.paddingRight) || 0; safe.b = parseFloat(cs.paddingBottom) || 0; safe.l = parseFloat(cs.paddingLeft) || 0; pr.remove()
      const b = el.getBoundingClientRect(); S.w = b.width; S.rest = { x: b.left + b.width / 2 - S.off.x, y: b.top + b.height / 2 - S.off.y }
    }
    const place = (x, y) => { S.bx = x; S.by = y; S.off = { x: x - S.rest.x, y: y - S.rest.y }; el.style.transform = `translate3d(${S.off.x}px,${S.off.y}px,0)` }
    const setRun = (run) => { if (run === PAD.run) return; if (run) buzz(6); PAD.run = run; el.classList.toggle('run', run) }
    const zero = () => { PAD.x = PAD.y = PAD.mag = 0; PAD.run = false; PAD.active = false }
    const tick = (now) => {
      S.raf = 0; if (S.id == null) return
      const dt = Math.min(0.1, Math.max(0.001, (now - (S.last || now)) / 1000)); S.last = now
      const R = S.w * 0.38 // finger travel to full deflection; the dot (r 11) then still sits inside the 56 px ring
      // The visible base is clamped clear of screen edges. Measure intent from the actual touchdown.
      const dx = S.tx - S.x0, dy = S.ty - S.y0
      if (!S.moved && Math.hypot(dx, dy) > SLOP) { S.moved = true; CAM.drag = true; S.drag = true; buzz(5) }
      const { ux, uy, mag } = stickVec(S.moved ? dx : 0, S.moved ? dy : 0, R)
      const a = 1 - Math.exp(-dt / SMOOTH_S); S.sx += (ux - S.sx) * a; S.sy += (uy - S.sy) * a
      if (Math.hypot(S.sx - ux, S.sy - uy) < 0.004) { S.sx = ux; S.sy = uy }
      S.ms += (mag - S.ms) * a // magnitude is smoothed on its own, so flipping direction at the rim does not read as a drop in deflection
      const m = S.ms; PAD.x = S.sx; PAD.y = S.sy; PAD.mag = m
      if (!PAD.run) { if (m >= RUN_ON) { if (!S.runAt) S.runAt = now } else S.runAt = 0 } // time spent at the rim (camInput.RUN_ON)
      const run = runNext(PAD.run, m, S.runAt ? now - S.runAt : 0); if (run !== PAD.run) { setRun(run); if (!run) S.runAt = 0 }
      // visuals: dot follows the raw finger; the glow arc points where she is heading (smoothed) and grows with deflection
      const q = S.q, kx = Math.round(ux * R * 10) / 10, ky = Math.round(-uy * R * 10) / 10
      if (kx !== q.kx || ky !== q.ky) { q.kx = kx; q.ky = ky; kn.style.transform = `translate3d(${kx}px,${ky}px,0)` }
      const e = clamp((m - 0.12) / 0.83, 0, 1), span = 34 + 96 * e, ang = Math.atan2(-S.sy, S.sx) * 57.2958, op = e < 0.02 ? 0 : Math.min(1, 0.25 + 0.75 * e)
      if (Math.abs(ang - q.a) > 0.6 || Math.abs(span - q.s) > 1.2 || Math.abs(op - q.o) > 0.02) {
        q.a = ang; q.s = span; q.o = op
        const C = 309.45, L = C * span / 360 // circumference of the r = 49.25 ring
        ar.style.strokeDasharray = `${L.toFixed(1)} ${(C - L).toFixed(1)}`; ar.style.transform = `rotate(${(ang - span / 2).toFixed(1)}deg)`; ar.style.opacity = op.toFixed(2)
      }
      S.raf = requestAnimationFrame(tick)
    }
    const release = (instant) => {
      if (S.id == null) return
      S.id = null; FLOAT.id = null; cancelAnimationFrame(S.raf); S.raf = 0
      if (S.drag) setTimeout(() => { CAM.drag = false }, 0)
      S.drag = false; zero(); S.runAt = 0
      el.classList.remove('on', 'run'); el.classList.add('rel') // .rel: dissolve in place, then the hint ring reappears at the rest spot
      clearTimeout(S.rel); S.rel = setTimeout(() => {
        el.style.transform = ''; S.off = { x: 0, y: 0 }; kn.style.transform = ''; ar.style.opacity = '0'; S.q = { a: 1e9, s: 0, o: -1, kx: 1e9, ky: 1e9 }
        el.classList.remove('rel')
      }, instant ? 0 : 240)
    }
    const down = (e) => {
      if (S.id != null) { if (e.pointerId !== S.id && !S.moved) release(true); return } // a second finger before the first moved is a pinch, not a stick
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const t = e.target
      if (!t || t.tagName !== 'CANVAS' || (t.closest && t.closest('.mm-wrap')) || !el.getClientRects().length) return // only the 3D view (not HUD, panels, photo / cooking where the pad is hidden)
      if (!stickMayStart(e.clientX, e.clientY, innerWidth, innerHeight, safe)) return // lower-left quadrant only
      clearTimeout(S.rel); el.classList.remove('rel'); kn.style.transform = ''; ar.style.opacity = '0'; S.q = { a: 1e9, s: 0, o: -1, kx: 1e9, ky: 1e9 }
      measure()
      S.id = FLOAT.id = e.pointerId; S.tx = S.x0 = e.clientX; S.ty = S.y0 = e.clientY; S.sx = S.sy = S.ms = 0; S.moved = false; S.runAt = 0; S.last = 0
      const hw = S.w / 2
      place(clamp(e.clientX, safe.l + hw + 8, innerWidth * 0.5), clamp(e.clientY, safe.t + TOP_BAND, innerHeight - safe.b - hw - 8))
      PAD.active = true; el.classList.add('on')
      S.raf = requestAnimationFrame(tick)
    }
    const move = (e) => { if (e.pointerId === S.id) { S.tx = e.clientX; S.ty = e.clientY } }
    const up = (e) => { if (e.pointerId === S.id) release(false) }
    const off = () => release(true)
    measure()
    const onResize = () => { if (S.id == null) measure() }
    addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    addEventListener('resize', onResize); addEventListener('blur', off); document.addEventListener('visibilitychange', off)
    return () => { // unmounted mid-drag (view toggle / door / dialogue): release the stick
      removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up)
      removeEventListener('resize', onResize); removeEventListener('blur', off); document.removeEventListener('visibilitychange', off)
      clearTimeout(S.rel); cancelAnimationFrame(S.raf); if (S.id != null) { S.id = FLOAT.id = null; zero() }
    }
  }, [])
  return <div className="tp-stick" ref={base} aria-label={label} role="application">
    <div className="tps-disc" />
    <svg className="tps-arc" ref={arc} viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49.25" /><circle cx="50" cy="50" r="49.25" /><circle cx="50" cy="50" r="49.25" /></svg>
    <div className="tps-knob" ref={knob}><i /></div>
  </div>
}
function Btn({ cls, label, icon, onPress, aria, btnRef }) {
  const press = (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add('down'); buzz(10); onPress() }
  const rel = (e) => e.currentTarget.classList.remove('down')
  return <button ref={btnRef} className={'tp-btn paper ' + cls} aria-label={aria || label} onPointerDown={press} onPointerUp={rel} onPointerCancel={rel} onPointerLeave={rel} onContextMenu={e => e.preventDefault()}>
    <span className="ic" aria-hidden="true">{icon}</span></button>
}
// Gather stays faint like Jump and the stick and only lights up (.can: brighter + a soft glow) while something can be gathered or
// talked to (G.near, or a villager in reach: the same cases the E key answers). A class toggle on the button, driven by the game
// store's own change signal (+ the villager one): no React state, nothing per frame.
const canAct = () => !!G.near || (!!TALK.near && !TALK.open)
function ActBtn(props) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    const paint = () => { const on = canAct(); if (el.classList.contains('can') !== on) el.classList.toggle('can', on) }
    paint(); const a = subscribe(paint), b = subscribeNear(paint)
    return () => { a(); b() }
  }, [])
  return <Btn {...props} btnRef={ref} />
}
function RotateHint() {
  const [show, setShow] = useState(false)
  useEffect(() => { const mq = matchMedia('(orientation: portrait) and (max-width: 520px)'); let t; const f = () => { clearTimeout(t); if (mq.matches && !sessionStorage.getItem('tp.rot')) { setShow(true); t = setTimeout(() => setShow(false), 7000) } else setShow(false) }; f(); mq.addEventListener?.('change', f); return () => { clearTimeout(t); mq.removeEventListener?.('change', f) } }, [])
  if (!show) return null
  return <button className="tp-rotate paper" onPointerDown={e => { e.preventDefault(); sessionStorage.setItem('tp.rot', '1'); setShow(false) }}><span aria-hidden="true">⟲</span> Turn your phone sideways for a wider view <small>tap to hide</small></button>
}
// auto-hide: the pad fades to nothing after a few idle seconds and comes back on any touch.
// Faded controls stay hit-testable, so the first touch both reveals them and works (stick / buttons respond at once).
const IDLE_MS = 3500
function useIdleFade() {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!TOUCH) return
    let t
    const arm = () => { clearTimeout(t); t = setTimeout(function tick() { if (PAD.active) { t = setTimeout(tick, 600); return } setIdle(true) }, IDLE_MS) }
    const wake = () => { setIdle(false); arm() }
    arm(); addEventListener('pointerdown', wake, true); addEventListener('touchstart', wake, { capture: true, passive: true })
    return () => { clearTimeout(t); removeEventListener('pointerdown', wake, true); removeEventListener('touchstart', wake, { capture: true }) }
  }, [])
  return idle
}
export const PADUI = { hideStick: false } // set by the dialogue box: stick unmounts (releasing PAD) while she is talking
export function setHideStick(v) { if (PADUI.hideStick === v) return; PADUI.hideStick = v; emitStick(v) }
export function TouchPad() {
  const idle = useIdleFade()
  const [mode, setMode] = useState(VIEW.mode)
  useEffect(() => { const paint = () => setMode(VIEW.mode + (PADUI.hideStick ? ':talk' : '')); const a = subscribeView(paint), b = subscribeStick(paint); return () => { a(); b() } }, [])
  if (!TOUCH) return null
  const walk = mode.startsWith('follow'), talk = mode.endsWith(':talk')
  return <div className={'tp-pad' + (idle ? ' tp-idle' : '')}>
    {walk && !talk && <Stick />}
    <div className="tp-acts">
      {walk && <Btn cls="tp-jump" label="Jump" icon={<Glyph id="jump" />} onPress={() => tapKey(' ', 'Space')} />}
      {walk && <ActBtn cls="tp-act" label="Action" aria="Gather, talk or use" icon={<Glyph id="hand" />} onPress={() => tapKey('e', 'KeyE')} />}
    </div>
    <RotateHint />
  </div>
}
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

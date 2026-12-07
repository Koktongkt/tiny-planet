// Home + pets layer: mounted inside the planet group (3D) and on top of the page (fade overlay).
import React, { Suspense, lazy, useEffect, useRef } from 'react'
import { HOME } from './state.js'
import { Room } from './Room.jsx'
import { useIdleSlot, BootMark } from '../boot.js'
// Build Pip in a startup slot, never on a timer just after the player starts walking.
const Dog = lazy(() => import('../pets/Dog.jsx').then(m => ({ default: m.Dog })))
function LateDog() {
  const ready = useIdleSlot(-0.5, 'dog')
  const on = !HOME.inside || ready
  return on ? <Suspense fallback={null}><Dog /><BootMark name="dog" /></Suspense> : null
}
export { HOME }
export function setupHome(o) { Object.assign(HOME, o) }
export function HomeLayer() { return <><Room /><LateDog /></> }
// The door: the game's opening iris (index.html #ld.out) in black: it closes in on her, then opens out from her in the
// new place, with the same soft 18vmax edge. Room.jsx drives HOME.fade on the start's curve, HOME.irisDir says which way
// it is going and HOME.irisAt follows her. Closing runs the ring from off-screen down past zero until the soft edge has
// covered her too; opening starts at radius 0, as the start does (starting from the covered edge made her fade in
// through the haze first and then get revealed a second time). Sleep, bath and the museum keep the brown iris.
const MASK = 'radial-gradient(circle at var(--ix) var(--iy),transparent var(--r),#000 calc(var(--r) + 18vmax))'
const BROWN = 'radial-gradient(circle at 50% 52%, transparent calc(var(--r, 120%) - 6%), #6b4a3a calc(var(--r, 120%) - 1%), #3b2a22 calc(var(--r, 120%) + 30%))'
export function HomeOverlay() {
  const el = useRef(), door = useRef()
  useEffect(() => { let raf; const f = () => {
    const v = HOME.fade, e = el.current, k = door.current, on = HOME.iris === 'door'
    if (e) { e.style.opacity = !on && v > 0.001 ? 1 : 0; e.style.setProperty('--r', (1 - v) * 120 + '%') }
    if (k) { k.style.opacity = on && v > 0.001 ? 1 : 0; const [x, y] = HOME.irisAt || [0.5, 0.52]; k.style.setProperty('--ix', (x * 100).toFixed(1) + '%'); k.style.setProperty('--iy', (y * 100).toFixed(1) + '%')
      k.style.setProperty('--r', (HOME.irisDir === 'open' ? (1 - v) * 180 : -18 + (1 - v) * 198).toFixed(2) + 'vmax') } // open: 0 -> 180vmax, the start's own range
    raf = requestAnimationFrame(f) }; f(); return () => cancelAnimationFrame(raf) }, [])
  return <>
    <div ref={el} aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 40, opacity: 0, background: BROWN }} />
    <div ref={door} aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 40, opacity: 0, background: '#000', WebkitMask: MASK, mask: MASK }} />
  </>
}

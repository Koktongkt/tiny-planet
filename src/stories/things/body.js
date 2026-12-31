// What every deed in a story uses: turn to a thing, let the camera look that way for a while, lift something, say what she finds.
import { G, emit, toast } from '../../game/store.js'
import { R } from '../../world.js'

export const later = (fn, s) => setTimeout(fn, s * 1000)
export const paper = o => { G.ui.paper = o; G.ui.panel = 'paper'; emit() }
/** what it says afterwards: one line passes by, more than that is worth a card */
export const tell = (step, icon) => { if (Array.isArray(step.tell)) paper({ tell: step.tell }); else if (step.tell) toast(step.tell, icon, 4200) }
/** she turns to it, and for a while the camera looks that way too */
export const face = n => { const P = window.__player; P.target = null; if (P.n.distanceTo(n) * R > .03) P.fwd.copy(n).addScaledVector(P.n, -n.dot(P.n)).normalize() }
export const watch = (shot, s) => { window.__camBehind?.(); window.__camShot = shot; later(() => { if (window.__camShot === shot) window.__camShot = null }, s) }
/** what is lifted now, and until when: Finds.jsx opens it */
export const FOUND = { place: null, until: 0 }
export const lift = (place, s) => { FOUND.place = place; FOUND.until = performance.now() + s * 1000 }
export const LOW = { back: .5, side: .34, up: .46, ahead: .36, lookUp: .06, fov: 34 }, UP = { back: 1.05, side: .5, up: .42, ahead: .85, lookUp: 1.02, fov: 34 }, PORCH = { back: .62, side: -.3, up: .24, ahead: .5, lookUp: .12, fov: 36 }, DOOR = { back: 1.4, side: .45, up: .44, ahead: .3, lookUp: -.04, fov: 42 }

// The toadstool glade's daily picking: which bonnets and shelf mushrooms are still there, and the ring dust that only settles at night.
// Pure rules over the save's `taken` record (key -> day), so there are no new save fields. A new morning brings everything back.
// Guide: docs/toadstool-glade.md.
const KEY = { bonnet: (i) => `glade-bonnet-${i}`, shelf_mushroom: (i) => `glade-shelf-${i}`, ring_dust: () => 'glade-dust' }
/** is this one still there today? */
export const ready = (taken, item, i, day) => taken[KEY[item](i)] !== day
export function pick(taken, item, i, day) { if (!ready(taken, item, i, day)) return false; taken[KEY[item](i)] = day; return true }

export const DUST_FROM = .5 // how dark it must be (T.night)
export const dustReady = (taken, day, night) => night > DUST_FROM && ready(taken, 'ring_dust', 0, day)
/** how brightly the ring shines, 0..1: dark by day, softly at night, brightest while she stands inside. `near` is 0..1 */
export const shine = (evening, near) => evening * (.72 + .28 * near)

// Mr. Tanabe's own idle actions, posed on top of the shared life layer (life.js runs first; these add to the same bones).
// His feel (KT): a hard-working, punctual and reliable postman, someone you can ask for help.
//   watch  takes a pocket watch from his breast pocket, holds it up and checks the time, a satisfied little nod
//          ("right on time"), puts it back
//   post   reaches into the satchel at his left hip (the R arm's side) for a bundle of letters, leafs through them with the other hand,
//          taps them square, and puts them back
//   bow    the player comes near (App's walker bumps st.greetN): touches the brim of his cap and gives a small, polite bow
// Everything is additive and fades in and out with the fidget envelope. L.watch and L.post (0..1) scale his props
// in and out (ChibiTanabe.jsx).
import { envelope, triggerBlink } from '../../animation/lifeCore.js'

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const bump = (k, n) => Math.max(0, Math.sin(k * Math.PI * n))

export function startGesture(L, g) { L.fid = g; L.fu = 0; L.fidPrev = g; L.fidN = L.P.fidgetEvery[0] + 2 }

/** run after lifeStep: poses his own fidgets and the greeting, and how far his props are out (L.watch, L.post 0..1) */
export function tanabeActs(L, B, st, dt) {
  const FID = L.P.fidgets, idleOk = (st.move || 0) < 0.2
  L.watch = 0; L.post = 0
  // a greeting waits (up to 1.5 s) for him to come to a stop, then he bows
  if (st.greetN && st.greetN !== L.greetSeen) { L.greetSeen = st.greetN; L.bowWant = 1.5 }
  if (L.bowWant > 0) { L.bowWant -= dt; if (idleOk && st.act !== 'sit') { L.bowWant = 0; startGesture(L, 'bow'); triggerBlink(L.blink) } }
  if (!L.fid || !idleOk) return
  const d = FID[L.fid]; if (!d) return
  const u = L.fu, k = u / d
  if (L.fid === 'watch') {
    const e = envelope(u, d, 0.3)
    // to the breast pocket and back (the right hand crosses to his left chest), then the watch held up in front to read
    const pocket = bump(sst(0, 0.2, k), 1) + bump(sst(0.74, 0.96, k), 1), view = sst(0.16, 0.3, k) * (1 - sst(0.7, 0.84, k))
    B.upR.rotation.x -= (0.45 * pocket + 0.75 * view) * e; B.upR.rotation.z -= (0.55 * pocket + 0.35 * view) * e
    B.foR.rotation.x -= (1.35 * pocket + 1.05 * view) * e; B.foR.rotation.y += 0.4 * view * e // the hand in front of his chest, the dial turned up to his face
    B.chest.rotation.y -= 0.06 * view * e
    // reads it: head down a touch, eyes on the dial; then a small, satisfied nod and a pleased squint
    const nod = bump(sst(0.46, 0.66, k), 1) * e
    B.head.rotation.x += 0.12 * view * e + 0.12 * nod; L.gy = -0.75 * view * e; L.gx = -0.25 * view * e
    if (u - dt < d * 0.32 && u >= d * 0.32) triggerBlink(L.blink)
    L.mood = nod > 0.2 ? 'happy' : 'focus'; L.squint = Math.max(L.squint || 0, 0.5 * nod)
    L.watch = sst(0.12, 0.2, k) * (1 - sst(0.8, 0.88, k))
  } else if (L.fid === 'post') {
    const e = envelope(u, d, 0.35)
    // the hand on the bag's side (R: the satchel hangs at his left hip, the R arm's side) dips into it at both ends
    const bag = bump(sst(0, 0.18, k), 1) + bump(sst(0.82, 1, k), 1), hold = sst(0.14, 0.28, k) * (1 - sst(0.74, 0.88, k))
    B.upR.rotation.x += 0.12 * bag * e; B.upR.rotation.z += 0.12 * bag * e; B.foR.rotation.x -= 0.35 * bag * e; B.chest.rotation.y -= 0.12 * bag * e
    // the bundle held in front of his middle in that hand; the other hand thumbs through it, three letters, then both tap it square
    const leaf = Math.max(0, Math.sin((k - 0.3) / 0.34 * Math.PI * 3)) * sst(0.3, 0.36, k) * (1 - sst(0.6, 0.66, k)), tap = bump(sst(0.64, 0.74, k), 2)
    B.upR.rotation.x -= 0.35 * hold * e; B.upR.rotation.z -= 0.78 * hold * e; B.foR.rotation.x -= 1.35 * hold * e
    // the other hand thumbs through them; elbows in, and the upper-arm twist swings the bent forearm across his front, so the
    // hands meet in front of his middle (his arms angle out at rest: a bigger z only lifts them)
    B.upL.rotation.x -= (0.35 * hold + 0.08 * leaf) * e; B.upL.rotation.z += 0.85 * hold * e; B.upL.rotation.y += 0.8 * hold * e
    B.foL.rotation.x -= (1.4 * hold + 0.2 * leaf) * e; B.foL.rotation.y -= 0.35 * leaf * e
    B.foL.rotation.x += 0.12 * tap * e; B.foR.rotation.x += 0.12 * tap * e
    B.head.rotation.x += 0.16 * hold * e; B.chest.rotation.x += 0.03 * hold * e; L.gy = -0.85 * hold * e - 0.4 * bag * e; L.gx = -0.35 * bag * e
    L.mood = 'focus'; if (k > 0.66 && k < 0.78) L.mood = 'happy' // all in order
    L.post = sst(0.1, 0.18, k) * (1 - sst(0.86, 0.94, k))
  } else if (L.fid === 'bow') {
    const e = envelope(u, d, 0.2)
    // the right hand up to the cap's brim and back down; the bow happens while the hand is up
    const brim = sst(0, 0.22, k) * (1 - sst(0.66, 0.86, k)), bow = sst(0.2, 0.38, k) * (1 - sst(0.56, 0.76, k))
    B.upR.rotation.x -= 1.75 * brim * e; B.upR.rotation.z -= 0.38 * brim * e; B.foR.rotation.x -= 1.5 * brim * e; B.foR.rotation.z -= 0.2 * brim * e // forward and in, to the front of the visor
    B.root.rotation.x += 0.1 * bow * e; B.chest.rotation.x += 0.2 * bow * e; B.head.rotation.x += 0.08 * bow * e
    B.thL.rotation.x -= 0.08 * bow * e; B.thR.rotation.x -= 0.08 * bow * e // the hips sit back a little to balance
    L.mood = 'happy'; L.fsq = Math.max(L.fsq || 0, 0.8 * bow * e); L.blush = Math.max(L.blush || 0, 0.3 * bow * e)
  }
}

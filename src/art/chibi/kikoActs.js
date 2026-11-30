// Kiko's own work poses, applied through the character's ext.act hook (GhibliPerson: cfg.ext.act(a, B, mix, st, t, w)).
// mix(bone, axis, value) blends a rotation towards value by the act's weight, so weight 0 leaves the rig untouched.
// Conventions on this rig: up*.rotation.x < 0 swings an arm forward, fo*.rotation.x < 0 bends the elbow, chest/root
// rotation.x > 0 leans forward, head rotation.x > 0 looks down. Plain JS (tested in node).

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ---- knead: push the dough away with the heels of both hands, fold it back towards her, give it a quarter turn ----
export const KNEAD_CYCLE = 1.8 // seconds per push-fold-turn
export function knead(B, mix, t) {
  const k = (t % KNEAD_CYCLE) / KNEAD_CYCLE
  // push 0 -> 1 over the press (weight goes in), back to 0 through the fold; turn is a little shoulder twist at the end
  const press = sst(0.04, 0.42, k), fold = sst(0.5, 0.78, k), turn = sst(0.78, 0.9, k) * (1 - sst(0.9, 1, k))
  const push = press * (1 - fold)
  mix(B.root, 'x', 0.10 + 0.05 * push)
  mix(B.chest, 'x', 0.22 + 0.16 * push - 0.05 * fold * (1 - fold) * 4)
  mix(B.chest, 'y', 0.12 * turn)
  mix(B.head, 'x', 0.30 + 0.05 * push) // eyes on the dough
  mix(B.head, 'y', -0.05 * turn)
  for (const [s, sd] of [['L', -1], ['R', 1]]) {
    mix(B['up' + s], 'x', -(0.78 + 0.34 * push)) // reach further on the press
    mix(B['up' + s], 'z', -sd * (0.30 + 0.06 * push)) // hands in towards the middle, onto the dough
    mix(B['fo' + s], 'x', -(0.95 - 0.5 * push + 0.25 * fold * (1 - fold) * 4)) // straighten into the press, curl to fold
  }
  return { push, mood: 'focus' }
}

// ---- sell: reach into the basket, lift a bun, hold it out to the square with both hands and a warm smile and a nod,
// put it back; then wait with her hands clasped in front of her apron, swaying gently, until the next offer ----
export const SELL_CYCLE = 8
export function sell(B, mix, t) {
  const k = (t % SELL_CYCLE) / SELL_CYCLE
  const reach = sst(0.0, 0.08, k) * (1 - sst(0.12, 0.2, k)) + sst(0.6, 0.66, k) * (1 - sst(0.68, 0.74, k)) // into the basket
  const bun = sst(0.11, 0.15, k) * (1 - sst(0.66, 0.69, k)) // a bun in her hand from the lift until it is back
  const offer = sst(0.16, 0.26, k) * (1 - sst(0.54, 0.62, k)) // both hands out to the square
  const wait = 1 - Math.max(reach, offer), sway = Math.sin(t * 1.3)
  const nod = offer * Math.max(0, Math.sin((k - 0.3) * Math.PI * 7)) * sst(0.3, 0.36, k) * (1 - sst(0.48, 0.52, k))
  mix(B.root, 'x', 0.10 * reach + 0.02 * offer)
  mix(B.root, 'z', 0.025 * sway * wait)
  mix(B.chest, 'x', 0.26 * reach + 0.06 * offer)
  mix(B.chest, 'y', 0.06 * sway * wait)
  mix(B.head, 'x', 0.32 * reach - 0.04 * offer + 0.12 * nod)
  mix(B.head, 'z', -0.05 * sway * wait)
  // right hand: down into the basket, then up and out; left hand joins it under the bun for the offer
  mix(B.upR, 'x', -(0.55 * reach + 1.05 * offer + 0.35 * wait))
  mix(B.upR, 'z', -0.18 * offer - 0.22 * wait)
  const hold = bun * (1 - offer) // carrying the bun between basket and offer: forearms stay up under it
  mix(B.foR, 'x', -Math.min(1.5, 0.25 * reach + 0.85 * offer + 1.15 * wait + 0.6 * hold))
  mix(B.upL, 'x', -(0.15 * reach + 1.0 * offer + 0.35 * wait))
  mix(B.upL, 'z', 0.2 * offer + 0.22 * wait)
  mix(B.foL, 'x', -Math.min(1.5, 0.5 * reach + 0.95 * offer + 1.15 * wait + 0.6 * hold))
  // a closed smile while she works the basket; the mouth opens as she offers ('Fresh bread!')
  return { bun: bun < 0.001 ? 0 : bun, mood: offer > 0.5 ? 'excited' : 'happy' }
}

// ---- call customers: lean in, left hand cupped beside the mouth calling out, then the right hand beckons them over ----
export const CALL_DUR = 3.2
export function call(B, mix, t) {
  const k = Math.min(1, Math.max(0, t / CALL_DUR))
  const cupW = sst(0.02, 0.14, k) * (1 - sst(0.5, 0.62, k)), beck = sst(0.48, 0.6, k) * (1 - sst(0.9, 1, k))
  const flick = beck * (0.5 + 0.5 * Math.sin(t * 9)) // the beckoning curl of the hand, twice a second-ish
  mix(B.chest, 'x', 0.10 * cupW - 0.03 * beck); mix(B.head, 'x', -0.08 * cupW); mix(B.head, 'y', -0.12 * cupW)
  mix(B.upL, 'x', -1.15 * cupW); mix(B.upL, 'z', 0.75 * cupW); mix(B.foL, 'x', -1.5 * cupW); mix(B.foL, 'y', 0.5 * cupW) // hand in, up by her mouth
  mix(B.head, 'z', 0.08 * cupW)
  mix(B.upR, 'x', -0.85 * beck); mix(B.upR, 'z', -0.15 * beck); mix(B.foR, 'x', -(0.35 + 0.9 * flick) * beck)
  return { mood: 'excited' }
}

// ---- happy wave: both arms up and out beside the hair, hands waving out of phase, a little lift onto her toes ----
export const WAVE2_DUR = 2.6
export function wave2(B, mix, t) {
  const k = Math.min(1, Math.max(0, t / WAVE2_DUR)), up = sst(0.0, 0.18, k) * (1 - sst(0.82, 1, k))
  const wl = Math.sin(t * 8.5), wr = Math.sin(t * 8.5 + 1.4), hop = Math.max(0, Math.sin(t * 8.5 * 0.5)) * up
  // the template's yawn reach (arms 1.75 up and out, forearms bent up 0.6 beside the hair), hands waving about that bend
  mix(B.upL, 'z', -1.7 * up); mix(B.upR, 'z', 1.7 * up)
  mix(B.upL, 'x', -0.45 * up); mix(B.upR, 'x', -0.45 * up)
  mix(B.foL, 'z', (-0.6 + 0.4 * wl) * up); mix(B.foR, 'z', (0.6 - 0.4 * wr) * up)
  mix(B.head, 'z', 0.06 * Math.sin(t * 4.25) * up); mix(B.head, 'x', -0.06 * up)
  return { mood: 'excited', lift: 0.004 * hop }
}

// ---- chat: nods now and then, an open right hand that rises with the talk, a warm lean in ----
export function chat(B, mix, t) {
  const talk = Math.max(0, Math.sin(t * 1.25)), nod = Math.max(0, Math.sin(t * 2.6)) ** 3
  mix(B.chest, 'x', 0.05); mix(B.head, 'x', 0.04 + 0.1 * nod); mix(B.head, 'z', 0.06 * Math.sin(t * 0.5))
  mix(B.upR, 'x', -(0.3 + 0.45 * talk)); mix(B.upR, 'z', -0.12 * talk); mix(B.foR, 'x', -(0.9 + 0.35 * talk))
  mix(B.upL, 'x', -0.25); mix(B.foL, 'x', -1.05); mix(B.upL, 'z', 0.2) // the other hand resting at her apron
  return { mood: talk > 0.75 ? 'excited' : 'happy' } // the mouth opens on the talking beats, a closed smile between
}

// ---- greet: out in front of her tables: look around the square, call customers, wave happily; then again ----
export const GREET_CYCLE = 4 + CALL_DUR + 2 + WAVE2_DUR + 1.5
export function greet(B, mix, t) {
  const u = t % GREET_CYCLE
  if (u < 4) { const l = Math.sin((u / 4) * Math.PI * 2); mix(B.head, 'y', 0.55 * l); mix(B.chest, 'y', 0.15 * l); return { part: 'look', mood: 'happy', lift: 0 } }
  if (u < 4 + CALL_DUR) return { part: 'call', lift: 0, ...call(B, mix, u - 4) }
  if (u < 6 + CALL_DUR) return { part: 'look', mood: 'happy', lift: 0 }
  if (u < 6 + CALL_DUR + WAVE2_DUR) return { part: 'wave', ...wave2(B, mix, u - 6 - CALL_DUR) }
  return { part: 'look', mood: 'happy', lift: 0 }
}

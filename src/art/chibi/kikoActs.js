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
  return { bun: bun < 0.001 ? 0 : bun, mood: 'happy' }
}

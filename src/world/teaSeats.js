// Who has which of the tea house's two stools (world/teaHouse.js teaSeats: 0 the left stool, 1 the right). The player
// may sit on either; a villager on a tea break heads for one (the right by default), switches to the other if the
// player sits down there first, and waits by the table if both are taken. A villager already sitting keeps the
// stool, and the player can't sit there. No three.js here: indices and keys only (tests/unit/tea-house.test.mjs).
export const TEA = {
  player: -1,          // the stool the player sits on (-1: none); App.jsx/World.jsx keep it in step with P.marketSeat
  guests: new Map(),   // villager key -> {i: stool, sat: sitting on it yet}
  order: null,         // the player asked for tea: {stage: 'asked' | 'pouring', age}
  sip: null,           // the player is drinking it: {t} (seconds of game time)
}
export const TEA_SIP_DUR = 4.6

const heldBy = (i, key) => TEA.player === i || [...TEA.guests].some(([k, g]) => k !== key && g.i === i)
/** the stool villager `key` should go to (or -1: wait); `sitting` once they have arrived and sat down */
export function guestStool(key, sitting, pref = 1) {
  const cur = TEA.guests.get(key)
  if (cur && (cur.sat || !heldBy(cur.i, key))) { if (sitting) cur.sat = true; return cur.i }
  for (const i of [pref, 1 - pref]) if (!heldBy(i, key)) { TEA.guests.set(key, {i, sat: false}); return i }
  TEA.guests.delete(key)
  return -1
}
/** the villager has left the tea house (or never came) */
export function guestGone(key) { TEA.guests.delete(key) }
/** can the player sit on stool i: free, or a villager is only on the way there (they will take the other) */
export function playerMaySit(i) {
  return TEA.player < 0 && ![...TEA.guests.values()].some(g => g.i === i && g.sat)
}
export function setPlayerStool(i) {
  if (i !== TEA.player) { TEA.order = null; TEA.sip = null }
  TEA.player = i
}
/** F at the stool: ask Shizuka for tea (once at a time) */
export function orderTea() {
  if (TEA.player < 0 || TEA.order || TEA.sip) return false
  TEA.order = {stage: 'asked', age: 0}
  return true
}
if (typeof window !== 'undefined') window.__tea = TEA // debug: who has which stool

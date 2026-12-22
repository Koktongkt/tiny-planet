// The bee farm's daily work: what is ready today and what a try gives. Pure rules over the save's `taken` record (spot id -> day), so
// there are no new save fields. A result is fixed for its day, tree and try: leaving and coming back never rerolls it. Guide: docs/bee-farm.md.
// KT, 22 Dec 2026: fruit by chance, with only a few tries per tree each day, so persimmons never pile up.
export const TREE_COUNT = 5, TRIES = 3, FRUIT_CHANCE = .25 // at most 15 shakes a day, under 4 persimmons on average
export const HIVE_COUNT = 3, JAR_COINS = 3

const hash = (x) => { x = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0 }
const key = (i, k) => `farm-tree-${i}-${k}`, fruitKey = (i, k) => `farm-fruit-${i}-${k}`, hiveKey = (h) => `farm-hive-${h}`, TABLE = 'farm-table'

// ---------- shaking the persimmons ----------
/** does try k (0..TRIES-1) at tree i drop a persimmon on this day? */
export const dropsFruit = (i, k, day) => hash(hash(day * 97 + i * 13 + 5) + k * 7919) / 4294967296 < FRUIT_CHANCE
export function triesLeft(taken, i, day) { let n = 0; for (let k = 0; k < TRIES; k++) if (taken[key(i, k)] !== day) n++; return n }
/** use up one try: { k, fruit, left } or null when the tree is resting until tomorrow */
export function shake(taken, i, day) {
  for (let k = 0; k < TRIES; k++) if (taken[key(i, k)] !== day) { taken[key(i, k)] = day; return { k, fruit: dropsFruit(i, k, day), left: triesLeft(taken, i, day) } }
  return null
}
/** today's fallen persimmons still lying in the grass: [{ i, k }]. They survive a reload and are cleared away overnight */
export function fallen(taken, day) {
  const out = []
  for (let i = 0; i < TREE_COUNT; i++) for (let k = 0; k < TRIES; k++) if (taken[key(i, k)] === day && dropsFruit(i, k, day) && taken[fruitKey(i, k)] !== day) out.push({ i, k })
  return out
}
export function pickFruit(taken, i, k, day) { if (!fallen(taken, day).some(f => f.i === i && f.k === k)) return false; taken[fruitKey(i, k)] = day; return true }

// ---------- honey: one hive fills each day, in turn, and keeps its jar until she comes ----------
const lastFill = (h, day) => day - (((day - h) % HIVE_COUNT) + HIVE_COUNT) % HIVE_COUNT // the latest day hive h filled (negative: not yet)
export function hiveReady(taken, h, day) { const f = lastFill(h, day), t = taken[hiveKey(h)]; return f >= 0 && (t === undefined || t < f) }
export function takeHoney(taken, h, day) { if (!hiveReady(taken, h, day)) return false; taken[hiveKey(h)] = day; return true }

// ---------- the honey table: a jar left today is coins tomorrow ----------
/** 'empty' | 'jar' (left today) | 'coins' (sold, waiting for her however long) */
export const tableState = (taken, day) => { const t = taken[TABLE]; return t === undefined ? 'empty' : t < day ? 'coins' : 'jar' }
export function leaveJar(taken, day) { if (tableState(taken, day) !== 'empty') return false; taken[TABLE] = day; return true }
export function takeCoins(taken, day) { if (tableState(taken, day) !== 'coins') return 0; delete taken[TABLE]; return JAR_COINS }

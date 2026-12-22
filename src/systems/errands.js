// Daily errands board (Stage B, contract v2). Pure + deterministic per day, so a reload shows the same notes.
// Errand: { id, npcId, wants: [{itemId, count}], reward: {itemId?, coins?, hearts?}, day, accepted, done }
const POOL = [ // [npcId, wants, reward] — things you can find on the planet; later days add garden crops
  ['baker', [['berries', 4]], { coins: 2, hearts: 0.5 }],
  ['fisherman', [['reed', 3]], { itemId: 'seedpack', hearts: 0.5 }],
  ['grandma', [['wool', 1], ['flower', 2]], { coins: 3, hearts: 0.5 }],
  ['scholar', [['shard', 2]], { coins: 3, hearts: 0.5 }],
  ['toddler', [['acorn', 3]], { itemId: 'seedpack', hearts: 0.5 }],
  ['cook', [['mushroom', 3]], { coins: 2, hearts: 0.5 }],
  ['farm wife', [['flower', 3]], { itemId: 'seedpack', hearts: 0.5 }],
  ['angler', [['clay', 2]], { coins: 2, hearts: 0.5 }],
  ['old lady', [['herbs', 3]], { coins: 2, hearts: 0.5 }],
  ['cap boy', [['pinecone', 3]], { coins: 1, hearts: 0.5 }],
  ['yukata lady', [['tea', 2]], { coins: 3, hearts: 0.5 }],
  ['postman', [['wood', 3]], { coins: 2, hearts: 0.5 }],
]
const LATER = [ // from day 2 on: crops and crafted things
  ['cook', [['turnip', 1], ['carrot', 1]], { coins: 4, hearts: 1 }],
  ['farmer', [['carrot', 2]], { itemId: 'skyseed', hearts: 1 }],
  ['baker', [['skyberry', 2]], { coins: 5, hearts: 1 }],
  ['grandpa', [['pine_tea', 1]], { coins: 3, hearts: 1 }],
  ['baker', [['honey', 1]], { coins: 4, hearts: 1 }], // from the bee farm
  ['grandma', [['honey', 1]], { coins: 4, hearts: 1 }],
]
const hash = (x) => { x = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0 }
// A villager who already likes the plain dish. At most one perfect note, and not on day 0.
const FITS = [['cook', 'soup'], ['baker', 'acorn_cookie'], ['grandma', 'teacup'], ['grandpa', 'pine_tea'], ['fisherman', 'grilledfish'], ['mother', 'soup']]
export function perfectWant(day) {
  if (day < 2 || hash(day * 17 + 11) % 4 !== 0) return null
  const [npcId, plain] = FITS[hash(day * 13 + 1) % FITS.length]
  return { npcId, itemId: plain + '_perfect' }
}
export function errandsFor(day) {
  const pool = day >= 2 ? POOL.concat(LATER) : POOL, n = day === 0 ? 1 : 2, out = [], used = new Set()
  const perfect = perfectWant(day)
  if (perfect) { used.add(perfect.npcId); out.push({ id: `e${day}-p`, npcId: perfect.npcId, wants: [{ itemId: perfect.itemId, count: 1 }], reward: { coins: 4, hearts: 1 }, day, accepted: false, done: false }) }
  for (let k = 0, i = out.length; out.length < n && k < 20; k++) {
    const pick = pool[hash(day * 31 + k) % pool.length]; if (used.has(pick[0])) continue; used.add(pick[0])
    out.push({ id: `e${day}-${i++}`, npcId: pick[0], wants: pick[1].map(([itemId, count]) => ({ itemId, count })), reward: { ...pick[2] }, day, accepted: false, done: false })
  }
  return out
}
// a new day pins up new notes (yesterday's unfinished ones are taken down)
export function rollDay(errands, day) { if (errands.day === day) return false; errands.day = day; errands.list = errandsFor(day); return true }
// The morning after the museum's last case fills, the board says so once. Same day stays quiet.
export function pinHallMention(errands, museum, day) {
  if (!museum || museum.full == null || museum.told != null || !(day > museum.full)) return false
  museum.told = day
  errands.list = [{ id: 'hall-' + day, npcId: 'scholar', mention: 'Every case in the museum is full. Professor Hoshino asked the board to say so, just this once.', wants: [], reward: {}, day, accepted: true, done: false }, ...errands.list]
  return true
}
export function accept(errands, id) { const e = errands.list.find(x => x.id === id); if (!e || e.accepted || e.done) return false; e.accepted = true; return true }
export const canDeliver = (e, inv) => !!e && e.accepted && !e.done && e.wants.every(w => (inv[w.itemId] || 0) >= w.count)
// takes the items from inv (mutates) and returns the reward, or null
export function deliver(errands, id, inv) {
  const e = errands.list.find(x => x.id === id); if (!canDeliver(e, inv)) return null
  for (const w of e.wants) { inv[w.itemId] -= w.count; if (!inv[w.itemId]) delete inv[w.itemId] }
  e.done = true
  // Journal: finished favours outlive the daily reset (newest first, the last LOG_MAX)
  errands.log = [{ npcId: e.npcId, wants: e.wants, reward: e.reward, day: e.day }, ...(errands.log || [])].slice(0, LOG_MAX)
  return e.reward
}
export const LOG_MAX = 20

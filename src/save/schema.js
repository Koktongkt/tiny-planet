// Save schema + ordered migrations. Pure (no DOM), so node unit tests can import it.
import { MILESTONES } from '../systems/friendship.js'
import { moveDecor } from './homeMove.js'
import { personal } from '../home/personal.js'
// Every save carries an explicit `v`. A save without `v` is a v1 save (the original Gather & Craft format).
// To change the format: bump SAVE_VERSION, add one step to MIGRATIONS (from = old version), and extend fresh().
import { newRecords } from '../ui/bag/records.js'
import { tidy } from '../stories/tidy.js'
export const SAVE_VERSION = 15
export const TAU = Math.PI * 2
// clock phase (rot.a) the game starts at: 0 = noon, so 0.4 is early afternoon
import { START_PHASE } from '../time/presets.js'
export { START_PHASE }
// day index the sun angle implies; the same formula the Clock uses
export const dayFromPhase = (a) => Math.max(0, Math.floor((a + Math.PI / 2) / TAU))

// v3 (Stage B): garden plots, friends (npcId -> Friend), today's errands, timed food buffs, settings. The systems that use
// them (src/systems) are lazy; here only the shape lives. `day` in garden/friends/errands = the last in-game day applied.
const SET = () => ({ volume: 0.8, music: 0.7, sfx: 0.8, muted: false, textScale: 1, autoCook: false })
const B3 = (day = 0) => ({ garden: { day, plots: [] }, friends: { day, list: {} }, errands: { day: -1, list: [], log: [] }, buffs: [], settings: SET() })
// v4 (Stage C): fish species log, journal (forage + relics), museum donations, photo album metadata, train rides,
// tutorial progress, ruins dig spots. Seasons + weather are derived from the clock, so they need no fields.
const C4 = (day = 0) => ({ fish: {}, journal: { forage: {}, relics: {} }, museum: { donated: {} }, photos: { list: [] }, train: { rides: 0 }, tutorial: { done: {}, dismissed: day > 0, open: null }, dig: { taken: {} } })
// v5 (Stage E): energy 0–100. The bicycle, once crafted, lives in tools.bike (no extra field).
const E5 = () => ({ energy: 100 })
// v6 (Stage F): settings.autoCook. Perfect dishes are bag ids (`soup_perfect`), not a separate field.
// v7 (in-world prompts): hints, per item { n: pickups, day: last pickup day } for the pickup chip reminders.
export const fresh = () => ({ v: SAVE_VERSION, satchel: newRecords(), personal: personal(), inv: {}, seen: {}, tools: {}, placed: [], unlocked: {}, taken: {}, day: 0, crafted: 0, clock: { a: START_PHASE }, ...B3(), ...C4(), ...E5(), stories: {}, hints: {} })

// each step takes a save of version `from` and returns one of version `from + 1`
export const MIGRATIONS = [
  { from: 1, up: (s) => {
    // v2: explicit version + persisted clock. v1 saves only had `day`; resume on that day at the start phase.
    const day = Number.isFinite(s.day) && s.day > 0 ? Math.floor(s.day) : 0
    return { ...s, day, clock: { a: START_PHASE + day * TAU } }
  } },
  // v3: Stage B daily loop. Old saves start them empty on the day they're on (no catch-up growth, errands roll today)
  { from: 2, up: (s) => ({ ...B3(Number.isFinite(s.day) && s.day > 0 ? Math.floor(s.day) : 0), ...s }) },
  // v4: Stage C collections start empty; a save already past day 0 skips the first-day tutorial note
  { from: 3, up: (s) => ({ ...C4(Number.isFinite(s.day) && s.day > 0 ? Math.floor(s.day) : 0), ...s }) },
  // v5: Stage E energy. A value already on the blob (a newer field written early) is kept, then clamped below.
  { from: 4, up: (s) => ({ ...s, energy: Number.isFinite(s.energy) ? s.energy : 100 }) },
  // v6: auto-cook defaults off. An explicit true on the blob is kept. Perfect-dish ids already live in inv.
  { from: 5, up: (s) => {
    const prev = s.settings && typeof s.settings === 'object' ? s.settings : {}
    return { ...s, settings: { ...prev, autoCook: prev.autoCook === true } }
  } },
  // v7: pickup chip reminders start empty (every item shows its chip for its first pickups again)
  { from: 6, up: (s) => ({ ...s, hints: {} }) },
  // v8: the world rework moved her house; outdoor decor keeps its place around it. Garden plots are indexed and dig
  // sites keep their indices, so neither changes.
  { from: 7, up: (s) => ({ ...s, placed: moveDecor(s.placed) }) },
  { from: 8, up: s => ({ ...s, personal: personal() }) },
  { from: 9, up: s => ({ ...s, satchel: newRecords() }) },
  // v11: the rope bridge and its picnic are gone. Whoever built it gets the materials back, and the chest's gifts too if
  // they never opened it.
  { from: 10, up: s => {
    const { chest, ...rest } = s, { bridge, ...unlocked } = isObj(s.unlocked) ? s.unlocked : {}, { bridgekit, ...seen } = isObj(s.seen) ? s.seen : {}
    const inv = { ...(isObj(s.inv) ? s.inv : {}) }
    if (bridge) for (const [id, n] of [['wood', 6], ['reed', 6], ['stone', 4], ...(chest ? [] : [['skyseed', 1], ['crystal', 3]])]) inv[id] = (Number.isFinite(inv[id]) ? inv[id] : 0) + n
    return { ...rest, inv, seen, unlocked }
  } },
  // v12: a friend may hold `chats`, what they remember of their talks with her (talk/chats/pick.js). Nobody remembers any yet.
  { from: 11, up: s => s },
  // v13: how far she is in the villagers' stories (stories/rules.js). Nobody has begun one yet.
  { from: 12, up: s => ({ ...s, stories: {} }) },
  // v14: keep the existing plan as the first bookmark. Quest selection stays in errands.
  { from: 13, up: s => {
    const book = isObj(s.satchel) ? s.satchel : newRecords()
    return { ...s, satchel: { ...book, bookmarks: book.tracked ? [book.tracked] : [], hideTracked: false } }
  } },
  // v15: gentle clues by default. Only an explicit choice can mark the map.
  { from: 14, up: s => ({ ...s, satchel: { ...(isObj(s.satchel) ? s.satchel : newRecords()), guidance: 'gentle' } }) },
]

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x)

// raw: parsed JSON (or anything). Returns a complete save at SAVE_VERSION. Never throws.
export function migrate(raw) {
  if (!isObj(raw)) return fresh()
  let s = { ...raw }, v = Number.isInteger(s.v) ? s.v : 1
  if (v > SAVE_VERSION) v = SAVE_VERSION // a newer build wrote it; keep what we understand
  for (const m of MIGRATIONS) if (m.from === v) { s = m.up(s); v = m.from + 1 }
  s.v = SAVE_VERSION
  return normalize(s)
}

// fill missing / wrong-typed fields from defaults (keeps unknown extra fields, e.g. Studio's `watered`)
export function normalize(s) {
  const d = fresh(), o = { ...d, ...s }
  o.personal = personal(s.personal)
  for (const k of ['inv', 'seen', 'tools', 'unlocked', 'taken']) if (!isObj(o[k])) o[k] = {}
  // v1 used id/yaw. Also repair saves that have already passed the home move.
  o.placed = (Array.isArray(o.placed) ? o.placed : []).flatMap((p,i) => {
    if (!isObj(p)) return []
    const item = p.item || p.id, pos = p.in || p.n
    if (typeof item !== 'string' || !item || !Array.isArray(pos) ||
        pos.length !== (p.in ? 2 : 3) || !pos.every(Number.isFinite)) return []
    return [{ ...p, item, uid: p.uid || 'legacy-'+i,
      rot: Number.isFinite(p.rot) ? p.rot : Number.isFinite(p.yaw) ? p.yaw : 0 }]
  })
  if (!Number.isFinite(o.day) || o.day < 0) o.day = 0
  if (!Number.isFinite(o.crafted)) o.crafted = 0
  const b = B3(o.day)
  for (const k of ['garden', 'friends', 'errands']) { const x = o[k], l = k === 'garden' ? 'plots' : 'list'
    o[k] = isObj(x) && Number.isFinite(x.day) && (k === 'friends' ? isObj(x[l]) : Array.isArray(x[l])) ? x : b[k] }
  if (!Array.isArray(o.buffs)) o.buffs = []
  const c = C4(o.day)
  for (const k of ['fish', 'museum', 'photos', 'train', 'tutorial', 'dig', 'journal']) if (!isObj(o[k])) o[k] = c[k]
  if (!isObj(o.journal.forage) || !isObj(o.journal.relics)) o.journal = { forage: isObj(o.journal.forage) ? o.journal.forage : {}, relics: isObj(o.journal.relics) ? o.journal.relics : {} }
  if (!isObj(o.museum.donated)) o.museum = { donated: {} }
  if (!Array.isArray(o.photos.list)) o.photos = { list: [] }
  // Journal: the last finished favours (entries that are not a whole favour are dropped, so the pages never trip on them)
  o.errands.log = Array.isArray(o.errands.log) ? o.errands.log.filter(e => isObj(e) && typeof e.npcId === 'string' && Array.isArray(e.wants) && Number.isFinite(e.day)) : []
  // Journal: friends from before milestone tracking: hearts already reached get day -1 (unknown), so they are never dated later
  for (const f of Object.values(o.friends.list)) if (isObj(f) && !isObj(f.hit)) { f.hit = {}; for (const h of MILESTONES) if (f.hearts >= h) f.hit[h] = -1 }
  if (!Number.isFinite(o.train.rides)) o.train = { rides: 0 }
  if (!isObj(o.tutorial.done)) o.tutorial = { ...c.tutorial, dismissed: !!o.tutorial.dismissed }
  if (typeof o.tutorial.open !== 'boolean') o.tutorial.open = null // null = device default (open on desktop, folded slip on touch)
  if (!isObj(o.dig.taken)) o.dig = { taken: {} }
  const book = o.satchel = isObj(o.satchel) ? o.satchel : newRecords()
  for (const key of ['first', 'last', 'notes']) {
    if (!isObj(book[key])) book[key] = {}
    for (const [id, n] of Object.entries(book[key])) if (!Number.isSafeInteger(n) || n < 0) delete book[key][id]
  }
  if (!Number.isSafeInteger(book.seq) || book.seq < 0) book.seq = 0
  if (!Array.isArray(book.favourites)) book.favourites = []
  const bookmark = k => typeof k === 'string' && /^(item:)?[a-zA-Z0-9_-]+$/.test(k)
  if (!bookmark(book.tracked)) book.tracked = ''
  book.bookmarks = Array.isArray(book.bookmarks) ? [...new Set(book.bookmarks.filter(bookmark))] : []
  book.hideTracked = !!book.tracked && book.hideTracked === true
  if (!['natural', 'gentle', 'focus'].includes(book.guidance)) book.guidance = 'gentle'
  if (!isObj(o.hints)) o.hints = {}
  o.stories = tidy(o.stories)
  o.settings = { ...b.settings, ...(isObj(o.settings) ? o.settings : {}) }
  for(const key of ['reduceMotion','quietFishing','autoFish','gentleTiming','activityCaptions']){
    if(typeof o.settings[key]!=='boolean')delete o.settings[key]
  }
  o.energy = Math.max(0, Math.min(100, Number.isFinite(o.energy) ? o.energy : 100))
  if (!isObj(o.clock) || !Number.isFinite(o.clock.a)) o.clock = { a: START_PHASE + o.day * TAU }
  // the clock must never sit on an earlier day than the counter (would stall regrowth): move it forward whole days
  const lag = o.day - dayFromPhase(o.clock.a); if (lag > 0) o.clock = { a: o.clock.a + lag * TAU }
  return o
}

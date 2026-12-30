// Small things a villager does without leaving their own day: what may happen, and when chance picks it
// (docs/characters/village-moments.md). Pure choices: the same villager, day and minute always give the same answer, so a
// reload changes nothing and nothing is saved. characters/rig/moment.js plays them; nobody is ever sent anywhere.
//
// Each row is [pose, seconds, stages, { from, to, dry }]. A stage is where it fits in their day; 'walk' is on the way
// somewhere, 'pause' a stop along the road. `from` and `to` are minutes after sunrise (06:00).
const H = 60, front = ['greet', 'eat', 'rest'], digs = ['excavation', 'ammonite', 'ring', 'inscription']
const ownStall = { from: 70, to: 12 * H }, bees = { dry: true, to: 12 * H } // the bees are home by dusk, and in the rain
export const SLOT = 24 // village minutes (one real minute) between two chances
export const moments = {
  baker: {
    usual: [['tray', 26, [...front, 'sell']], ['whisk', 24, ['knead']]],
    slip: [['burnt', 13, front]],
  },
  cook: {
    usual: [['taste', 20, ['cook']], ['slurp', 26, ['eat']]],
    rare: ['bowls', 24, ['tout']],
  },
  grandma: {
    usual: [['knit', 32, ['front', 'rest']], ['water', 22, ['look'], { to: 11 * H }]],
    slip: [['doze', 27, ['front', 'rest'], { from: 5 * H }]],
  },
  grandpa: {
    usual: [['whittle', 32, ['bench']], ['crumbs', 28, ['bench'], { dry: true, to: 14 * H }]],
    rare: ['bear', 11, ['stretch', 'chat']],
  },
  'yukata lady': {
    usual: [['vase', 26, ['teaIdle'], { to: 11 * H }], ['lantern', 19, ['teaIdle'], { from: 10 * H, to: 17 * H }]],
    rare: ['fan', 11, ['teaIdle']],
  },
  'basket girl': {
    usual: [['chain', 26, ['idle']], ['puff', 9, ['idle'], { dry: true, to: 13 * H }]],
    rare: ['bouquet', 22, ['idle']],
  },
  mother: {
    carry: [['laundry', .35, { to: 8 * H, dry: true }], ['groceries', .35, { from: 3 * H, to: 14 * H }]],
    slip: [['sock', 8, ['pause']]],
  },
  postman: {
    usual: [['sort', 24, ['bench']]],
    slip: [['squint', 8, ['pause']]],
    rare: ['parcel', 1e4, ['walk', 'pause']],
  },
  scholar: {
    usual: [['read', 40, ['walk'], { dry: true, to: 13 * H }], ['magnify', 24, digs, { to: 13 * H }]],
    slip: [['chase', 9, [...digs, 'walk'], { dry: true, to: 13 * H }]],
  },
  // The forest: Granny Ume at her workbench, her door and the herbs, then the two who live next door
  'old lady': {
    usual: [['grind', 26, ['mix', 'sort']], ['bitter', 14, ['tea']]],
    slip: [['sneeze', 6, ['gather']]],
    rare: ['jig', 14, ['gather', 'tea', 'water']],
  },
  'big sister': { // 'stand' is by her door, or wherever Momo has stopped
    usual: [['crown', 27, ['stand', 'flowers', 'shelter']], ['whistle', 18, ['stand', 'flowers', 'shelter']]],
    slip: [['yawn', 7, ['stand', 'flowers'], { to: 6 * H }]],
    rare: ['twirl', 8, ['stand', 'flowers']],
  },
  toddler: {
    usual: [['mask', 18, ['acorn', 'play']], ['umbrella', 24, ['acorn', 'play', 'shelter']]],
    slip: [['tower', 13, ['acorn', 'play']]],
    rare: ['friend', 20, ['acorn', 'play']],
  },
  // The harbour and the lake. Only the stops they have to themselves: a shared scene is never kept waiting
  fisherman: {
    usual: [['flask', 27, ['fish', 'horizon', 'sort', 'shelter']], ['gull', 21, ['fish', 'horizon', 'sort', 'moor'], { dry: true }]],
    slip: [['boot', 13, ['fish']]],
    rare: ['bigfish', 20, ['fish', 'sort', 'moor', 'horizon']],
  },
  fishwife: { // at her own stall in the square, not while she minds Mio's counter first thing
    usual: [['hawk', 20, ['fishCounter'], ownStall], ['dry', 28, ['fishCounter'], ownStall]],
    slip: [['octopus', 12, ['fishCounter'], ownStall]],
    rare: ['cat', 24, ['fishCounter'], ownStall],
  },
  'sailor girl': {
    usual: [['flags', 24, ['breeze', 'train']], ['chart', 24, ['breeze', 'train']]],
    slip: [['tangle', 12, ['knot', 'breeze']]],
    rare: ['bottle', 22, ['breeze', 'train', 'knot']],
  },
  'dock boy': {
    usual: [['crab', 24, ['train', 'shell', 'balance']], ['boat', 22, ['train', 'shell', 'steer']]],
    slip: [['pail', 11, ['train', 'shell', 'steer']]],
    rare: ['pirate', 24, ['train', 'steer', 'balance', 'shell']],
  },
  angler: {
    usual: [['flies', 24, ['fish', 'look']], ['dragonfly', 24, ['fish'], { dry: true, to: 11 * H }]],
    slip: [['nod', 12, ['fish', 'look']]],
    rare: ['flute', 26, ['fish', 'look']],
  },
  nagi: { slip: [['hooked', 11, ['tackleShop']]], rare: ['whopper', 21, ['tackleShop']] }, // they have a full routine at the
  mio: { slip: [['slippery', 10, ['fishShop']]], rare: ['lobster', 20, ['fishShop']] }, // counter already (shopRoutine.js)
  // The farm and the mill. The work itself is never touched: it waits, and goes on where it was
  farmer: {
    usual: [['sharpen', 22, ['survey', 'inspectBund', 'checkWater']], ['onigiri', 27, ['rest'], { from: 4 * H, to: 14 * H }]],
    slip: [['frog', 14, ['inspectBund', 'checkWater', 'inspectRice', 'survey']]],
    rare: ['crow', 20, ['survey', 'inspectBund', 'checkWater', 'repairScarecrow']],
  },
  'farm wife': {
    usual: [['sing', 21, ['pullSeedlings', 'plant'], { to: 12 * H }], ['weave', 30, ['rest'], { from: 4 * H, to: 14 * H }]],
    slip: [['weed', 9, ['weed']]],
    rare: ['ducklings', 24, ['inspectBund', 'checkWater', 'pullSeedlings', 'weed']],
  },
  yui: {
    usual: [['snail', 22, ['look', 'yuiRipple']], ['cradle', 22, ['look', 'yuiRipple', 'sit'], { to: 14 * H }]],
    slip: [['hat', 15, ['look', 'sit'], { to: 14 * H }]],
    rare: ['choir', 24, ['yuiRipple']],
  },
  genji: {
    usual: [['loaf', 28, ['sit']], ['sieve', 22, ['scoop', 'dust']]],
    slip: [['cloud', 11, ['scoop', 'dust']]],
    rare: ['strong', 18, ['haul', 'dust', 'scoop']],
  },
  'miller girl': {
    usual: [['listen', 21, ['count', 'breeze', 'shelter']], ['kite', 26, ['grass', 'chase'], { dry: true }]],
    slip: [['dizzy', 10, ['count', 'grass', 'chase']]],
    rare: ['ghost', 20, ['stamp', 'count', 'grass']],
  },
  // The bee farm and the general store. These three keep their own clocks, so the stages here are where they are between two
  // jobs (`spare`, set in beefarm/Residents.jsx and characters/villagers/StoreDay.jsx)
  mitsuki: {
    usual: [['smoker', 20, ['hive']], ['honeydrop', 21, ['honey']]],
    slip: [['nosebee', 11, ['flowers', 'hive', 'breeze'], bees]],
    rare: ['beeheart', 20, ['hive', 'flowers', 'breeze', 'honey'], bees],
  },
  koharu: {
    usual: [['beedance', 18, ['bee', 'skip', 'flowers'], bees], ['finds', 24, ['bag', 'flowers', 'fruit']]],
    slip: [['sticky', 15, ['fruit', 'bag', 'bee']]],
    rare: ['beesuit', 22, ['bee', 'skip', 'flowers', 'bag'], bees],
  },
  masaru: {
    usual: [['soroban', 24, ['counter', 'ledger']], ['sweets', 21, ['counter', 'stock', 'wrap']]],
    slip: [['tins', 15, ['stock', 'counter']]],
    rare: ['spintop', 24, ['front', 'watch', 'sweep', 'board']],
  },
}
// Who may have the day's rare moment: one villager at most in each of these parts of the village. The first whose chance
// comes up has it and the others wait for another day, so somebody new goes at the END of their part, or in a new part:
// then nobody else's rare days change.
export const rares = [
  ['cook', 'grandpa', 'yukata lady', 'basket girl', 'postman', 'old lady', 'big sister', 'toddler'], // square, road and forest
  ['fisherman', 'fishwife', 'sailor girl', 'dock boy', 'angler', 'nagi', 'mio'], // harbour and lake
  ['farmer', 'farm wife', 'yui', 'genji', 'miller girl'], // farm and mill
  ['mitsuki', 'koharu', 'masaru'], // bee farm and general store
]
const RARE = 0.09, SLIP = 0.1, USUAL = 0.88 // per villager and day; per chance; the rest of the time they keep to their habits
const BLOCK = 150 // minutes she carries the same thing

/** 0..1, always the same for the same words */
export function chance(...words) {
  let h = 2166136261
  for (const c of words.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917)
  return ((h ^ h >>> 16) >>> 0) / 4294967296
}
const suits = (rule, minute, wet) => !rule || minute >= (rule.from ?? 0) && minute < (rule.to ?? 1440) && !(rule.dry && wet)

/** the one villager of a part with something special today, and from which minute: { key, from, to }, or null */
export function rareOf(day, part = 0) {
  const key = rares[part].find(k => chance('rare', k, day) < RARE)
  if (!key) return null
  const from = 60 + Math.floor(chance('hour', key, day) * 8) * 60
  return { key, from, to: from + 180 }
}
/** what they have in their arms on the road just now, if anything */
export function carrying(key, day, minute, wet) {
  let r = chance('carry', key, day, Math.floor(minute / BLOCK))
  for (const [pose, share, rule] of moments[key]?.carry || []) { if (r < share) return suits(rule, minute, wet) ? pose : null; r -= share }
  return null
}
const first = (list, words) => list.reduce((best, row) => { const r = chance(...words, row[0]); return !best || r < best.r ? { row, r } : best }, null)?.row
/** What chance gives them in this minute at this stage: { pose, secs, kind, slot }, or null for their usual habits. */
export function momentAt(key, day, minute, stage, wet = false) {
  const m = moments[key], slot = Math.floor(minute / SLOT)
  if (!m) return null
  const give = (row, kind) => ({ pose: row[0], secs: row[1], kind, slot }), here = row => row[2].includes(stage) && suits(row[3], minute, wet)
  if (m.rare && here(m.rare)) { const r = rareOf(day, rares.findIndex(p => p.includes(key))); if (r?.key === key && minute >= r.from && minute < r.to) return give(m.rare, 'rare') }
  const slips = (m.slip || []).filter(here)
  const odd = n => chance('slip', key, day, n) < SLIP
  if (slips.length && odd(slot) && !odd(slot - 1)) return give(first(slips, [key, day, slot]), 'slip')
  const usual = (m.usual || []).filter(here)
  if (!usual.length || chance('usual', key, day, slot) >= USUAL) return null
  // With only one thing to deal they give it a rest: never more than twice running, and in the rain, when they stand in one
  // place for hours, never twice.
  if (usual.length === 1 && (slot + day) % (wet ? 2 : 3) === 0) return null
  // dealt like cards: each of them once, in a new order every round, so never the same three chances running
  const n = usual.length, order = row => chance(key, day, Math.floor(slot / n), row[0])
  return give(usual.sort((a, b) => order(a) - order(b))[slot % n], 'usual')
}

// The rules of the villagers' stories: which are offered, what comes next, what is missing, what is done. Pure: no DOM and no
// clock. It never moves anybody: a chapter waits until its people are where it needs them. Guide: docs/characters/village-stories.md
//
// card: { id, who, title, from } from ./index.js     def: { chapters: [{ title, hearts?, steps }] } from a story's own file
// entry, in the save: { ch, step, got, day, asked, set, done? }: chapters done, steps done in this one, which of an `any`, the
// day of the last step, the day she said not today, her choices, and the day the story ended
// ctx: { period, stage, weather, hour, hearts(key), near(key), home(key), at(floor), on(name), away, indoors }. The guide asks from afar:
// `away`: nobody can see what they are doing. `indoors`: nobody can talk to them now. `on`: when they next come (things/calendar.js)
export const RUNNING = 3, NEW = 5 // stories under way at once, and how many new ones have a sign at the same time
const list = x => Array.isArray(x) ? x : [x]
export const START = { ch: 0, step: 0, got: [], day: -1, asked: -1, set: {} }
export const entryOf = (s, id) => s.stories[id] || START
export const over = (def, e) => e.done != null || e.ch >= def.chapters.length

export const begun = e => !!e && (e.ch > 0 || e.step > 0 || e.got.length > 0)
const mayBegin = (s, { from }) => s.day >= (from.day || 0) && (!from.after || entryOf(s, from.after[0]).ch >= from.after[1]) && (!from.all || from.all.every(id => s.stories[id]?.done != null && s.stories[id].done < s.day))

/** the stories with something for her: those under way first, then new ones while there is room for one. The other half of a
 *  story that is under way (`pair`) always has room. */
export function offered(s, cards) {
  const running = cards.filter(c => begun(s.stories[c.id]) && s.stories[c.id].done == null), waiting = cards.filter(c => !begun(s.stories[c.id]) && mayBegin(s, c))
  return [...running, ...waiting.filter(c => c.pair), ...running.length >= RUNNING ? [] : waiting.filter(c => !c.pair).slice(0, NEW)]
}

// a file may have become shorter since the save: then the last step there is
const stepOf = (def, e) => { const { steps } = def.chapters[e.ch]; return steps[Math.min(e.step, steps.length - 1)] }
/** what is left to do now: [{ step, n }]. Several when they can be done in any order. */
export function openSteps(def, e) {
  if (over(def, e)) return []
  const step = stepOf(def, e)
  return step.any ? step.any.map((one, n) => ({ step: one, n })).filter(x => !e.got.includes(x.n)) : [{ step, n: 0 }]
}
/** the chapter has begun, or may begin today */
function today(s, card, def, e, ctx) {
  if (e.asked === s.day) return 'tomorrow'
  if (e.step || e.got.length) return stepOf(def, e).tomorrow && e.day >= s.day ? 'tomorrow' : null
  if (!e.ch) return null
  if (e.day > s.day - (def.chapters[e.ch].nights || 1)) return 'tomorrow'
  const { after } = def.chapters[e.ch] // its other half is somebody else's story, and that one must come so far first
  if (after && entryOf(s, after[0]).ch < after[1]) return 'other'
  return (def.chapters[e.ch].hearts || 0) > ctx.hearts(card.who) ? 'hearts' : null
}

const has = (s, id) => s.satchel.favourites.includes(id) ? 0 : s.inv[id] || 0
/** [[item, how many she still needs]]. With `oneOf`, any one of them does: then the first stands for all */
export const lacks = (s, { needs = {}, oneOf }) => [
  ...Object.entries(needs).filter(([id, n]) => has(s, id) < n).map(([id, n]) => [id, n - has(s, id)]),
  ...oneOf && !oneOf.some(id => has(s, id)) ? [[oneOf[0], 1]] : []]
/** the replies she can give: not a flower she hasn't got, nor what she has already tried in this story (`once`) */
export const replies = (s, step, set = {}) => step.replies?.filter(r => (!r.give || has(s, r.give)) && !(r.once && set[r.once]))
export function fits({ when = {} }, ctx) {
  if (ctx.indoors && !when.home && !when.out) return false
  for (const k of ctx.away ? ['period', 'weather'] : ['period', 'stage', 'weather']) if (when[k] && !list(when[k]).includes(ctx[k])) return false
  if (when.hours && !(ctx.hour >= when.hours[0] && ctx.hour < when.hours[1])) return false
  if (when.at && !ctx.away && !ctx.at?.(when.at)) return false
  if (when.on && !when.stage) { const due = ctx.on?.(when.on); if (!due || due.days || due.period !== ctx.period) return false } // only that day (with a `stage`, what they are doing says so)
  if (when.home && !list(when.home).every(k => ctx.home?.(k))) return false
  return !when.near || !!ctx.away || ctx.near(when.near)
}

/** every step she could do this minute: [{ id, card, def, ch, n, step, fresh }]; `fresh`: she has not begun this story yet */
export function ready(s, cards, defs, ctx) {
  const out = []
  for (const card of offered(s, cards)) {
    const def = defs[card.id], e = entryOf(s, card.id)
    if (!def || over(def, e) || today(s, card, def, e, ctx)) continue
    for (const { step, n } of openSteps(def, e)) if (!lacks(s, step).length) out.push({ id: card.id, card, def, ch: e.ch, n, step, fresh: !begun(e) })
  }
  return out
}
/** what this villager has for her this minute, or null. `ctx` is theirs: what they are doing and who is beside them */
export const talkFor = (s, cards, defs, key, ctx) => ready(s, cards, defs, ctx).find(r => r.step.with === key && !r.step.by && fits(r.step, ctx)) || null
/** what she can do at a place now: a deed, or a talk that begins there (`by`). `about(key)`: the ctx of whoever is talked to */
export const deedFor = (s, cards, defs, place, about) => ready(s, cards, defs, about()).find(r => (r.step.deed || r.step.by) === place && fits(r.step, about(r.step.with))) || null
/** who should not hurry off just now, because she is on her way to them (`stays`) */
export const staying = (s, cards, defs, about) => ready(s, cards, defs, about()).filter(r => r.step.stays && fits(r.step, about(r.step.with))).map(r => r.step.with)

/** She has done step `n`. Takes what it needed, and `given`, her choice from `oneOf`. -> { chapter, over }, or null when it can't be done (any more). */
export function finish(s, id, def, n, set, given) {
  const e = { ...START, ...s.stories[id] }, step = openSteps(def, e).find(x => x.n === n)?.step
  if (!step || lacks(s, step).length || step.oneOf && !(step.oneOf.includes(given) && has(s, given))) return null
  for (const [item, k] of [...Object.entries(step.needs || {}), ...step.oneOf ? [[given, 1]] : []]) if (!(s.inv[item] -= k)) delete s.inv[item]
  e.set = { ...e.set, ...set }; e.got = [...e.got, n]; e.asked = -1; e.day = s.day
  const { steps } = def.chapters[e.ch], { any, enough = any?.length } = stepOf(def, e)
  if (!any || e.got.length >= enough) { e.step++; e.got = [] }
  const chapter = e.step >= steps.length
  if (chapter) { e.ch++; e.step = 0; if (e.ch >= def.chapters.length) e.done = s.day }
  s.stories[id] = e
  return { chapter, over: e.done != null }
}
/** "Not today." They ask again tomorrow. */
export function postpone(s, id) { s.stories[id] = { ...START, ...s.stories[id], asked: s.day } }

/** the journal's line: { kind: 'do' | 'tomorrow' | 'hearts' | 'other' | 'over', text, needs: [[item, she has, needed]], parts?: [[text, done]], count?: [done, enough] } */
export function jot(s, card, def, ctx) {
  const e = entryOf(s, card.id)
  if (over(def, e)) return { kind: 'over', text: '', needs: [] }
  const wait = today(s, card, def, e, ctx)
  if (wait) return { kind: wait, days: wait === 'tomorrow' && !e.step && !e.got.length && e.asked !== s.day ? e.day + (def.chapters[e.ch].nights || 1) - s.day : 1, text: wait === 'other' ? def.chapters[e.ch].wait : '', needs: [], other: def.chapters[e.ch].after?.[0] }
  const step = stepOf(def, e)
  const needs = Object.entries(step.needs || {}).map(([id, n]) => [id, Math.min(n, has(s, id)), n])
  if (step.oneOf) needs.push([step.oneOf.find(id => has(s, id)) || step.oneOf[0], +step.oneOf.some(id => has(s, id)), 1])
  return { kind: 'do', text: step.todo, needs, ...step.enough ? { count: [e.got.length, step.enough] } : step.any && { parts: step.any.map((one, n) => [one.todo, e.got.includes(n)]) } }
}

/** the shelf in her cottage: the cards of the finished stories, in the order she finished them. The last page hangs on the wall instead */
export const kept = (s, cards) => cards.filter(c => !c.wall && s.stories[c.id]?.done != null).sort((a, b) => s.stories[a.id].done - s.stories[b.id].done)

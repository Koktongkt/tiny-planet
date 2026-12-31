// The rules of the villagers' stories: which are offered, what comes next, what is missing, what is done. Pure: no DOM and no
// clock. It never moves anybody: a chapter waits until its people are where it needs them. Guide: docs/characters/village-stories.md
//
// card: { id, who, title, from } from ./index.js     def: { chapters: [{ title, hearts?, steps }] } from a story's own file
// entry, in the save: { ch, step, got, day, asked, set, done? }: chapters done, steps done in this one, which of an `any`, the
// day the last chapter ended, the day she said not today, her choices, and the day the story ended
// ctx: { period, stage, weather, hearts(key), near(key) }
export const RUNNING = 3
const list = x => Array.isArray(x) ? x : [x]
export const START = { ch: 0, step: 0, got: [], day: -1, asked: -1, set: {} }
export const entryOf = (s, id) => s.stories[id] || START
export const over = (def, e) => e.done != null || e.ch >= def.chapters.length

const begun = e => !!e && (e.ch > 0 || e.step > 0 || e.got.length > 0)
const mayBegin = (s, { from }) => s.day >= (from.day || 0) && (!from.after || entryOf(s, from.after[0]).ch >= from.after[1])

/** the stories with something for her: those under way first, then new ones while there is room for one */
export function offered(s, cards) {
  const running = cards.filter(c => begun(s.stories[c.id]) && s.stories[c.id].done == null)
  return running.length >= RUNNING ? running : [...running, ...cards.filter(c => !begun(s.stories[c.id]) && mayBegin(s, c))]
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
  if (e.step || e.got.length || !e.ch) return null
  if (e.day >= s.day) return 'tomorrow'
  return (def.chapters[e.ch].hearts || 0) > ctx.hearts(card.who) ? 'hearts' : null
}

const has = (s, id) => s.satchel.favourites.includes(id) ? 0 : s.inv[id] || 0
/** [[item, how many she still needs]] */
export const lacks = (s, step) => Object.entries(step.needs || {}).filter(([id, n]) => has(s, id) < n).map(([id, n]) => [id, n - has(s, id)])
export function fits({ when = {} }, ctx) {
  for (const k of ['period', 'stage', 'weather']) if (when[k] && !list(when[k]).includes(ctx[k])) return false
  return !when.near || ctx.near(when.near)
}

/** every step she could do this minute: [{ id, card, def, ch, n, step }] */
export function ready(s, cards, defs, ctx) {
  const out = []
  for (const card of offered(s, cards)) {
    const def = defs[card.id], e = entryOf(s, card.id)
    if (!def || over(def, e) || today(s, card, def, e, ctx)) continue
    for (const { step, n } of openSteps(def, e)) if (!lacks(s, step).length) out.push({ id: card.id, card, def, ch: e.ch, n, step })
  }
  return out
}
/** what this villager has for her this minute, or null. `ctx` is theirs: what they are doing and who is beside them */
export const talkFor = (s, cards, defs, key, ctx) => ready(s, cards, defs, ctx).find(r => r.step.with === key && fits(r.step, ctx)) || null

/** She has done step `n`. Takes what it needed. -> { chapter, over }, or null when it can't be done (any more). */
export function finish(s, id, def, n, set) {
  const e = { ...START, ...s.stories[id] }, step = openSteps(def, e).find(x => x.n === n)?.step
  if (!step || lacks(s, step).length) return null
  for (const [item, k] of Object.entries(step.needs || {})) if (!(s.inv[item] -= k)) delete s.inv[item]
  e.set = { ...e.set, ...set }; e.got = [...e.got, n]; e.asked = -1
  const { steps } = def.chapters[e.ch], all = stepOf(def, e).any
  if (!all || e.got.length >= all.length) { e.step++; e.got = [] }
  const chapter = e.step >= steps.length
  if (chapter) { e.ch++; e.step = 0; e.day = s.day; if (e.ch >= def.chapters.length) e.done = s.day }
  s.stories[id] = e
  return { chapter, over: e.done != null }
}
/** "Not today." They ask again tomorrow. */
export function postpone(s, id) { s.stories[id] = { ...START, ...s.stories[id], asked: s.day } }

/** the journal's line: { kind: 'do' | 'tomorrow' | 'hearts' | 'over', text, needs: [[item, she has, needed]] } */
export function jot(s, card, def, ctx) {
  const e = entryOf(s, card.id)
  if (over(def, e)) return { kind: 'over', text: '', needs: [] }
  const wait = today(s, card, def, e, ctx)
  if (wait) return { kind: wait, text: '', needs: [] }
  const step = stepOf(def, e)
  return { kind: 'do', text: step.todo, needs: Object.entries(step.needs || {}).map(([id, n]) => [id, Math.min(n, has(s, id)), n]) }
}

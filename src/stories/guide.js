// What the quest guide on the screen says about each story under way. Pure. The card itself: ui/glass/QuestGuide.jsx
import { entryOf, fits, jot, lacks, offered, openSteps } from './rules.js'

const TIMES = { morning: 'In the morning', day: 'In the daytime', evening: 'In the evening', night: 'At night' }
const list = x => Array.isArray(x) ? x : [x], first = name => name.split(' ').at(-1)
const PARTS = Object.keys(TIMES), late = ({ when = {} }, ctx) => when.period && !list(when.period).includes(ctx.period) || when.hours && !(ctx.hour >= when.hours[0] && ctx.hour < when.hours[1])
/** the part of the day it waits for, the soonest when there are several */
const part = (when, ctx) => when.hours ? 'morning' : list(when.period).slice().sort((a, b) => ahead(a, ctx) - ahead(b, ctx))[0]
const ahead = (period, ctx) => (PARTS.indexOf(period) - PARTS.indexOf(ctx.period) + 4) % 4
/** how long it is until then, to say the soonest of several */
const wait = (x, ctx) => { const { on, period } = x.when || {}, due = on && ctx.on?.(on); return due ? due.days * 4 + PARTS.indexOf(due.period) : period && late(x, ctx) ? ahead(part(x.when, ctx), ctx) : 0 }
/** why it can't be done this minute, in a few words */
function waits(x, ctx, T) {
  const { with: who, when = {} } = x, due = when.on && ctx.on?.(when.on), name = key => first(T.npcName(key))
  if (due && (due.days || due.period !== ctx.period)) return `${name(who)} is ${when.place} ${due.days ? `${due.days === 1 ? 'tomorrow' : `in ${due.days} days`}, ${TIMES[due.period].toLowerCase()}` : due.period === 'day' ? 'later today' : `this ${due.period}`}`
  const time = late(x, ctx) && TIMES[part(when, ctx)], out = when.home && list(when.home).find(k => !ctx.home?.(k))
  const there = out ? `when ${name(out)} is at home` : ctx.away || time && ctx.indoors ? '' : ctx.indoors && !when.home && !when.out ? `when ${name(who)} is outside again` : when.near && !ctx.near(when.near) ? `when ${name(when.near)} is there`
    : when.stage && !list(when.stage).includes(ctx.stage) ? `when ${name(who)} is ${when.place}` : ''
  const text = [time, there].filter(Boolean).join(', ')
  return text ? text[0].toUpperCase() + text.slice(1) : 'Later today'
}

/** `about(key)`: that villager's ctx (rules.js). T = { npcName, itemName }.
 *  -> [{ kind, id, who, title, progress, lines, ready, wait?, hint?, goal: [{ with } | { deed } | { at }] }], what she can do now first */
export function guide(s, cards, defs, about, T) {
  const out = []
  for (const card of offered(s, cards)) {
    const def = defs[card.id], e = entryOf(s, card.id)
    if (!def || !(e.ch || e.step || e.got.length)) continue
    const row = jot(s, card, def, about(card.who)); if (row.kind === 'over') continue
    const q = { kind: 'story', id: card.id, who: card.who, title: card.title, progress: `${e.ch + 1}/${def.chapters.length}`, ready: false, goal: [] }
    if (row.kind === 'tomorrow') q.lines = [{ text: row.days > 1 ? `More of this story in ${row.days} days.` : 'More of this story tomorrow.', state: 'todo' }]
    else if (row.kind === 'other') { q.lines = [{ text: row.text, state: 'now' }]; q.goal = [{ with: cards.find(c => c.id === row.other).who }] }
    else if (row.kind === 'hearts') q.lines = [{ text: `Get to know ${first(T.npcName(card.who))} a little better. A gift helps.`, count: `${about(card.who).hearts(card.who)}/${def.chapters[e.ch].hearts} ♥`, state: 'now' }]
    else {
      const open = openSteps(def, e).map(o => o.step), can = open.filter(x => !lacks(s, x).length), now = can.filter(x => fits(x, about(x.with)))
      const named = id => open[0].oneOf?.includes(id) ? open[0].oneOf.map(T.itemName).join(' or ').replace(' or ', ', ') : T.itemName(id)
      q.lines = row.parts ? row.parts.map(([text, done]) => ({ text, state: done ? 'done' : 'now' }))
        : [{ text: row.text, state: 'now', ...row.count && { count: row.count.join('/') } }, ...row.needs.map(([id, has, n]) => ({ text: named(id), count: `${has}/${n}`, state: has >= n ? 'done' : 'now' }))]
      q.ready = now.length > 0; q.goal = (now.length ? now : can).map(x => x.deed || x.by ? { deed: x.deed || x.by } : { with: x.with })
      if (!can.length) { q.hint = open[0].hint; if (open[0].from) q.goal = [{ at: open[0].from }] }
      if (can.length && !now.length) { const [soon] = can.map(x => [x, wait(x, about(x.with))]).sort((a, b) => a[1] - b[1])[0]; q.wait = waits(soon, about(soon.with), T) }
      q.who = (now[0] || open[0]).with || card.who
    }
    q.rank = row.kind === 'do' ? q.ready ? 0 : 1 : row.kind === 'other' ? 1 : 2
    out.push(q)
  }
  return out.sort((a, b) => a.rank - b.rank)
}

/** the journal's rows: stories under way, then the finished ones. Chapters she has heard are ticked off by name */
export function pages(s, cards, defs, about, T) {
  const chapters = (def, n) => def.chapters.slice(0, n).map(c => ({ text: c.title, ok: true }))
  const running = guide(s, cards, defs, about, T).map(q => ({ id: q.id, kind: 'story', npcId: q.who, title: q.title, desc: (q.lines.find(l => l.state === 'now') || q.lines[0]).text, wait: q.wait || q.hint, state: 'active', group: 'Stories',
    lines: [...chapters(defs[q.id], entryOf(s, q.id).ch), ...q.lines.map(l => ({ text: l.text, count: l.count, ok: l.state === 'done' }))] }))
  const over = cards.filter(c => s.stories[c.id]?.done != null && defs[c.id]).map(c => ({ id: c.id, kind: 'story', npcId: c.who, title: c.title, desc: `Finished on day ${s.stories[c.id].done + 1}`, state: 'done', group: 'Finished', lines: chapters(defs[c.id]) }))
  return [...running, ...over]
}

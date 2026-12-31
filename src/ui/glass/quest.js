// The quest guide's list (pure; unit-tested): what she can be reminded of, from the save.
//   1. Grandma's first-day steps while any are left (the step before, the current one, the next one)
//   2. the stories she has begun (`stories`, from stories/guide.js)
//   3. the errand she has taken from the board (what to bring, then who to bring it to)
//   4. with none of these, a nudge when today's board has notes she hasn't taken
// Each: { kind, id, title, progress?, lines, who?, goal? }. Lines: { text, state: 'done' | 'now' | 'todo', count?: 'have/need' }
// goal: who or what the pointer leads to. The first of them is the one that is shown, unless she turns to another.
export function quests(s, { steps, itemName, npcName, touch = false, stories = [] }) {
  const out = [], tut = s.tutorial
  if (tut && steps.some(st => !tut.done?.[st.id])) {
    const i = steps.findIndex(st => !tut.done?.[st.id]), n = steps.filter(st => tut.done?.[st.id]).length
    const pick = steps.map((st, k) => ({ st, k })).filter(({ k }) => k >= i - 1 && k <= i + 1 && (k >= i || tut.done?.[steps[k].id]))
    out.push({ kind: 'tutorial', id: 'tutorial', title: 'Settle In', progress: `${n}/${steps.length}`,
      lines: pick.map(({ st, k }) => ({ text: (touch && st.textTouch) || st.text, state: tut.done?.[st.id] ? 'done' : k === i ? 'now' : 'todo' })) })
  }
  out.push(...stories)
  const list = s.errands?.list || []
  for (const e of list) if (e.accepted && !e.done && e.wants) {
    const who = npcName(e.npcId), inv = s.inv || {}
    const lines = e.wants.map(w => { const have = Math.min(inv[w.itemId] || 0, w.count); return { text: `Bring ${w.count > 1 ? w.count + ' × ' : ''}${itemName(w.itemId)}`, count: `${have}/${w.count}`, state: have >= w.count ? 'done' : 'now' } })
    const ready = lines.every(l => l.state === 'done')
    lines.push({ text: `Take it to ${who}`, state: ready ? 'now' : 'todo' })
    out.push({ kind: 'errand', id: e.id, who: e.npcId, title: `A favour for ${who}`, lines, goal: ready ? [{ with: e.npcId }] : [] })
  }
  if (!out.length && list.some(x => !x.accepted && !x.done && x.wants?.length)) out.push({ kind: 'board', id: 'board', title: 'Notice board', lines: [{ text: 'New requests are pinned up in the village', state: 'now' }] })
  return out
}
export const questFor = (s, opts) => quests(s, opts)[0] || null

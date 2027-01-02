// What the quest card has to tell her by itself: a story or favour she has taken up, a part that is done, the whole of it
// (KT, 2 January 2027). Only for this sitting, never saved. Pure; drawn by QuestNews.jsx. Guide: docs/characters/village-stories.md
//   { id, kind: 'start' | 'part' | 'end', favour?, title, who, line?, part?, parts?, gifts?: [[item, n]], from?, keep?, at?, left, heard }
export const SECONDS = { start: 6, part: 7, end: 8 }
const waiting = []

/** the next one says everything that has not been seen yet about the same story */
export function tell(n) {
  globalThis.__tpAudio?.warm?.() // the chime may still have to be fetched
  const i = waiting.findIndex(x => x.id === n.id && !x.heard), before = i < 0 ? null : waiting.splice(i, 1)[0]
  waiting.push({ ...n, gifts: [...before?.gifts || [], ...n.gifts || []], left: SECONDS[n.kind] })
}
/** the one to show now, or null */
export const news = () => waiting[0] || null
/** it has been on the screen for so many seconds more. True when that was long enough */
export function shown(n, seconds) { n.left -= seconds; if (n.left > 0) return false; done(n); return true }
export function done(n) { const i = waiting.indexOf(n); if (i >= 0) waiting.splice(i, 1) }
export const forget = () => { waiting.length = 0 }

/** the words on the yellow band */
export const band = ({ kind, favour, part, parts }) => kind === 'start' ? favour ? 'New favour' : 'New story' : kind === 'part' ? `Part ${part} of ${parts} done` : favour ? 'Favour done' : 'Story finished'
/** which of the three chimes: a favour handed over is a part, not a whole story */
export const chime = ({ kind, favour }) => kind === 'start' ? 'story_start' : kind === 'end' && !favour ? 'story_end' : 'story_part'

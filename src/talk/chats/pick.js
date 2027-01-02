// Which conversation a villager starts, what the replies lead to, and what they remember. Pure: no DOM, no clock.
// A reply is something she says (you) or does (act). How to write one: docs/characters/village-talk.md
//
// ctx: { day, period, weather, stage, doing, hearts, recent }   memory: { [chat id]: [day, reply index] }, kept on the friend
export const PER_DAY = 2 // whole conversations a day; after that a passing remark
const REST = 7 // days before one may come back
const list = x => Array.isArray(x) ? x : [x]

// 'laugh: Oh, you.' -> the words and the voice they are said in. No cue: the voice reads the line itself.
// '@grandpa: That’s never my size.' is said by somebody else who is there, and '*It’s small and round.' is what she sees
// (stories only): nobody says it.
const CUE = /^(?:@([^:]+): )?(?:(hello|chat|happy|laugh|curious|surprise|sad|soft): )?/
export function line(text) {
  if (text[0] === '*') return { text: text.slice(1), feel: undefined, who: '*' }
  const [cue, who, feel] = CUE.exec(text), said = { text: text.slice(cue.length), feel }
  return who ? { ...said, who } : said
}

// How far a story is: `until` is everyday talk that it overtakes, `since` is talk that it brings.
// 'gloves': once that story has begun. ['gloves', 3]: once three chapters are done.
function told(point, stories) {
  const [id, chapters] = list(point), entry = stories?.[id]
  return !!entry && (chapters === undefined || entry.ch >= chapters)
}
export function fits(chat, ctx, memory) {
  const seen = memory[chat.id]
  if (seen && seen[0] === ctx.day) return false
  if (chat.hearts > (ctx.hearts || 0)) return false
  if (chat.until && told(chat.until, ctx.stories)) return false
  if (chat.since && !told(chat.since, ctx.stories)) return false
  // busy with a small thing of their own (npc/moments.js): what they say about their usual work can wait
  if (ctx.doing && chat.stage) return false
  for (const k of ['stage', 'doing', 'period', 'weather', 'recent']) if (chat[k] && !list(chat[k]).includes(ctx[k])) return false
  if (!chat.after) return true
  // a callback needs the talk it follows, on an earlier day, and is said once for each time that talk happened
  const [id, reply] = list(chat.after), first = memory[id]
  return !!first && first[0] < ctx.day && (reply === undefined || first[1] === reply) && !(seen && seen[0] > first[0])
}

// steady for one villager, day and turn: walking off and coming back does not deal a new conversation
export function roll(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h = Math.imul(h ^ h >>> 15, 2246822507)
  return ((h ^ h >>> 13) >>> 0) / 4294967296
}

export const talksToday = (memory, day) => Object.values(memory).filter(m => m[0] === day).length

// Being asked is a small surprise: not within two days of the last time, and not every time it could be.
const QUIET_DAYS = 2
function mayAsk(key, chats, ctx, memory) {
  const last = Math.max(-Infinity, ...chats.filter(c => memory[c.id] && asks(c)).map(c => memory[c.id][0]))
  if (ctx.day - last <= QUIET_DAYS) return 'no'
  return roll(`${key} ${ctx.day} asks`) < .5 ? 'yes' : 'busy' // in the middle of something worth asking about, they still do
}

export function pickChat(key, chats, ctx, memory = {}) {
  if (talksToday(memory, ctx.day) >= PER_DAY) return null
  const may = mayAsk(key, chats, ctx, memory)
  let best = null, top = -Infinity
  for (const chat of chats) {
    if (!fits(chat, ctx, memory) || may === 'no' && asks(chat)) continue
    const seen = memory[chat.id], ago = seen ? ctx.day - seen[0] : Infinity
    if (ago < REST) continue // a passing remark is better than the same talk again
    let score = roll(`${key} ${ctx.day} ${chat.id}`) * 12
    if (!seen) score += 100
    else score += Math.min(ago, 60)
    if (chat.after) score += 60 // they have been waiting to tell her
    if (chat.recent) score += 14
    if (chat.doing) score += seen ? 20 : 80 // it is in their hands: they talk about that first
    if (asks(chat) && may === 'busy' && !chat.doing) score -= 120 // only when nothing else is fresh
    for (const k of ['stage', 'weather', 'period', 'hearts']) if (chat[k]) score += 6 // what is happening now comes first
    if (score > top) { top = score; best = chat }
  }
  return best
}

// How often a talk stops for her answer: 0 they just talk, 1 once, 2 it goes back and forth.
export const asks = part => !part ? 0 : (part.replies ? 1 + Math.max(0, ...part.replies.map(asks)) : 0) + asks(part.next)

const join = (lines, said, part) => ({ ...lines, pages: [...lines.pages, ...said.map(l => l.text)], emotions: [...lines.emotions, ...said.map(l => l.feel)], who: [...lines.who, ...said.map(l => l.who)], replies: part?.replies || null, next: part?.next || null })
const flow = (lines, said, part) => part && !part.replies && part.next ? flow(lines, [...said, ...list(part.next.say).map(line)], part.next) : join(lines, said, part)

// -> the lines object the talk box and the voices read. `yours` holds what she said, by the page it was answered on.
export const openChat = (profile, chat) =>
  flow({ name: profile.name, role: profile.role, chat: chat.id, greetingPage: 0, pages: [], emotions: [], who: [], yours: {} }, list(chat.say).map(line), chat)

// She answers. They pick up on it, and then carry on: with the reply's own turn if it has one, or with the rest of the talk.
export function answer(lines, index) {
  const reply = lines.replies?.[index]
  if (!reply) return null
  const said = { ...lines, chose: lines.chose ?? index, yours: { ...lines.yours, [lines.pages.length]: reply } }
  return flow(said, list(reply.back).map(line), { replies: reply.replies, next: lines.next })
}

export function remember(memory, lines, day) { memory[lines.chat] = [day, lines.chose ?? -1]; return memory }

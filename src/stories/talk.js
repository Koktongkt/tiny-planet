// A chapter in the talk box: the same pages, replies and turns as a chat (talk/chats/pick.js), and what she chose on the way.
import { answer, openChat } from '../talk/chats/pick.js'
import { replies } from './rules.js'

export const NOT_TODAY = 'Not today'
/** the lines object for a step: `story` says which one, and gathers her choices until the talk has ended */
export function openStory(profile, { id, n, step }, s) {
  const { chat, ...lines } = openChat(profile, step.replies ? { ...step, replies: replies(s, step, s.stories[id]?.set) } : step)
  return { ...lines, story: { id, n, set: {} } }
}
export function answerStory(lines, index) {
  const reply = lines.replies?.[index]; if (!reply) return null
  const story = { ...lines.story, set: { ...lines.story.set, ...reply.set, ...reply.once && { [reply.once]: true } }, given: reply.give || lines.story.given, later: !!reply.later }
  return { ...answer(reply.later ? { ...lines, next: null } : lines, index), story }
}

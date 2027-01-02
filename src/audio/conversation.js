import { emotions } from './villagerVoices.js'

const giftReactions = {love:'happy', like:'happy', dislike:'sad', neutral:'chat'}
const emphatic = new Set(['laugh','happy','surprise','sad'])

function infer(text) {
  if (/^shh+\b|\bsleep well\b|^get home safe\b/i.test(text)) return 'soft'
  if (/\b(ha ha|hehe|heh|giggl\w*|tickles|laugh\w*|funny)\b|fetches better than my nephew/i.test(text)) return 'laugh'
  if (/\b(oops|wow|goodness|whoa|surprise)\b|\boh!|!\?|\?!/i.test(text)) return 'surprise'
  if (/\b(sorry|sad|disappointed|miss you|too bad)\b/i.test(text)) return 'sad'
  if (/\b(clever hands|thank you|good find)\b/i.test(text)) return 'happy'
  if (text.includes('?')) return 'curious'
  if (text.includes('!')) return 'happy'
  return 'chat'
}

// Only inferred reactions ease off after a strong beat. Authored cues and
// gift outcomes are intentional, even when several of them are consecutive.
export function delivery(lines, page, previous) {
  if (Object.hasOwn(giftReactions, lines?.gift)) return {feeling:giftReactions[lines.gift], level:1}
  const hint = lines?.emotions?.[page]
  if (emotions.includes(hint)) return {feeling:hint, level:1}
  if (hint === 'soft') return {feeling:'chat', level:.86}
  if (page === (lines?.greetingPage ?? 0)) return {feeling:'hello', level:1}

  const feeling = infer(lines?.pages?.[page] || '')
  if (feeling === 'soft') return {feeling:'chat', level:.86}
  if (emphatic.has(feeling)) {
    if (emphatic.has(previous)) return {feeling:'chat', level:.94}
    // Sad takes are already quieter than ordinary speech.
    return {feeling, level:feeling === 'sad' ? 1 : .93}
  }
  return {feeling, level:1}
}

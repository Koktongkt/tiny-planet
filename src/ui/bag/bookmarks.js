// Keys without a prefix are recipe ids so the old "live-..." selection still works.
// Item goals are separate: having a bowl of soup is different from preparing one.
import { recipeById } from './inventory.js'

export const goalId = key => key?.startsWith('item:') ? key : recipeById(key)?.id || ''
export const isTracking = (s, key) => !!key && goalId(s.satchel.tracked) === key
export const savedKeys = s => [...new Set([s.satchel.tracked, ...s.satchel.bookmarks].map(goalId).filter(Boolean))]
export const isSaved = (s, key) => isTracking(s, key) || s.satchel.bookmarks.some(k => k === key || goalId(k) === key)

// Stopping a goal keeps its bookmark. Only explicitly removing the bookmark forgets it.
export function track(s, key) {
  const book = s.satchel, id = goalId(key)
  if (key && !id) return
  const saved = savedKeys(s)
  if (id && !saved.includes(id)) saved.push(id)
  book.bookmarks = saved
  book.tracked = id
  book.hideTracked = false
}

export function toggleBookmark(s, key) {
  const id = goalId(key)
  if (!id) return
  const saved = savedKeys(s)
  if (isTracking(s, id)) track(s, '')
  s.satchel.bookmarks = saved.includes(id) ? saved.filter(k => k !== id) : [...saved, id]
}

// Old hidden trackers are still saved. Only a visible goal gets the active pin.
export function goalMark(s, key) {
  if (!s.satchel.hideTracked && isTracking(s, key)) return 'pin'
  return isSaved(s, key) ? 'bookmark' : null
}

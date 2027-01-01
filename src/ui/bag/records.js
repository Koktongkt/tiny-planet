export const newRecords = () => ({ first: {}, last: {}, seq: 0, favourites: [], tracked: '', bookmarks: [], hideTracked: false, guidance: 'gentle', notes: {} })
// First discoveries stay marked in the Guide until opened during this session.
const unread = new WeakMap()
export const newFind = (s, id) => unread.get(s)?.has(id) || false
export const openFind = (s, id) => unread.get(s)?.delete(id)
export function recordGain(s, id) {
  const book = s.satchel
  if (!s.seen[id] && book.first[id] == null) {
    book.first[id] = s.day
    if (!unread.has(s)) unread.set(s, new Set())
    unread.get(s).add(id)
  }
  book.last[id] = ++book.seq
}

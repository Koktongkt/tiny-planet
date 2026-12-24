export const newRecords = () => ({ first: {}, last: {}, seq: 0, favourites: [], tracked: '', notes: {} })
export function recordGain(s, id) {
  const book = s.satchel
  if (!s.seen[id] && book.first[id] == null) book.first[id] = s.day
  book.last[id] = ++book.seq
}

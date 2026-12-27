// The heather rocks' daily picking: which sprigs and cloudberries are still there, and the one white heather that flowers in a new place
// each morning. Pure rules over the save's `taken` record (key -> day), so there are no new save fields. Guide: docs/heather-rocks.md.
const KEY = { heather: (i) => `heath-sprig-${i}`, cloudberry: (i) => `heath-berry-${i}`, white_heather: () => 'heath-white' }
/** the spot the white heather flowers in today, 0 to count - 1; never the same one two days running */
export const whiteSpot = (day, count) => (day * 2 + Math.floor(day / count)) % count
/** is this one still there today? (white heather: is it in flower at spot i, of `count`?) */
export const ready = (taken, item, i, day, count) => taken[KEY[item](i)] !== day && (item !== 'white_heather' || whiteSpot(day, count) === i)
export function pick(taken, item, i, day, count) { if (!ready(taken, item, i, day, count)) return false; taken[KEY[item](i)] = day; return true }

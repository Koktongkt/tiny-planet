// The village's fixed trips are short tables, read by this one function. A line is
//   [name, part of the day, which days, from, until, {person: stop}]
// `from` and `until` are positions of the planet's clock (or of whatever the caller counts in) within that part.
// The first line that names the person wins, so a new trip goes at the END of its table: it can then only take time
// that nothing older uses. Guide: docs/characters/village-diary.md
export function due(trips, key, day, period, at) {
  for (const t of trips) if (t[1] === period && at > t[3] && at <= t[4] && t[5][key] && t[2](day)) return t[5][key]
  return null
}
export const daily = () => true
/** the same calendar, except that a day which is already taken is made up on the next one */
export const moved = (wish, taken) => day => wish(day) ? !taken(day) : wish(day - 1) && taken(day - 1)
/** Ishi's quiet time by the great tree, on these evenings */
export const quietEvening = day => day % 5 === 2

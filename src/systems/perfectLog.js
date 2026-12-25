// Which perfect dishes she has cooked. Eating a dish does not remove the mark.
// The field lives on journal.perfect, which the save normalizer already keeps.
export function notePerfect(s, itemId, day) {
  if (typeof itemId !== 'string' || !itemId.endsWith('_perfect')) return false
  const j = s.journal || (s.journal = { forage: {}, relics: {} })
  const log = j.perfect || (j.perfect = {})
  if (log[itemId] != null) return false
  log[itemId] = day
  return true
}
export const perfected = (s, dish) => s.journal?.perfect?.[dish + '_perfect'] != null

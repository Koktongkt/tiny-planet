// The short word under each picture when several actions share one bubble (docs/cloud-pocket.md, "Nearby actions").
// An action keeps its own verb unless it is listed here. The full wording stays as the button's label for screen readers.
const SHORT = {
  'Switch on': 'Lamp on', 'Switch off': 'Lamp off', 'Change outfit': 'Outfit', 'Tidy bed': 'Tidy',
  'Other dish': 'Next dish', Cookbook: 'Recipes', 'Add a log': 'Add log', 'Step outside': 'Go out',
  'Feed grass': 'Feed', 'Brush wool': 'Brush', 'Sit down': 'Sit', 'Plant Sky Seed': 'Sky Seed',
  'Wave to': 'Wave', 'Offer a persimmon': 'Offer fruit', 'Return lost charm': 'Return charm', 'Give a gift': 'Gift',
}
const NAMED = new Set(['Talk to', 'Pet']) // people and animals keep their name

export const tileWord = ({ verb, name }) => ({ word: SHORT[verb] ?? verb, name: NAMED.has(verb) && name ? name : null })
// main first, then the keys in the order the hand finds them: F, G, T
export const rowOf = ({ alt, extra, tidy }) => [alt, extra, tidy].filter(Boolean)

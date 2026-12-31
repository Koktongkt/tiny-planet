// Which stories there are. The words come later: each file is fetched when its story may begin or is under way.
// `thing`: what the finished story leaves on the shelf in her cottage (things/keepsakes.js).
// `from`: the first day (0 is the day she moves in) and, when one follows another, how far that one must be.
// `pair`: the other half of that one, so it may always begin, however many she has under way.
export const cards = [
  { id: 'stone-bread', who: 'baker', title: 'Stone bread', thing: 'loaf', from: { day: 1 } },
  { id: 'ribbons', who: 'miller girl', title: 'Who lends the wind', thing: 'ribbon', from: { day: 1 } },
  { id: 'gate-letter', who: 'postman', title: 'The one who fixed the gate', thing: 'peg', from: { day: 2 } },
  { id: 'gloves', who: 'masaru', title: 'One glove', thing: 'candle', from: { day: 3 } },
  { id: 'blanket', who: 'grandma', title: 'The thing without a sleeve', thing: 'wool', from: { after: ['stone-bread', 2] } },
  { id: 'taste', who: 'cook', title: 'The missing taste', thing: 'salt', from: { day: 4 } },
  { id: 'dark-bit', who: 'big sister', title: 'The dark bit', thing: 'mossjar', from: { day: 5 } },
  { id: 'moths', who: 'old lady', title: 'Where moths go', thing: 'moth', from: { day: 6 } },
  { id: 'marmalade', who: 'yukata lady', title: 'The marmalade', thing: 'buttons', from: { day: 7 } },
  { id: 'bear', who: 'grandpa', title: 'The bear’s half', thing: 'half', from: { day: 8 } },
  { id: 'duck', who: 'scholar', title: 'Ask about the duck', thing: 'duck', from: { day: 9 } },
  { id: 'crown', who: 'basket girl', title: 'The secret crown', thing: 'crown', from: { day: 10 } },
  { id: 'goro', who: 'toddler', title: 'Goro', thing: 'goro', from: { day: 11 } },
  { id: 'sock', who: 'dock boy', title: 'Number forty-two', thing: 'sock', pair: true, from: { after: ['goro', 2] } },
  { id: 'club', who: 'cap boy', title: 'The explorer club', thing: 'jar', from: { day: 12 } },
  { id: 'queen', who: 'koharu', title: 'A letter to the queen', thing: 'seal', from: { day: 13 } },
  { id: 'button', who: 'mother', title: 'The button', thing: 'star', from: { day: 14 } },
]
export const files = {
  'stone-bread': () => import('./kiko.js'),
  ribbons: () => import('./suzu.js'),
  'gate-letter': () => import('./tanabe.js'),
  gloves: () => import('./masaru.js'),
  blanket: () => import('./fuku.js'),
  taste: () => import('./daikichi.js'),
  'dark-bit': () => import('./natsu.js'),
  moths: () => import('./ume.js'),
  marmalade: () => import('./shizuka.js'),
  bear: () => import('./ishi.js'),
  duck: () => import('./hoshino.js'),
  crown: () => import('./hana.js'),
  goro: () => import('./momo.js'),
  sock: () => import('./kenta.js'),
  club: () => import('./sota.js'),
  queen: () => import('./koharu.js'),
  button: () => import('./aiko.js'),
}

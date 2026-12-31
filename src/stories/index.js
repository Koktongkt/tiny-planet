// Which stories there are. The words come later: each file is fetched when its story may begin or is under way.
// `thing`: what the finished story leaves on the shelf in her cottage (things/keepsakes.js).
// `from`: the first day (0 is the day she moves in) and, when one follows another, how far that one must be.
export const cards = [
  { id: 'stone-bread', who: 'baker', title: 'Stone bread', thing: 'loaf', from: { day: 1 } },
  { id: 'ribbons', who: 'miller girl', title: 'Who lends the wind', thing: 'ribbon', from: { day: 1 } },
  { id: 'gate-letter', who: 'postman', title: 'The one who fixed the gate', thing: 'peg', from: { day: 2 } },
  { id: 'gloves', who: 'masaru', title: 'One glove', thing: 'candle', from: { day: 3 } },
  { id: 'blanket', who: 'grandma', title: 'The thing without a sleeve', thing: 'wool', from: { after: ['stone-bread', 2] } },
]
export const files = {
  'stone-bread': () => import('./kiko.js'),
  ribbons: () => import('./suzu.js'),
  'gate-letter': () => import('./tanabe.js'),
  gloves: () => import('./masaru.js'),
  blanket: () => import('./fuku.js'),
}

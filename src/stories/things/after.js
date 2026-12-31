// What a finished story leaves in the village. Pure rules and words (tests/unit/story-after.test.mjs): the loaf on her step,
// letters from friends, Masaru's shelf of things that turned up, and Suzu's forecast. Drawn by Remains.jsx, opened by deeds.js.
const over = (s, id) => s.stories?.[id]?.done != null
const taken = (s, k) => s.taken[k] ?? -99

/** "Oops.": a loaf the morning after a rainy day, or after a day that wore her out */
export const loafToday = (s, rained) => over(s, 'stone-bread') && taken(s, 'oops') < s.day && s.day > s.stories['stone-bread'].done && (rained(s.day - 1) || taken(s, 'tired') === s.day - 1)
export const LOAF_ENERGY = 30

/** a letter every third day from somebody whose story is finished, once Tanabe's own is */
export const POST = [
  { id: 'kiko', after: 'stone-bread', gift: ['acorn_cookie', 1], text: ['The stone loaf went flying this morning. I caught it. That’s twice now.', 'There’s something soft in with this. I didn’t put a mark on it. You’ll know.', 'Kiko'] },
  { id: 'suzu', after: 'ribbons', gift: ['fluff', 2], text: ['The wind came from the sea at nine, and from the sea at ten. At eleven I had lunch.', 'I’m sending you some fluff. It’s already been up the hill once, so it knows the way.', 'Suzu, scientist'] },
  { id: 'masaru', after: 'gloves', gift: ['coin', 3], text: ['I counted the candles twice today and got it right both times.', 'I didn’t know what to do with the rest of the afternoon. I found these behind the till.', 'Masaru'] },
  { id: 'fuku', after: 'blanket', gift: ['wool', 2], text: ['I’ve found my glasses. I was wearing them to look for them.', 'I had some wool left over. It’s your colour, so it can’t be anybody else’s.', 'Fuku'] },
  { id: 'tanabe', after: 'gate-letter', gift: ['pine_tea', 1], text: ['I’ve put a good many letters in this box, and never one of my own.', 'The kettle was on again. I thought you’d like to know how it tastes.', 'Tanabe'] },
  { id: 'kiko-2', after: 'stone-bread', gift: ['jam', 1], text: ['Somebody asked for “the one with the mistake in it”. I’ve stopped explaining.', 'Kiko'] },
  { id: 'suzu-2', after: 'ribbons', gift: ['berries', 3], text: ['I told Papa he was right about ONE thing. He’s told eleven people. I’ve been counting.', 'Suzu, scientist'] },
  { id: 'fuku-2', after: 'blanket', gift: ['tea', 2], text: ['Ishi says he doesn’t fall asleep in the evenings. He’s listening. He listens very loudly.', 'Fuku'] },
]
const EVERY = 3
export function postToday(s) {
  if (!over(s, 'gate-letter') || s.day <= s.stories['gate-letter'].done || s.day - taken(s, 'post') < EVERY) return null
  return POST.find(p => over(s, p.after) && s.day > s.stories[p.after].done && taken(s, 'post:' + p.id) < 0) || null
}

/** three things on Masaru's shelf, new each week, for coins */
const WARES = [['honey', 4], ['wool', 3], ['crystal', 5], ['pine_tea', 4], ['driftwood', 2], ['jam', 4], ['glowmoss', 4], ['acorn_cookie', 3], ['fluff', 2], ['clay', 2], ['shell', 3], ['bamboo', 2], ['sunflower', 4], ['yuzu', 4]]
export function shelf(s) {
  const week = Math.floor(s.day / 7), left = [...WARES], out = []
  for (let k = week * 7919 + 5; out.length < 3; k = (k * 1103515245 + 12345) % 2147483648) out.push(...left.splice(k % left.length, 1))
  return out.map(([id, price]) => ({ id, price, sold: taken(s, 'shelf:' + id) === week }))
}
export function buy(s, id) {
  const it = shelf(s).find(x => x.id === id)
  if (!it || it.sold || (s.inv.coin || 0) < it.price) return false
  if (!(s.inv.coin -= it.price)) delete s.inv.coin
  s.taken['shelf:' + id] = Math.floor(s.day / 7)
  return true
}

/** Suzu on tomorrow. She is always right: it reads the sky the game will really have. */
export function forecast(kind, from) {
  return {
    rain: `Tomorrow? Rain, from about ${from} o’clock. I’ve written it down, so it has to.`,
    drizzle: 'Tomorrow? Drizzle. That’s rain that can’t make up its mind.',
    cloudy: 'Tomorrow? Clouds. But only the empty kind.',
    breezy: 'Tomorrow? WIND. Proper wind. If you’ve got a hat, hold it with both hands. One won’t do.',
    clear: 'Tomorrow? Sun. All of it. The wind’s busy round the other side.',
  }[kind]
}

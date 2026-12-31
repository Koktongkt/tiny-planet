// What a finished story leaves in the village. Pure rules and words (tests/unit/story-after.test.mjs): the loaf on her step,
// letters from friends, Masaru's shelf of things that turned up, Suzu's forecast, Daikichi's bowl for a tired face, the tea she
// named, the card in the museum and Granny Ume's gossip. Drawn by Remains.jsx, opened by deeds.js.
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

/** Daikichi hands her a bowl when she comes by worn out, once a day, before she has said a word */
export const bowlToday = s => over(s, 'taste') && s.energy < 25 && taken(s, 'bowl') !== s.day
export const BOWL = { energy: 30, said: 'Sit. Eat. Don’t say a word. I know that face.' }

/** the tea she named for Shizuka, as it stands on the board, and what Shizuka says when she orders it */
const TEAS = {
  warm: { name: 'First Warm Day', said: 'One First Warm Day. Mind the draught. I’ve left the door open on purpose.' },
  letter: { name: 'Letter Read Twice', said: 'One Letter Read Twice. Take your time over the second half.' },
  snow: { name: 'Snow From Indoors', said: 'One Snow From Indoors. Sit a little closer, then.' },
}
export const teaOnBoard = s => over(s, 'marmalade') ? TEAS[s.stories.marmalade.set.tea] || TEAS.warm : null

/** the card she wrote for the oldest spoon on the planet */
const CARDS = {
  roughly: ['“A spoon. Eight hundred years old, roughly.”', 'Somebody has underlined “roughly”. Twice, in two different pencils.'],
  picnic: ['“Lost at a picnic. Found by a friend.”', 'There’s no footnote. There’s a very small gap where one would go.'],
  ishi: ['“Ask Ishi.”', 'People do. He tells them about the wasp.'],
}
export const spoonCard = s => CARDS[s.stories?.duck?.set.card] || CARDS.roughly

/** Granny Ume pays in gossip: once a day, one thing that a neighbour would love. `prefs`: systems/friendship.js PREFS */
const untold = (s, key, prefs) => (prefs[key]?.love || []).find(id => !s.friends.list[key]?.seen?.[id])
/** the neighbours she has met whom Ume still has something to tell about */
const met = f => !!f && (f.metDay != null || f.hearts > 0)
export const talkedAbout = (s, prefs) => Object.keys(prefs).filter(key => key !== 'old lady' && met(s.friends.list[key]) && untold(s, key, prefs))
export const gossipToday = (s, prefs) => over(s, 'moths') && taken(s, 'gossip') !== s.day && talkedAbout(s, prefs).length > 0
/** the item, once it is written in the journal, or null */
export function gossip(s, key, prefs) {
  const id = gossipToday(s, prefs) && talkedAbout(s, prefs).includes(key) && untold(s, key, prefs)
  if (!id) return null
  const f = s.friends.list[key]; f.seen = { ...f.seen, [id]: 'love' }; s.taken.gossip = s.day
  return id
}
const WHISPERS = [
  (who, it) => `${who}? Easy. ${it}. And you never heard it from me.`,
  (who, it) => `${it}. I’ve seen ${who}’s face when it turns up. You’ll see it too.`,
  (who, it) => `${it}, for ${who}. If anybody asks, the beans told you.`,
  (who, it) => `Ah. ${who}. ${it}, dear. Don’t wrap it. It only makes people nervous.`,
  (who, it) => `${it}. ${who} won’t ask for it. Nobody ever does ask. That’s what I’m for.`,
]
export const whisper = (s, who, it) => WHISPERS[s.day % WHISPERS.length](who, it)

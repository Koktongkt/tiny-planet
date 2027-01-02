// What the finished stories of the rice farm, the mill, the bee farm and the lake leave behind. Pure rules and words, like
// after.js (tests/unit/story-fields.test.mjs): what the scarecrow wears, what the mud gives back, a flower that goes round
// with the water, honey with her own garden in it, and the two of them humming in the evening. Offered by fieldwork.js.
import { outfits } from '../../home/personal.js'
import { PICKED } from './after.js'

const over = (s, id) => s.stories?.[id]?.done != null
const set = (s, id) => s.stories?.[id]?.set || {}
/** days since something of a finished story last happened */
const since = (s, id, key) => s.day - Math.max(s.stories[id].done, s.taken[key] ?? -99)

// ---------- the scarecrow ----------
/** what she owns, and so what he may borrow: 'own' is what he came in */
export const wardrobe = s => ['own', ...Object.keys(outfits).filter(id => !outfits[id].prize || s.unlocked?.['prize:' + id])]
/** what he has on, once his own story is over */
export const wears = s => { const id = over(s, 'boot') && set(s, 'boot').wears; return id && outfits[id] ? id : 'own' }
export const looks = s => set(s, 'boot').looks || 0
/** the next thing in the wardrobe. -> what she says about it */
export function wearNext(s) {
  const all = wardrobe(s), id = all[(all.indexOf(wears(s)) + 1) % all.length], e = s.stories.boot
  e.set = { ...e.set, wears: id, looks: looks(s) + 1 }
  return id === 'own' ? 'He’s back in his own things. He looks relieved.' : `He’s in your ${outfits[id].name} now. It’s a little tight.`
}
const NAMES = ['Professor. Any news?', 'Admiral. No boats today.', 'your Lordship.', 'Doctor. I’m quite well.', 'Auntie. You’re looking tall.', 'Mayor. The birds send their regards.', 'Maestro. Keep your arms up.', 'Cousin. You’ve lost weight.', 'Your Majesty. Mind the puddle.']
/** Tetsuo has a new name for him each time */
export const greeting = (s, period) => `${period === 'evening' || period === 'night' ? 'Evening' : 'Morning'}, ${NAMES[(looks(s) + NAMES.length - 1) % NAMES.length]}`

/** the mud at the top gate gives something back now and then. It is never a hat. */
export const MUD = [
  ['coin', 2, 'Two old coins, stuck together. They must have been getting on well.'],
  ['shell', 1, 'A shell. The sea is a long way off. The mud isn’t saying.'],
  ['clay', 2, 'Two good lumps of clay. That’s just the mud, being generous with itself.'],
  ['shard', 1, 'A piece of a blue plate. Somebody had a nice lunch up here.'],
  ['crystal', 1, 'A crystal, very clean. It looks as if it’s been thinking.'],
  ['stone', 2, 'Two stones. The mud says sorry. It’s had a slow week.'],
  ['acorn', 2, 'Two acorns. There isn’t an oak for half a mile.'],
]
const REST = 4
export const mudToday = s => { if (!over(s, 'boot') || since(s, 'boot', 'mud') < REST) return null; const [id, n, text] = MUD[Math.max(s.stories.boot.done, s.taken.mud ?? 0) % MUD.length]; return { id, n, text } }

// ---------- Yui's water ----------
export const GOODBYE = ['It goes round once, and off it goes.', 'You wave. You wave at the front of it.', 'It bumps into the bank, says sorry, and goes on.', 'Off it goes. It doesn’t look back. It hasn’t got anything to do it with.']
/** a flower she could put into the water at the last gate: one at a time */
export const forWater = s => over(s, 'petal') && !set(s, 'petal').sent && PICKED.find(id => s.inv[id] > 0 && !s.satchel.favourites.includes(id)) || null
export function setAfloat(s, id) {
  if (!id || forWater(s) !== id) return false
  if (!--s.inv[id]) delete s.inv[id]
  const e = s.stories.petal; e.set = { ...e.set, sent: [id, s.day], trips: (e.set.trips || 0) + 1 }
  return true
}
const ALONG = [['shell', 'Your flower’s come round, and there’s a shell with it. Nobody on this farm has ever lost a shell.'], ['coin', 'Your flower’s come round. There’s a coin sitting in it, like somebody on a boat.'], ['firefly', 'Your flower’s come round, and a firefly has come too. It didn’t want to walk.'], ['shard', 'Your flower’s come round, with a bit of blue plate. It’s from somewhere else entirely.']]
const PLAIN = ['It’s your flower, at the top again. It went past everybody in the night.', 'There it is. It’s a little wet, and rather pleased with itself.']
/** by morning it is at the top gate again, and every third one has brought something. -> { id, with, text } */
export function ashore(s) {
  const { sent, trips = 1 } = set(s, 'petal')
  if (!over(s, 'petal') || !sent || sent[1] >= s.day) return null
  const [extra, text] = trips % 3 ? [null, PLAIN[trips % 2]] : ALONG[(trips / 3 - 1) % ALONG.length]
  return { id: sent[0], with: extra, text }
}
export function takeAshore(s) { const e = s.stories.petal, { sent, ...rest } = e.set; e.set = rest }

// ---------- Mitsuki's honey ----------
const GROWN = { skyseed: 'Skyberry', turnip: 'Turnip', carrot: 'Carrot', herb: 'Herbs' }
/** a jar on her step now and then. The label says what she has been growing */
export function honeyToday(s) {
  if (!over(s, 'late-bee') || since(s, 'late-bee', 'honey') < 5) return null
  const many = {}; for (const { cropId } of s.garden.plots) if (GROWN[cropId]) many[cropId] = (many[cropId] || 0) + 1
  const [a, b] = Object.keys(many).sort((x, y) => many[y] - many[x])
  return { label: !a ? 'Fresh Air, and a Bit of Gate' : !b ? `Mostly ${GROWN[a]}` : many[a] === many[b] ? `${GROWN[a]} and ${GROWN[b]}` : `Mostly ${GROWN[a]}, Some ${GROWN[b]}` }
}

// ---------- the soup song ----------
export const humTonight = (s, period) => over(s, 'song') && period === 'evening' && s.taken.hum !== s.day

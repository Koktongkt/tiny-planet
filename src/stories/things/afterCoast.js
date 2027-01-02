// What the finished stories of the lake's dock and the harbour leave behind. Pure rules and words, like after.js
// (tests/unit/story-coast.test.mjs): the Mayor at dusk, the one that goes home once a day and what she tells the others, Mina's
// list, scratches on a float, and a tune with an end on it. Offered by coastwork.js.

const over = (s, id) => s.stories?.[id]?.done != null
const set = (s, id) => s.stories?.[id]?.set || {}
const put = (s, id, more) => { const e = s.stories[id]; e.set = { ...e.set, ...more } }

// ---------- the Mayor ----------
export const mayorTonight = (s, period) => over(s, 'mayor') && period === 'evening' && s.taken.mayor !== s.day
export const MAYOR = ['He comes up, and he looks near you. It’s a very long look.', 'Once round. That’s “good evening.” He’s always been polite.', 'He blows one bubble. You nod. You think that was a motion, and you think it was carried.',
  'He shows you both his flies, one side at a time. He’s still wearing yours.', 'He stays until the lamp stops swinging. Then he’s got things to see to.']

// ---------- Margaret ----------
export const PRICE = 2
const TODAY = [['mackerel', 'That one? That’s Margaret. Mind her chin. Any water you like, she isn’t fussy.'], ['flounder', 'She’s tired again, poor love. Somewhere with a view, I think.'], ['puffer', 'She’s in a mood, so hold the bucket low. Two coins, dear. Thank you for her.']]
const HOME = ['She looks up at you once. They always do.', 'Off she goes. She’ll tell the others.', 'She goes round once, to be sure, and then she’s gone.']
/** Oharu has one in the end tray every day, and she's for sale to anybody who'll carry her home */
export const freeToday = s => over(s, 'margaret') && s.taken.free !== s.day && !set(s, 'margaret').carried
export const todays = s => TODAY[s.day % TODAY.length][0]
export function throwBack(s) {
  if (!freeToday(s) || (s.inv.coin || 0) < PRICE) return null
  if (!(s.inv.coin -= PRICE)) delete s.inv.coin
  const [kind, said] = TODAY[s.day % TODAY.length]
  s.taken.free = s.day; put(s, 'margaret', { carried: kind })
  return { kind, said }
}
/** who is in the bucket now, and where she is let go: by the next day the fish there have all heard about it */
export const TAKEN = s => over(s, 'margaret') && set(s, 'margaret').carried || null
export function letHome(s, zone) {
  const { carried, ...rest } = set(s, 'margaret'); if (!carried) return null
  s.stories.margaret.set = { ...rest, heard: [zone, s.day], home: (rest.home || 0) + 1 }
  return HOME[(rest.home || 0) % HOME.length]
}
/** the fish in this water come sooner to have a look at her, the day after */
export const heard = (s, zone) => { const [where, day] = set(s, 'margaret').heard || []; return where === zone && s.day === day + 1 }

// ---------- Mina's list ----------
const SOUND = { party: 'like a room after a party', snow: 'like snow', listening: 'like somebody listening' }
const FOUND = [['falls', 'Behind the noise of the waterfall. It’s only loud because it’s pleased.'], ['peak', 'The top of the Keepers’ Peak. You can see the pier. You can nearly see me.'], ['ruin', 'The old stones, out in the sea. Somebody has left them tidy.'], ['giant', 'Right under the big camphor. It’s like being indoors, but with more outdoors in it.']]
const COUNT = ['Three', 'Four', 'Five', 'Six']
/** it grows as she finds places for it */
export const LIST = ({ sound, been = [] }) => ['One. The other side. (Take somebody.)', `Two. Past the second buoy. It’s ${SOUND[sound] || SOUND.snow}.`, ...been.map((id, i) => `${COUNT[i]}. ${FOUND.find(x => x[0] === id)[1]}`), been.length < FOUND.length ? 'There’s room for more at the bottom. She’s left the pencil.' : 'It’s full. She’s pinned a second sheet under it, just in case.']
/** a place for the list: the first time she stands there after the story */
export function find(s, id) {
  const { been = [] } = set(s, 'buoy'); if (!over(s, 'buoy') || been.includes(id) || !FOUND.some(x => x[0] === id)) return false
  put(s, 'buoy', { been: [...been, id] }); return true
}
export const SIGHTS = ['One ring, and the pier rings back. That’ll be Mina.', 'It goes on for longer than you’d think. So does the quiet, and it isn’t frightening.', 'Somebody on the pier is waving with the wrong hand. That’s how everybody does it now.']

// ---------- her own float ----------
export const catches = s => Object.values(s.fish || {}).reduce((n, f) => n + (f.count || 0), 0)
/** one for every fish since Nagi gave it to her */
export const landed = s => Math.max(0, catches(s) - (set(s, 'float').from || 0))
export const scratches = n => !n ? 'It’s your float. It’s got a front, and not a scratch on it yet.' : n === 1 ? 'There’s one scratch on your float. It’s a bit crooked. You were excited.' : n < 206 ? `${n} scratches on its feet, and the last one’s as neat as the first.` : `${n} scratches. That’s as many as his. He’d have laughed.`

// ---------- the tune ----------
/** anybody on the quay does the next bit */
export const HUMS = { mio: ['“…Who’s next, then?” Oh! That’s me! I’m the end!', 'laugh'], angler: ['Mm-mm, da-DUM. …There. It’s got a roof on.', 'happy'], nagi: ['Da-da dum. Two herrings, please. Sorry. It just comes out with it.', 'laugh'], fishwife: ['Dum, dum… Oh, go on, then. Da-DUM. There.', 'happy'], fisherman: ['Hm-hm. …What? I’ve got a throat.', 'soft'], 'dock boy': ['DUM DUM DA-DUM! I know ALL of it! I know it LOUD!', 'laugh'], 'sailor girl': ['Da-da DUM dum. You can hear it from past the buoy, if the wind’s right.', 'happy'] }
/** the first time in a day that somebody finishes it for her */
export const hearOut = s => { if (s.taken.tune === s.day) return false; s.taken.tune = s.day; return true }

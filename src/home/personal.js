// Stable ids are stored instead of display strings or material values.
import { DRAWER_ITEMS, ITEMS } from '../game/items.js'

export const outfits = {
  keeper: { prize:true,name:'Keeper’s ceremonial outfit',scarf:'#efb64b',top:'#fdf1cf',bottom:'#763638',cuffs:'#df9b37' },
  woodland: { prize:true,name:'Woodland explorer',scarf:'#cb6c36',top:'#e2c69a',bottom:'#385e48',cuffs:'#89aa6c' },
  curator: { prize:true,name:'Master Curator',scarf:'#d89d33',top:'#fff4ce',bottom:'#203951',cuffs:'#c59a55' },
  festival: { prize:true,name:'Blue festival jacket',scarf:'#f4cf6a',top:'#5b87c4',bottom:'#34507c',cuffs:'#f4cf6a',stars:true }, // Aiko's old pattern, from Fuku (src/stories/aiko.js)
  denim: { name: 'Everyday denim', scarf: '#ca4931', top: '#f5dfbd', bottom: '#4067a0', cuffs: '#7899c6' },
  meadow: { name: 'Meadow walk', scarf: '#df8734', top: '#fff0cf', bottom: '#527c65', cuffs: '#93b79a' },
  plum: { name: 'Plum blossom', scarf: '#af4251', top: '#ffe0cd', bottom: '#855774', cuffs: '#bc8eaa' },
}
// Home wear for one activity at a time (HOME.wear), never saved: Mochi pyjamas in bed, a towel for the bath.
const pyjamas = { type: 'pyjamas', top: '#fbe6c8', bottom: '#fbe6c8', print: '#a9745a', trim: '#e8a89c', feet: '#a9745a', hat: 'cat' }
const towel = { type: 'towel', top: '#a9d3ea', bottom: '#a9d3ea', trim: '#fff6e6', feet: '#fff6e6', hat: 'foam', foam: ['#f3faff', '#cfe8f7'] }
export const homewear = wear => wear === 'towel' ? towel : wear ? pyjamas : null
export const books = {
  forest: ['The Lantern Woods', 'The mushrooms shone just long enough to show the way home.'],
  sea: ['Letters from the Pier', 'Every morning the tide returned one more letter, folded into a boat.'],
  kitchen: ['A Kitchen in Summer', 'For two perfect rice balls, start with enough rice for three. Pip is watching.'],
  wind: ['Poems for a Windmill', 'Four sails chase the wind all day. At dusk the wind comes back to play.'],
}
export const noteLimit = 320
const positive = n => Number.isSafeInteger(n) && n > 0
export const storable = id => DRAWER_ITEMS.has(id)
// Field finds register after the save loads. Keep a stack whose item is not known yet, so nothing stored is lost.
const late = id => !Object.hasOwn(ITEMS, id) && /^[a-z][a-z_]*$/.test(id)
export function personal(raw) {
  const drawer = {}, pages = {}
  for (const [id, n] of Object.entries(raw?.drawer ?? {})) if ((storable(id) || late(id)) && positive(n)) drawer[id] = n
  for (const [day, text] of Object.entries(raw?.pages ?? {})) {
    if (/^(0|[1-9]\d*)$/.test(day) && Number.isSafeInteger(+day) && typeof text === 'string' && text.trim()) pages[day] = text.slice(0, noteLimit)
  }
  return { outfit: typeof raw?.outfit === 'string' && Object.hasOwn(outfits, raw.outfit) ? raw.outfit : 'denim',
    book: typeof raw?.book === 'string' && Object.hasOwn(books, raw.book) ? raw.book : null, drawer, pages }
}
/** move `amount` (or the whole stack with Infinity) between the bag and the drawer */
export function transfer(s, id, deposit, amount = 1) {
  if (!storable(id)) return false
  const drawer = s.personal.drawer
  const from = deposit ? s.inv : drawer, to = deposit ? drawer : s.inv
  const n = to[id] ?? 0
  if (!positive(from[id])) return false
  const move = Math.min(amount, from[id])
  if (!positive(move) || (n !== 0 && !positive(n)) || !positive(n + move)) return false
  if ((from[id] -= move) === 0) delete from[id]
  to[id] = n + move
  return true
}
/** everything "Store all" would put away: the whole bag except favourites and rare finds */
export const spare = (s, rare = () => false) => Object.keys(s.inv).filter(id =>
  storable(id) && positive(s.inv[id]) && !s.satchel.favourites.includes(id) && !rare(id))
export const storeAll = (s, rare) => spare(s, rare).filter(id => transfer(s, id, true, Infinity)).length

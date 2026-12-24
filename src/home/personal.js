// Stable ids are stored instead of display strings or material values.
import { DRAWER_ITEMS } from '../game/items.js'

export const outfits = {
  keeper: { prize:true,name:'Keeper’s ceremonial outfit',scarf:'#efb64b',top:'#fdf1cf',bottom:'#763638',cuffs:'#df9b37' },
  woodland: { prize:true,name:'Woodland explorer',scarf:'#cb6c36',top:'#e2c69a',bottom:'#385e48',cuffs:'#89aa6c' },
  curator: { prize:true,name:'Master Curator',scarf:'#d89d33',top:'#fff4ce',bottom:'#203951',cuffs:'#c59a55' },
  denim: { name: 'Everyday denim', scarf: '#ca4931', top: '#f5dfbd', bottom: '#4067a0', cuffs: '#7899c6' },
  meadow: { name: 'Meadow walk', scarf: '#df8734', top: '#fff0cf', bottom: '#527c65', cuffs: '#93b79a' },
  plum: { name: 'Plum blossom', scarf: '#af4251', top: '#ffe0cd', bottom: '#855774', cuffs: '#bc8eaa' },
}
export const books = {
  forest: ['The Lantern Woods', 'The mushrooms shone just long enough to show the way home.'],
  sea: ['Letters from the Pier', 'Every morning the tide returned one more letter, folded into a boat.'],
  kitchen: ['A Kitchen in Summer', 'For two perfect rice balls, start with enough rice for three. Pip is watching.'],
  wind: ['Poems for a Windmill', 'Four sails chase the wind all day. At dusk the wind comes back to play.'],
}
export const noteLimit = 320
const positive = n => Number.isSafeInteger(n) && n > 0
export const storable = id => DRAWER_ITEMS.has(id)
export function personal(raw) {
  const drawer = {}, pages = {}
  for (const [id, n] of Object.entries(raw?.drawer ?? {})) if (storable(id) && positive(n)) drawer[id] = n
  for (const [day, text] of Object.entries(raw?.pages ?? {})) {
    if (/^(0|[1-9]\d*)$/.test(day) && Number.isSafeInteger(+day) && typeof text === 'string' && text.trim()) pages[day] = text.slice(0, noteLimit)
  }
  return { outfit: typeof raw?.outfit === 'string' && Object.hasOwn(outfits, raw.outfit) ? raw.outfit : 'denim',
    book: typeof raw?.book === 'string' && Object.hasOwn(books, raw.book) ? raw.book : null, drawer, pages }
}
export function transfer(s, id, deposit) {
  if (!storable(id)) return false
  const drawer = s.personal.drawer
  const from = deposit ? s.inv : drawer, to = deposit ? drawer : s.inv
  const n = to[id] ?? 0
  if (!positive(from[id]) || (n !== 0 && !positive(n)) || !positive(n + 1)) return false
  if (--from[id] === 0) delete from[id]
  to[id] = n + 1
  return true
}

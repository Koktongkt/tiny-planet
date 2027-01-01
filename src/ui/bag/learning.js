// Read the same persistent tokens as fieldLessons without constructing a live
// lesson book. Constructing one can award plans, which a preview must never do.
import { giftQuests, goals } from '../../collections/fieldLessons.js'
import { cards } from '../../stories/index.js'
import { entryOf, offered } from '../../stories/rules.js'
import { tutors, visitorTeas } from '../../systems/lessonRequirements.js'
import { PROFILES } from '../../talk/profiles.js'
import { foodKind, info, name, outputId, recipeById } from './inventory.js'

const villagers = new Map(Object.entries(PROFILES).map(([id, p]) => [p.name, id]))
const titleOf = id => recipeById(id)?.name || name(id)
const grades = id => foodKind(id) ? [id, id + '_perfect'] : [id]
const starred = (s, id) => s.satchel.favourites.includes(id)
const held = (s, ids) => ids.find(k => s.inv[k] && !starred(s, k))
const drawer = (s, ids) => ids.find(k => s.personal.drawer[k] && !starred(s, k))
const blocked = (s, ids) => ids.find(k => (s.inv[k] || s.personal.drawer[k]) && starred(s, k))

function delivery(s, r, tokens) {
  const title = (r.gift || r.quest)[0]
  const item = outputId(r.gift?.[1] || giftQuests[r.id]), items = grades(item)
  const packed = held(s, items), stored = drawer(s, items), favourite = blocked(s, items)
  const id = packed || stored || favourite || item
  const tomorrow = tokens.includes(String(s.day)) || s.friends.list[villagers.get(title)]?.giftedToday
  let place = title
  let hint = 'Give ' + titleOf(item) + ' to ' + title
  if (tomorrow) hint = r.id === 'tart' && tokens.length ? 'Bring Kiko berry jam again tomorrow' : 'Bring ' + title + ' ' + titleOf(item) + ' tomorrow'
  else if (!packed && stored) { place = 'Cottage drawer'; hint = 'Take ' + name(stored) + ' from the drawer for ' + title }
  else if (!packed && favourite) { place = 'Favourites'; hint = 'Unstar ' + name(favourite) + ' to give it to ' + title }
  const status = tomorrow ? 'Tomorrow' : packed ? 'Gift ready' : stored ? 'At home' : favourite ? 'Starred' : 'Gift needed'
  return { id, title, place, items, hint, status, unit: 'days' }
}

const landings = {
  koi: 'Take a photo when you land a koi',
  lake_lord: 'Release the lake lord when you land it',
  pufferfish: 'Release a pufferfish when you land it'
}
function study(s, r) {
  const [id] = r.study, tutor = tutors[r.id], item = name(id)
  const where = info(id).where
  let place = where.charAt(0).toUpperCase() + where.slice(1)
  let hint = landings[id] || 'Collect ' + item
  if (tutor) {
    hint = 'Study ' + item + ' with ' + tutor
    if (s.inv[id] || s.museum.donated[id] != null) place = tutor
    else if (s.personal.drawer[id]) { place = 'Cottage drawer'; hint = 'Take ' + item + ' to ' + tutor }
    else hint = 'Find ' + item + ' for ' + tutor
  } else if (id === 'monkey_cache') {
    if (s.inv[id] && starred(s, id)) { place = 'Favourites'; hint = 'Unstar the charm to return it' }
    else if (s.inv[id]) hint = 'Return the charm to the monkey'
    else if (s.personal.drawer[id]) { place = 'Cottage drawer'; hint = 'Pick up the monkey’s charm at home' }
    else hint = 'Find the monkey’s lost charm'
  }
  const status = place === tutor ? 'Ready to study' : place === 'Cottage drawer' ? 'At home'
    : landings[id] ? 'Fishing' : id === 'monkey_cache' && s.inv[id] ? 'Return' : 'Find'
  return { id, place, hint, title: tutor || 'Field study', items: [id], status }
}

function tea(s, tokens) {
  const items = visitorTeas.flatMap(grades)
  const packed = held(s, items), stored = drawer(s, items), favourite = blocked(s, items)
  const id = packed || stored || favourite || 'teacup'
  const previous = PROFILES[tokens[0]]?.name
  let place = 'Village'
  let hint = previous ? 'Share tea with someone besides ' + previous : 'Share tea with two different neighbours'
  if (!packed && stored) { place = 'Cottage drawer'; hint = 'Pick up ' + name(id) + ' to share' }
  else if (!packed && favourite) { place = 'Favourites'; hint = 'Unstar ' + name(id) + ' to share it' }
  else if (!packed) { place = 'Cottage stove'; hint = 'Brew tea for ' + (previous ? 'another neighbour' : 'two neighbours') }
  return { id, place, items, hint, unit: 'neighbours' }
}

// Harbour bowl is awarded by the end of The missing taste. Its two internal
// award tokens fire together, so follow actual chapters while the story is open.
const taste = cards.find(c => c.id === 'taste')
function soup(s) {
  const e = entryOf(s, taste.id)
  const result = { done: e.ch, total: 4, unit: 'chapters', place: 'Daikichi' }
  if (s.day < taste.from.day) return { ...result, hint: 'Talk to Daikichi from day ' + (taste.from.day + 1) }
  if (!offered(s, cards).includes(taste)) return { ...result, hint: 'Finish another village story first' }
  if (e.asked === s.day || e.ch && !e.step && e.day >= s.day) return { ...result, hint: 'Continue The missing taste tomorrow' }
  if (e.ch === 1) {
    const items = ['herbs', 'ginger', 'berries']
    return { ...result, items, id: held(s, items) || items[0], hint: 'Bring herbs, ginger or berries for the pot' }
  }
  if (e.ch === 2) return e.step ? { ...result, place: 'Gonta', hint: 'Ask Gonta about Daikichi' }
    : { ...result, place: 'Kiko', hint: 'Ask Kiko at the bakery' }
  if (e.ch === 3) return (s.friends.list.cook?.hearts || 0) < 2
    ? { ...result, hint: 'Reach two hearts with Daikichi' }
    : { ...result, id: 'salt', items: ['salt'], hint: 'Bring Daikichi sea salt' }
  return { ...result, hint: 'Ask Daikichi about his soup' }
}

function task(s, r, tokens) {
  if (r.gift || giftQuests[r.id]) return delivery(s, r, tokens)
  if (r.study) return study(s, r)
  if (r.id === 'springcup') return tea(s, tokens)
  if (r.id === 'harbourbowl') return soup(s)
  if (r.id === 'hotpot') return { id: 'catfish', place: 'Lake / river', hint: 'Catch a catfish in the evening', status: 'Fishing' }
  if (r.id === 'pier') return { place: 'Lake', hint: 'Catch fish at the lake', unit: 'catches' }
  const title = r.quest[0]
  if (s.friends.list[villagers.get(title)]?.metDay == null) return { place: title, hint: 'Meet ' + title + ' first', status: 'Meet', unit: 'gates' }
  if (r.id === 'loaf') return { place: 'Windmill Meadow', hint: 'Turn the mill sails', status: 'At the mill' }
  const next = Array.from({ length: goals.goldbowl }, (_, i) => i).find(i => !tokens.includes(String(i)))
  return { place: 'Rice farm', hint: 'Inspect paddy gate ' + (next + 1), unit: 'gates' }
}

export function nextLesson(s, r) {
  if (!r.gift && !r.study && !r.quest) return null
  const prefix = 'lesson:' + r.id + ':'
  const tokens = r.quest ? Object.keys(s.unlocked).filter(k => k.startsWith(prefix) && s.unlocked[k]).map(k => k.slice(prefix.length)) : []
  const kind = r.study ? 'study' : r.gift ? 'gift' : 'quest'
  const detail = task(s, r, tokens)
  const done = detail.done ?? tokens.length, total = detail.total ?? goals[r.id] ?? 1
  const progress = total === 1 ? detail.status : done + ' of ' + total + ' ' + detail.unit
  return { kind, title: r.quest?.[0], hidden: false, ...detail, done, total, progress }
}

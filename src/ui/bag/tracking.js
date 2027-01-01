// One read-only plan per selection, rebuilt from the actual stacks after a game
// change. No reserved supplies, background ticks, or dependence on quest selection.
import { giftQuests, goals } from '../../collections/fieldLessons.js'
import { insects } from '../../collections/insects.js'
import { tableFish } from '../../game/fishStock.js'
import { standing } from '../../making/ready.js'
import { worksite } from '../../making/projects.js'
import { furnishings } from '../../systems/museumGoods.js'
import { book, carried, checklist, fieldGuide, foodKind, info, known, name, outputId, recipeById, unlock } from './inventory.js'

export { foodKind }
const finds = new Set(fieldGuide)
const producers = new Map()
for (const r of book) {
  const id = outputId(r.id)
  if (!producers.has(id)) producers.set(id, [])
  producers.get(id).push(r)
}

const cap = text => text.charAt(0).toUpperCase() + text.slice(1)
const station = r => foodKind(r.id) ? 'Cottage stove' : cap(worksite(r.station).replace(/^the /, ''))
const drawer = 'Cottage drawer'
const ratio = x => x.have + '/' + x.need
const step = (id, place, count, hint, hidden = false) => ({ id, place, count, hint, hidden })

// The old unidentified fish portion is spendable, but cannot be fished for.
// Pick an actual species she hasn't starred for the Guide shortcut.
function cookingFish(s) {
  return tableFish.find(k => k !== 'fish' && !s.satchel.favourites.includes(k))
}

export function destination(s, id) {
  if (s.personal.drawer[id] && !carried(s, id)) return drawer
  if (id === 'fish') {
    const fish = cookingFish(s)
    return fish ? cap(info(fish).where) : 'Favourites'
  }
  if (id === 'net') return 'Keepsake'
  const r = recipeById(id)
  return r ? station(r) : cap(info(id).where)
}

// Prefer the pattern she can make now, then one she has begun. This also
// works for more than one source of a plank or different syrups in a drink.
function production(s, ids) {
  const choices = ids.flatMap(k => producers.get(k) || [])
  if (choices.length <= 1) return choices[0]
  return choices.find(r => {
    const state = standing(s, r.id)
    return !state.locked && state.max > 0
  }) || choices.find(r => checklist(s, r).some(x => x.have || x.stored)) || choices[0]
}

export function targetPage(s, id) {
  if (id === 'fish') id = cookingFish(s)
  if (!id) return null
  if (finds.has(id)) return { sec: 'guide', page: 'entry', id }
  const r = production(s, [id]) || recipeById(id)
  return r ? { sec: 'recipes', page: 'recipe', id: r.id } : null
}

// Opening the goal itself prefers her carried stack. A shortage opens its source.
export function goalPage(s, plan) {
  if (plan.type === 'recipe') return { sec: 'recipes', page: 'recipe', id: plan.id }
  return carried(s, plan.id) ? { sec: 'satchel', page: 'item', id: plan.id } : targetPage(s, plan.id)
}

function lesson(s, r, relevant) {
  const item = r.gift?.[1] || r.study?.[0] || giftQuests[r.id]
  const id = item ? outputId(item) : r.icon
  if (item) {
    relevant.add(id)
    if (foodKind(id)) relevant.add(id + '_perfect')
  }
  let place = r.quest?.[0] || r.gift?.[0] || destination(s, id)
  if (r.study && carried(s, id)) place = 'Study'
  if (!goals[r.id]) return step(id, place, 'Learn', unlock(r))
  const prefix = 'lesson:' + r.id + ':'
  const n = Object.keys(s.unlocked).filter(k => k.startsWith(prefix) && s.unlocked[k]).length
  const hint = r.id === 'tart' && s.unlocked[prefix + s.day] ? 'Bring Kiko jam again tomorrow' : unlock(r)
  return step(id, place, n + '/' + goals[r.id], hint)
}

function gather(s, x) {
  const n = ratio(x), place = destination(s, x.id)
  if (x.id === 'fish') return step('fish', place, n, cookingFish(s) ? 'Catch a cooking fish · ' + place : 'Unstar a cooking fish')
  const { when } = info(x.id)
  const hint = when && when !== 'All seasons' ? place + ' · ' + when : place
  return step(x.id, place, n, hint, x.hidden)
}

// Work backwards only through what is missing. A carried intermediate no
// longer marks its raw ingredients. Keep both legal routes highlighted.
function shortage(s, x, relevant, depth = 0) {
  if (x.stored) {
    const id = x.options.find(k => s.personal.drawer[k])
    if (!x.have) x.id = id
    return step(id, drawer, ratio(x), drawer)
  }
  const r = production(s, x.options)
  if (!r || depth >= book.length) return gather(s, x)
  if (!x.have) x.id = outputId(r.id)
  for (const id of x.options) {
    for (const recipe of producers.get(id) || []) {
      for (const row of checklist(s, recipe)) for (const k of row.options) relevant.add(k)
    }
  }
  const state = standing(s, r.id)
  if (state.locked && (r.gift || r.quest || r.study)) return lesson(s, r, relevant)
  const n = x.need - x.have
  // Two plank patterns can contribute to the same stack. If one is ready
  // already, direct her to the mill before asking her for extra wood.
  if (!state.max || (state.max < n && producers.get(outputId(r.id)).length === 1)) {
    const raw = checklist(s, r).find(y => y.have < y.need * n)
    if (raw) {
      raw.need *= n
      const next = shortage(s, raw, relevant, depth + 1)
      if (next.id === raw.id && next.place !== drawer) next.hint = raw.label + ' ' + ratio(raw) + ' · ' + next.place
      return next
    }
  }
  const place = station(r)
  return step(r.icon, place, ratio(x), (foodKind(r.id) ? 'Cook ' : 'Make ') + r.name + ' · ' + place)
}

function itemPlan(s, id) {
  if (id.startsWith('live-')) return null
  const isFind = finds.has(id), recipe = recipeById(id)
  if (!isFind && !recipe && !Object.hasOwn(furnishings, id) && id !== 'net' && id !== 'fish') return null
  const hidden = isFind && !known(s, id), observed = !!insects[id]
  const title = hidden ? 'Still a mystery' : name(id)
  const row = checklist(s, { needs: [[id, 1]] })[0]
  row.label = title
  row.hidden = hidden
  if (observed) row.have = Number(known(s, id))
  const relevant = new Set(row.options)
  const ready = row.have > 0
  let next
  if (ready) next = step(id, observed ? 'Guide' : 'Satchel', 'Done', observed ? 'Observed' : 'In your Satchel')
  else if (recipe && !row.stored) {
    const place = station(recipe)
    next = step(id, place, '0/1', (id.endsWith('_perfect') ? 'Cook perfectly' : 'See recipe') + ' · ' + place, hidden)
  } else next = shortage(s, row, relevant)
  row.hint = next.hint
  return { key: 'item:' + id, id, type: 'item', title, icon: id, hidden, rows: [row], relevant, step: next, ready }
}

export function trackedPlan(s, key = s.satchel.tracked) {
  if (!key || typeof key !== 'string') return null
  if (key.startsWith('item:')) return itemPlan(s, key.slice(5))
  const r = recipeById(key)
  if (!r) return null
  const { locked, owned, max } = standing(s, r.id)
  const ready = !owned && !locked && max > 0
  const rows = checklist(s, r), relevant = new Set()
  let first
  for (const row of rows) {
    if (owned) { row.hint = 'Owned'; continue }
    for (const k of row.options) relevant.add(k)
    if (row.have >= row.need) { row.hint = 'Packed'; continue }
    const next = shortage(s, row, relevant)
    row.hint = next.hint
    first ||= next
  }
  const place = station(r)
  const next = owned ? step(r.icon, 'Satchel', 'Owned', 'Already owned')
    : locked && (r.study || r.quest || r.gift) ? lesson(s, r, relevant)
      : first || step(r.icon, place, ready ? 'Ready' : 'Learn', ready ? 'Ready · ' + place : unlock(r))
  return { key: r.id, id: r.id, type: 'recipe', title: r.name, icon: r.icon, rows, relevant, step: next, ready, owned, locked }
}

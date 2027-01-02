// One read-only plan per selection, rebuilt from the actual stacks after a game
// change. No reserved supplies, background ticks, or dependence on quest selection.
import { nextLesson } from './learning.js'
import { insects } from '../../collections/insects.js'
import { cookingFish } from './guidance.js'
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

function lessonFor(s, r, relevant) {
  const detail = nextLesson(s, r)
  if (!detail) return null
  const { items = [], id, ...lesson } = detail
  for (const k of items) relevant.add(k)
  return { ...lesson, id: id || r.icon, to: id ? targetPage(s, id) : null }
}

function gather(s, x) {
  const n = ratio(x), place = destination(s, x.id)
  if (x.id === 'fish') return step('fish', place, n, cookingFish(s) ? 'Catch a cooking fish · ' + place : 'Unstar a cooking fish')
  const { when } = info(x.id)
  const hint = when && when !== 'All seasons' ? place + ' · ' + when : place
  return step(x.id, place, n, hint, x.hidden)
}

// Scale a whole pattern, including intermediate steps. Keep alternative routes
// independent: e.g. two branches OR one birch log, never both for the same plank.
function recipePlan(s, r, amount = 1, relevant = new Set(), depth = 0) {
  const { locked, owned, max } = standing(s, r.id)
  const ready = !owned && !locked && max >= amount
  const rows = checklist(s, r)
  let first
  for (const [i, row] of rows.entries()) {
    row.need *= amount
    row.fish = r.needs[i][0] === 'fish'
    if (row.fish && !row.have) row.id = 'fish'
    row.expandable = !owned && expandable(row)
    if (owned) { row.hint = 'Owned'; continue }
    for (const k of row.options) relevant.add(k)
    if (row.have >= row.need) { row.hint = 'Packed'; continue }
    const next = shortage(s, row, relevant, depth)
    row.next = next
    row.hint = next.hint
    first ||= next
  }
  const lesson = locked && !owned ? lessonFor(s, r, relevant) : null
  const place = station(r)
  const next = owned ? step(r.icon, 'Satchel', 'Owned', 'Already owned')
    : lesson ? { ...step(lesson.id, lesson.place, lesson.total === 1 ? 'Learn' : lesson.done + '/' + lesson.total, lesson.hint), lesson }
      : first || step(r.icon, place, ready ? 'Ready' : 'Learn', ready ? 'Ready · ' + place : unlock(r))
  return { key: r.id, id: r.id, type: 'recipe', title: r.name, icon: r.icon, rows, relevant,
    step: next, ready, owned, locked, lesson, max, place }
}

function expandable(row) {
  if (row.hidden) return false
  if (row.fish) return row.options.some(k => k !== 'fish')
  return row.options.length > 1 || row.options.some(k => producers.has(k) || recipeById(k))
}

function shortage(s, x, relevant, depth = 0) {
  const inDrawer = x.options.find(k => s.personal.drawer[k])
  if (inDrawer && !x.have) x.id = inDrawer
  const remaining = x.need - x.have - x.stored
  const r = production(s, x.options)
  // If only part of this stack is at home, still mark the materials for the rest.
  let selected
  if (r && remaining > 0 && depth < book.length) {
    for (const k of x.options) for (const pattern of producers.get(k) || []) {
      const plan = recipePlan(s, pattern, remaining, relevant, depth + 1)
      if (pattern === r) selected = plan
    }
  }
  if (inDrawer) return step(inDrawer, drawer, ratio(x), drawer)
  if (!selected) return gather(s, x)
  if (!x.have) x.id = outputId(r.id)
  // When two patterns contribute to one stack, make what's available first.
  if (!selected.ready && (selected.locked || !selected.max || producers.get(outputId(r.id)).length === 1)) {
    const next = selected.step
    const raw = selected.rows.find(y => y.have < y.need)
    if (raw?.id === next.id && !next.lesson && next.place !== drawer) {
      return { ...next, hint: raw.label + ' ' + ratio(raw) + ' · ' + next.place }
    }
    return next
  }
  return step(r.icon, selected.place, ratio(x), (foodKind(r.id) ? 'Cook ' : 'Make ') + r.name + ' · ' + selected.place)
}

// Called on demand when she opens a row. Keep the exact pattern in 'to' even
// when two of them produce the same stack. A stored portion never counts as paid.
export function ingredientRoutes(s, row) {
  if (!row || row.hidden) return []
  const amount = Math.max(1, row.need - row.have - row.stored)
  const routes = []
  for (const id of new Set(row.options.map(outputId))) {
    if (id === 'fish' || row.fish && s.satchel.favourites.includes(id)) continue
    const have = carried(s, id), stored = s.personal.drawer[id] || 0
    const counts = { have, stored, need: row.need, amount }
    const recipes = producers.get(id.replace(/_perfect$/, ''))
    if (recipes) {
      for (const r of recipes) {
        const { title, icon, rows, ready, max, place, step, lesson } = recipePlan(s, r, amount)
        const hint = id.endsWith('_perfect') && ready ? 'Cook perfectly' : step.hint
        routes.push({ id: r.id, title, icon, rows, ready, max, place, hint, lesson, ...counts,
          hidden: false, to: { sec: 'recipes', page: 'recipe', id: r.id } })
      }
    } else {
      const hidden = !!row.fish && !known(s, id)
      const title = hidden ? 'Unseen catch' : name(id)
      const { where, when } = info(id), place = cap(where)
      const hint = when && when !== 'All seasons' ? place + ' · ' + when : place
      routes.push({ id, title, icon: id, rows: [], hidden, ready: have > 0, place, hint, ...counts, to: targetPage(s, id) })
    }
  }
  return routes.sort((a, b) => Number(b.ready) - Number(a.ready) || b.have - a.have || b.stored - a.stored)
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
  row.fish = id === 'fish'
  if (row.fish && !row.have) row.id = 'fish'
  row.expandable = expandable(row)
  if (observed) row.have = Number(known(s, id))
  const relevant = new Set(row.options)
  const ready = row.have > 0
  let next
  // Looking for an item is open-ended. A stack of apples does not end the search.
  const repeatable = isFind || id === 'fish'
  if (repeatable) next = gather(s, row)
  else if (ready) next = step(id, 'Satchel', '', 'In your Satchel')
  else if (recipe && !row.stored) {
    const place = station(recipe)
    next = step(id, place, '', (id.endsWith('_perfect') ? 'Cook perfectly' : 'See recipe') + ' · ' + place, hidden)
  } else next = shortage(s, row, relevant)
  next.count = ''
  row.next = next
  row.hint = next.hint
  return { repeatable, key: 'item:' + id, id, type: 'item', title, icon: id, hidden, rows: [row], relevant, step: next, ready, lesson: null }
}

// Both surfaces show the same actionable list. Locked lessons take precedence.
export function remainingRows(plan) {
  if (plan?.type !== 'recipe' || plan.owned || plan.lesson) return []
  return plan.rows.filter(row => row.next && row.have < row.need)
}

export function trackedPlan(s, key = s.satchel.tracked) {
  if (!key || typeof key !== 'string') return null
  if (key.startsWith('item:')) return itemPlan(s, key.slice(5))
  const r = recipeById(key)
  return r ? recipePlan(s, r) : null
}

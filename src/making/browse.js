// The three recipe lists share one search index and the same rules for a single portion.
// Ingredient counts, unlocked recipes and station access are always read from the current game.
import { optionsFor } from '../game/fishStock.js'
import { cooksHere } from '../kitchen/meals.js'
import { checklist, foodKind, name, outputId } from '../ui/bag/inventory.js'
import { isSaved, isTracking } from '../ui/bag/bookmarks.js'
import { worksite } from './projects.js'
import { standing } from './ready.js'

export const craftKinds = [['All', 'bench'], ['Processing', 'flour'], ['Tools & equipment', 'sickle'], ['Furniture & decor', 'terrarium'], ['Wearables & keepsakes', 'scarf'], ['Gardening', 'sapling'], ['Construction', 'post']]
export const isMeal = r => !!foodKind(r.id)
export const destination = r => isMeal(r) ? 'the cottage stove' : worksite(r.station)
const words = text => text.trim().toLowerCase().replace(/\s+/g, ' ')
const index = new Map()

function searchable(r) {
  if (!index.has(r.id)) {
    const ingredients = r.needs.flatMap(([ids]) => optionsFor(ids).flatMap(id => [name(id), name(outputId(id))]))
    const bench = isMeal(r) && cooksHere(r, { atBench: true }) ? 'camp kettle home bench' : ''
    index.set(r.id, words([r.name, r.station, destination(r), bench, r.category, ...new Set(ingredients)].join(' ')))
  }
  return index.get(r.id)
}

export function recipeStatus(s, r, making) {
  const at = making?.standing(r.id) || standing(s, r.id)
  const gaps = checklist(s, r).filter(x => x.have < x.need)
  const ready = !at.locked && !at.owned && !gaps.length && at.max > 0
  const note = at.owned ? 'You have it' : at.locked ? 'Not learned yet'
    : ready ? at.here ? 'Ready here' : 'Packed'
    : gaps.length > 1 ? gaps.length + ' kinds left' : '1 kind left'
  return { ...at, gaps, ready, note }
}

const rank = j => j.owned ? 5 : j.locked ? 4 : j.ready ? j.here ? 0 : 1 : 2
const shortage = j => j.gaps.reduce((sum, x) => sum + x.need - x.have, 0)

/** One left counts missing kinds, so two missing apples are one more kind to pick. */
export function browseRecipes(s, recipes, { query, recipeFilter = 'All', making } = {}) {
  const search = words(query || '')
  const list = []
  for (const r of recipes) {
    if (search && !searchable(r).includes(search)) continue
    if (recipeFilter === 'Bookmarked' && !isSaved(s, r.id)) continue
    const j = recipeStatus(s, r, making)
    if (recipeFilter === 'Packed' && !j.ready) continue
    if (recipeFilter === 'Ready here' && !(j.ready && j.here)) continue
    if (recipeFilter === 'One left' && (j.locked || j.owned || j.gaps.length !== 1)) continue
    if (recipeFilter === 'To learn' && (!j.locked || j.owned)) continue
    list.push({ r, j, tracked: !s.satchel.hideTracked && isTracking(s, r.id) })
  }
  return list.sort((a, b) => b.tracked - a.tracked || rank(a.j) - rank(b.j)
    || (rank(a.j) === 2 ? a.j.gaps.length - b.j.gaps.length || shortage(a.j) - shortage(b.j) : 0))
}

// Resolve the current area when the HUD changes, outside the map timer and movement loop.
import { clue, sourceId } from './guidance.js'

const stations = new Map([
  ['Bench by your home', 'garden'], ['Cottage drawer', 'garden'], ['Cottage stove', 'garden'],
  ['Meadow mill table', 'meadow'], ['Apiary table', 'beefarm'], ['Lakeside Museum', 'museum']
])

export function nextHint(s, goal, env) {
  if (!goal || goal.owned || goal.lesson || goal.step.lesson || (goal.ready && !goal.repeatable) || stations.has(goal.step.place)) return null
  return clue(s, goal.step.id, env)
}

export function stepText(step, hint) {
  if (!hint) return step
  const details = [...new Set([hint.action, hint.when, hint.availability].filter(Boolean))]
  const wait = hint.returnDay != null || hint.depleted
  return { ...step, place: wait ? hint.availability : hint.place,
    hint: [wait && hint.place, ...details.filter(t => !wait || t !== hint.availability)].filter(Boolean).join(' · ') || hint.place }
}

export function focusFor(s, goal, env, hint) {
  if (!goal || s.satchel.guidance !== 'focus' || s.satchel.hideTracked || goal.owned ||
      (goal.type === 'item' && goal.ready && !goal.repeatable) || goal.lesson || goal.step.lesson) return null
  const { id, place } = goal.step
  if (stations.has(place)) return { area: stations.get(place), item: null }
  const next = hint === undefined ? nextHint(s, goal, env) : hint
  if (!next?.area || next.depleted) return null
  // A later bonus day or unsuitable fishing conditions may still have a useful
  // map region. Only lead her to the actual spot when it can help right now.
  const item = sourceId(id)
  const wait = next.returnDay > s.day || (item === 'fish' && next.availability)
  return { area: next.area, item: wait ? null : item }
}

// Give an ingredient the same level of disclosure as its Guide page. Preserve
// the scaled quantity of any intermediate, and the distinction between home and bag.
export function rowHint(s, row, env) {
  const step = row.next
  if (!step || step.lesson || stations.has(step.place)) return row.hint
  const hint = clue(s, step.id, env)
  if (!hint) return row.hint
  const label = step.id !== row.id ? row.hint.split(' · ')[0] : ''
  return [...new Set([label, hint.place, hint.returnDay != null ? hint.availability : hint.when].filter(Boolean))].join(' · ')
}

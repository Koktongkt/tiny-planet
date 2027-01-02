// Only loaded once she has chosen a goal. Inventory changes already redraw GameUI.
import React, { useLayoutEffect } from 'react'
import { G } from '../../game/store.js'
import { focusFor, nextHint, stepText } from '../bag/focus.js'
import { useLiveGuidance } from '../bag/liveGuidance.js'
import { Art, Mark } from '../pocket/parts.jsx'
import { trackedPlan } from '../bag/tracking.js'
import './bookmarkCue.css'

export default function BookmarkCue({ s, open }) {
  const goal = trackedPlan(s)
  const env = useLiveGuidance(), hint = nextHint(s, goal, env)
  const focus = focusFor(s, goal, env, hint)
  useLayoutEffect(() => {
    G.pocketFocus = focus
    return () => { G.pocketFocus = null }
  }, [focus?.area, focus?.item])
  if (!goal) return null
  const step = stepText(goal.step, hint)
  // A recipe keeps its identity while the next destination changes underneath.
  const recipe = goal.type === 'recipe'
  const icon = recipe ? goal.icon : step.id
  const status = goal.owned ? 'Owned' : goal.ready && recipe ? 'Ready' : ''
  const detail = status ? status + ' · ' + step.place : step.place
  return <button type="button" className="g-bookmark g-glass" onClick={open}
    aria-label={['Bookmarks', goal.title, detail, !recipe && step.count].filter(Boolean).join(', ')} aria-description={step.hint} title={goal.title + ' · ' + step.hint}>
    <Mark k="bookmark"/><Art id={icon} hidden={recipe ? goal.hidden : step.hidden}/>
    <span className="g-goal-place">{recipe ? <>{goal.title}<small>{detail}</small></> : step.place}</span>
    {!recipe && <b>{step.count}</b>}
  </button>
}

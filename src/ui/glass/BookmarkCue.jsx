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
  return <button type="button" className="g-bookmark g-glass" onClick={open}
    aria-label={`Bookmarks, ${goal.title}, ${step.place}, ${step.count}`} aria-description={step.hint} title={goal.title + ' · ' + step.hint}>
    <Mark k="bookmark"/><Art id={step.id} hidden={step.hidden}/>
    <span className="g-goal-place">{step.place}</span><b>{step.count}</b>
  </button>
}

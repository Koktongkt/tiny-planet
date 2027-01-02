// Only loaded once she has chosen a goal. Inventory changes already redraw GameUI.
import React, { useLayoutEffect } from 'react'
import { G } from '../../game/store.js'
import { focusFor, nextHint, stepText } from '../bag/focus.js'
import { useLiveGuidance } from '../bag/liveGuidance.js'
import { Art, Mark } from '../pocket/parts.jsx'
import { trackedPlan } from '../bag/tracking.js'
import { FocusMarker } from './FocusMarker.jsx'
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
  const status = goal.owned ? 'Owned' : goal.type === 'recipe' && goal.ready ? 'Ready' : ''
  const detail = status ? status + ' · ' + step.place : step.place
  return <>
    {focus?.item && <FocusMarker focus={focus}/>}
    <div className="g-bookmark"><button type="button" className="g-goal-toggle" onClick={open}
      aria-label={['Bookmarks', goal.title, detail].join(', ')} aria-description={step.hint} title={goal.title + ' · ' + step.hint}>
      <Mark k="bookmark"/><Art id={goal.icon} hidden={goal.hidden}/>
      <span className="g-goal-place"><b>{goal.title}</b> {status && <small>{status}</small>}</span>
    </button></div>
  </>
}

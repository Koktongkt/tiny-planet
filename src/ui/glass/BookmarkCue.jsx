// Only loaded once she has chosen a goal. Inventory changes already redraw GameUI.
import React from 'react'
import { Art, Mark } from '../pocket/parts.jsx'
import { trackedPlan } from '../bag/tracking.js'
import './bookmarkCue.css'

export default function BookmarkCue({ s, open }) {
  const goal = trackedPlan(s)
  if (!goal) return null
  const { step } = goal
  return <button type="button" className="g-bookmark g-glass" onClick={open}
    aria-label={`Bookmarks, ${goal.title}, ${step.place}, ${step.count}`} title={goal.title + ' · ' + step.hint}>
    <Mark k="bookmark"/><Art id={step.id} hidden={step.hidden}/>
    <span className="g-goal-place">{step.place}</span><b>{step.count}</b>
  </button>
}

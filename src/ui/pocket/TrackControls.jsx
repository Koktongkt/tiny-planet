import React from 'react'
import { Mark } from './parts.jsx'
import { goalId, goalMark, toggleBookmark, track } from '../bag/bookmarks.js'
import './tracking.css'

export function GoalMark({ mark }) {
  return mark && <i className="pp-pack-pin" title={mark === 'pin' ? 'Tracking' : 'Bookmarked'}>
    <Mark k={mark}/>
  </i>
}

/** One decision everywhere. Saving for later leaves the current goal and every quest alone. */
export function TrackControls({ s, goalKey, update }) {
  const key = goalId(goalKey)
  if (!key) return null
  const mark = goalMark(s, key), active = mark === 'pin', saved = !!mark
  const label = saved ? 'Remove bookmark' : 'Save for later'
  return <div className="pp-track">
    <button type="button" className="pp-track-toggle" aria-pressed={active} aria-label={active ? 'Stop tracking' : 'Track'}
      onClick={() => { track(s, active ? '' : key); update() }}>
      <Mark k="pin"/>{active ? 'Tracking' : 'Track'}
    </button>
    <button type="button" className="pp-track-save" aria-label={label} title={label} aria-pressed={saved}
      onClick={() => { toggleBookmark(s, key); update() }}><Mark k="bookmark"/></button>
  </div>
}

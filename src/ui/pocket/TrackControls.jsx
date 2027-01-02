import React from 'react'
import { Mark } from './parts.jsx'
import { goalId, isSaved, isTracking, toggleBookmark, track } from '../bag/bookmarks.js'
import './tracking.css'

/** One decision everywhere. Saving for later leaves the current goal and every quest alone. */
export function TrackControls({ s, goalKey, update }) {
  const key = goalId(goalKey)
  if (!key) return null
  const active = isTracking(s, key), saved = isSaved(s, key)
  const label = saved ? 'Remove bookmark' : 'Save for later'
  return <div className="pp-track">
    <button type="button" className="pp-track-toggle" aria-pressed={active}
      onClick={() => { track(s, active ? '' : key); update() }}>
      <Mark k={active ? 'tick' : 'pin'}/>{active ? 'Tracking' : 'Track'}
    </button>
    <button type="button" className="pp-track-save" aria-label={label} title={label} aria-pressed={saved}
      onClick={() => { toggleBookmark(s, key); update() }}><Mark k="bookmark"/></button>
  </div>
}

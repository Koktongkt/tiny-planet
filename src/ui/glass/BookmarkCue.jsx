// The active goal stays the finished recipe. Only the clue follows the chosen shortage.
import React, { useLayoutEffect, useState } from 'react'
import { G } from '../../game/store.js'
import { focusFor, nextHint, stepText } from '../bag/focus.js'
import { useLiveGuidance } from '../bag/liveGuidance.js'
import { Art, Mark } from '../pocket/parts.jsx'
import { trackedPlan } from '../bag/tracking.js'
import { FocusMarker } from './FocusMarker.jsx'
import './bookmarkCue.css'

export default function BookmarkCue({ s, expanded, toggle }) {
  const goal = trackedPlan(s)
  const [selected, choose] = useState(null)
  const missing = goal?.type === 'recipe' && !goal.lesson && !goal.owned
    ? goal.rows.filter(row => row.next && row.have < row.need) : []
  const active = missing.find(row => row.id === selected) || missing[0]
  const route = active ? { ...goal, step: active.next } : goal
  const env = useLiveGuidance(), hint = nextHint(s, route, env)
  const focus = focusFor(s, route, env, hint)
  useLayoutEffect(() => {
    G.pocketFocus = focus
    return () => { G.pocketFocus = null }
  }, [focus?.area, focus?.item])
  if (!goal) return null
  const step = stepText(route.step, hint)
  const status = goal.owned ? 'Owned' : goal.type === 'recipe' && goal.ready ? 'Ready' : ''
  const Place = focus ? 'button' : 'div'
  const map = focus ? { type: 'button', 'aria-label': 'Open map · ' + step.place,
    onClick: () => window.dispatchEvent(new Event('tp:focus-map')) } : {}
  return <>
    {focus?.item && <FocusMarker focus={focus}/>}
    <div className="g-bookmark">
      <button type="button" className="g-goal-toggle" onClick={toggle} aria-expanded={expanded}>
        <span className="g-goal-picture"><Art id={goal.icon} hidden={goal.hidden}/><Mark k="bookmark"/></span>
        <span className="g-goal-place"><b>{goal.title}</b> {status && <small>{status}</small>}</span>
      </button>
      {expanded && <div className="g-goal-details" key={goal.key}>
        {missing.map(row => <button type="button" className="g-shortage" key={row.label}
          aria-pressed={active === row} onClick={() => choose(row.id)}>
          <Art id={row.id} hidden={row.hidden}/><span>{row.label}</span><b>{row.have}/{row.need}</b>
        </button>)}
        <Place className="g-destination" {...map}>
          {focus && <Mark k="pin"/>}
          <span><b>{step.place}</b>
            {step.hint && step.hint !== step.place && !status && <small>{step.hint}</small>}
          </span>
        </Place>
      </div>}
    </div>
  </>
}

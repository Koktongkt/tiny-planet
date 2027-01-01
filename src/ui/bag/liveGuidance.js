import { useEffect, useState } from 'react'
import { T } from '../../common.jsx'
import { rot } from '../../time/clock.js'
import { periodAt } from '../../talk/state.js'
import { afterRain } from '../../systems/weather.js'

// Check only while the pocket or tracker is visible. A tide or weather boundary
// can change the next step without an inventory event. Never dirty the save here.
function conditions() {
  const a = rot.a
  return [periodAt(a), Math.abs(Math.cos(a)) > .52, T.night > .5, T.kind, T.rain > .35,
    T.wet > .5, T.season, afterRain(a), window.__layout?.fieldConditions?.soaked].join('/')
}

export function useLiveGuidance() {
  const [, refresh] = useState(conditions)
  useEffect(() => {
    const timer = setInterval(() => refresh(conditions()), 1000)
    return () => clearInterval(timer)
  }, [])
  return { phase: rot.a, night: T.night, wet: T.wet, kind: T.kind, season: T.season, rain: T.rain,
    spots: window.__layout?.spots, ...window.__layout?.fieldConditions }
}

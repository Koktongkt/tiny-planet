import { T } from '../../common.jsx'
import { rot } from '../../time/clock.js'

// Sample the same clock, weather and outdoor beds as the collection pass.
export function liveGuidance() {
  return { phase: rot.a, night: T.night, wet: T.wet, kind: T.kind, season: T.season, rain: T.rain,
    spots: window.__layout?.spots, ...window.__layout?.fieldConditions }
}

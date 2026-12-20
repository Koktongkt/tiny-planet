// default anchor for Drift / Rain: her world position + up (window.__player, kept by App.jsx). null = hide
// (orbit / zone views, indoors, or no player yet).
import { VIEW } from '../../common.jsx'
import { ZONES, R } from '../../world.js'
import { isTouchTier } from './hooks.js'
export function defaultAnchor(out = {}) {
  if (typeof window === 'undefined') return null
  const P = window.__player, H = window.__home
  if (!P || !P.wPos || P.wPos.lengthSq() < 1) return null
  if ((H && H.inside) || (VIEW.mode !== 'follow' && VIEW.mode !== 'detail')) return null
  out.p = P.wPos
  out.up = P.wUp && P.wUp.lengthSq() > 0.5 ? P.wUp : P.wPos
  return out
}
// Drift's anchor: as above, but off in the forest on desktop (Codor: desktop forest view sits at the 500 draw-call cap).
// Touch keeps it. The mobile forest walk is under the 350 cap after gather props bake down to two draws.
const forestZones = [ZONES.forest, ZONES.giant]
const inForest = (n) => { for (const z of forestZones) if (z && Math.acos(Math.max(-1, Math.min(1, (n.x * z.x + n.y * z.y + n.z * z.z) / (n.length() || 1)))) < (z.r || 0) + 1.5 / R) return true; return false }
export function driftAnchor(out) {
  const a = defaultAnchor(out); if (!a) return null
  const P = window.__player
  if (!isTouchTier() && P && P.n && inForest(P.n)) return null
  return a
}

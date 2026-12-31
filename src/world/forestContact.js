import { insideBlocker, nearCache, nearList, pushOut } from './blockers.js'

// One cache per visitor. The shared 1.2-unit search refreshes after .6 units
// of travel, leaving at least .6 units of clearance around the current point.
// Both ground pads (.05 and .077) fit well inside that margin.
export function forestContact(pad) {
  const cache = nearCache()
  const probe = { who: 'pet', grow: pad, list: null }
  const body = { who: 'pet', pad }
  return n => {
    probe.list = nearList(cache, n)
    if (!insideBlocker(n, probe)) return false
    // A push can reach another obstacle outside the short list. Start from
    // the untouched point and run every pass against the complete world.
    return pushOut(n, body)
  }
}

// The fireflies drifting over the island. Each system that draws some registers a swarm here, so she can catch one
// that is really flying past (collections/liveCatch.js). A swarm keeps its own drawing and random layout:
//   size            how many it may show
//   at(i, out)      writes the fly's planet-space position, returns its glow (0..1), or -1 when it is not out
//   hide(i, hidden) takes the fly out of the air, or puts it back
//   ready()         optional, once before a look round
import { Vector3 } from 'three'
import { R, height } from '../world.js'

const swarms = new Set()
export function addSwarm(swarm) { swarms.add(swarm); return () => swarms.delete(swarm) }

export const LOW = .05, HIGH = .66, GLOW = .3 // within her reach above the grass, and lit enough to notice
const spot = new Vector3(), out = new Vector3()
/** how far she is from a fly along the ground (world units), Infinity when it is too high or low to reach */
export function reachTo(pos, n) {
  out.copy(pos).normalize()
  const lift = pos.length() - R - height(out)
  return lift < LOW || lift > HIGH ? Infinity : out.distanceTo(n) * R
}
/** the closest lit fly within reach of the ground point n. Reuses `hit`. */
export function nearestFly(n, reach, hit) {
  let best = reach
  hit.swarm = null
  for (const swarm of swarms) {
    swarm.ready?.()
    for (let i = 0; i < swarm.size; i++) {
      if (swarm.at(i, spot) < GLOW) continue
      const d = reachTo(spot, n)
      if (d >= best) continue
      best = d; hit.swarm = swarm; hit.i = i; hit.pos.copy(spot)
    }
  }
  hit.d = best
  return hit.swarm ? hit : null
}
/** keep up with a fly already chosen. A dim moment does not lose it. */
export function follow(hit, n) {
  if (!swarms.has(hit.swarm)) return false
  hit.swarm.ready?.()
  if (hit.swarm.at(hit.i, hit.pos) < 0) return false
  hit.d = reachTo(hit.pos, n)
  return true
}

import {makeActorSpace} from '../physics/actorSpace.js'
import {pierLevel} from './walkDeck.js'
import {deckLevel} from './harbourPlan.js'
// Blockers: the one list of solid things in the outdoor world (houses, trees, windmills, stalls, tables, fences, the
// hut deck, the lake and the bay...). The rules for using it are in docs/blocking-framework.md; read them before you
// add an asset, a villager spot, a routine or an animal.
//
//  - The player, every villager and every outdoor animal use THIS list. Nothing keeps a private collider list.
//  - A blocker is a circle { n, r } (r an angle, like the old COLLIDERS) or a box { n, fwd, side, hw, hd } (half sizes
//    in world units, like the bakery tables). n is a unit vector on the planet.
//  - Walkers route round blockers (navRoute) when they pick a new spot, and every step is pushed back out of any
//    blocker they still end up in (pushOut): the same rule that stops the player.
//  - Only a blocker marked `usable` (the hut deck with its seats, the lake and the bay that the dock and quays stand
//    over) may hold a villager's spot: the walker going there ignores that one blocker (usedBy). A spot inside any other
//    blocker is a mistake: the walker is pushed out to its rim, and the footprint audit reports it.
// Plain JS (tested in node: tests/unit/blockers.test.mjs).
import * as THREE from 'three'
import { R } from '../world.js'
import { route } from '../npc/route.js'

export const BLOCKERS = []
const NEAR_REACH = 1.2 // world units: how far round a walker its cached short list reaches
const _v = new THREE.Vector3(), _d = new THREE.Vector3()

const isBox = b => b.hw !== undefined
/** world units from the blocker's centre to its rim (the biggest reach, for quick distance culls) */
export const reach = b => isBox(b) ? Math.hypot(b.hw, b.hd) : b.r * R

/** add blockers of one kind; each gets kind and an id (kind#i). `who` limits which movers it stops (default: all);
 *  usable: spots may stand inside it (per blocker, b.usable, wins) */
export function addBlockers(kind, list, { who = null, usable = false } = {}) {
  const start = BLOCKERS.filter(b => b.kind === kind).length
  list.forEach((b, i) => {
    const o = { usable, ...b, kind, id: b.id ?? `${kind}#${start + i}`, who }
    if (isBox(o)) { o.fwd = o.fwd.clone().projectOnPlane(o.n).normalize(); o.side = o.side ? o.side.clone() : new THREE.Vector3().crossVectors(o.n, o.fwd).normalize() }
    BLOCKERS.push(o)
  })
  NEAR_VERSION++
}
export function clearBlockers(kind) { for (let i = BLOCKERS.length - 1; i >= 0; i--) if (BLOCKERS[i].kind === kind) BLOCKERS.splice(i, 1); NEAR_VERSION++ }
let NEAR_VERSION = 0

const stops = (b, who) => !b.who || !who || b.who.includes(who)

/** how far (world units) p is inside the blocker; <= 0 means outside. grow widens the blocker */
export function depth(b, p, grow = 0) {
  if(b.what==='lake' && pierLevel(p)!==null)return -1
  if(b.what==='harbour' && deckLevel(p)!==null)return -1
  if (!isBox(b)) return (b.r - p.angleTo(b.n)) * R + grow
  const far = p.angleTo(b.n) * R - reach(b) - grow // (the flat box test alone would also match the far side of the planet)
  if (far > 0) return -far
  _v.copy(p).sub(b.n).multiplyScalar(R)
  return Math.min(b.hw + grow - Math.abs(_v.dot(b.side)), b.hd + grow - Math.abs(_v.dot(b.fwd)))
}

/** the blockers whose rim is within `range` world units of n */
export function blockersNear(n, range = NEAR_REACH, list = BLOCKERS) {
  return list.filter(b => b.n.angleTo(n) * R < reach(b) + range)
}

/** a mover's short list of nearby blockers, refreshed when it has moved away from where the list was made */
export function nearCache() { return { at: new THREE.Vector3(), list: [], ver: -1 } }
export function nearList(cache, n) {
  if (cache.ver !== NEAR_VERSION || cache.at.angleTo(n) * R > NEAR_REACH * 0.5) { cache.at.copy(n); cache.list = blockersNear(n); cache.ver = NEAR_VERSION }
  return cache.list
}

/** the first blocker n is inside (skipping `skip`, a Set of blockers being used), or null */
export function insideBlocker(n, { list = BLOCKERS, skip = null, who = null, grow = 0 } = {}) {
  for (const b of list) if (!skip?.has(b) && stops(b, who) && depth(b, n, grow) > 0) return b
  return null
}

/** move n (in place) out to the rim of any blocker it is inside; returns true if it moved. Like the player's
 *  collision: a circle pushes straight out from its centre, a box out through its nearest side. */
export function pushOut(n, { list = BLOCKERS, skip = null, who = null, pad = 0 } = {}) {
  let moved = false
  for (let pass = 0; pass < 3; pass++) { // a push out of one can land in a neighbour: settle in a few passes
    let any = false
    for (const b of list) {
      if (skip?.has(b) || !stops(b, who)) continue
      const d = depth(b, n, pad)
      if (d <= 0) continue
      if (!isBox(b)) {
        _d.copy(n).addScaledVector(b.n, -n.dot(b.n)); if (_d.lengthSq() < 1e-14) _d.copy(b.fwd || new THREE.Vector3(0, 1, 0)).projectOnPlane(b.n)
        _d.normalize(); const a = b.r + pad / R + 1e-5
        n.copy(b.n).multiplyScalar(Math.cos(a)).addScaledVector(_d, Math.sin(a)).normalize()
      } else {
        _v.copy(n).sub(b.n).multiplyScalar(R)
        const s = _v.dot(b.side), f = _v.dot(b.fwd), ds = b.hw + pad - Math.abs(s), df = b.hd + pad - Math.abs(f)
        if (ds < df) n.addScaledVector(b.side, (Math.sign(s) || 1) * (ds + 1e-4) / R)
        else n.addScaledVector(b.fwd, (Math.sign(f) || 1) * (df + 1e-4) / R)
        n.normalize()
      }
      moved = any = true
    }
    if (!any) break
  }
  return moved
}

/** the usable blockers a spot stands in (the hut deck, the bay under a quay): the walker heading there ignores them */
export function usedBy(spot, { list = BLOCKERS, who = null } = {}) {
  return new Set(list.filter(b => b.usable && stops(b, who) && depth(b, spot) > 0))
}

// On a goal change, collect usable scenery at both ends in a single pass.
// Only origin-exclusive blockers expire as the villager steps out of them.
export function walkingClearance(goal, from, list = BLOCKERS) {
  const skip = new Set(), leaving = from ? new Set() : null
  for (const b of list) {
    if (!b.usable || !stops(b, 'villager')) continue
    if (goal && depth(b, goal) > 0) skip.add(b)
    else if (from && depth(b, from) > 0) leaving.add(b)
  }
  if (leaving) for (const b of leaving) skip.add(b)
  return { skip, leaving }
}

/** a pacer's line (centre n, unit tangent tan, range world units each way): the longest clear stretch of it round the
 *  centre, short of every blocker by `clear`. Returns { n, range } (n moves when the centre itself is blocked). */
export function clearPaceLine(n, tan, range, { list = BLOCKERS, who = 'villager', clear = 0.03 } = {}) {
  const at = s => n.clone().addScaledVector(tan, s / R).normalize()
  const near = blockersNear(n, range + 0.5, list).filter(b => stops(b, who))
  const free = s => !insideBlocker(at(s), { list: near, grow: clear })
  const step = 0.02, N = Math.ceil(range / step)
  const ok = Array.from({ length: 2 * N + 1 }, (_, k) => free((k - N) * step))
  // the clear run that holds the centre, or the longest clear run when the centre is blocked
  const runs = []; let s0 = null
  ok.forEach((v, k) => { if (v && s0 === null) s0 = k; if ((!v || k === 2 * N) && s0 !== null) { runs.push([s0, v ? k : k - 1]); s0 = null } })
  if (!runs.length) return { n, range: 0 }
  const best = runs.find(([a, b]) => a <= N && b >= N) ?? runs.reduce((p, q) => q[1] - q[0] > p[1] - p[0] ? q : p)
  if (best[0] === 0 && best[1] === 2 * N) return { n, range }
  const lo = (best[0] - N) * step, hi = (best[1] - N) * step
  return { n: at((lo + hi) / 2), range: (hi - lo) / 2 }
}

// circles as boxes for the router (a square round the circle: a little wide at the corners, never through it)
const asBox = b => isBox(b) ? b : (b._box ||= (() => {
  const fwd = new THREE.Vector3(0, 1, 0).projectOnPlane(b.n); if (fwd.lengthSq() < 1e-8) fwd.set(1, 0, 0).projectOnPlane(b.n)
  fwd.normalize(); return { n: b.n, fwd, side: new THREE.Vector3().crossVectors(b.n, fwd).normalize(), hw: b.r * R, hd: b.r * R }
})())

/** waypoints from a to b round every blocker near the straight line (the last one is b). skip: blockers being used */
export function navRoute(a, b, { list = BLOCKERS, skip = null, who = null, extra = [] } = {}) {
  const record = typeof window !== 'undefined' && window.__walkRouteWork
  const start = record && performance.now()
  const span = a.angleTo(b)
  // (a blocker whose routing box holds either end can't be routed round from there: the push-out deals with it)
  const near = list.filter(o => !skip?.has(o) && stops(o, who) && o.n.angleTo(a) + o.n.angleTo(b) < span + 2 * (reach(o) + 0.6) / R &&
    depth(asBox(o), a, 0.05) <= 0 && depth(asBox(o), b, 0.05) <= 0)
  const boxes = [...extra, ...near.map(asBox)]
  const path = route(a, b, boxes)
  if (record) record(who, boxes.length, path.length, performance.now() - start)
  return path
}

/** does the straight leg a->b pass through a blocker? (sampled every ~2 cm; for audits and tests) */
export function legBlocked(a, b, { list = BLOCKERS, skip = null, who = null, grow = 0 } = {}) {
  const steps = Math.max(2, Math.ceil(a.angleTo(b) * R / 0.02)), p = new THREE.Vector3()
  const near = list.filter(o => !skip?.has(o) && stops(o, who) && o.n.angleTo(a) + o.n.angleTo(b) < a.angleTo(b) + 2 * reach(o) / R + 1e-6)
  for (let i = 0; i <= steps; i++) { p.copy(a).lerp(b, i / steps).normalize(); const hit = insideBlocker(p, { list: near, grow }); if (hit) return hit }
  return null
}

/** spots a mover outside the villager plans stands at (a pet's perch, its visits): __planAudit checks them too */
export const AUDIT_SPOTS = []
export const auditSpots = (who, name, spots) => AUDIT_SPOTS.push({ who, name, spots })

if (typeof window !== 'undefined') window.__blockers = { BLOCKERS, AUDIT_SPOTS, depth, insideBlocker, pushOut, navRoute, legBlocked, usedBy, clearPaceLine }

// Live footprints share the world collision service. Their positions change
// every tick, so they never enter the static route cache or the seat skip set.
export {bodyRadius} from '../physics/actorSpace.js'
export const actors=makeActorSpace(R,true)

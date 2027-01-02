// Catch one of the live fireflies. The old fixed ones are gone; their ids stay as the night's allowance, so the
// daily limit and the save format are unchanged.
import { Vector3 } from 'three'
import { R, height } from '../world.js'
import { T } from '../common.jsx'
import { ACT } from '../act.js'
import { NEAR } from '../game/near.js'
import { SPAWNS } from '../game/recipes.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { available, count, markTaken, take } from '../game/store.js'
import { notePickup } from '../game/prompt/hints.js'
import { nearestFly, follow } from '../world/liveFlies.js'

const REACH = .5, LOOK = .2 // seconds between looks round
export const allowance = SPAWNS.filter(([, item]) => item === 'firefly')
  .flatMap(([zone, item, n]) => Array.from({ length: n }, (_, i) => `${item}-${zone}-${i}`))

export function liveCatch(G, GAME, add) {
  const hit = { swarm: null, i: 0, d: 0, pos: new Vector3() }, caught = [], ahead = new Vector3()
  // Keep guidance separate. A farther light must never become catchable early.
  const lead = { swarm: null, i: 0, d: 0, pos: new Vector3() }
  let wait = 0, day = G.s.day, busy = false
  const at = atPlanet(hit.pos, .03)
  const free = () => allowance.find(available)
  function restore() { for (const fly of caught) fly.swarm.hide(fly.i, false); caught.length = 0 }
  function act() {
    const P = GAME.P, slot = free()
    if (busy || !slot || !hit.swarm || !G.gatherAt) return
    const fly = { swarm: hit.swarm, i: hit.i }, today = G.s.day
    let kept = false
    // She cups it just in front of her, on the side it was flying.
    ahead.copy(hit.pos).normalize().sub(P.n).projectOnPlane(P.n)
    if (ahead.length() * R < .05) ahead.copy(P.fwd).projectOnPlane(P.n)
    ahead.setLength(.2 / R).add(P.n).normalize()
    const from = hit.pos.clone()
    busy = true
    fly.swarm.hide(fly.i, true)
    hit.swarm = null
    G.gatherAt('firefly', ahead, () => {
      if (kept || today !== G.s.day) return
      kept = true
      caught.push(fly)
      markTaken(slot)
      add('firefly', 1, 'pickup')
      notePickup(G.s.hints, 'firefly', today)
      G.onGather?.('firefly')
      G.onActivity?.('gather')
    }, { from, after() { busy = false; if (!kept) fly.swarm.hide(fly.i, false) } })
  }
  const offer = { kind: 'ext', id: 'firefly-live', icon: 'firefly', verb: 'Catch', name: 'the firefly', at, act }
  function look({ consider, P, dt, focus }) {
    if (day !== G.s.day) { day = G.s.day; restore() }
    if (busy || T.night <= .5 || ACT.kind || P.h > .04 || P.rowing || P.sailing || P.marketSeat || P.moveTrolley || P.lakeLawn ||
      window.__bike?.shown?.() || window.__scRide?.riding) { hit.swarm = null; return }
    if (hit.swarm && (!follow(hit, P.n) || hit.d > REACH * 1.15)) hit.swarm = null
    if (!hit.swarm) {
      const guiding = focus?.item === 'firefly'
      wait -= dt
      if (wait <= 0) {
        wait = LOOK
        lead.swarm = null
        if (!free() || !nearestFly(P.n, guiding ? 4 : REACH, hit)) return
        if (hit.d >= REACH) {
          lead.swarm = hit.swarm
          lead.i = hit.i
          hit.swarm = null
        }
      }
      if (!hit.swarm) {
        if (guiding && lead.swarm && follow(lead, P.n) && lead.d < 4) focus.offer(lead.pos, .04)
        return
      }
    }
    // Anything standing on the ground comes first.
    consider(offer, hit.d + .15, REACH * 1.15 + .16)
  }
  NEAR.add(look)
  // Let one out of the bag: the last light she caught goes back to the air it came from.
  G.releaseFly = () => {
    if (!count('firefly')) return false
    take('firefly')
    const fly = caught.pop()
    fly?.swarm.hide(fly.i, false)
    const n = GAME.P.n.clone().normalize()
    ACT.spark = { t0: performance.now(), pos: n.multiplyScalar(R + height(n) + .22), n: 8, col: 'gold' }
    return true
  }
  // For checks: the ground under a fly that is out near n.
  const probe = { pos: new Vector3() }
  window.__liveFly = n => nearestFly(n, 4, probe) && probe.pos.clone().normalize()
  return () => { NEAR.delete(look); delete G.releaseFly; delete window.__liveFly; restore() }
}

// Pure movement controller for both input-driven and routed characters.
// Pass distance in world units AFTER collision resolution, and dt in seconds.
// A fitted rig provides a fixed stride. The player varies stride with speed.
import {footCycle, stepRate, strideK, runK, WALK_RATE, WALK_V, RUN_RATE, RUN_V} from './playerGait.js'

export function advanceMotion(st, distance, dt, gait = null, direction = 1, riding = false, run = false, footLimit = 0) {
  if (gait) {
    // Ignore placement corrections larger than a real step.
    const delta = distance < .1 ? distance : 0
    st.travel = (st.travel ?? 0) + delta
    const target = Math.min(1, delta / (Math.max(.001, dt) * gait.speed * .55))
    gait.sample(st, st.travel, target + (st.move - target) * Math.exp(-16 * dt))
    return
  }
  const speed = distance / Math.max(dt, 1e-4)
  const last = st.v || 0
  st.v = last + (speed - last) * Math.min(1, dt * 12)
  if (riding) {
    st.phase += direction * distance * (run ? RUN_RATE / RUN_V : WALK_RATE / WALK_V)
    st.stepK = 1
    st.runK = undefined
  } else if (footLimit) {
    footCycle(st, distance, dt, direction, footLimit)
  } else {
    st.phase += direction * stepRate(st.v) * dt
    st.stepK = strideK(st.v)
    st.runK = runK(st.v)
  }
}

export function easeMovement(st, target, dt) {
  st.move += (target - st.move) * Math.min(1, dt * (target > st.move ? 6 : 9))
}

// Use independent memory for each consumer. Some villagers also run a life
// layer, so sharing a previous value between layers would erase acceleration.
export function motionMemory() {
  return {m:0, ph:0, rate:0, acceleration:0, brake:0, age:0, lastAction:null}
}

export function sampleMotion(memory, st, dt) {
  const m = st.move || 0
  memory.rate = dt > 0 && m > .05 ? (st.phase - memory.ph) / dt / m : 0
  memory.acceleration = dt > 0 ? (m - memory.m) / dt : 0
  memory.brake = Math.max(0, Math.min(1, -memory.acceleration * .32))
  memory.age = memory.lastAction === st.act ? memory.age + dt : 0
  memory.lastAction = st.act
  memory.ph = st.phase
  memory.m = m
  return memory
}

// Navigation requests a mode. Only the fitted stride sets ordinary travel speed.
// Keep the old rates for legacy models and until the lazy rig is mounted.
export function routeSpeed(st, fallback, mode = 'walk') {
  if (!st.pilot) return fallback
  const speed = st.pilot.speed
  return mode === 'run' ? speed * 1.55 : mode === 'brisk' ? speed * 1.15 : speed
}

// Ordinary timed itineraries only spend their dwell budget at the destination.
// Keep the original staggered starting slot. Farm, tea, family and mill schedules
// have separate clocks with their own contact windows.
export function timedStop(memory, stops, initialTime, arrived, dt) {
  if (memory.itinerary !== stops) {
    memory.itinerary = stops
    let total = 0
    for (const stop of stops) total += stop.dur || 20
    let offset = initialTime % total
    memory.slot = 0
    while (memory.slot < stops.length - 1 && offset >= (stops[memory.slot].dur || 20)) {
      offset -= stops[memory.slot++].dur || 20
    }
    memory.stay = 0
  } else if (arrived) {
    memory.stay += dt
    if (memory.stay >= (stops[memory.slot].dur || 20)) {
      memory.slot = (memory.slot + 1) % stops.length
      memory.stay = 0
    }
  }
  return stops[memory.slot]
}

export function walkingAction(act) {
  return act === 'millWalk' || act === 'pushCart' || act === 'carry'
}

// Give stationary actions a common entrance and exit. Reset when changing
// activities so a fully weighted sit cannot immediately become a full wave.
export function blendAction(st, act, dt) {
  if (act && st.act !== act) {
    st.act = act
    st.actW = 0
  }
  const rate = act === 'sit' || st.act === 'sit' ? 3.5 : 5
  st.actW += ((act ? 1 : 0) - st.actW) * (1 - Math.exp(-rate * dt))
  if (!act && st.actW < .02) { st.act = null; st.actW = 0 }
}

// Rotate near a pacing endpoint while the feet slow down. The two ends
// face opposite directions so the actor never flips 180 degrees in a frame.
export function paceTurn(cosine) {
  const u = Math.max(0, Math.min(1, (.12 - cosine) / .24))
  return Math.PI * u * u * (3 - 2 * u)
}

// Keep ordinary social poses through their release. Tool contacts and the
// shared handoff clock stay authoritative, even on an interrupted visit.
export function releasesOnWalk(act) {
  return act === 'look' || act === 'greet' || act === 'chat' || act === 'wave' ||
    act === 'welcome' || act === 'sit' || act === 'stretch' || act === 'tout'
}

// Personal greetings are edge-triggered. Deliver once after the feet settle
// instead of consuming the signal while the character is still in stride.
export function personalGreeting(st, active, queued = false) {
  st.greeting = !!active
  if (!active) st.waitingToGreet = false
  else if (queued) st.waitingToGreet = true
  if (st.waitingToGreet && st.move <= .05) {
    st.greetN = (st.greetN || 0) + 1
    st.waitingToGreet = false
  }
}

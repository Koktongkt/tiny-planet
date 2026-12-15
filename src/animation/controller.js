// Pure movement controller for both input-driven and routed characters.
// Pass distance in world units AFTER collision resolution, and dt in seconds.
// A fitted rig provides a fixed stride. The player varies stride with speed.
import {stepRate, strideK, runK, WALK_RATE, WALK_V, RUN_RATE, RUN_V} from './playerGait.js'

export function advanceMotion(st, distance, dt, gait = null, direction = 1, riding = false, run = false) {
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

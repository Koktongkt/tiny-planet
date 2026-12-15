// All state belongs to one rig. Rate is angular frequency in radians/s.
// The bounded garment solver and the impulse-driven life solver share
// the same semi-implicit step. Callers choose their own time caps.
export const SPR = (x = 0) => ({ x, v: 0 })

export function integrate(s, target, rate, damping, dt, push = 0, limit = Infinity) {
  if (!(dt > 0)) return s.x
  const count = Math.ceil(dt * 120), h = dt / count
  const goal = Math.max(-limit, Math.min(limit, target))
  for (let i = 0; i < count; i++) {
    s.v += (rate * rate * (goal - s.x) - 2 * damping * rate * s.v + push) * h
    s.x += s.v * h
    if (Math.abs(s.x) >= limit) {
      s.x = Math.sign(s.x) * limit
      if (s.x * s.v > 0) s.v = 0
    }
  }
  return s.x
}

// Keep the authored Hz conversion and external acceleration for hair and gaze.
export function spring(s, target, hz, damping, dt, push = 0) {
  return integrate(s, target, 6.283185 * hz, damping, dt, push)
}

export function boundedSpring(rate, damping, limit) {
  const s = SPR()
  return (target, dt) => integrate(s, target, rate, damping, Math.min(dt, .25), 0, limit)
}

// The base skeleton uses stiffness and drag per rendered frame.
export function rigSpring(s, target, stiffness, drag, dt) {
  s.v += ((target - s.x) * stiffness - s.v * drag) * dt
  s.x += s.v * dt
  return s.x
}

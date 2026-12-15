// Seconds on the same monotonic clock as tickAct. Each activity can hold its
// middle pose indefinitely (Rest, Sit or the recipe UI) without losing the exit.
export const ease = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const blend = (a, b, k) => a + (b - a) * k
export const timing = {
  tidy: { enter: 1.95, exit: .6 },
  sleep: { enter: 3, exit: 2.4 },
  read: { enter: 1, exit: 1 },
  bath: { enter: 1.65, exit: 1.65 },
  tea: { enter: 1.8, exit: 3.4 },
}

// Prefer the side where she pressed Sleep. At the foot, either side is
// possible, with a stable tie break and a fallback if a route is blocked.
export function bedEntry(hp, entries, reachable) {
  const distance = ({ stand: [x, z] }) => Math.hypot(hp.x - x, hp.z - z)
  const [a, b] = entries
  const order = distance(a) <= distance(b) ? [a, b] : [b, a]
  return order.find(({ stand }) => reachable(...stand))
}

export function furniturePose(kind, anchor, start, options = {}) {
  return { kind, anchor, start, release: Infinity, ...options,
    k: 0, y: 0, yaw: anchor.yaw, tilt: 0, closed: 0, lift: 0, sip: 0, page: 0 }
}

// Mutate one pose shared by the root, skeleton, expression, props and camera.
export function sampleFurniture(p, now) {
  const t = Math.max(0, now - p.start), out = now - p.release
  const a = p.anchor, exit = timing[p.kind].exit
  const back = out >= 0, left = Math.max(0, exit - out)
  p.time = t
  p.x = a.x
  p.z = a.z
  p.k = ease(t, 0, .8) * ease(left, 0, .8)
  p.camera = ease(t, 0, 1.25) * ease(left, 0, 1)
  if (p.kind === 'sleep') {
    const sign = p.entrySign ?? 1
    const sit = ease(t, .12, .8) * ease(left, 0, .75)
    const swing = ease(t, .68, 1.55) * ease(left, .6, 1.4)
    const lie = ease(t, 1.4, 2.4) * ease(left, 1.15, 2)
    p.sit = sit
    p.lie = lie
    p.swing = swing
    // Fold the top back as she sits. Clear the boots before the hem
    // crosses them, then let it settle against the shoulders.
    p.fold = ease(t, .49, 1.34) * ease(left, .26, .96)
    p.rumple = p.fold === 1 ? 0 : ((back ? p.after : p.before) ?? 0) * (1 - p.fold)
    p.tuck = ease(t, 1.64, 2.78) * ease(left, 1.41, 2.34)
    p.closed = p.free ? 0 : ease(t, 2.53, 3.12) * ease(left, 2, 2.38)
    p.stretch = back ? Math.sin(Math.PI * ease(out, .05, p.nap ? .62 : 1.08)) * (p.nap ? .4 : 1) : 0
    // Pivot about the hips, with the head on the pillow and feet towards +Z.
    const angle = Math.PI / 2 * lie
    const along = blend(.09, -.015, swing) + .128 * Math.sin(angle)
    const side = blend(sign * .203, -.052, swing)
    p.x += -a.head[0] * along + a.side[0] * side
    p.z += -a.head[1] * along + a.side[1] * side
    p.y = a.top + .018 - .069 * Math.cos(angle) + .078 * lie - .013 * ease(t, 2.35, 2.7) * lie - .009 * (sit - lie) + .022 * Math.sin(Math.PI * swing)
    p.tilt = -angle
    p.yaw = a.yaw + sign * Math.PI / 2 * (1 - swing)
  } else if (p.kind === 'tidy') {
    // Bend to the edge, lift and spread the hem, then pat it down.
    p.reach = ease(t, .08, .55) * (1 - ease(t, 1.78, 2.4))
    p.shake = t >= 1.39 ? 0 : Math.sin(Math.PI * ease(t, .52, 1.39))
    p.sweep = ease(t, .62, 1.33) * (1 - ease(t, 1.53, 1.98))
    p.pat = Math.sin(Math.PI * ease(t, 1.39, 1.86))
    p.rumple = t >= 1.83 ? 0 : (p.before ?? 0) * (1 - .8 * ease(t, .53, 1.28) - .2 * ease(t, 1.35, 1.83))
    p.k = ease(t, 0, .48) * ease(left, 0, .58)
    p.x = p.edgeX ?? a.x
    p.z = p.edgeZ ?? a.z
    p.y = -.021 * p.reach
    p.camera = .68 * ease(t, 0, .85) * ease(left, 0, .6)
  } else if (p.kind === 'read') {
    p.sit = ease(t, .06, .78) * ease(left, 0, .75)
    p.y = a.h - .085 + .012 * Math.sin(p.sit * Math.PI)
    p.seatTop = a.h
    p.book = p.free ? 0 : ease(t, .65, 1.15) * ease(left, .6, 1)
    p.page = ease(t, 2.25, 2.95) + ease(t, 4.55, 5.25)
    p.cross = ease(t, 1, 1.65) * ease(left, .7, 1)
  } else if (p.kind === 'bath') {
    const u = Math.min(t, left)
    // Lift at the rim, cross only while clear, then settle into the water.
    p.k = ease(u, .16, 1.04)
    p.height = .224 * ease(u, 0, .55) - .194 * ease(u, .94, 1.65)
    p.sit = ease(u, .78, 1.52)
    p.step = Math.sin(Math.PI * ease(u, .05, 1.12))
    p.soak = ease(u, .98, 1.6)
    p.ripple = back ? ease(out, .05, .65) : ease(t, 1, 1.65)
  } else {
    p.lift = ease(out, 0, .68) * ease(left, .1, .74)
    p.sip = ease(out, 1.18, 1.67) * ease(left, .85, 1.35)
    p.blow = Math.sin(Math.PI * ease(out, .68, 1.2))
    p.pour = ease(t, .15, .65) * (1 - ease(t, 1.18, 1.75))
  }
  return p
}

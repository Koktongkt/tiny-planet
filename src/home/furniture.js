// Seconds on the same monotonic clock as tickAct. Each activity can hold its
// middle pose indefinitely (Rest, Sit or the recipe UI) without losing the exit.
export const ease = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)))
const blend = (a, b, k) => a + (b - a) * k
export const timing = {
  tidy: { enter: 1.95, exit: .6 },
  sleep: { enter: 5, exit: 3.7 },
  tableSit: { enter: 1, exit: 1 },
  read: { enter: 1, exit: 1 },
  bath: { enter: 0, exit: 0 },
  tea: { enter: 1.8, exit: 3.4 },
}

// Get in where she pressed Sleep: the nearest of the given places (either
// side, or the foot), or the next nearest if that one is blocked. Ties keep
// the given order.
export function bedEntry(hp, entries, reachable) {
  const distance = ({ stand: [x, z] }) => Math.hypot(hp.x - x, hp.z - z)
  return [...entries].sort((a, b) => distance(a) - distance(b)).find(({ stand }) => reachable(...stand))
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
    const s = t - 1.35 // a sleepy yawn on her feet comes first
    p.yawn = Math.max(ease(t, .38, .76) * (1 - ease(t, 1.12, 1.45)), back ? .9 * ease(out, 1.12, 1.42) * (1 - ease(out, 1.78, 2.05)) : 0)
    p.k = ease(t, 0, .25) * ease(left, 0, .6)
    p.camera = ease(t, 0, .8) * ease(left, 0, .9)
    p.wear = t > .5 && left > .3 ? 'pyjamas' : null // changed in a blink
    // From a side she sits on the edge and swings her legs in. From the foot
    // she tucks her knees up, hops over the footboard and turns in the air.
    const hop = sign ? 0 : Math.min(ramp(s, .2, .95), ramp(left, .1, .85))
    const sit = sign ? ease(s, .05, .62) * ease(left, .05, .7) : ease(hop, .05, .4)
    const swing = sign ? ease(s, .95, 1.75) * ease(left, .85, 1.6) : ease(hop, .72, 1)
    const lie = ease(s, 1.7, 2.5) * (1 - ease(out, .5, 1.15))
    p.sit = sit
    p.lie = lie
    p.swing = swing
    // The top is turned down for her legs. She takes the hem and draws it
    // up to her chin; on waking it slides back down as she sits.
    const turned = sign ? ease(s, .7, 1.5) * ease(left, .3, 1.15) : ease(s, .1, .8) * ease(left, .2, .9)
    p.fold = .64 * turned
    p.rumple = turned === 1 ? 0 : ((back ? p.after : p.before) ?? 0) * (1 - turned)
    p.tuck = ease(s, 2.45, 3.3) * (1 - ease(out, .4, 1.05))
    p.hold = ease(s, 2.05, 2.45) * (1 - ease(out, .5, .95))
    p.closed = p.free ? 0 : Math.max(.45 * ease(s, 1.9, 2.4), ease(s, 3.2, 3.62)) * (1 - ease(out, .12, .42))
    p.joy = back ? ease(out, 1.95, 2.1) * ease(left, .1, .5) : 0
    p.wake = ease(out, .55, 1.15) * ease(left, .8, 1.5) // sitting up, she turns to the room
    // Pivot about the hips, with the head on the pillow and feet towards +Z.
    const angle = Math.PI / 2 * lie
    const along = (sign ? blend(.09, -.015, swing) : -.015) + .128 * Math.sin(angle)
    const side = sign ? blend(sign * .203, -.052, swing) : -.052
    const on = sign ? ease(s, 0, .55) : hop
    settle(p, along, side, on)
    p.air = Math.sin(Math.PI * hop)
    p.pan = sign ? 0 : 1 - hop // the same view slides over to keep her in the picture at the foot
    p.y = .15 * p.air + on * (a.top + .018 - .069) + .069 * (1 - Math.cos(angle)) + .065 * lie + .012 * Math.sin(Math.PI * lie) - .009 * (sit - lie) + .022 * Math.sin(Math.PI * swing)
    p.tilt = -angle
    if (!sign && p.air > .15) p.joy = 1
    p.yaw = a.yaw + (sign ? sign * Math.PI / 2 * (1 - swing) : back ? 0 : Math.PI * (1 - ease(hop, .1, .9)))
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
  } else if (p.kind === 'read' || p.kind === 'tableSit') {
    p.sit = ease(t, .06, .78) * ease(left, 0, .75)
    p.y = a.h - .085 + .012 * Math.sin(p.sit * Math.PI)
    p.seatTop = a.h
    p.lap = p.kind === 'read' ? ease(t, .5, 1) * ease(left, .45, .85) : 0 // the blanket
    p.book = p.free ? 0 : ease(t, .65, 1.15) * ease(left, .6, 1)
    p.page = ease(t, 2.25, 2.95) + ease(t, 4.55, 5.25)
    p.cross = 0
    if (p.kind === 'tableSit') {
      const elapsed = now - (p.drinkAt ?? Infinity)
      const remaining = timing.tea.exit - elapsed
      p.drinking = elapsed >= 0 && remaining > 0
      p.reach = ease(elapsed, 0, .32) * ease(remaining, 0, .36)
      sampleCup(p, elapsed, remaining)
    }
  } else if (p.kind === 'bath') {
    // No climbing in or out: the screen fades over both, so she is either soaking or back on her feet.
    p.k = p.camera = p.sit = p.soak = p.foam = back ? 0 : 1
    p.height = back ? null : .086
    p.wear = back ? null : 'towel'
    // Both hands lift some foam, she blows it away, laughs, then closes her eyes with a long sigh.
    p.scoop = ease(t, 1.4, 1.9) * (1 - ease(t, 3.4, 3.8))
    p.puff = ease(t, 2.05, 2.25) * (1 - ease(t, 2.9, 3.1))
    p.joy = ease(t, 3.1, 3.2) * (1 - ease(t, 3.9, 4))
    p.closed = ease(t, 4.05, 4.4)
  } else {
    sampleCup(p, out, left)
    p.pour = ease(t, .15, .65) * (1 - ease(t, 1.18, 1.75))
  }
  return p
}

// Place her on the bed, coming from the spot where she stood (so a
// pet brushing past cannot nudge her out of the yawn).
function settle(p, along, side, k) {
  const { head, side: across } = p.anchor, [x, z] = p.from ?? [p.x, p.z]
  p.x = blend(x, p.x - head[0] * along + across[0] * side, k)
  p.z = blend(z, p.z - head[1] * along + across[1] * side, k)
}

// Both tea actions share the same lift, cool, sip and return.
function sampleCup(p, out, left) {
  p.lift = ease(out, 0, .68) * ease(left, .1, .74)
  p.sip = ease(out, 1.18, 1.67) * ease(left, .85, 1.35)
  p.blow = Math.sin(Math.PI * ease(out, .68, 1.2))
}

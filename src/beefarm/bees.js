// The bees of the farm: where each one is at a given moment. Out of the door, from flower to flower, and home again. Pure:
// BeeLife.jsx draws them. There is only this one set of bees. When a small moment, a lesson or a shared scene wants a bee
// near somebody, `callBee` asks for one and the nearest flies over, then goes back to where it would have been.
import { Vector3 } from 'three'
import { R, height } from '../world.js'
import { mulberry32 } from '../world/scatter.js'
import { HIVES, NESTS, pt } from './layout.js'

/** how large every bee at the farm is drawn, times the honey-bee prop (KT's choice: docs/bee-farm.md) */
export const BEE_SIZE = .74
const { sin, cos, PI, max, min } = Math
const ease = u => { u = max(0, min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10) }

/** the head of a flower as world/MeadowField.jsx draws it, where a bee can sit: planet space */
export const flowerTop = (it, out = new Vector3()) => out.set(0, (.19 + it.s * .55) * it.flowerScale * (it.family === 5 ? .98 : .91), 0).applyQuaternion(it.q).add(it.pos)

/** Every bee with its door and the flowers of its round. `flowers`: planting.js farmFlowers() */
export function colony(flowers) {
  const rng = mulberry32(3131), bees = [], tops = flowers.map(it => ({ at: flowerTop(it), n: it.pos.clone().normalize(), tall: (.19 + it.s * .55) * it.flowerScale })).filter(f => f.tall > .16)
  const near = (p, a, b) => tops.filter(f => { const d = f.at.distanceTo(p); return d > a && d < b })
  const from = (x, y, h, dx, dy, many) => {
    const n = pt(x, y), e = pt(x + dx, y + dy).sub(n).projectOnPlane(n).normalize(), door = n.clone().multiplyScalar(R + height(n) + h)
    const front = near(door, .2, .95).filter(f => f.at.clone().sub(door).dot(e) > -.05)
    for (let i = 0; i < many; i++) {
      const stops = [{ at: door, n }]
      let from = front
      for (let j = 0; j < 4 && from.length; j++) { const f = from[Math.floor(rng() * from.length)]; stops.push(f); from = near(f.at, .1, .42).filter(o => !stops.includes(o)) }
      stops.push(stops[0])
      const legs = []; let t = 0
      for (let j = 1; j < stops.length; j++) { // a flight, then a while on the flower (or indoors)
        const far = stops[j].at.distanceTo(stops[j - 1].at), fly = .55 + far / .3, stay = 1.8 + rng() * 3.4
        legs.push({ a: stops[j - 1], b: stops[j], t, fly, end: t += fly + stay, far, side: rng() < .5 ? -1 : 1, turn: rng() * 6.28 })
      }
      bees.push({ n, e, s: n.clone().cross(e), legs, span: t, ph: rng() * t, k: .9 + rng() * .2 })
    }
  }
  for (const h of HIVES) from(h.x + .17, h.y - .06, .2, 1, -.3, 4)
  for (const t of NESTS) from(t.x + t.dx * .2, t.y + t.dy * .2, .5, t.dx, t.dy, 3)
  return bees
}
/** Where bee b is at time t, into `out`. Returns how much of it is out of doors, 0 inside the hive .. 1. */
export function beeAt(b, t, out) {
  const now = (t + b.ph) % b.span; let i = 0; while (b.legs[i].end <= now) i++
  const l = b.legs[i], u = min(1, (now - l.t) / l.fly), air = sin(PI * u), k = ease(u)
  out.lerpVectors(l.a.at, l.b.at, k)
  if (u < 1) out.addScaledVector(b.n, air * (.045 + .2 * l.far) + .004 * sin(t * 21) * air).addScaledVector(b.s, l.side * .16 * l.far * air + .01 * sin(t * 7) * air).addScaledVector(b.e, .008 * sin(t * 5.3) * air)
  else if (i < b.legs.length - 1) { const a = l.turn + (now - l.t) * .9; out.addScaledVector(b.e, .007 * cos(a)).addScaledVector(b.s, .007 * sin(a)) } // walks round the flower
  return i === 0 ? min(1, u * 5) : i === b.legs.length - 1 ? u < 1 ? min(1, (1 - u) * 5) : 0 : 1
}

// ---------- a bee, please ----------
export const SLOTS = { mitsuki: 0, koharu: 16, visitor: 18 } // whose calls start where; 14 for the heart, two for the child, one each
export const calls = Array.from({ length: 20 }, () => ({ at: new Vector3(), way: new Vector3(), left: 0, bee: -1, w: 0 }))
/** Asks for a bee at `at`, looking along `way` (world space). Keep asking every frame for as long as it should stay. */
export function callBee(slot, at, way) { const c = calls[slot]; c.at.copy(at); c.way.copy(way); c.left = .25 }
/** Sends the nearest free bee to each open call and lets go of the ones no longer wanted. `where(i, out)` is bee i's own place. */
const _w = new Vector3()
export function answerCalls(dt, count, where) {
  for (const c of calls) {
    c.left = max(0, c.left - dt)
    if (c.left && c.bee < 0) {
      let best = 9
      for (let i = 0; i < count; i++) { if (calls.some(o => o.bee === i)) continue; const out = where(i, _w), d = _w.distanceTo(c.at) + (out < .5 ? 1 : 0); if (d < best) { best = d; c.bee = i } }
      c.w = 0
    }
    c.w = max(0, min(1, c.w + (c.left ? dt / 1.3 : -dt / 1.6)))
    if (!c.w && !c.left) c.bee = -1
  }
}

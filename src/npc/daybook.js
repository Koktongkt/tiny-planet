// Sota and Ren's days: what each does next, where, for how long, and which pose and item goes with it.
// Pure routine data and choices. App.jsx walks them there, rig/activities.js draws the poses, villageLife.js listens.
//
// An activity is a list of legs. A leg is one place to stand: { n, at, script, dur, carry }.
//   script  [pose, seconds] beats, repeated until the leg's time is up. Time only counts after arriving.
//   miss    the script when the net comes up empty
//   carry   the pose while walking there
// Rules for the spots: docs/blocking-framework.md (every one is in `plan`, so __planAudit checks it).
import { Vector3 } from 'three'
import { R, pathDir, zv, ZONES } from '../world.js'
import { onHouse, LAMPS } from '../world/village.js'
import { crossesYardFence } from '../home/fenceWorld.js'
import { SLOTS, slotPoint, spot, inSquare, crossesMarketFence } from '../world/square.js'
import { entersWater } from '../world/playerWater.js'
import { commute, northernRoute } from './northDays.js'
import { MILL } from '../world/meadowLayout.js'
import { guestBank, restingAtLake } from '../world/lakeBank.js'
import { actors, bodyRadius } from '../world/blockers.js'
import { stops as lakeStops } from './lakeVisits.js'
import { smooth } from '../animation/hobby.js'
import { headingGap } from '../animation/pivot.js'

const TAU = Math.PI * 2
const lake = zv(ZONES.lake), harbour = zv(ZONES.harbour)
// a point beside the road: t along it, `off` world units to the side
export function verge(t, off) {
  const p = pathDir(t).normalize(), along = pathDir(t + 0.01).normalize().sub(p).normalize()
  return p.addScaledVector(new Vector3().crossVectors(p, along), off / R).normalize()
}
const leg = (n, at, script, dur, extra) => ({ n, at, script, dur, ...extra })
const one = (id, stage, L, extra) => ({ id, stage, legs: [L].flat(), ...extra })

// ---------- Sota ----------
const caught = [['stalk', 6.4], ['swing', 1.7], ['jar', 6]], missed = [['stalk', 7.6], ['swing', 1.7], ['net', 3.4]]
const hunt = (id, pts) => {
  const spots = pts.map(p => verge(...p))
  return one(id, 'hunt', spots.map((n, i) => leg(n, spots[(i + 1) % spots.length], caught, i ? 14.1 : 28, { miss: missed, carry: 'net' })), { rounds: 2 })
}
const ball = (id, n, at) => one(id, 'ball', leg(n, at, [['kick', 11.2], ['ball', 3.6], ['kick', 8], ['ball', 5]], 104, { carry: 'ball' }))
const ants = (id, n, at) => one(id, 'ants', leg(n, at, [['ants', 200]], 92, { carry: 'free' }))
const jar = (id, n, at) => one(id, 'jar', leg(n, at, [['jar', 12], ['free', 3], ['jar', 9], ['net', 4]], 88, { carry: 'net' }))
const porchS = onHouse(1, 0.2, 0.86), laneS = verge(0.1, -0.8) // over the road from her gate: her yard is hers
// a third of a unit behind a path lantern, looking up at it with the road beyond
const lampAt = i => {
  const l = LAMPS[i], road = new Vector3(); let best = 9
  for (let k = 0; k < 720; k++) { const p = pathDir(k / 720 * TAU).normalize(), d = p.distanceToSquared(l); if (d < best) { best = d; road.copy(p) } }
  return l.clone().addScaledVector(l.clone().sub(road).projectOnPlane(l).normalize(), 0.33 / R).normalize()
}
const moths = i => one('moths-' + i, 'moths', leg(lampAt(i), LAMPS[i], [['stalk', 6], ['jar', 10], ['free', 3], ['stalk', 5], ['jar', 8]], 88, { carry: 'jar' }))
const sota = {
  hunts: [hunt('hunt-home', [[-0.02, -0.9], [0.03, -0.8], [0, -1.3]]), hunt('hunt-village', [[5.6, -1.6], [5.65, -1.2], [5.6, -1.2]]),
    hunt('hunt-lake', [[1, 1.6], [1.05, 1.2], [1, 1.2]]), hunt('hunt-meadow', [[5.1, -1.1], [5.15, -0.9], [5.2, -1.1]])],
  balls: [ball('ball-square', spot(1.62, 1.05), spot(0.95, 1.55)), ball('ball-gate', verge(6.1, 0.8), verge(6.1, 0.1)), ball('ball-home', laneS, porchS)],
  ants: [ants('ants-home', verge(0.05, -1.2), pathDir(0.05).normalize()), ants('ants-harbour', verge(1.45, 0.9), verge(1.45, 1.6)), ants('ants-village', verge(5.62, -0.72), verge(5.66, -1.6))],
  jars: [jar('jar-square', spot(1.35, 3.85), SLOTS.well.n), jar('jar-green', verge(6.05, 0.95), pathDir(6.05).normalize())],
  five: one('five-more', 'fiveMore', leg(laneS, porchS, [['kick', 9.6], ['ball', 4]], 66, { carry: 'ball' })),
  moths: [moths(0), moths(2), moths(3)],
  snail: one('snail', 'snail', leg(onHouse(1, -0.4, 1.0), onHouse(1, -0.9, 1.5), [['jar', 11], ['free', 5]], 80, { carry: 'free' })),
  home: one('home', 'inside', leg(porchS, onHouse(1, 0, 0), [['free', 1]], Infinity, { carry: 'free', brisk: true, inside: true })),
  indoors: one('indoors', 'inside', leg(porchS, onHouse(1, 0, 0), [['free', 1]], 96, { carry: 'free', brisk: true, inside: true })),
}
// ---------- Ren ----------
const paint = (id, n, at) => one(id, 'paint', leg(n, at, [['paint', 17], ['step', 6], ['paint', 21], ['step', 5]], 148, { carry: 'book' }))
const sketch = (id, n, at, stage = 'sketch', dur = 116) => one(id, stage, leg(n, at, [['sketch', 200]], dur, { carry: 'book' }))
const porchR = onHouse(2, 0.2, 0.86), stall = SLOTS.kiko
const ren = {
  bread: one('bread', 'bread', [
    leg(slotPoint(stall, 0.5, 1.0), stall.n, [['free', 60]], 13, { carry: 'free', act: 'look', stage: 'browse', host: 'baker' }),
    leg(porchR, onHouse(2, 0, 0), [['bread', 60]], 3, { carry: 'bread' }),
    leg(porchR, onHouse(2, 0, 0), [['free', 60]], 34, { inside: true }),
  ], { first: true }),
  paints: [paint('paint-lake', verge(1.1, 0.7), lake), paint('paint-mill', verge(4.12, 0.9), MILL), paint('paint-boats', verge(2.2, -0.9), harbour), paint('paint-bridge', verge(0.52, 0.55), pathDir(0.46).normalize())],
  sketches: [sketch('sketch-noodles', spot(1.2, 0.72), SLOTS.daikichi.n), sketch('sketch-square', spot(1.5, 4.2), SLOTS.well.n), sketch('sketch-green', verge(0.15, -0.9), porchS),
    sketch('sketch-tree', verge(2.8, -0.9), zv(ZONES.giant)), sketch('sketch-meadow', verge(5, -0.9), zv(ZONES.meadow))],
  dusk: paint('paint-dusk', verge(1.3, 0.9), lake),
  stars: [sketch('stars-home', onHouse(2, 0.4, 1.3), onHouse(2, 0.4, 4), 'stars', 96), sketch('stars-bridge', verge(0.55, 0.7), verge(0.55, 3), 'stars', 96)],
  eaves: sketch('sketch-eaves', onHouse(2, -0.4, 0.95), onHouse(2, -0.6, 3), 'eaves', 84),
  home: one('home', 'inside', leg(porchR, onHouse(2, 0, 0), [['free', 1]], Infinity, { carry: 'book', inside: true })),
  indoors: one('indoors', 'inside', leg(porchR, onHouse(2, 0, 0), [['free', 1]], 112, { carry: 'book', inside: true })),
}

// What each period offers. Rain swaps in the `rain` list; `first` always opens its period.
const offers = {
  'cap boy': {
    morning: [...sota.hunts.slice(0, 3), sota.ants[0], sota.jars[1], sota.ants[1]],
    day: [...sota.balls, sota.ants[1], sota.ants[2], sota.jars[0], sota.hunts[1], sota.hunts[2], sota.hunts[3]],
    evening: [sota.five, sota.hunts[0], sota.jars[1], sota.balls[1], sota.ants[0]],
    night: sota.moths, rain: [sota.snail, sota.indoors], home: sota.home,
  },
  'tall teen': {
    morning: [ren.bread, ren.sketches[2], ren.sketches[1], ren.paints[3], ren.paints[0], ren.paints[2]],
    day: [...ren.paints, ...ren.sketches],
    evening: [ren.dusk, ren.sketches[1], ren.paints[3], ren.sketches[2], ren.paints[2]],
    night: ren.stars, rain: [ren.eaves, ren.indoors], home: ren.home,
  },
}
const wild = key => key === 'cap boy'
const hash = (a, b) => { let h = Math.imul(a * 2 + 7, 0x9e3779b1) ^ Math.imul(b + 3, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 4294967296 }
/** the day this phase belongs to, counted from dawn (4.3) so a night stays with the evening before it */
export const dayOf = a => Math.floor((a - 4.3) / TAU)

/** in bed? Bedtime and getting up move a little from day to day, and some nights they stay out for a while. */
export function asleep(key, a) {
  const day = dayOf(a), p = a - 4.3 - day * TAU // 0 at dawn; sunset 3.55, night from 3.93, midnight 5.12
  const kid = wild(key), out = lateNight(key, day)
  return p < (kid ? 0.02 + 0.1 * hash(day, 1) : 0.1 + 0.34 * hash(day, 2)) ||
    p > (out ? (kid ? 4.42 : 4.8) : (kid ? 3.72 : 3.98)) + 0.16 * hash(day, 5)
}
export const lateNight = (key, day) => ((day % 3) + 3) % 3 === (wild(key) ? 1 : 0)

/** every stop, by period, for the footprint audit and for anyone reading the walker's plan */
export function dayPlan(key) {
  const o = offers[key], stops = L => L.flatMap(x => x.legs.map(l => ({ n: l.n, at: l.at, act: l.act || 'hobby', stage: l.stage || x.stage, dur: l.dur })))
  return Object.fromEntries(['morning', 'day', 'evening', 'night'].map(per => [per, stops([...o[per], ...(per === 'morning' ? o.rain : [o.home])])]))
}

// Where to leave the road for a spot: the nearest point with dry, open ground all the way between, round her fence too.
const clear = (a, b) => !entersWater(a, b) && !crossesMarketFence(a, b) && !crossesYardFence(a, b)
const road = Array.from({ length: 240 }, (_, j) => pathDir(j * Math.PI / 120).normalize()), joins = new WeakMap()
function join(n, fixed) { // `from` is the walker's live position, so only a stop's answer is worth keeping
  if (fixed && joins.has(n)) return joins.get(n)
  const best = road.slice().sort((p, q) => p.distanceToSquared(n) - q.distanceToSquared(n)).find(p => clear(p, n) && clear(n, p)) || n
  if (fixed) joins.set(n, best)
  return best
}
/** the walk there: straight for a short dry hop, otherwise out to the road, along it and off again (over the bridges, through the gate) */
export function dayRoute(from, to, nav) {
  const a = inSquare(from), b = inSquare(to)
  if (a && b || a === b && from.angleTo(to) * R < 1.9 && clear(from, to)) return nav(from, to)
  const north = northernRoute(from, to, nav)
  if (north) return north
  const out = a ? from : join(from), back = b ? to : join(to, true), path = out === from ? [] : nav(from, out)
  path.push(...commute(out, back, nav))
  return back === to ? path : path.concat(nav(back, to))
}
/** swap the two from walking the loop to these days. After the walkers are built, so the shared rnd() order never moves. */
export function installDaybook(walkers) {
  for (const w of walkers) if (offers[w.key] && !w.daybook) {
    for (const k of ['t0', 'sp', 'off', 'speeds', 'pause']) delete w[k]
    Object.assign(w, { mode: 'anchor', plan: dayPlan(w.key), daybook: npc => liveDay(w.key, npc), route: dayRoute })
  }
}

// Sota tucks the jar behind him, then cannot resist. Ren hugs the page, and only a friend gets to see it.
const insectWatch = [['stalk', 7], ['jar', 6]]
const shy = { jar: [['hide', 2.6], ['jar', 4.6]], sketch: [['hug', 3.4], ['show', 4.8]] }
const speaking = { stalk: 'net', swing: 'net', kick: 'ball', ants: 'free', hide: 'jar', paint: 'step', sketch: 'hug' }

export function daybook(key) {
  const offer = offers[key]
  let now = null, at = 0, round = 0, clock = 0, spent = 0, factor = 1, lucky = true, bag = [], bagKey = '', count = 0, lakeDay = null, cue = null, cool = 6, away = true, setUp = false, watching = 0
  const last = [], view = { n: null, at: null, act: 'hobby', stage: 'walk' }
  const out = { pose: 'free', t: 0, u: 0, turn: 0, talking: false }
  const roll = () => hash(count++, wild(key) ? 71 : 29)

  function begin(a) {
    now = a; at = round = 0; clock = 0; cue = null
    factor = 0.8 + 0.45 * roll()
    enter()
  }
  function enter() { clock = 0; spent = 0; setUp = false; lucky = roll() < 0.58 }
  // Deal from a shuffled bag. A third of the list sits out each day, a different third the next.
  // Skip what they just did, and lean towards the nearer of the next three, so more of the day goes to doing than walking.
  function choose(c) {
    const list = c.wet ? offer.rain : offer[c.per], id = c.day + c.per + (c.wet ? 'wet' : '')
    if (id !== bagKey || !bag.length) {
      const fresh = id !== bagKey
      bagKey = id; bag = list.length < 4 ? list.slice() : list.filter((x, i) => x.first ? c.day % 3 !== 2 : (i + c.day) % 3)
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1));[bag[i], bag[j]] = [bag[j], bag[i]] }
      const first = bag.findIndex(x => x.first)
      if (first >= 0) { const [f] = bag.splice(first, 1); if (fresh) bag.unshift(f) }
    }
    if (bag[0].first) return bag.shift()
    const different = x => !last.includes(x.id) && x.stage !== now?.stage
    const pool = bag.filter(different), other = pool.length ? pool : bag.filter(x => x !== now), next = other.length ? other : bag
    let pick = next[0], far = Infinity
    if (c.cur) for (const x of next.slice(0, 3)) { const d = c.cur.distanceTo(x.legs[0].n) * (0.35 + roll()); if (d < far) { far = d; pick = x } }
    bag.splice(bag.indexOf(pick), 1)
    return pick
  }
  function beat(script, t) {
    let total = 0; for (const [, s] of script) total += s
    t %= total
    for (const [pose, s] of script) { if (t < s) { out.pose = pose; out.t = t; out.u = t / s; return } t -= s }
  }
  return {
    out, view,
    get activity() { return now?.id },
    get setUp() { return setUp },
    /**
     * c: { a: rot.a, day, per, wet, dt, held (a chat or a greeting), cur, her: her position when she is close, friend, lake: today's lake stop }
     * -> the stop to walk to: { n, at, act, stage, bench?, host?, brisk?, lake? } (one object, reused)
     */
    step(c) {
      const day = dayOf(c.a)
      if (!now) count = Math.abs(day) * 101 + (c.per.length << 4) // another day, another order, also after a reload
      const bed = asleep(key, c.a)
      const visit = c.lake && lakeDay !== c.day && !bed ? c.lake : null
      if (!c.held) {
        if (now?.visit && now.visit !== c.lake) now = null
        if (visit && !now?.visit) begin({ id: 'lake', stage: visit.stage, visit, legs: [{ ...visit, carry: wild(key) ? 'net' : 'book', script: visit.act === 'sit' ? [[wild(key) ? 'free' : 'lap', 60]] : wild(key) ? [['stalk', 6], ['jar', 5]] : [['sketch', 60]] }] })
        if (now && bed !== (now === offer.home)) now = null
        // a shower sends them under the eaves, and sunshine brings them out again; bread is worth getting wet for
        if (now && !bed && !now.visit && !now.first && !!c.wet !== offer.rain.includes(now)) now = null
        if (!now) begin(bed ? offer.home : choose({ ...c, day }))
      }
      let L = now.legs[at]
      const here = !!c.cur && c.cur.angleTo(L.n) * R < 0.02
      cool -= c.dt
      if (!c.her) away = true
      if (here && !c.held) {
        const script = !lucky && L.miss || L.script
        if (cue) {
          cue.t += c.dt
          const [pose, len] = cue.beats[cue.i]
          out.pose = pose; out.t = cue.t; out.u = Math.min(1, cue.t / len)
          if (cue.t >= len) { cue.t = 0; if (++cue.i >= cue.beats.length) { cue = null; cool = 34 + 20 * roll() } }
        } else {
          clock += c.dt; spent += c.dt
          beat(script, clock)
          if (c.her && away && cool <= 0 && shy[out.pose] && clock > 1.5) {
            away = false
            cue = { beats: out.pose === 'sketch' && !c.friend ? shy.sketch.slice(0, 1) : shy[out.pose], i: 0, t: 0 }
          }
          if (clock >= L.dur * (now.legs.length > 1 ? 1 : factor)) {
            if (++at >= now.legs.length) { at = 0; round++ }
            if (round >= (now.rounds || 1)) {
              if (now.visit) lakeDay = c.day
              last.unshift(now.id); last.length = Math.min(last.length, 2)
              begin(bed ? offer.home : choose({ ...c, day }))
            } else enter()
            L = now.legs[at]
          }
        }
      } else if (!here) cue = null
      const still = !!c.cur && c.cur.angleTo(L.n) * R < 0.02
      view.n = L.n
      view.at = cue && c.her ? c.her : L.at
      view.act = L.act || (out.pose === 'ants' && still ? 'antWatch' : 'hobby')
      view.stage = !still ? 'walk' : L.inside ? 'inside' : L.stage || now.stage
      view.host = L.host; view.bench = L.bench; view.brisk = !!L.brisk; view.lake = now.visit ? L.stage : null
      view.carry = L.carry || 'free'
      return view
    },
    /** Which pose shows, once the walker has settled this frame: walking, busy, talking, or on a stop from another system. */
    show({ moving, arrived, talking, gap, insects, dt }) {
      if (moving || !arrived) { if (!talking || moving) { out.pose = insects ? 'net' : view.carry; out.t = out.u = 0 } setUp = setUp && !moving; watching = 0 }
      else if (insects) { watching += dt; if (insects === 'showInsect') out.pose = 'jar'; else beat(insectWatch, watching) }
      else if (talking) out.pose = speaking[out.pose] || out.pose
      // The easel goes up once he faces the view, and stays put in the world while he turns to talk.
      if (out.pose === 'paint' || out.pose === 'step') { if (!setUp && Math.abs(gap) < 0.25) setUp = true; if (!setUp) out.pose = 'book' }
      out.turn = gap; out.talking = talking
      return out
    },
  }
}

// One walker's day in the game: gathers what `step` and `show` need, and puts his easel down as something to walk round.
const besideHer = { ...guestBank, act: 'sit', bench: guestBank.n }
function liveDay(key, npc) {
  const book = daybook(key), cue = {}, seen = {}, easel = {}, easelAt = new Vector3(), to = new Vector3()
  const trod = new Vector3()
  let stall = 0, sand = 0
  return {
    /** the stop to walk to. `she` is the player while she is outdoors, `invited` a lake visit due now. */
    next(a, day, per, wet, dt, held, cur, she, friend, invited) {
      cue.a = a; cue.day = day; cue.per = per; cue.wet = wet; cue.dt = dt; cue.held = held; cue.cur = cur; cue.friend = friend
      cue.her = she?.n && cur && she.n.distanceToSquared(cur) < (0.85 / R) ** 2 ? she.n : null
      // At the lake he may sit down by her if she is resting on the bank.
      cue.lake = !invited ? null : cue.lake && cur && cur.distanceToSquared(cue.lake.n) < (0.3 / R) ** 2 ? cue.lake :
        she && restingAtLake(she) && actors.available(guestBank.n, bodyRadius.villager, npc) ? besideHer : lakeStops[key]
      return book.step(cue)
    },
    /** the pose, once he has moved and turned this frame. `insects`: the northern visit's current act. */
    settle(n, facing, goal, moving, talking, insects, dt) {
      const spot = !!goal && n.distanceToSquared(goal) < (0.03 / R) ** 2, at = book.view.at
      seen.moving = moving; seen.arrived = spot; seen.talking = talking; seen.dt = dt
      seen.insects = insects ? insects === 'showInsect' ? insects : 'watchInsects' : null
      seen.gap = spot && at ? headingGap(facing, to.copy(at).projectOnPlane(n), n) : 0
      const out = book.show(seen)
      if (book.setUp && spot && !npc.st.forestHidden) actors.place(easel, easelAt.copy(at).projectOnPlane(n).normalize().multiplyScalar(0.236 / R).add(n).normalize(), 0.07)
      else actors.remove(easel)
      return out
    },
    /** Stepping aside can leave them where the next leg is wet or fenced off. After a moment, true: plan the walk again from here. */
    stalled(stuck, dt) {
      stall = stuck ? stall + dt : 0
      if (stall < 2) return false
      stall = 0
      return true
    },
    /** how high the road's sand lifts their feet here, fading out over its edge */
    sand(n) {
      if (trod.distanceToSquared(n) < 1e-10) return sand
      trod.copy(n)
      let near = 9
      for (let i = 0; i < road.length; i++) { // to the nearest stretch between two road points
        const p = road[i], q = road[(i + 1) % road.length], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z
        const u = Math.max(0, Math.min(1, ((n.x - p.x) * dx + (n.y - p.y) * dy + (n.z - p.z) * dz) / (dx * dx + dy * dy + dz * dz)))
        near = Math.min(near, (n.x - p.x - u * dx) ** 2 + (n.y - p.y - u * dy) ** 2 + (n.z - p.z - u * dz) ** 2)
      }
      return sand = 0.011 * (1 - smooth((Math.sqrt(near) * R - 0.12) / 0.12))
    },
    leave() { actors.remove(easel) },
  }
}

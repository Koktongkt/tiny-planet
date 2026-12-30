import { millBucket, pullBucket } from '../world/wellBucket.js'
import { SLOTS, entranceRoad } from '../world/square.js'
import { R, pathDir } from '../world.js'
import { MILL, MILL_BENCH, MILL_TABLE, MILL_HOME, MILL_WELL, KITCHEN_BED, WATERING_STOP, millYard } from '../world/meadowLayout.js'
const point = (x, y) => millYard(x, y).n
function offset({ n, fwd }, x, z) {
  return n
    .clone()
    .addScaledVector(n.clone().cross(fwd), x / R)
    .addScaledVector(fwd, z / R)
    .normalize()
}
const stop = (n, at, act, carry) => ({ n, at, act, carry, stage: act, snap: true })
const pair = (act, carry) => {
  const a = point(2.96, 1.87),
    b = point(act === 'wind' ? 3.38 : act === 'lift' ? 3.289 : 3.31, 1.87)
  return [stop(a, b, act), stop(b, a, act, carry)]
}
const table = [0.155, -0.16].map((x, i) =>
  stop(offset(MILL_TABLE, x, -0.193), offset(MILL_TABLE, x, 0.1), i ? 'stamp' : 'scoop'),
)
const seats = [0.128, -0.128].map((x) => ({
  ...stop(offset(MILL_BENCH, x, 0.035), offset(MILL_BENCH, x, 1), 'sit'),
  bench: MILL_BENCH.n,
}))
const porch = (act) => [0.16, -0.16].map((x) => stop(offset(MILL_HOME, x, 0.73), offset(MILL_HOME, x, 1.6), act))
const breeze = stop(point(2.86, 2.12), point(2.36, 0.23), 'breeze')
const count = stop(point(3.44, 1.93), MILL, 'count')
const pack = [8, ...table],
  wind = [6, ...pair('wind', 'pin')],
  rest = [23, ...seats]
const tidy = [6, stop(point(2.12, 2.74), MILL_TABLE.n, 'dust'), count]
const water = [
  6,
  stop(offset(MILL_WELL, 0.55, 0.2), MILL_WELL.n, 'draw'),
  stop(offset(MILL_WELL, 0.56, -0.23), MILL_WELL.n, 'fill', 'can'),
]
const garden = [6, breeze, stop(WATERING_STOP, KITCHEN_BED.n, 'sprinkle', 'can')]
const day = [
  pack,
  [7, ...pair('nose')],
  [6, ...pair('lift')],
  [
    4,
    stop(point(3.96, 2.32), MILL_HOME.n, 'haul', 'sack'),
    stop(offset(MILL_HOME, 0.19, 0.74), MILL_HOME.n, 'haul', 'small'),
  ],
  water,
  garden,
  wind,
  [3, breeze, stop(point(2.04, 1.45), point(0.7, 1.45), 'run', 'pin')],
  [4, tidy[1], stop(point(1.3, 1.88), point(0.8, 2.3), 'chase')],
  [7, table[0], stop(point(1.21, 2.46), point(1.3, 1.2), 'grass')],
]
export const rounds = {
  morning: [[6, breeze, count], water, garden, wind, pack],
  day,
  evening: [tidy, rest, [8, ...porch('breeze')]],
  night: [[Infinity, ...porch('inside')]],
  rain: [[Infinity, ...porch('shelter')]],
}
let road
// The fill stop is inside the navigation square enclosing the round well.
// Walk around the garden-side corner before heading down the front path.
const gardenTurn = offset(MILL_WELL, .32, -.635)
function millRoute(from, to, local) {
  if (to === WATERING_STOP && from.angleTo(water[2].n)*R < .12)
    return [...local(from, gardenTurn), ...local(gardenTurn, to)]
  if (from.angleTo(to) * R < 4) return local(from, to)
  road ??= [point(2.55, 1.26), ...Array.from({ length: 36 }, (_, i) => pathDir(4.7 + i * 0.04)), entranceRoad, SLOTS.gate.n]
  const nearest = (n) => road.reduce((k, v, i) => (v.distanceToSquared(n) < road[k].distanceToSquared(n) ? i : k), 0)
  const a = nearest(from),
    b = nearest(to),
    dir = Math.sign(b - a)
  if (!dir) return local(from, to)
  const result = local(from, road[a])
  for (let i = a; i !== b; i += dir) result.push(...local(road[i], road[i + dir]))
  return result.concat(local(road[b], to))
}
export function millWalkers(baker, play) {
  const clock = { trip: [12, { ...baker, act: 'unload', carry: 'cart' }, stop(play, baker.n, 'run', 'pin')] }
  return [0, 1].map((i) => ({
    mode: 'anchor',
    mill: { clock, i, route: millRoute, stop: millStop },
    plan: Object.fromEntries(
      ['morning', 'day', 'evening', 'night'].map((k) => [k, rounds[k].map(([dur, ...p]) => ({ ...p[i], dur }))]),
    ),
  }))
}
// Advance the shared timer only once both actors have arrived.
function millStop({ clock: c, i }, st, n, period, day, dt, paused, rain, occupied, actors) {
  const key = rain && period !== 'night' ? 'rain' : period
  if (c.key !== key || c.day !== day)
    Object.assign(c, {
      key,
      day,
      k: 0,
      time: 0,
      ready: 0,
      list: key === 'day' && day % 4 === 3 && c.delivered !== day ? [...rounds.day, c.trip] : rounds[key],
    })
  const cue = c.list[c.k]
  if (n && n.angleTo(cue[i + 1].n) * R < 0.02 && !paused) c.ready |= 1 << i
  else c.ready &= ~(1 << i)
  if (!i && c.ready === 3) c.time += dt
  // One of them is in the middle of something (npc/moments.js): the other waits, then their round goes on.
  ;(c.pair ??= [])[i] = st
  const wait = c.pair.some((o) => o?.hobby)
  if ((c.time >= cue[0] && !wait) || (cue === rest && occupied)) {
    c.k = (c.k + 1) % c.list.length
    c.ready = c.time = 0
    if (cue === c.trip) {
      c.list = rounds.day
      c.delivered = day
    }
  }
  const next = c.list[c.k],
    p = next[i + 1]
  if (!i && next === water && c.time > 0 && c.time <= dt && millBucket.phase === 'ready')
    millBucket.miller = pullBucket(millBucket)
  if (i) c.child = st
  else if (c.child && next === cue) c.child.millTime = c.time
  st.millTime = c.time
  st.millCarry = p.carry
  st.millFlour = next[1].act === 'nose' && c.time < 4.02
  st.millSeat = next === rest
  st.millHidden = p.act === 'inside' && !!(c.ready & (1 << i))
  if (next === c.trip && i && c.ready === 3) {
    const friend = actors.find((o) => ['yui', 'toddler', 'big sister'].includes(o.key) && o.n?.angleTo(p.n) * R < 1.7)
    if (friend) return { ...p, act: 'wave', at: friend.n }
  }
  if (wait && !st.hobby && c.time >= cue[0] && next === cue && !p.bench && p.act !== 'inside') return { ...p, act: 'look', stage: p.stage }
  if (c.ready !== 3 && c.ready & (1 << i) && !p.bench && !p.carry && !c.time && p.act !== 'inside')
    return { ...p, act: 'look' }
  return p
}

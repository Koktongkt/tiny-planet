// One decision on arrival beside the porch, never one roll per frame.
// Only the yard controller may start a visit. The room ends it at the door.
export const newVisit = () => ({
  active: false, tried: false, cooldown: 0, elapsed: 0, duration: 0,
  pair: null, playful: false, leaving: false, door: false,
})
export const visit = newVisit()
export function finishVisit(v) {
  if (v.active) v.cooldown = 150
  v.active = v.leaving = v.door = v.playful = false
  v.pair = null
}
export function stepVisit(v, dt, inside, atPorch, allowed, random = Math.random) {
  v.cooldown = Math.max(0, v.cooldown - dt)
  if (!inside || !allowed) finishVisit(v)
  if (!atPorch) v.tried = false
  if (!v.active) {
    if (!inside || !allowed || !atPorch || v.tried || v.cooldown > 0) return false
    v.tried = true
    if (random() >= .35) return false
    v.active = true
    v.elapsed = 0
    v.duration = 35 + 15 * random()
    v.playful = random() < .45
  }
  v.elapsed += dt
  if (v.elapsed >= v.duration) {
    v.leaving = true
    v.pair = null
    if (v.elapsed > v.duration + 10) finishVisit(v)
  }
  return v.active
}

const available = new Set(['wander', 'sitnear', 'groom', 'aloof', 'bat'])
export const meetDog = [-.30, .55], meetCat = [-.075, .55]
export function meet(v, c, dt, clear) {
  const free = clear && !c.forced && !c.hop && c.y < .02 && !c.ball.held && !c.bowl
  if (v.pair) {
    const p = v.pair
    p.age += dt
    if (p.dogReady && p.catReady) p.t += dt
    if (!free || (p.claimed && c.state !== 'pip') || p.age > 10 || p.t > 4.2) v.pair = null
  } else if (v.active && !v.leaving && v.playful && free && v.elapsed > 4 && v.duration - v.elapsed > 11 && available.has(c.state)) {
    v.playful = false
    v.pair = { age: 0, t: 0, dogReady: false, catReady: false, claimed: false }
  }
  return v.pair
}
const beat = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(Math.PI * (t-a) / (b-a))
// Two little licks, an answering paw and a surprised play bow.
export function dogGreeting(g, t) {
  const lick = beat(t,.52,1.08) + beat(t,1.22,1.78)
  const surprise = beat(t,2.29,2.76)
  const bow = beat(t,2.73,3.82)
  g.sit = 0
  g.headPitch = .12 + .11 * lick - .35 * surprise + .24 * beat(t,1.79,2.37)
  g.headTilt = .26 * surprise
  g.tongue = lick
  g.mouth = lick * .85 + bow * .55
  g.crouch = .26 * lick + .66 * beat(t,1.77,2.39) + bow * .88
  g.hop = .035 * surprise
  g.tailWag = .95
  g.tailSpeed = 10
  g.eyes = 1 - .86 * lick
}
export function catGreeting(g, t) {
  const love = beat(t,.38,2.08)
  const tap = beat(t,1.85,2.54)
  g.sit = 1 - .52 * tap
  g.headTilt = -.26 * love + .28 * beat(t,2.7,4.1)
  g.headPitch = -.18 * love
  g.eyes = 1 - love
  g.purr = love
  g.pawR = 1.4 * tap
  g.tailWag = .58
  g.tailSpeed = 5
}

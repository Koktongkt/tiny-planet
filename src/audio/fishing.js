// The sound of a fish on the line: water, reel and running line. The picture decides when (art/fish/waterView.js calls `hit`
// in the same frame as it draws each splash) and Handline.jsx tells `drive` how fast the reel turns, so nothing here
// keeps its own time. Recorded water lies underneath when its bank is loaded; the rest is made in code when first heard.
import { noise, tone, partial, norm, tail, rng } from './dsp.js'

export const SR = 24000
// Water falling back: small bubbles, each a short note that slides up. More of them close to the splash.
function patter(x, from, to, count, a, seed) {
  const r = rng(seed), u = () => (r() + 1) / 2
  for (let i = 0; i < count; i++) {
    const at = from + (to - from) * u() ** 1.7, f = 620 + 1900 * u() ** 1.6, fade = 1 - .7 * (at - from) / (to - from)
    tone(x, SR, f, f * (1.25 + .5 * u()), at, .016 + 26 / f, a * fade * (.35 + .65 * u()), { att: .002, dk: 4 })
    if (i % 3 === 0) noise(x, SR, at, .02, a * .5 * fade, 'bp', 3200 + 1800 * u(), 2400, 1.4, { att: .0008, dk: 7, seed: seed + i })
  }
}
const pawl = (x, at, a, v) => {
  partial(x, SR, 1730 + 60 * v, .5 * a, .011, { at, att: .0004 })
  partial(x, SR, 2960 + 90 * v, .3 * a, .007, { at, att: .0004 })
  partial(x, SR, 410 + 14 * v, .45 * a, .016, { at, att: .001 })
  noise(x, SR, at, .009, .7 * a, 'bp', 3300, 2500, 1.2, { att: .0004, dk: 7, seed: 5 + v })
}
// takes, seconds, level, what goes in it, and the recording that lies under it
export const RECIPES = {
  // a body going into the water: the clap, the hollow under it, then what it threw up coming down
  plunge: [2, 1.25, .5, (x, v) => {
    tone(x, SR, 150 - 12 * v, 52, 0, .26, .8, { att: .006, dk: 4 })
    noise(x, SR, 0, .5, .95, 'lp', 3600, 520, .7, { att: .005, dk: 5, grit: .3, seed: 13 + v })
    noise(x, SR, .07, .6, .32, 'bp', 2100, 900, .8, { att: .07, dk: 4, grit: .6, seed: 23 + v })
    patter(x, .16, 1.15, 26, .26, 31 + v)
  }, 'splash'],
  // coming out: water dragged up and shaken off
  breach: [2, 1, .4, (x, v) => {
    noise(x, SR, 0, .34, .9, 'bp', 520, 2500 + 200 * v, .8, { att: .09, dk: 3, grit: .4, seed: 43 + v })
    noise(x, SR, .1, .42, .35, 'lp', 2600, 900, .7, { att: .05, dk: 4, grit: .5, seed: 53 + v })
    patter(x, .12, .95, 24, .3, 61 + v)
  }, 'splash'],
  // one beat of the tail
  slap: [3, .42, .34, (x, v) => {
    tone(x, SR, 230 + 22 * v, 105, 0, .07, .5, { att: .002, dk: 5 })
    noise(x, SR, 0, .17, .95, 'lp', 3100 + 260 * v, 850, .8, { att: .003, dk: 6, grit: .35, seed: 71 + v })
    patter(x, .05, .38, 7, .24, 81 + v)
  }, 'wet'],
  drops: [3, .5, .2, (x, v) => patter(x, 0, .44, 7 + v, .7, 91 + v)],
  drip: [3, .12, .11, (x, v) => { const f = 940 + 270 * v; tone(x, SR, f, f * 1.55, 0, .055, .8, { att: .002, dk: 4 }) }],
  click: [3, .06, .2, (x, v) => { pawl(x, 0, 1, v); pawl(x, .017, .28, v + 1) }],
  // Loops. Both close on themselves; the rate they are played at is how fast the reel turns.
  whirr: [1, .8, .085, x => {
    const r = rng(17); let low = 0, n = x.length
    for (let i = 0; i < n; i++) { low += (r() - low) * .16; x[i] = low * (.55 + .45 * Math.sin(2 * Math.PI * 16 * i / n)) * 2 + .1 * Math.sin(2 * Math.PI * 176 * i / n) }
    close(x, .05)
  }],
  drag: [1, .8, .2, x => { for (let i = 0; i < 26; i++) pawl(x, i * .8 / 26, .8 + .2 * (i % 2), i % 3) }],
  rush: [1, 1.6, .2, x => {
    noise(x, SR, 0, 1.6, .8, 'bp', 760, 760, .6, { att: .001, dk: .001, grit: .4, am: [2.5, .35], seed: 101 })
    patter(x, .05, 1.5, 22, .3, 111); close(x, .2)
  }],
}
// Folds the end over the start so the loop has no seam.
function close(x, s) { const n = Math.round(s * SR), at = x.length - n; for (let i = 0; i < n; i++) { const k = i / n; x[at + i] = x[at + i] * Math.sqrt(1 - k) + x[i] * Math.sqrt(k) } x.start = n }
export function renderFishing(name, take = 0) {
  const [, seconds, , fill] = RECIPES[name], x = new Float32Array(Math.round(seconds * SR))
  fill(x, take)
  const from = x.start || 0
  norm(x, .85)
  return from ? x.subarray(from) : LOOPS.includes(name) ? x : tail(x, SR, .012)
}
const LOOPS = ['whirr', 'drag', 'rush'], MOST = 7
export function fishingSounds(ctx, out, on, recorded = () => null) {
  const made = new Map(), last = {}, live = new Set(), loops = {}
  function clip(name, take) {
    const id = name + take
    if (!made.has(id)) { const x = renderFishing(name, take), b = ctx.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); made.set(id, b) }
    return made.get(id)
  }
  function voice(buffer, gain, rate, pan, span) {
    const source = ctx.createBufferSource(), g = ctx.createGain(), side = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null
    source.buffer = buffer; source.playbackRate.value = rate; g.gain.value = gain
    source.connect(g); if (side) { side.pan.value = pan; g.connect(side); side.connect(out) } else g.connect(out)
    const one = { source, end() { live.delete(one); source.onended = null; source.disconnect(); g.disconnect(); side?.disconnect() } }
    source.onended = one.end; live.add(one)
    if (span) source.start(ctx.currentTime, span.offset, span.duration); else source.start(ctx.currentTime)
  }
  /** One sound, now. `size` 0..1 is how much water or how big a fish: larger is louder, lower and longer. */
  function hit(name, size = .5, vol = 1, pan = 0) {
    const r = RECIPES[name]
    if (!r || LOOPS.includes(name) || !on() || ctx.state !== 'running' || vol <= .01) return false
    if (live.size >= (r[1] < .6 ? MOST - 2 : MOST)) return false
    const take = last[name] = ((last[name] ?? -1) + 1) % r[0], water = name !== 'click'
    const rate = (water ? 1.32 - .5 * size : 1) * (.96 + .08 * Math.random()), level = r[2] * vol * (water ? .45 + .55 * size : 1), under = r[4] && recorded(r[4])
    voice(clip(name, take), level, rate, pan)
    if (under) voice(under.buffer, level * 1.1, rate, pan, under)
    return true
  }
  function loop(name, gain, rate) {
    let l = loops[name]
    if (!l) {
      if (gain <= .01) return
      const source = ctx.createBufferSource(), g = ctx.createGain()
      source.buffer = clip(name, 0); source.loop = true; g.gain.value = 0; source.connect(g); g.connect(out); source.start(ctx.currentTime)
      l = loops[name] = { source, g, quiet: 0, now: 0 }
    }
    const t = ctx.currentTime
    if (Math.abs(gain - l.now) > .01 || (!gain && l.now)) { l.g.gain.setTargetAtTime(gain * RECIPES[name][2], t, gain > l.now ? .04 : .07); l.now = gain }
    if (gain > .01) { l.quiet = t; l.source.playbackRate.setTargetAtTime(rate, t, .05) }
    else if (t - l.quiet > .6) { l.source.stop(); l.source.disconnect(); l.g.disconnect(); delete loops[name] }
  }
  /** Each frame. wind: how fast she winds, out: how fast line leaves the reel, rush: how hard the fish swims. All 0..1. */
  function drive(wind = 0, line = 0, rush = 0) {
    const k = on() && ctx.state === 'running' ? 1 : 0
    loop('whirr', k * wind, .7 + .7 * wind)
    loop('drag', k * line, .7 + .75 * line)
    loop('rush', k * rush, .8 + .45 * rush)
  }
  function stop() {
    for (const n in loops) { loops[n].source.stop(); loops[n].source.disconnect(); loops[n].g.disconnect(); delete loops[n] }
  }
  return { hit, drive, stop, get voices() { return live.size + Object.keys(loops).length },
    dispose() { stop(); for (const one of [...live]) { one.source.stop(); one.end() } made.clear() } }
}

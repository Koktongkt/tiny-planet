// Sota's and Ren's small sounds, made in code the first time each is heard: ball, net, jar, brush, page, a "shh" and a hum.
// animation/hobby.js decides when. villageLife.js plays them through the shared foley player (Villagers control).
import { noise, tone, partial, norm, tail } from './dsp.js'

const sr = 24000
// length in seconds, level, then what goes in it. v: which take, 0..2
const recipes = {
  bounce: [0.2, 0.34, (x, v) => { tone(x, sr, 168 + v * 9, 92, 0, 0.16, 0.9, { att: 0.002, dk: 8 }); noise(x, sr, 0, 0.05, 0.35, 'lp', 900, 300, 0.7, { att: 0.001, seed: 11 + v }) }],
  swish: [0.36, 0.3, (x, v) => { noise(x, sr, 0, 0.32, 0.8, 'bp', 620 + v * 60, 2300, 1.1, { att: 0.11, dk: 3.4, seed: 21 + v }); noise(x, sr, 0.2, 0.14, 0.3, 'lp', 1500, 500, 0.7, { att: 0.01, seed: 31 + v }) }],
  tap: [0.16, 0.16, (x, v) => { for (const [f, a, d] of [[2140, 0.5, 0.035], [3390, 0.28, 0.02], [1180, 0.3, 0.03]]) partial(x, sr, f * (1 + v * 0.012), a, d, { att: 0.0008 }); noise(x, sr, 0, 0.012, 0.3, 'hp', 2600, 2600, 0.7, { att: 0.0005, seed: 41 + v }) }],
  brush: [0.6, 0.2, (x, v) => noise(x, sr, 0, 0.55, 0.7, 'bp', 1500 + v * 130, 2300, 0.8, { att: 0.14, dk: 3, grit: 0.45, seed: 51 + v })],
  dip: [0.44, 0.24, (x, v) => { for (let i = 0; i < 4; i++) tone(x, sr, 420 + 90 * ((i * 3 + v) % 4), 640 + 110 * ((i + v) % 3), i * 0.085, 0.06, 0.45, { att: 0.006, dk: 5 }); noise(x, sr, 0, 0.4, 0.2, 'bp', 1200, 800, 1, { att: 0.05, am: [11, 0.7], seed: 61 + v }) }],
  page: [0.42, 0.24, (x, v) => { noise(x, sr, 0, 0.26, 0.6, 'bp', 1900, 3600 + v * 200, 0.7, { att: 0.08, dk: 3, grit: 0.6, seed: 71 + v }); noise(x, sr, 0.25, 0.12, 0.35, 'lp', 1600, 700, 0.7, { att: 0.004, seed: 81 + v }) }],
  shh: [0.62, 0.22, (x, v) => noise(x, sr, 0, 0.6, 0.7, 'bp', 3300 - v * 150, 2700, 1.3, { att: 0.09, dk: 2.2, seed: 91 + v })],
  hum: [1.5, 0.2, (x, v) => { const tune = [[0, 4, 2, 0], [0, 2, 4, 2], [4, 2, 0, 2]][v]; tune.forEach((k, i) => { const f = 185 * 2 ** (k / 12); tone(x, sr, f * 0.985, f, i * 0.34, i === 3 ? 0.46 : 0.36, 0.6, { type: 'tri', att: 0.06, hold: 0.6, dk: 7, vib: 0.006 }) }) }],
}
export const hobbySounds = Object.keys(recipes)
export function renderHobby(name, take = 0) {
  const [seconds, , fill] = recipes[name], x = new Float32Array(Math.round(seconds * sr))
  fill(x, take)
  return tail(norm(x, 0.8), sr, 0.02)
}
export function hobbyClips(ctx) {
  const made = new Map(), last = {}
  return {
    /** the next take of a sound, or undefined for sounds that come from the recorded bank */
    take(name) {
      const r = recipes[name]; if (!r) return
      const v = last[name] = ((last[name] ?? -1) + 1) % 3, id = name + v
      let clip = made.get(id)
      if (!clip) {
        const x = renderHobby(name, v), buffer = ctx.createBuffer(1, x.length, sr)
        buffer.getChannelData(0).set(x)
        made.set(id, clip = { buffer, offset: 0, duration: buffer.duration, made: r[1] })
      }
      return clip
    },
  }
}

// The villagers' small sounds, made in code the first time each is heard: Sota's ball, net and jar, Ren's brush and page,
// and what goes with the square's moments. animation/hobby.js and animation/moments.js decide when. villageLife.js plays them through the shared foley player (Villagers control).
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
  // The square and road villagers' moments (animation/moments.js)
  crackle: [1.1, 0.2, (x, v) => { for (let i = 0; i < 15; i++) { const at = 0.06 * i + 0.03 * ((i * 7 + v * 5) % 4) * 0.4, f = 2300 + 420 * ((i * 5 + v) % 6); noise(x, sr, at, 0.02, 0.25 + 0.5 * ((i * 3 + v) % 5) / 5, 'bp', f, f * 0.7, 2.2, { att: 0.0008, dk: 6, seed: 101 + i * 3 + v }) } }],
  fizz: [1.2, 0.2, (x, v) => { noise(x, sr, 0, 1.15, 0.6, 'hp', 3800 - v * 200, 2600, 0.7, { att: 0.02, dk: 3.2, grit: 0.7, seed: 121 + v }); noise(x, sr, 0, 0.12, 0.5, 'bp', 900, 500, 1, { att: 0.004, seed: 125 + v }) }],
  whisk: [0.34, 0.13, (x, v) => { for (let i = 0; i < 3; i++) partial(x, sr, 2650 + 330 * ((i + v) % 3), 0.22, 0.022, { at: 0.02 + i * 0.075, att: 0.001 }); noise(x, sr, 0, 0.32, 0.5, 'bp', 1100 + v * 90, 1500, 1.1, { att: 0.08, dk: 3, seed: 131 + v }) }],
  sip: [0.6, 0.2, (x, v) => { noise(x, sr, 0, 0.42, 0.6, 'bp', 1500 + v * 120, 2700, 3, { att: 0.16, dk: 1.6, am: [31, 0.55], seed: 141 + v }); tone(x, sr, 310, 180, 0.47, 0.09, 0.45, { att: 0.01, dk: 5 }) }],
  slurp: [0.95, 0.24, (x, v) => { noise(x, sr, 0, 0.8, 0.7, 'bp', 1000 + v * 90, 2500, 2.4, { att: 0.12, dk: 1.1, am: [23 + v * 3, 0.7], seed: 151 + v }); tone(x, sr, 520, 1150, 0.72, 0.11, 0.3, { att: 0.02, dk: 4 }) }],
  click: [0.09, 0.1, (x, v) => { partial(x, sr, 1880 + v * 140, 0.6, 0.012, { att: 0.0006 }); partial(x, sr, 3120 + v * 90, 0.3, 0.008, { att: 0.0006 }) }],
  snore: [1.7, 0.17, (x, v) => { noise(x, sr, 0, 0.95, 0.8, 'bp', 260 + v * 20, 340, 1.6, { att: 0.4, dk: 0.9, am: [24, 0.75], seed: 161 + v }); noise(x, sr, 1.02, 0.6, 0.35, 'bp', 1300, 800, 1.1, { att: 0.15, dk: 3, seed: 165 + v }) }],
  carve: [0.4, 0.17, (x, v) => { noise(x, sr, 0, 0.3, 0.7, 'bp', 1700 + v * 160, 2600, 1.4, { att: 0.07, dk: 2.2, grit: 0.75, seed: 171 + v }); noise(x, sr, 0.29, 0.03, 0.4, 'bp', 1200, 900, 1.5, { att: 0.001, seed: 175 + v }) }],
  chirp: [0.75, 0.13, (x, v) => { for (let i = 0; i < 4; i++) { const f = 3700 + 260 * ((i * 2 + v) % 3); tone(x, sr, f, f * (i % 2 ? 0.78 : 1.22), 0.03 + i * 0.16 + 0.02 * v, 0.07, 0.6, { att: 0.012, dk: 3 }) } }],
  growl: [1.6, 0.26, (x, v) => { tone(x, sr, 86 - v * 4, 112, 0, 1.5, 0.7, { type: 'saw', att: 0.35, dk: 2, hold: 0.6, vib: 0.05, vibHz: 24 }); noise(x, sr, 0.05, 1.4, 0.5, 'bp', 320, 560, 1.2, { att: 0.35, dk: 1.4, am: [26, 0.6], seed: 181 + v }) }],
  snip: [0.24, 0.15, (x, v) => { for (const at of [0, 0.11]) { noise(x, sr, at, 0.05, 0.5, 'hp', 3200, 4200 + v * 200, 0.9, { att: 0.004, dk: 5, seed: 191 + v }); partial(x, sr, 4300 + v * 160, 0.25, 0.02, { at: at + 0.03, att: 0.0008 }) } }],
  rustle: [0.75, 0.18, (x, v) => { for (let i = 0; i < 4; i++) noise(x, sr, i * 0.16, 0.17, 0.4 + 0.25 * ((i + v) % 2), 'bp', 2100 + 330 * ((i + v) % 3), 3300, 0.8, { att: 0.03, dk: 3, grit: 0.8, seed: 201 + i + v * 5 }) }],
  snap: [0.26, 0.22, (x, v) => { for (let i = 0; i < 7; i++) noise(x, sr, i * 0.017, 0.018, 0.3 + i * 0.07, 'bp', 1900 + i * 130, 1500, 2, { att: 0.0008, seed: 211 + i + v }); noise(x, sr, 0.125, 0.07, 0.8, 'bp', 1300 + v * 80, 800, 0.9, { att: 0.001, dk: 6, seed: 221 + v }) }],
  lilt: [1.75, 0.14, (x, v) => { const tune = [[0, 4, 7, 4], [4, 7, 9, 7], [7, 4, 2, 0]][v]; tune.forEach((k, i) => { const f = 392 * 2 ** (k / 12); tone(x, sr, f * 0.985, f, i * 0.4, i === 3 ? 0.52 : 0.42, 0.6, { type: 'tri', att: 0.07, hold: 0.55, dk: 5, vib: 0.006 }) }) }],
  puff: [0.85, 0.2, (x, v) => noise(x, sr, 0, 0.8, 0.7, 'bp', 900 + v * 70, 560, 0.8, { att: 0.12, dk: 3, seed: 231 + v })],
  flap: [0.5, 0.18, (x, v) => { for (const [at, a] of [[0, 0.7], [0.2, 0.45]]) { noise(x, sr, at, 0.2, a, 'lp', 1500 + v * 100, 420, 0.7, { att: 0.025, dk: 5, seed: 241 + v }); noise(x, sr, at + 0.02, 0.1, a * 0.3, 'bp', 2600, 1700, 0.8, { att: 0.02, seed: 245 + v }) } }],
  shuffle: [0.36, 0.17, (x, v) => { noise(x, sr, 0, 0.2, 0.55, 'bp', 2300 + v * 160, 3400, 0.8, { att: 0.05, dk: 3, grit: 0.5, seed: 251 + v }); noise(x, sr, 0.22, 0.09, 0.45, 'lp', 1300, 600, 0.7, { att: 0.003, dk: 6, seed: 255 + v }) }],
  huff: [0.8, 0.17, (x, v) => { noise(x, sr, 0, 0.3, 0.45, 'bp', 1000, 1500, 1, { att: 0.12, dk: 2.4, seed: 261 + v }); noise(x, sr, 0.36, 0.42, 0.8, 'bp', 900 - v * 50, 520, 1, { att: 0.05, dk: 3.4, seed: 265 + v }) }],
  flutter: [0.95, 0.18, (x, v) => { for (let i = 0; i < 7; i++) noise(x, sr, i * 0.12, 0.09, 0.35 + 0.3 * ((i + v) % 2), 'bp', 2700 - 180 * ((i + v) % 4), 1700, 0.9, { att: 0.015, dk: 4, seed: 271 + i + v * 7 }) }],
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

// The villagers' small sounds, made in code the first time each is heard: Sota's ball, net and jar, Ren's brush and page,
// and what goes with the villagers' moments. animation/hobby.js and animation/moments.js decide when. villageLife.js plays them through the shared foley player (Villagers control).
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
  // The forest's moments
  grind: [0.62, 0.17, (x, v) => { noise(x, sr, 0, 0.55, 0.7, 'bp', 620 + v * 50, 940, 1.3, { att: 0.16, dk: 1.8, grit: 0.85, seed: 301 + v }); partial(x, sr, 1480 + v * 90, 0.08, 0.03, { at: 0.1, att: 0.004 }) }],
  shiver: [0.85, 0.17, (x, v) => { noise(x, sr, 0, 0.75, 0.7, 'bp', 1150 + v * 70, 760, 1.5, { att: 0.07, dk: 1.6, am: [19 + v, 0.85], seed: 311 + v }); tone(x, sr, 250, 205, 0.02, 0.6, 0.18, { type: 'tri', att: 0.05, dk: 2, vib: 0.03, vibHz: 19 }) }],
  sniff: [0.9, 0.15, (x, v) => { for (const [at, d] of [[0, 0.3], [0.4, 0.45]]) noise(x, sr, at, d, 0.6, 'bp', 1500 + v * 90, 2900, 1.4, { att: d * 0.6, dk: 1.2, seed: 321 + v }) }],
  choo: [1.25, 0.26, (x, v) => { noise(x, sr, 0, 0.62, 0.32, 'bp', 700, 1900 + v * 80, 1.4, { att: 0.45, dk: 1, seed: 331 + v }); tone(x, sr, 300, 420, 0.1, 0.5, 0.16, { type: 'tri', att: 0.3, dk: 1 }); noise(x, sr, 0.78, 0.3, 1, 'bp', 3000 - v * 120, 1300, 0.8, { att: 0.008, dk: 4, seed: 335 + v }); tone(x, sr, 520 + v * 20, 260, 0.82, 0.24, 0.5, { type: 'tri', att: 0.012, dk: 4 }) }],
  patter: [0.17, 0.15, (x, v) => { noise(x, sr, 0, 0.07, 0.7, 'lp', 1100 + v * 90, 420, 0.7, { att: 0.002, dk: 5, seed: 341 + v }); tone(x, sr, 150 + v * 8, 96, 0, 0.09, 0.4, { att: 0.003, dk: 6 }) }],
  // a squeak that cracks, then five notes that nearly make a tune
  reed: [2.9, 0.12, (x, v) => { tone(x, sr, 880, 1480 + v * 60, 0, 0.3, 0.5, { type: 'saw', att: 0.05, dk: 3 }); noise(x, sr, 0, 0.34, 0.25, 'bp', 2100, 3000, 2, { att: 0.05, seed: 351 + v }); [[0, 2, 4, 7, 4], [4, 2, 0, 2, 4], [0, 4, 7, 4, 0]][v].forEach((k, i) => { const f = 784 * 2 ** (k / 12); tone(x, sr, f * 0.97, f, 0.55 + i * 0.42, i === 4 ? 0.6 : 0.38, 0.5, { type: 'tri', att: 0.04, hold: 0.5, dk: 3, vib: 0.012, vibHz: 7 }) }) }],
  yawn: [2.3, 0.15, (x, v) => { tone(x, sr, 300 + v * 12, 430, 0, 0.9, 0.4, { type: 'tri', att: 0.4, hold: 0.6, dk: 1 }); tone(x, sr, 430, 215, 0.85, 1.3, 0.5, { type: 'tri', att: 0.08, hold: 0.2, dk: 1.8 }); noise(x, sr, 0, 2.1, 0.4, 'bp', 900, 620 + v * 40, 1, { att: 0.6, dk: 1.4, seed: 361 + v }) }],
  rawr: [0.95, 0.19, (x, v) => { tone(x, sr, 290 + v * 14, 390, 0, 0.32, 0.5, { type: 'saw', att: 0.06, hold: 0.8, dk: 1, vib: 0.04, vibHz: 27 }); tone(x, sr, 390, 250, 0.3, 0.6, 0.55, { type: 'saw', att: 0.02, hold: 0.2, dk: 2, vib: 0.05, vibHz: 24 }); noise(x, sr, 0.02, 0.85, 0.35, 'bp', 900, 1300, 1.3, { att: 0.12, dk: 2, am: [27, 0.5], seed: 371 + v }) }],
  drip: [1.5, 0.15, (x, v) => { for (let i = 0; i < 6; i++) { const at = i * 0.23 + 0.07 * ((i * 3 + v) % 3), f = 720 + 130 * ((i * 2 + v) % 4); tone(x, sr, f * 1.4, f, at, 0.05, 0.5, { att: 0.002, dk: 7 }); noise(x, sr, at, 0.03, 0.35, 'bp', 2300, 1500, 1, { att: 0.001, seed: 381 + i + v * 7 }) } }],
  clack: [0.12, 0.16, (x, v) => { partial(x, sr, 1240 + v * 70, 0.6, 0.018, { att: 0.0008 }); partial(x, sr, 2210 + v * 90, 0.35, 0.012, { att: 0.0008 }); noise(x, sr, 0, 0.02, 0.3, 'bp', 1800, 1200, 1.2, { att: 0.0008, seed: 391 + v }) }],
  clatter: [0.95, 0.22, (x, v) => { for (let i = 0; i < 9; i++) { const at = 0.5 * (i / 8) ** 1.4 + 0.02 * ((i + v) % 3), f = 900 + 190 * ((i * 5 + v) % 6); partial(x, sr, f, 0.6 - 0.05 * i, 0.02, { at, att: 0.0008 }); partial(x, sr, f * 1.83, 0.3 - 0.025 * i, 0.012, { at, att: 0.0008 }); noise(x, sr, at, 0.03, 0.35, 'bp', 1500, 900, 1, { att: 0.001, seed: 401 + i + v }) } }],
  nibble: [1.3, 0.09, (x, v) => { for (let i = 0; i < 14; i++) noise(x, sr, i * 0.085 + 0.012 * ((i + v) % 3), 0.022, 0.4 + 0.3 * ((i * 3 + v) % 4) / 4, 'bp', 2500 + 260 * ((i + v) % 4), 1900, 2.4, { att: 0.002, dk: 4, seed: 411 + i }) }],
  // The harbour's and the lake's
  mew: [1.25, 0.15, (x, v) => { for (const [at, d, f] of [[0, 0.42, 1080], [0.46, 0.3, 980], [0.8, 0.28, 930]]) { tone(x, sr, f * 0.82 + v * 30, f * 1.18 + v * 30, at, d * 0.4, 0.45, { type: 'saw', att: 0.04, hold: 0.9, dk: 1 }); tone(x, sr, f * 1.18 + v * 30, f * 0.8, at + d * 0.38, d * 0.62, 0.45, { type: 'saw', att: 0.01, dk: 2.4, vib: 0.02, vibHz: 17 }) } }],
  splash: [0.95, 0.2, (x, v) => { noise(x, sr, 0, 0.4, 0.9, 'bp', 900 + v * 80, 420, 0.7, { att: 0.012, dk: 4, seed: 421 + v }); noise(x, sr, 0.08, 0.7, 0.4, 'hp', 2300, 3400, 0.7, { att: 0.09, dk: 3, seed: 425 + v }); for (let i = 0; i < 5; i++) { const f = 640 + 150 * ((i * 2 + v) % 4); tone(x, sr, f, f * 1.7, 0.3 + i * 0.1, 0.06, 0.28, { att: 0.004, dk: 5 }) } }],
  slap: [0.26, 0.2, (x, v) => { noise(x, sr, 0, 0.09, 0.9, 'lp', 2100 + v * 160, 500, 0.8, { att: 0.0015, dk: 6, seed: 431 + v }); tone(x, sr, 230 + v * 14, 120, 0, 0.11, 0.5, { att: 0.002, dk: 6 }); noise(x, sr, 0.06, 0.14, 0.25, 'bp', 1700, 2700, 1.2, { att: 0.02, dk: 4, seed: 435 + v }) }],
  creak: [0.8, 0.12, (x, v) => { for (let i = 0; i < 16; i++) { const f = 320 + 22 * i + 30 * ((i + v) % 3); partial(x, sr, f, 0.5, 0.016, { at: 0.03 * i + 0.011 * ((i * 3 + v) % 3), att: 0.001 }); partial(x, sr, f * 2.7, 0.2, 0.01, { at: 0.03 * i, att: 0.001 }) } noise(x, sr, 0, 0.7, 0.22, 'bp', 900, 1400, 1.4, { att: 0.2, dk: 2, grit: 0.8, seed: 441 + v }) }],
  pop: [0.16, 0.18, (x, v) => { tone(x, sr, 300 + v * 40, 900 + v * 60, 0, 0.055, 0.9, { att: 0.002, dk: 3 }); noise(x, sr, 0.03, 0.03, 0.3, 'bp', 1500, 900, 1.4, { att: 0.001, seed: 451 + v }) }],
  meow: [0.95, 0.15, (x, v) => { tone(x, sr, 520 + v * 24, 790 + v * 30, 0, 0.32, 0.5, { type: 'saw', att: 0.08, hold: 0.9, dk: 1 }); tone(x, sr, 790 + v * 30, 470, 0.3, 0.58, 0.55, { type: 'tri', att: 0.02, hold: 0.3, dk: 2, vib: 0.012, vibHz: 6 }); noise(x, sr, 0.02, 0.7, 0.08, 'bp', 1900, 1300, 1.4, { att: 0.15, seed: 461 + v }) }],
  purr: [1.9, 0.13, (x, v) => { noise(x, sr, 0, 0.95, 0.8, 'bp', 190 + v * 10, 230, 1.3, { att: 0.2, dk: 0.7, am: [25, 0.9], seed: 471 + v }); noise(x, sr, 0.95, 0.9, 0.6, 'bp', 250, 190, 1.3, { att: 0.12, dk: 1.2, am: [23, 0.9], seed: 475 + v }) }],
  cork: [0.3, 0.2, (x, v) => { noise(x, sr, 0, 0.1, 0.25, 'bp', 2100, 2900, 2, { att: 0.07, grit: 0.7, seed: 481 + v }); tone(x, sr, 410 + v * 30, 760, 0.11, 0.07, 1, { att: 0.0015, dk: 4 }); noise(x, sr, 0.11, 0.05, 0.4, 'lp', 1400, 600, 0.8, { att: 0.001, seed: 485 + v }) }],
  twang: [0.75, 0.15, (x, v) => { tone(x, sr, 236 + v * 12, 218, 0, 0.7, 0.6, { type: 'saw', att: 0.002, dk: 5, vib: 0.05, vibHz: 15 }); partial(x, sr, 710 + v * 30, 0.35, 0.09, { att: 0.001 }); noise(x, sr, 0, 0.16, 0.35, 'bp', 1500, 3200, 1.4, { att: 0.05, seed: 491 + v }) }],
  whirr: [0.95, 0.1, (x, v) => { tone(x, sr, 92 + v * 5, 118, 0, 0.9, 0.5, { type: 'saw', att: 0.12, hold: 0.5, dk: 1.6, vib: 0.03, vibHz: 9 }); noise(x, sr, 0, 0.9, 0.5, 'bp', 2700, 3500 + v * 120, 1.2, { att: 0.12, dk: 1.4, am: [58, 0.9], seed: 501 + v }) }],
  flute: [4.6, 0.12, (x, v) => { [[0, 7, 9, 7, 4, 2], [4, 7, 9, 12, 9, 7], [7, 4, 2, 4, 0, 2]][v].forEach((k, i) => { const f = 440 * 2 ** (k / 12), at = i * 0.66, d = i === 5 ? 1.15 : 0.68; tone(x, sr, f * 0.98, f, at, d, 0.6, { type: 'tri', att: 0.07, hold: 0.55, dk: 2.6, vib: 0.007, vibHz: 5 }); noise(x, sr, at, d * 0.8, 0.13, 'bp', f * 2, f * 2.1, 2.4, { att: 0.05, dk: 2, seed: 511 + i + v * 7 }) }) }],
  // The farm's and the mill's
  whet: [0.62, 0.13, (x, v) => { noise(x, sr, 0, 0.42, 0.7, 'bp', 3000 + v * 180, 5200, 2.2, { att: 0.09, dk: 2, grit: 0.7, seed: 511 + v }); partial(x, sr, 3150 + v * 70, 0.16, 0.12, { at: 0.36, att: 0.004 }); partial(x, sr, 5230 + v * 110, 0.08, 0.08, { at: 0.36, att: 0.004 }) }],
  munch: [0.62, 0.13, (x, v) => { for (let i = 0; i < 3; i++) { noise(x, sr, i * 0.19, 0.09, 0.6 - i * 0.12, 'bp', 900 + 120 * ((i + v) % 3), 520, 1.2, { att: 0.012, dk: 4, seed: 521 + i + v * 3 }); tone(x, sr, 190, 140, i * 0.19, 0.06, 0.25, { att: 0.008, dk: 5 }) } }],
  crunch: [0.6, 0.15, (x, v) => { for (let i = 0; i < 12; i++) noise(x, sr, i * 0.022 + 0.008 * ((i * 3 + v) % 3), 0.024, 0.75 - i * 0.045, 'bp', 2100 + 300 * ((i * 5 + v) % 4), 1300, 1.8, { att: 0.0008, dk: 5, seed: 531 + i }); for (const at of [0.34, 0.47]) noise(x, sr, at, 0.07, 0.3, 'bp', 1100, 700, 1.2, { att: 0.01, dk: 4, seed: 545 + v }) }],
  // three frogs: a deep one, a middle one and a small one, always in that order
  croak: [0.46, 0.14, (x, v) => { const f = [132, 176, 236][v]; tone(x, sr, f, f * 1.16, 0, 0.36, 0.6, { type: 'saw', att: 0.03, hold: 0.7, dk: 1.4, vib: 0.05, vibHz: 34 }); noise(x, sr, 0, 0.36, 0.45, 'bp', f * 5.2, f * 6.6, 2.6, { att: 0.03, dk: 1.2, am: [34 + v * 5, 0.9], seed: 551 + v }) }],
  caw: [1.05, 0.15, (x, v) => { for (const [at, d] of [[0, 0.36], [0.5, 0.42]]) { tone(x, sr, 560 + v * 24, 430 + v * 20, at, d, 0.4, { type: 'saw', att: 0.03, hold: 0.7, dk: 1.4, vib: 0.05, vibHz: 41 }); noise(x, sr, at, d, 0.6, 'bp', 1500 + v * 60, 1050, 1.7, { att: 0.03, dk: 1.5, am: [47, 0.7], seed: 561 + v }) } }],
  // Sachi hums the planting song under her breath, a line at a time
  song: [2.85, 0.15, (x, v) => { [[0, 2, 4, 7, 4, 2], [4, 7, 9, 7, 4, 7], [7, 4, 2, 4, 2, 0]][v].forEach((k, i) => { const f = 294 * 2 ** (k / 12), d = i === 5 ? 0.78 : 0.44; tone(x, sr, f * 0.98, f, i * 0.4, d, 0.6, { type: 'tri', att: 0.06, hold: 0.6, dk: 5, vib: 0.008, vibHz: 5.5 }); tone(x, sr, f * 2, f * 2, i * 0.4 + 0.02, d * 0.8, 0.1, { att: 0.08, hold: 0.5, dk: 5 }) }) }],
  peep: [0.85, 0.12, (x, v) => { for (let i = 0; i < 4; i++) { const f = 2650 + 210 * ((i * 2 + v) % 4), at = i * 0.17 + 0.05 * ((i + v) % 2); tone(x, sr, f * 0.86, f * 1.12, at, 0.085, 0.55, { type: 'tri', att: 0.014, dk: 3 }) } }],
  string: [0.5, 0.1, (x, v) => { noise(x, sr, 0, 0.3, 0.6, 'bp', 1500 + v * 120, 2600, 1.8, { att: 0.12, dk: 2, grit: 0.6, seed: 571 + v }); tone(x, sr, 330 + v * 30, 420 + v * 30, 0.28, 0.12, 0.3, { type: 'tri', att: 0.004, dk: 5 }) }],
  sift: [0.3, 0.12, (x, v) => { tone(x, sr, 260 + v * 16, 190, 0, 0.05, 0.5, { att: 0.002, dk: 5 }); noise(x, sr, 0.01, 0.27, 0.5, 'hp', 3600 + v * 200, 2900, 0.7, { att: 0.04, dk: 2.6, grit: 0.4, seed: 581 + v }) }],
  poof: [0.95, 0.24, (x, v) => { noise(x, sr, 0, 0.2, 0.9, 'lp', 900 + v * 60, 260, 0.7, { att: 0.006, dk: 4, seed: 591 + v }); noise(x, sr, 0.05, 0.85, 0.35, 'bp', 1700, 900, 0.8, { att: 0.1, dk: 3, seed: 595 + v }); tone(x, sr, 120, 70, 0, 0.16, 0.5, { att: 0.004, dk: 5 }) }],
  sails: [1.9, 0.12, (x, v) => { noise(x, sr, 0, 1.6, 0.6, 'bp', 340 + v * 30, 620, 0.9, { att: 0.7, dk: 1.4, seed: 601 + v }); for (let i = 0; i < 13; i++) partial(x, sr, 250 + 14 * i + 24 * ((i + v) % 3), 0.35, 0.02, { at: 0.55 + 0.045 * i + 0.012 * ((i * 3 + v) % 3), att: 0.001 }) }],
  boo: [0.95, 0.15, (x, v) => { tone(x, sr, 470 + v * 26, 620 + v * 26, 0, 0.26, 0.5, { type: 'tri', att: 0.05, hold: 0.8, dk: 1 }); tone(x, sr, 620 + v * 26, 400, 0.24, 0.62, 0.55, { type: 'tri', att: 0.02, hold: 0.4, dk: 2, vib: 0.03, vibHz: 7 }); noise(x, sr, 0, 0.8, 0.2, 'bp', 700, 520, 1, { att: 0.1, dk: 2, seed: 611 + v }) }],
  // The bee farm's and the general store's
  bellows: [0.8, 0.17, (x, v) => { for (let i = 0; i < 5; i++) partial(x, sr, 410 + 38 * i + 24 * ((i + v) % 3), 0.22, 0.016, { at: 0.02 + 0.03 * i, att: 0.001 }); noise(x, sr, 0.06, 0.62, 0.8, 'bp', 1150 + v * 80, 520, 0.8, { att: 0.05, dk: 3.4, seed: 621 + v }); noise(x, sr, 0.05, 0.12, 0.35, 'lp', 420, 200, 0.7, { att: 0.02, seed: 625 + v }) }],
  // honey is slow: three low drops, further and further apart
  honey: [1.35, 0.13, (x, v) => { for (let i = 0; i < 3; i++) { const at = 0.08 + i * 0.34 + i * i * 0.06, f = 250 - i * 22 + v * 14; tone(x, sr, f * 0.8, f * 1.5, at, 0.13, 0.7 - i * 0.12, { att: 0.012, dk: 4 }); noise(x, sr, at, 0.06, 0.12, 'lp', 700, 350, 0.8, { att: 0.01, seed: 631 + i + v * 3 }) } }],
  buzz: [1.15, 0.09, (x, v) => { tone(x, sr, 214 + v * 9, 232 + v * 9, 0, 1.1, 0.6, { type: 'saw', att: 0.2, hold: 0.55, dk: 2.4, vib: 0.035, vibHz: 7 }); noise(x, sr, 0, 1.1, 0.25, 'bp', 1500, 1800, 1.4, { att: 0.2, dk: 2, am: [220, 0.9], seed: 641 + v }) }],
  // a whole hive, a long way inside: warm, not angry
  hive: [2.7, 0.11, (x, v) => { for (const [f, a] of [[176, 0.4], [221, 0.34], [264, 0.28], [353, 0.12]]) tone(x, sr, f + v * 3, f * 1.012 + v * 3, 0, 2.6, a, { type: 'tri', att: 0.8, hold: 0.55, dk: 1.6, vib: 0.008, vibHz: 4.5 + a * 4 }) ; noise(x, sr, 0, 2.6, 0.12, 'bp', 460, 540, 1.3, { att: 0.9, dk: 1.3, am: [23, 0.4], seed: 651 + v }) }],
  // Koharu being a bee, through her teeth
  bzz: [0.95, 0.12, (x, v) => { for (const [at, d, f] of [[0, 0.5, 372], [0.56, 0.32, 436]]) { tone(x, sr, f + v * 14, f * 1.08 + v * 14, at, d, 0.4, { type: 'saw', att: 0.04, hold: 0.75, dk: 1.4, vib: 0.02, vibHz: 11 }); noise(x, sr, at, d, 0.4, 'bp', 3300, 3900, 1.5, { att: 0.05, dk: 1.4, am: [f / 4, 0.8], seed: 661 + v }) } }],
  rattle: [0.6, 0.13, (x, v) => { for (let i = 0; i < 7; i++) { const at = 0.065 * i + 0.014 * ((i * 3 + v) % 3), f = 1350 + 260 * ((i * 5 + v) % 4); partial(x, sr, f, 0.5 - 0.05 * i, 0.014, { at, att: 0.0008 }); noise(x, sr, at, 0.02, 0.25, 'bp', 2100, 1500, 1.3, { att: 0.0008, seed: 671 + i + v * 7 }) } }],
  sticky: [0.2, 0.13, (x, v) => { noise(x, sr, 0, 0.09, 0.5, 'bp', 1500 + v * 160, 2900, 2, { att: 0.05, dk: 2, grit: 0.7, seed: 681 + v }); tone(x, sr, 380 + v * 40, 820, 0.09, 0.05, 0.7, { att: 0.002, dk: 4 }) }],
  bead: [0.09, 0.13, (x, v) => { partial(x, sr, 1620 + v * 120, 0.6, 0.014, { att: 0.0006 }); partial(x, sr, 2540 + v * 150, 0.35, 0.009, { att: 0.0006 }); noise(x, sr, 0, 0.01, 0.25, 'bp', 2300, 1700, 1.2, { att: 0.0005, seed: 691 + v }) }],
  glass: [0.75, 0.09, (x, v) => { for (const [f, a, d] of [[2310, 0.5, 0.16], [3870, 0.26, 0.1], [5620, 0.12, 0.06]]) partial(x, sr, f * (1 + v * 0.02), a, d, { at: 0.02, att: 0.001 }); partial(x, sr, 2480 + v * 60, 0.25, 0.09, { at: 0.2, att: 0.001 }) }],
  tins: [0.62, 0.12, (x, v) => { for (let i = 0; i < 6; i++) { const at = 0.07 * i + 0.016 * ((i * 5 + v) % 3), f = 860 + 170 * ((i * 3 + v) % 5); partial(x, sr, f, 0.45 - 0.05 * i, 0.045, { at, att: 0.0008 }); partial(x, sr, f * 2.71, 0.2 - 0.02 * i, 0.03, { at, att: 0.0008 }) } }],
  spin: [1.9, 0.08, (x, v) => { tone(x, sr, 148 + v * 6, 156 + v * 6, 0, 1.8, 0.5, { type: 'tri', att: 0.25, hold: 0.7, dk: 1.4, vib: 0.02, vibHz: 5 }); noise(x, sr, 0, 1.8, 0.5, 'bp', 1900, 2200 + v * 90, 1.6, { att: 0.25, dk: 1.2, am: [12, 0.7], seed: 701 + v }) }],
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

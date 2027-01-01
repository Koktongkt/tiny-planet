// The pose clocks in animation/hobby.js and animation/moments.js own each contact.
// Borrow matching clips from the session's existing decoded banks.
import { noise, tone, partial, norm, tail } from './dsp.js'

// name in the bank, level, Animals output. “mew” is the gull on Gonta’s arm.
// Sachi’s planting song is a separate performance from the birdsong in fauna.
export const recordedHobbies = {
  chirp: ['song', .17, true], nibble: ['nut', .12, true], mew: ['gull', .16, true],
  croak: ['croak', .18, true], peep: ['peep', .16, true], wing: ['wing', .17, true],
  meow: ['meow', .2, true], purr: ['purr', .16, true],
  caw: ['caw', .15, true], buzz: ['buzz', .085, true], hive: ['hive', .075, true],
  splash: ['splash', .23], slap: ['wet', .18], dip: ['wet', .14],
  munch: ['munch', .17], crunch: ['munch', .2], glass: ['cup', .13],
  whisk: ['stir', .13], fizz: ['sizzle', .19],
  page: ['paper', .2], shuffle: ['paper', .14], brush: ['write', .17],
}
// Trim loops and longer takes so the next animation beat starts cleanly.
const windows = { purr:1.9, wing:.52, buzz:1.1, hive:2.3, caw:1.05, whisk:.445 }
const sr = 24000
// length in seconds, level, then what goes in it. v: which take, 0..2
const recipes = {
  bounce: [0.2, 0.34, (x, v) => { tone(x, sr, 168 + v * 9, 92, 0, 0.16, 0.9, { att: 0.002, dk: 8 }); noise(x, sr, 0, 0.05, 0.35, 'lp', 900, 300, 0.7, { att: 0.001, seed: 11 + v }) }],
  swish: [0.36, 0.3, (x, v) => { noise(x, sr, 0, 0.32, 0.8, 'bp', 620 + v * 60, 2300, 1.1, { att: 0.11, dk: 3.4, seed: 21 + v }); noise(x, sr, 0.2, 0.14, 0.3, 'lp', 1500, 500, 0.7, { att: 0.01, seed: 31 + v }) }],
  tap: [0.16, 0.16, (x, v) => { for (const [f, a, d] of [[2140, 0.5, 0.035], [3390, 0.28, 0.02], [1180, 0.3, 0.03]]) partial(x, sr, f * (1 + v * 0.012), a, d, { att: 0.0008 }); noise(x, sr, 0, 0.012, 0.3, 'hp', 2600, 2600, 0.7, { att: 0.0005, seed: 41 + v }) }],
  shh: [0.62, 0.22, (x, v) => noise(x, sr, 0, 0.6, 0.7, 'bp', 3300 - v * 150, 2700, 1.3, { att: 0.09, dk: 2.2, seed: 91 + v })],
  hum: [1.5, 0.2, (x, v) => { const tune = [[0, 4, 2, 0], [0, 2, 4, 2], [4, 2, 0, 2]][v]; tune.forEach((k, i) => { const f = 185 * 2 ** (k / 12); tone(x, sr, f * 0.985, f, i * 0.34, i === 3 ? 0.46 : 0.36, 0.6, { type: 'tri', att: 0.06, hold: 0.6, dk: 7, vib: 0.006 }) }) }],
  // The square and road villagers' moments (animation/moments.js)
  crackle: [1.1, 0.2, (x, v) => { for (let i = 0; i < 15; i++) { const at = 0.06 * i + 0.03 * ((i * 7 + v * 5) % 4) * 0.4, f = 2300 + 420 * ((i * 5 + v) % 6); noise(x, sr, at, 0.02, 0.25 + 0.5 * ((i * 3 + v) % 5) / 5, 'bp', f, f * 0.7, 2.2, { att: 0.0008, dk: 6, seed: 101 + i * 3 + v }) } }],
  sip: [0.6, 0.2, (x, v) => { noise(x, sr, 0, 0.42, 0.6, 'bp', 1500 + v * 120, 2700, 3, { att: 0.16, dk: 1.6, am: [31, 0.55], seed: 141 + v }); tone(x, sr, 310, 180, 0.47, 0.09, 0.45, { att: 0.01, dk: 5 }) }],
  slurp: [0.95, 0.24, (x, v) => { noise(x, sr, 0, 0.8, 0.7, 'bp', 1000 + v * 90, 2500, 2.4, { att: 0.12, dk: 1.1, am: [23 + v * 3, 0.7], seed: 151 + v }); tone(x, sr, 520, 1150, 0.72, 0.11, 0.3, { att: 0.02, dk: 4 }) }],
  click: [0.09, 0.1, (x, v) => { partial(x, sr, 1880 + v * 140, 0.6, 0.012, { att: 0.0006 }); partial(x, sr, 3120 + v * 90, 0.3, 0.008, { att: 0.0006 }) }],
  snore: [1.7, 0.17, (x, v) => { noise(x, sr, 0, 0.95, 0.8, 'bp', 260 + v * 20, 340, 1.6, { att: 0.4, dk: 0.9, am: [24, 0.75], seed: 161 + v }); noise(x, sr, 1.02, 0.6, 0.35, 'bp', 1300, 800, 1.1, { att: 0.15, dk: 3, seed: 165 + v }) }],
  carve: [0.4, 0.17, (x, v) => { noise(x, sr, 0, 0.3, 0.7, 'bp', 1700 + v * 160, 2600, 1.4, { att: 0.07, dk: 2.2, grit: 0.75, seed: 171 + v }); noise(x, sr, 0.29, 0.03, 0.4, 'bp', 1200, 900, 1.5, { att: 0.001, seed: 175 + v }) }],
  growl: [1.6, 0.26, (x, v) => { tone(x, sr, 86 - v * 4, 112, 0, 1.5, 0.7, { type: 'saw', att: 0.35, dk: 2, hold: 0.6, vib: 0.05, vibHz: 24 }); noise(x, sr, 0.05, 1.4, 0.5, 'bp', 320, 560, 1.2, { att: 0.35, dk: 1.4, am: [26, 0.6], seed: 181 + v }) }],
  snip: [0.24, 0.15, (x, v) => { for (const at of [0, 0.11]) { noise(x, sr, at, 0.05, 0.5, 'hp', 3200, 4200 + v * 200, 0.9, { att: 0.004, dk: 5, seed: 191 + v }); partial(x, sr, 4300 + v * 160, 0.25, 0.02, { at: at + 0.03, att: 0.0008 }) } }],
  rustle: [0.75, 0.18, (x, v) => { for (let i = 0; i < 4; i++) noise(x, sr, i * 0.16, 0.17, 0.4 + 0.25 * ((i + v) % 2), 'bp', 2100 + 330 * ((i + v) % 3), 3300, 0.8, { att: 0.03, dk: 3, grit: 0.8, seed: 201 + i + v * 5 }) }],
  snap: [0.26, 0.22, (x, v) => { for (let i = 0; i < 7; i++) noise(x, sr, i * 0.017, 0.018, 0.3 + i * 0.07, 'bp', 1900 + i * 130, 1500, 2, { att: 0.0008, seed: 211 + i + v }); noise(x, sr, 0.125, 0.07, 0.8, 'bp', 1300 + v * 80, 800, 0.9, { att: 0.001, dk: 6, seed: 221 + v }) }],
  lilt: [1.75, 0.14, (x, v) => { const tune = [[0, 4, 7, 4], [4, 7, 9, 7], [7, 4, 2, 0]][v]; tune.forEach((k, i) => { const f = 392 * 2 ** (k / 12); tone(x, sr, f * 0.985, f, i * 0.4, i === 3 ? 0.52 : 0.42, 0.6, { type: 'tri', att: 0.07, hold: 0.55, dk: 5, vib: 0.006 }) }) }],
  puff: [0.85, 0.2, (x, v) => noise(x, sr, 0, 0.8, 0.7, 'bp', 900 + v * 70, 560, 0.8, { att: 0.12, dk: 3, seed: 231 + v })],
  flap: [0.5, 0.18, (x, v) => { for (const [at, a] of [[0, 0.7], [0.2, 0.45]]) { noise(x, sr, at, 0.2, a, 'lp', 1500 + v * 100, 420, 0.7, { att: 0.025, dk: 5, seed: 241 + v }); noise(x, sr, at + 0.02, 0.1, a * 0.3, 'bp', 2600, 1700, 0.8, { att: 0.02, seed: 245 + v }) } }],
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
  // The harbour's and the lake's
  creak: [0.8, 0.12, (x, v) => { for (let i = 0; i < 16; i++) { const f = 320 + 22 * i + 30 * ((i + v) % 3); partial(x, sr, f, 0.5, 0.016, { at: 0.03 * i + 0.011 * ((i * 3 + v) % 3), att: 0.001 }); partial(x, sr, f * 2.7, 0.2, 0.01, { at: 0.03 * i, att: 0.001 }) } noise(x, sr, 0, 0.7, 0.22, 'bp', 900, 1400, 1.4, { att: 0.2, dk: 2, grit: 0.8, seed: 441 + v }) }],
  pop: [0.16, 0.18, (x, v) => { tone(x, sr, 300 + v * 40, 900 + v * 60, 0, 0.055, 0.9, { att: 0.002, dk: 3 }); noise(x, sr, 0.03, 0.03, 0.3, 'bp', 1500, 900, 1.4, { att: 0.001, seed: 451 + v }) }],
  cork: [0.3, 0.2, (x, v) => { noise(x, sr, 0, 0.1, 0.25, 'bp', 2100, 2900, 2, { att: 0.07, grit: 0.7, seed: 481 + v }); tone(x, sr, 410 + v * 30, 760, 0.11, 0.07, 1, { att: 0.0015, dk: 4 }); noise(x, sr, 0.11, 0.05, 0.4, 'lp', 1400, 600, 0.8, { att: 0.001, seed: 485 + v }) }],
  twang: [0.75, 0.15, (x, v) => { tone(x, sr, 236 + v * 12, 218, 0, 0.7, 0.6, { type: 'saw', att: 0.002, dk: 5, vib: 0.05, vibHz: 15 }); partial(x, sr, 710 + v * 30, 0.35, 0.09, { att: 0.001 }); noise(x, sr, 0, 0.16, 0.35, 'bp', 1500, 3200, 1.4, { att: 0.05, seed: 491 + v }) }],
  whirr: [0.95, 0.1, (x, v) => { tone(x, sr, 92 + v * 5, 118, 0, 0.9, 0.5, { type: 'saw', att: 0.12, hold: 0.5, dk: 1.6, vib: 0.03, vibHz: 9 }); noise(x, sr, 0, 0.9, 0.5, 'bp', 2700, 3500 + v * 120, 1.2, { att: 0.12, dk: 1.4, am: [58, 0.9], seed: 501 + v }) }],
  flute: [4.6, 0.12, (x, v) => { [[0, 7, 9, 7, 4, 2], [4, 7, 9, 12, 9, 7], [7, 4, 2, 4, 0, 2]][v].forEach((k, i) => { const f = 440 * 2 ** (k / 12), at = i * 0.66, d = i === 5 ? 1.15 : 0.68; tone(x, sr, f * 0.98, f, at, d, 0.6, { type: 'tri', att: 0.07, hold: 0.55, dk: 2.6, vib: 0.007, vibHz: 5 }); noise(x, sr, at, d * 0.8, 0.13, 'bp', f * 2, f * 2.1, 2.4, { att: 0.05, dk: 2, seed: 511 + i + v * 7 }) }) }],
  // The farm's and the mill's
  whet: [0.62, 0.13, (x, v) => { noise(x, sr, 0, 0.42, 0.7, 'bp', 3000 + v * 180, 5200, 2.2, { att: 0.09, dk: 2, grit: 0.7, seed: 511 + v }); partial(x, sr, 3150 + v * 70, 0.16, 0.12, { at: 0.36, att: 0.004 }); partial(x, sr, 5230 + v * 110, 0.08, 0.08, { at: 0.36, att: 0.004 }) }],
  // Sachi hums the planting song under her breath, a line at a time
  song: [2.85, 0.15, (x, v) => { [[0, 2, 4, 7, 4, 2], [4, 7, 9, 7, 4, 7], [7, 4, 2, 4, 2, 0]][v].forEach((k, i) => { const f = 294 * 2 ** (k / 12), d = i === 5 ? 0.78 : 0.44; tone(x, sr, f * 0.98, f, i * 0.4, d, 0.6, { type: 'tri', att: 0.06, hold: 0.6, dk: 5, vib: 0.008, vibHz: 5.5 }); tone(x, sr, f * 2, f * 2, i * 0.4 + 0.02, d * 0.8, 0.1, { att: 0.08, hold: 0.5, dk: 5 }) }) }],
  string: [0.5, 0.1, (x, v) => { noise(x, sr, 0, 0.3, 0.6, 'bp', 1500 + v * 120, 2600, 1.8, { att: 0.12, dk: 2, grit: 0.6, seed: 571 + v }); tone(x, sr, 330 + v * 30, 420 + v * 30, 0.28, 0.12, 0.3, { type: 'tri', att: 0.004, dk: 5 }) }],
  sift: [0.3, 0.12, (x, v) => { tone(x, sr, 260 + v * 16, 190, 0, 0.05, 0.5, { att: 0.002, dk: 5 }); noise(x, sr, 0.01, 0.27, 0.5, 'hp', 3600 + v * 200, 2900, 0.7, { att: 0.04, dk: 2.6, grit: 0.4, seed: 581 + v }) }],
  poof: [0.95, 0.24, (x, v) => { noise(x, sr, 0, 0.2, 0.9, 'lp', 900 + v * 60, 260, 0.7, { att: 0.006, dk: 4, seed: 591 + v }); noise(x, sr, 0.05, 0.85, 0.35, 'bp', 1700, 900, 0.8, { att: 0.1, dk: 3, seed: 595 + v }); tone(x, sr, 120, 70, 0, 0.16, 0.5, { att: 0.004, dk: 5 }) }],
  boo: [0.95, 0.15, (x, v) => { tone(x, sr, 470 + v * 26, 620 + v * 26, 0, 0.26, 0.5, { type: 'tri', att: 0.05, hold: 0.8, dk: 1 }); tone(x, sr, 620 + v * 26, 400, 0.24, 0.62, 0.55, { type: 'tri', att: 0.02, hold: 0.4, dk: 2, vib: 0.03, vibHz: 7 }); noise(x, sr, 0, 0.8, 0.2, 'bp', 700, 520, 1, { att: 0.1, dk: 2, seed: 611 + v }) }],
  // The bee farm's and the general store's
  bellows: [0.8, 0.17, (x, v) => { for (let i = 0; i < 5; i++) partial(x, sr, 410 + 38 * i + 24 * ((i + v) % 3), 0.22, 0.016, { at: 0.02 + 0.03 * i, att: 0.001 }); noise(x, sr, 0.06, 0.62, 0.8, 'bp', 1150 + v * 80, 520, 0.8, { att: 0.05, dk: 3.4, seed: 621 + v }); noise(x, sr, 0.05, 0.12, 0.35, 'lp', 420, 200, 0.7, { att: 0.02, seed: 625 + v }) }],
  // honey is slow: three low drops, further and further apart
  honey: [1.35, 0.13, (x, v) => { for (let i = 0; i < 3; i++) { const at = 0.08 + i * 0.34 + i * i * 0.06, f = 250 - i * 22 + v * 14; tone(x, sr, f * 0.8, f * 1.5, at, 0.13, 0.7 - i * 0.12, { att: 0.012, dk: 4 }); noise(x, sr, at, 0.06, 0.12, 'lp', 700, 350, 0.8, { att: 0.01, seed: 631 + i + v * 3 }) } }],
  // Koharu being a bee, through her teeth
  bzz: [0.95, 0.12, (x, v) => { for (const [at, d, f] of [[0, 0.5, 372], [0.56, 0.32, 436]]) { tone(x, sr, f + v * 14, f * 1.08 + v * 14, at, d, 0.4, { type: 'saw', att: 0.04, hold: 0.75, dk: 1.4, vib: 0.02, vibHz: 11 }); noise(x, sr, at, d, 0.4, 'bp', 3300, 3900, 1.5, { att: 0.05, dk: 1.4, am: [f / 4, 0.8], seed: 661 + v }) } }],
  rattle: [0.6, 0.13, (x, v) => { for (let i = 0; i < 7; i++) { const at = 0.065 * i + 0.014 * ((i * 3 + v) % 3), f = 1350 + 260 * ((i * 5 + v) % 4); partial(x, sr, f, 0.5 - 0.05 * i, 0.014, { at, att: 0.0008 }); noise(x, sr, at, 0.02, 0.25, 'bp', 2100, 1500, 1.3, { att: 0.0008, seed: 671 + i + v * 7 }) } }],
  sticky: [0.2, 0.13, (x, v) => { noise(x, sr, 0, 0.09, 0.5, 'bp', 1500 + v * 160, 2900, 2, { att: 0.05, dk: 2, grit: 0.7, seed: 681 + v }); tone(x, sr, 380 + v * 40, 820, 0.09, 0.05, 0.7, { att: 0.002, dk: 4 }) }],
  bead: [0.09, 0.13, (x, v) => { partial(x, sr, 1620 + v * 120, 0.6, 0.014, { att: 0.0006 }); partial(x, sr, 2540 + v * 150, 0.35, 0.009, { att: 0.0006 }); noise(x, sr, 0, 0.01, 0.25, 'bp', 2300, 1700, 1.2, { att: 0.0005, seed: 691 + v }) }],
  tins: [0.62, 0.12, (x, v) => { for (let i = 0; i < 6; i++) { const at = 0.07 * i + 0.016 * ((i * 5 + v) % 3), f = 860 + 170 * ((i * 3 + v) % 5); partial(x, sr, f, 0.45 - 0.05 * i, 0.045, { at, att: 0.0008 }); partial(x, sr, f * 2.71, 0.2 - 0.02 * i, 0.03, { at, att: 0.0008 }) } }],
  spin: [1.9, 0.08, (x, v) => { tone(x, sr, 148 + v * 6, 156 + v * 6, 0, 1.8, 0.5, { type: 'tri', att: 0.25, hold: 0.7, dk: 1.4, vib: 0.02, vibHz: 5 }); noise(x, sr, 0, 1.8, 0.5, 'bp', 1900, 2200 + v * 90, 1.6, { att: 0.25, dk: 1.2, am: [12, 0.7], seed: 701 + v }) }],
}
export const hobbySounds = Object.keys(recipes)
export function renderHobby(name, take = 0) {
  const [seconds, , fill] = recipes[name], x = new Float32Array(Math.round(seconds * sr))
  fill(x, take)
  return tail(norm(x, 0.8), sr, 0.02)
}
export function hobbyClips(ctx, sample) {
  const made = new Map(), last = {}
  return {
    take(name) {
      const recorded = recordedHobbies[name]
      if (recorded) {
        const [id, level, animal] = recorded
        const clip = sample?.(id)
        if (!clip) return
        const duration = Math.min(clip.duration, windows[name] ?? Infinity)
        return { ...clip, level, animal, duration, fade: name === 'purr' || duration < clip.duration }
      }
      const r = recipes[name]; if (!r) return
      const v = last[name] = ((last[name] ?? -1) + 1) % 3, id = name + v
      let clip = made.get(id)
      if (!clip) {
        const x = renderHobby(name, v), buffer = ctx.createBuffer(1, x.length, sr)
        buffer.getChannelData(0).set(x)
        made.set(id, clip = { buffer, offset: 0, duration: buffer.duration, level: r[1] })
      }
      return clip
    },
  }
}

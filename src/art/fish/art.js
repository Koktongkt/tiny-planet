// Per-species look for the Stage C fish (art-c). Model units: length 1, nose +X, up +Y.
// body: depth (height) and width relative to length, hump = where the body is deepest (0 nose .. 1 tail root),
//       tail = tail-root thickness, belly = lower-profile fullness (1 = symmetric).
// colours: back, belly, fin, pat (pattern ink). pattern: 0 none, 1 spots, 2 bars, 3 koi patches, 4 wavy bands,
//          5 speckle, 6 lateral stripe, 7 big scales. patScale = density, patAmt = strength.
// fins: tail 'fork'|'round'|'fan'|'moon', dorsal 'low'|'tall'|'spiny'|'long'|'none', extras: whiskers, spikes, flat (flounder).
// tailC = tail colour, when it differs from the other fins.
export const FISH_ART = {
  minnow: { depth: 0.31, width: 0.22, hump: 0.34, tail: 0.18, back: '#8fd3e2', belly: '#eef8f4', fin: '#c2e6e6', pat: '#3c5662', pattern: 6, patScale: 1, patAmt: 0.85, tailFin: 'fork', dorsal: 'low', tailC: '#8fd3e2' },
  crucian: { depth: 0.53, width: 0.32, hump: 0.4, tail: 0.2, back: '#a18f62', belly: '#f6e6bd', fin: '#c9b578', pat: '#5f4c22', pattern: 7, patScale: 1, patAmt: 0.45, tailFin: 'fork', dorsal: 'long', tailC: '#a18f62' },
  koi: { depth: 0.43, width: 0.3, hump: 0.36, tail: 0.18, back: '#fffaf0', belly: '#fffdf6', fin: '#f66a32', pat: '#f66a32', pattern: 3, patScale: 1, patAmt: 1, seed: 0.33, tailFin: 'fan', dorsal: 'long', whiskers: 0.6, tailC: '#fffaf0' },
  catfish: { depth: 0.34, width: 0.29, hump: 0.25, tail: 0.17, back: '#567078', belly: '#f3e6c4', fin: '#c08a58', pat: '#3a382e', pattern: 1, patScale: 1.2, patAmt: 0.55, tailFin: 'round', dorsal: 'low', whiskers: 1, flatHead: 1, tailC: '#567078' },
  lake_lord: { depth: 0.43, width: 0.32, hump: 0.33, tail: 0.18, back: '#34518c', belly: '#fbeec6', fin: '#f2b23c', pat: '#f2b23c', pattern: 5, patScale: 0.7, patAmt: 0.9, tailFin: 'fan', dorsal: 'long', whiskers: 1.5, glow: 1, tailC: '#34518c' },
  ayu: { depth: 0.28, width: 0.2, hump: 0.33, tail: 0.17, back: '#709583', belly: '#fbf0cf', fin: '#f2b23c', pat: '#f0c43a', pattern: 1, patScale: 0.25, patAmt: 1, tailFin: 'fork', dorsal: 'tall', tailC: '#709583' },
  char: { depth: 0.31, width: 0.23, hump: 0.35, tail: 0.18, back: '#5e857d', belly: '#fbeccb', fin: '#ec7e75', pat: '#f3e6c4', pattern: 5, patScale: 1, patAmt: 0.95, tailFin: 'round', dorsal: 'low', tailC: '#5e857d' },
  loach: { depth: 0.22, width: 0.19, hump: 0.4, tail: 0.24, back: '#ac9059', belly: '#f6e8c4', fin: '#8c5a3c', pat: '#4d402c', pattern: 5, patScale: 1.4, patAmt: 0.75, tailFin: 'round', dorsal: 'low', whiskers: 0.7, tailC: '#ac9059' },
  mackerel: { depth: 0.31, width: 0.23, hump: 0.38, tail: 0.13, back: '#558eac', belly: '#f7f0d8', fin: '#34518c', pat: '#1f3f48', pattern: 4, patScale: 1, patAmt: 0.95, tailFin: 'moon', dorsal: 'low', tailC: '#558eac' },
  sea_bream: { depth: 0.56, width: 0.33, hump: 0.36, tail: 0.17, back: '#f28a80', belly: '#fdebc8', fin: '#f2b23c', pat: '#6fb4d6', pattern: 5, patScale: 0.8, patAmt: 0.9, tailFin: 'fork', dorsal: 'spiny', tailC: '#f28a80' },
  flounder: { depth: 0.08, width: 0.5, hump: 0.45, tail: 0.25, back: '#a58761', belly: '#f3ece0', fin: '#d9aa6c', pat: '#5d4c36', pattern: 1, patScale: 1.6, patAmt: 0.55, tailFin: 'round', dorsal: 'none', flat: 1, tailC: '#a58761' },
  pufferfish: { depth: 0.74, width: 0.62, hump: 0.48, tail: 0.14, back: '#d9b75c', belly: '#fff5da', fin: '#8c5a3c', pat: '#4d4628', pattern: 1, patScale: 1.1, patAmt: 0.85, tailFin: 'round', dorsal: 'low', spikes: 1, tailC: '#d9b75c' },
}

// Share fin construction across related silhouettes.
Object.assign(FISH_ART,{
  common_carp: {...FISH_ART.crucian, tailC:null, depth:0.48, back:'#967443', belly:'#ebd299', fin:'#dba058', pat:'#784530', pattern:7, patScale:1, patAmt:.9},
  bitterling: {...FISH_ART.minnow, tailC:null, depth:0.5, back:'#489895', belly:'#f2e8be', fin:'#ef897a', pat:'#d85c88', pattern:6, patScale:1, patAmt:.9},
  trout: {...FISH_ART.char, tailC:null, depth:0.38, back:'#538771', belly:'#f1eada', fin:'#eb8e8a', pat:'#c05661', pattern:6, patScale:1, patAmt:.9},
  dace: {...FISH_ART.ayu, tailC:null, depth:0.33, back:'#7683a1', belly:'#fff2d8', fin:'#eda349', pat:'#384a73', pattern:7, patScale:1, patAmt:.9},
  goby: {...FISH_ART.loach, tailC:null, depth:0.34, back:'#996b46', belly:'#f3d497', fin:'#cc8e4c', pat:'#513928', pattern:2, patScale:1, patAmt:.9},
  mountain_trout: {...FISH_ART.char, tailC:null, depth:0.37, back:'#386c79', belly:'#dcefc6', fin:'#a7cfbb', pat:'#fff3be', pattern:1, patScale:1, patAmt:.9},
  golden_char: {...FISH_ART.char, tailC:null, depth:0.34, back:'#e98e26', belly:'#ffeeaa', fin:'#d7642d', pat:'#fff8ce', pattern:5, patScale:1, patAmt:.9},
  sardine: {...FISH_ART.minnow, tailC:null, depth:0.3, back:'#4d90ab', belly:'#f4fff8', fin:'#70b8ca', pat:'#193f76', pattern:1, patScale:1, patAmt:.9},
  horse_mackerel: {...FISH_ART.mackerel, tailC:null, depth:0.4, back:'#387986', belly:'#f1efe1', fin:'#f7c952', pat:'#eab236', pattern:6, patScale:1, patAmt:.9, tailFin:'fork'},
  rockfish: {...FISH_ART.sea_bream, tailC:null, depth:0.5, back:'#bd5545', belly:'#ffc680', fin:'#e46935', pat:'#793333', pattern:2, patScale:1, patAmt:.9},
  black_bream: {...FISH_ART.sea_bream, tailC:null, depth:0.52, back:'#43495e', belly:'#dfdedc', fin:'#64677a', pat:'#252337', pattern:2, patScale:1, patAmt:.9},
  bonito: {...FISH_ART.mackerel, tailC:null, depth:0.41, back:'#364e88', belly:'#d4ece9', fin:'#708cba', pat:'#1d325f', pattern:4, patScale:1, patAmt:.9},
  tuna: {...FISH_ART.mackerel, tailC:null, depth:0.5, back:'#192c55', belly:'#b4d8e7', fin:'#e8af41', pat:'#5e83aa', pattern:6, patScale:1, patAmt:.9},
  yellowtail: {...FISH_ART.mackerel, tailC:null, depth:0.35, back:'#387777', belly:'#e9f7ef', fin:'#f7c926', pat:'#eab338', pattern:6, patScale:1, patAmt:.9},
  flying_fish: {...FISH_ART.ayu, tailC:null, depth:0.24, back:'#457fbc', belly:'#f2fcff', fin:'#76d8ee', pat:'#2461a1', pattern:6, patScale:1, patAmt:.9, tailFin:'fork'},
  mahi_mahi: {...FISH_ART.crucian, tailC:null, depth:0.45, back:'#1baa83', belly:'#ffee62', fin:'#108db0', pat:'#2e69a4', pattern:5, patScale:1, patAmt:.9, dorsal:'long', hump:.23, tailFin:'moon'},
  moonlit_koi: {...FISH_ART.koi, tailC:null, depth:0.45, back:'#c7cbff', belly:'#fffdef', fin:'#edcfff', pat:'#7365be', pattern:3, patScale:1, patAmt:.9, glow:1},
  silver_wanderer: {...FISH_ART.mackerel, tailC:null, depth:0.33, back:'#89bbcf', belly:'#ffffee', fin:'#e8faff', pat:'#ffffff', pattern:4, patScale:1, patAmt:.9, glow:1},
})

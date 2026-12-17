// Village house STYLES: plain data, one entry per house. buildHouse(id) (./buildHouse.js) turns an entry into a
// baked catalog prop. Nothing in here is geometry, and the game does not import this file. How to add a house: ./README.md.
//
// Units are room units like every prop: y up, base on y = 0, the front door facing +z, x to the right as you face
// the door. Outdoors a house is scaled by HOME_S (1.25). Angles in radians.
//
// Style shape (every field but id / body is optional; see DEFAULTS in buildHouse.js for the rest):
//   archetype  'cottage' (gable or hip roof) | 'aframe' (steep gable with chunky rake trim and square ridge caps)
//   body       { w, d, h (wall height above the plinth), plinth, rise (roof height above the walls),
//                ridge: 'x' (gables left/right, door on the long side) | 'z' (gable over the door) }
//   colors     palette names -> '#hex' (wall, timber, timberDark, stone, stone2, roof, roof2, roof3, roofEdge, moss,
//              moss2, door, doorLine, knob, pane, curtain, box, f1, f2, eye, leaf, leaf2, chimney, chimney2, urn,
//              urnRim, shutter, lamp, metal, wood, wood2, soil, cloth1, cloth2, cloth3)
//   roof       { type: 'gable' | 'hip', rows (tile rows per slope), tile (tile width), tiles: false (plain slab),
//                moss / tufts: [[slope (1 / -1: the canonical +z / -z slope), x (along the ridge), down (from the ridge), size, (tufts) flower colour]] }
//              the canonical frame has the ridge along x: for ridge 'x' slope 1 faces the front, for ridge 'z' slope 1
//              faces right (+x) and moss x runs front-to-back (+x of the canonical frame = -z of the house)
//   timber     { frame: true (corner posts, plates, sills), posts: [{ face, u }], belt: y (a horizontal beam all
//              round, above the plinth), gable: true (king post + struts on each gable end) }
//   door       { face, u, w, h (straight part), shape: 'arch' | 'round' | 'square', planks, window, steps }
//   windows    [{ face, u, y (above the plinth), shape: 'round' (r) | 'square' (w, h), curtains, box (flower box), shutters }]
//   chimney    { x, z, above (top above the ridge), smoke: true } or null
//   chibi      overrides of CHIBI in buildHouse.js: overhang, thick, kick (eave sweep), scallop (round shingles), caps, ao, warm, wallR
//   extras     [{ type, ... }] see EXTRAS in buildHouse.js: urn, bushes, flowers, flowerBox, nameplate, lantern,
//              chest, laundry, barrel, dormer, weathervane, woodpile, stoop, wallPlanter, birdhouse, roofLaundry
//   shadow     [w, d] contact shadow size
// Faces: 'front' (+z, the door side), 'back', 'left' (-x), 'right' (+x); u runs left-to-right as you face that wall.

const aFrame = {
  archetype: 'aframe',
  body: { w: 0.68, d: 0.72, h: 0.4, plinth: 0.065, rise: 0.62, ridge: 'z' },
  roof: { type: 'gable', rows: 7, tile: 0.138 },
  chibi: { overhang: 0.1, thick: 0.033, kick: 0.008, ao: 0.27, warm: 0.04, wallR: 0.014 },
  shadow: [1.04, 1.08],
}
const leftDormer = { type: 'dormer', slope: -1, x: 0.025, w: 0.205, h: 0.127, rise: 0.103, down: 0.24, arch: true }

export const HOUSE_STYLES = {
  'mill-cottage': {
    id:'mill-cottage',name:'Genji and Suzu’s windmill cottage',archetype:'cottage',
    body:{w:.92,d:.70,h:.48,plinth:.07,rise:.42,ridge:'x'},
    colors:{wall:'#ffe3aa',timber:'#875232',timberDark:'#613e2c',roof:'#586682',roof2:'#71819b',roof3:'#606d8b',roofEdge:'#444d6c',door:'#a95232',doorLine:'#723c2a',shutter:'#869746',curtain:'#ffcf68',f1:'#ff9990',f2:'#fff2bd'},
    roof:{type:'gable',rows:5,tile:.145},timber:{frame:true,gable:true,posts:[{face:'front',u:.032}]},
    door:{face:'front',u:-.18,w:.24,h:.225,shape:'arch',planks:4,window:true,steps:2},
    windows:[{face:'front',u:.24,y:.26,shape:'square',w:.205,h:.18,curtains:true,shutters:true,box:true},{face:'right',u:0,y:.265,shape:'round',r:.091},{face:'left',u:0,y:.25,shape:'square',w:.19,h:.16,curtains:true}],
    chimney:{x:-.31,z:-.09,above:.14,smoke:true},extras:[{type:'weathervane',x:.31},{type:'lantern',u:-.357,y:.304},{type:'millWorkshop'}],shadow:[1.15,.89]
  },
  // KT-approved first house: village-houses-hiproof-variations.jpg #1 / studio/teal-house-studio-*.jpg
  'teal-flowerbox': {
    id: 'teal-flowerbox', name: 'Teal flower-box cottage', archetype: 'cottage',
    body: { w: 0.8, d: 0.62, h: 0.42, plinth: 0.05, rise: 0.33, ridge: 'x' },
    colors: { wall: '#f4dba8', timber: '#7f4b2b', timberDark: '#5f3821', roof: '#4f938b', roof2: '#5aa198', roof3: '#46857e', roofEdge: '#3f7770',
      door: '#7c4729', doorLine: '#5c3520', curtain: '#f4c84c', shutter: '#4a8a82' },
    roof: { type: 'gable', rows: 5, tile: 0.13, moss: [[1, -0.22, 0.22, 0.075], [1, 0.12, 0.4, 0.07], [-1, 0.12, 0.27, 0.07]], tufts: [[1, 0.3, 0.16, 0.034, 'f1'], [-1, -0.25, 0.14, 0.032, 'f2']] },
    timber: { posts: [{ face: 'front', u: 0.27 }] },
    door: { face: 'front', u: -0.12, w: 0.24, h: 0.19, shape: 'arch', planks: 3, window: true, steps: 2 },
    windows: [
      { face: 'front', u: 0.14, y: 0.26, shape: 'round', r: 0.05 },
      { face: 'right', u: 0, y: 0.26, shape: 'square', w: 0.22, h: 0.18, curtains: true, box: true, shutters: true },
      { face: 'back', u: -0.1, y: 0.27, shape: 'square', w: 0.15, h: 0.14, curtains: true },
      { face: 'left', u: 0, y: 0.28, shape: 'round', r: 0.04 },
    ],
    chimney: { x: -0.22, z: -0.12, above: 0.2 },
    extras: [
      { type: 'nameplate', face: 'front', u: 0.14, y: 0.08 },
      { type: 'urn', at: [-0.47, 0.26] },
      { type: 'bushes', at: [[-0.46, -0.25, 0.6], [0.47, -0.26, -0.8], [0.46, 0.33, 0.4]] },
      { type: 'flowers', at: [[0.0, 0.38, 'f1'], [0.28, 0.39, 'f2'], [-0.31, 0.39, 'f1'], [0.33, 0.37, 'f2']] },
    ],
    shadow: [1.15, 0.95],
  },
  // #2 on the sheet: tall and narrow, the gable over the door (ridge front-to-back), terracotta tiles, peach walls,
  // a green arched door up three steps with a lantern on a bracket, round windows down the side, a wooden chest
  'terracotta-lantern': {
    id: 'terracotta-lantern', name: 'Terracotta lantern cottage', archetype: 'cottage',
    body: { w: 0.64, d: 0.78, h: 0.46, plinth: 0.08, rise: 0.4, ridge: 'z' },
    colors: { wall: '#f3c39a', timber: '#8a5230', timberDark: '#663a22', stone: '#cdbba3', stone2: '#b8a58b', roof: '#d4733d', roof2: '#e2895a', roof3: '#bf612f', roofEdge: '#a4512a',
      door: '#6f9a55', doorLine: '#547a40', curtain: '#f7e6bb', chimney: '#c9b49b', chimney2: '#ad977e', shutter: '#6f9a55' },
    roof: { type: 'gable', rows: 5, tile: 0.13, moss: [[-1, 0.18, 0.38, 0.04]], tufts: [[1, -0.16, 0.3, 0.032, 'f2']] },
    timber: { posts: [{ face: 'left', u: 0 }, { face: 'right', u: 0.2 }], belt: 0.34, gable: false },
    door: { face: 'front', u: 0.1, w: 0.22, h: 0.2, shape: 'arch', planks: 2, window: false, steps: 3 },
    windows: [
      { face: 'front', u: -0.15, y: 0.23, shape: 'round', r: 0.05 },
      { face: 'front', u: 0, y: 0.55, shape: 'round', r: 0.044 },
      { face: 'left', u: -0.2, y: 0.24, shape: 'round', r: 0.05 },
      { face: 'left', u: 0.2, y: 0.24, shape: 'round', r: 0.05 },
      { face: 'right', u: -0.08, y: 0.25, shape: 'square', w: 0.19, h: 0.17, curtains: true, shutters: true },
      { face: 'back', u: 0, y: 0.27, shape: 'round', r: 0.045 },
    ],
    chimney: { x: 0.14, z: -0.25, above: 0.12 },
    extras: [
      { type: 'lantern', face: 'front', u: 0.27, y: 0.3 },
      { type: 'chest', at: [-0.43, 0.2], yaw: -Math.PI / 2 },
      { type: 'bushes', at: [[-0.4, -0.36, 0.3], [0.4, -0.34, -0.6]] },
      { type: 'flowers', at: [[-0.08, 0.46, 'f1'], [-0.22, 0.45, 'f2'], [0.32, 0.46, 'f1']] },
    ],
    shadow: [1.0, 1.1],
  },
  // #4 on the sheet, chibi-proportioned: a small tall-ish box under a big hipped roof (no gables), dusty-rose tiles, sage
  // walls, a mustard round-top door, a dormer on the front slope, a laundry line down one side and a barrel planter
  'dustyrose-laundry': {
    id: 'dustyrose-laundry', name: 'Dusty-rose laundry cottage', archetype: 'cottage',
    body: { w: 0.7, d: 0.62, h: 0.48, plinth: 0.05, rise: 0.36, ridge: 'x' },
    colors: { wall: '#bccaa0', timber: '#7a5638', timberDark: '#5c3f28', roof: '#d38e8b', roof2: '#e1a29e', roof3: '#c27b79', roofEdge: '#a56463',
      door: '#d9a23f', doorLine: '#b5832b', curtain: '#f7f0dd', moss: '#9dbd52', moss2: '#8aad45', shutter: '#c98a87' },
    roof: { type: 'hip', rows: 5, tile: 0.13, moss: [[1, -0.22, 0.34, 0.05], [-1, 0.18, 0.25, 0.05]], tufts: [[-1, -0.1, 0.3, 0.032, 'f2']] },
    timber: { posts: [{ face: 'front', u: 0.1 }, { face: 'back', u: 0 }], gable: false },
    door: { face: 'front', u: -0.17, w: 0.22, h: 0.18, shape: 'round', planks: 3, window: true, steps: 2 },
    windows: [
      { face: 'front', u: 0.13, y: 0.27, shape: 'square', w: 0.17, h: 0.17, curtains: true, shutters: true },
      { face: 'left', u: 0, y: 0.26, shape: 'round', r: 0.05 },
      { face: 'right', u: 0, y: 0.26, shape: 'square', w: 0.16, h: 0.15, curtains: true },
      { face: 'back', u: 0.1, y: 0.26, shape: 'square', w: 0.16, h: 0.15 },
    ],
    chimney: { x: 0.18, z: -0.1, above: 0.14 },
    extras: [
      { type: 'dormer', slope: 1, x: -0.02, w: 0.22, h: 0.11, rise: 0.07, down: 0.27 },
      { type: 'laundry', from: [0.5, 0.26], to: [0.5, -0.26], h: 0.4, cloths: ['cloth1', 'cloth2', 'cloth3'] },
      { type: 'barrel', at: [0.2, 0.42] },
      { type: 'bushes', at: [[-0.44, -0.24, 0.5], [-0.46, 0.2, -0.3]] },
      { type: 'flowers', at: [[-0.38, 0.4, 'f1'], [0.0, 0.4, 'f2']] },
    ],
    shadow: [1.2, 0.95],
  },
  'aframe-terracotta-woodpile': {
    ...aFrame, id: 'aframe-terracotta-woodpile', name: 'Terracotta woodpile A-frame',
    colors: { wall: '#efaf79', roof: '#b9643d', roof2: '#bf6840', roof3: '#b05b37', roofEdge: '#874228',
      timber: '#804c2c', timberDark: '#62391f', shutter: '#82945c', pane: '#82a9b7', wood: '#a06a39', wood2: '#794825',
      stone: '#ad9a81', metal: '#614728', f1: '#ed8e86', f2: '#f6bc64' },
    windows: [
      { face: 'front', y: 0.245, w: 0.207, h: 0.167, shutters: true },
      { face: 'front', y: 0.56, w: 0.106, h: 0.122 },
      { face: 'back', y: 0.25, w: 0.17, h: 0.133 },
    ],
    extras: [
      leftDormer,
      { type: 'weathervane', x: 0.36 },
      { type: 'woodpile', at: [-0.394, 0.14], yaw: -1.07 },
      { type: 'stoop', w: 0.405 },
      { type: 'bushes', at: [[-0.353, -0.25, 0.12]] },
      { type: 'flowers', at: [[-0.36, 0.45, 'f1'], [0.26, 0.45, 'f2'], [0.32, 0.49, 'f2'], [0.35, 0.43, 'f1']] },
    ],
  },
  'aframe-sage-laundry': {
    ...aFrame, id: 'aframe-sage-laundry', name: 'Sage laundry A-frame',
    body: { ...aFrame.body, w: 0.82, h: 0.105, rise: 0.915, plinth: 0.047 },
    roof: { ...aFrame.roof, rows: 8 },
    chibi: { ...aFrame.chibi, overhang: 0.063 },
    timber: { frame: false, beltHeight: 0.47 },
    colors: { wall: '#f7deb1', roof: '#647e55', roof2: '#6c845d', roof3: '#5e7650', roofEdge: '#425a3c',
      timber: '#86512e', timberDark: '#633c23', door: '#dc8480', doorLine: '#bd6464', pane: '#83aebc',
      chimney: '#a98a71', chimney2: '#c6a78a', cloth1: '#f4e6c8', cloth3: '#81b0c6', f1: '#eca19c', f2: '#e9b064' },
    door: { w: 0.232, h: 0.19, planks: 3, steps: 2, stepColor: 'wood' },
    windows: [{ face: 'front', y: 0.567, shape: 'round', r: 0.067 }, { face: 'back', y: 0.52, shape: 'round', r: 0.057 }],
    chimney: { x: 0.12, z: -0.2, above: 0.106, w: 0.096, square: true },
    extras: [
      { ...leftDormer, down: 0.258 },
      { type: 'roofLaundry', side: -1, across: 0.428, y: 0.365, from: -0.43, to: 0.43, cloths: ['cloth1', 'cloth3', 'cloth1'] },
      { type: 'lantern', u: 0.225, y: 0.315 },
      { type: 'wallPlanter', u: 0.241, y: 0.103, w: 0.191 },
      { type: 'flowers', at: [[-0.46, 0.23, 'f1'], [-0.41, 0.414, 'f2'], [-0.35, 0.47, 'f1'], [0.36, 0.43, 'f2']] },
    ],
    shadow: [1.18, 1.05],
  },
  'aframe-grey-birdhouse': {
    ...aFrame, id: 'aframe-grey-birdhouse', name: 'Grey birdhouse A-frame',
    colors: { wall: '#ecc477', roof: '#8b8278', roof2: '#92887f', roof3: '#81776e', roofEdge: '#63584f',
      timber: '#87522e', timberDark: '#633c24', door: '#507f9b', doorLine: '#365e77', pane: '#83a9b9',
      wood: '#ab7542', wood2: '#85542e', stone: '#b2a089', stone2: '#a79078', f1: '#e895a4', f2: '#e6ae57' },
    door: { w: 0.232, h: 0.207, planks: 3, steps: 2, knocker: true },
    windows: [
      { face: 'front', y: 0.58, shape: 'round', r: 0.067 },
      { face: 'left', u: 0.09, y: 0.19, shape: 'arch', w: 0.117, h: 0.108 },
      { face: 'back', y: 0.25, w: 0.15, h: 0.13 },
    ],
    extras: [
      leftDormer,
      { type: 'birdhouse', u: 0.258, y: 0.26 },
      { type: 'nameplate', u: -0.23, y: 0.235 },
      { type: 'barrel', at: [-0.245, 0.454] },
      { type: 'bushes', at: [[-0.368, -0.27, -0.4], [0.35, 0.23, 0.9]] },
      { type: 'flowers', at: [[-0.42, 0.23, 'f2'], [-0.42, -0.12, 'f1'], [0.35, 0.45, 'f1'], [0.39, 0.4, 'f2']] },
    ],
  },
}

// Keep the approved cottage intact for the square and inherit its shingle,
// door, flower-box window and chimney recipes at the eastern forest road.
const teal = HOUSE_STYLES['teal-flowerbox']
HOUSE_STYLES['acorn-cottage'] = {
  ...teal, id:'acorn-cottage',name:'Natsu and Momo’s acorn cottage',
  body:{...teal.body,h:.55},
  colors:{...teal.colors,roof:'#518472',roof2:'#689682',roof3:'#487868',roofEdge:'#3d6754',door:'#aa5433',curtain:'#ffc16a'},
  extras:[
    ...teal.extras.filter(e=>e.type==='bushes'||e.type==='flowers'),
    {type:'wallPlanter',u:.17,y:.136,w:.21},
    {type:'dormer',slope:1,x:.15,w:.20,h:.135,rise:.093,down:.255,arch:true},
    {type:'acornEaves'}
  ]
}

export const houseStyle = (s) => (typeof s === 'string' ? HOUSE_STYLES[s] : s)

// the body's measures + the canonical roof frame (ridge along x: A along the ridge, S across it)
export function houseDims(style) {
  const st = houseStyle(style), b = st.body, ridge = b.ridge || 'x'
  return { W: b.w, D: b.d, B: b.plinth ?? 0.05, H: b.h, top: (b.plinth ?? 0.05) + b.h, GH: b.rise, ridge,
    A: ridge === 'z' ? b.d : b.w, S: ridge === 'z' ? b.w : b.d, type: (st.roof && st.roof.type) || 'gable' }
}
// height of the roof plane (the rafters) over house point (x, z)
export function roofY(style, x, z) {
  const d = houseDims(style), a = d.ridge === 'z' ? z : x, s = d.ridge === 'z' ? x : z, k = d.GH / (d.S / 2)
  let y = d.top + d.GH - Math.abs(s) * k
  if (d.type === 'hip') y = Math.min(y, d.top + d.GH - Math.max(0, Math.abs(a) - Math.max(0, d.A / 2 - d.S / 2)) * k)
  return y
}
// chimney top (room units, the house's own frame), or null. Footprint data only; the game does not smoke these houses.
export function houseChimneyTop(style) {
  const st = houseStyle(style), c = st.chimney; if (!c || c.smoke === false) return null
  const d = houseDims(st); return [c.x, d.top + d.GH + (c.above ?? 0.2) + 0.035, c.z]
}
// footprint radius in world units at scale s: the walls + plinth, stretched toward the solid extras (laundry posts, barrel, chest,
// urn) but never by more than 0.12 room units. Not used by the game yet.
export function houseRadius(style, s = 1.25) {
  const st = houseStyle(style), d = houseDims(st), base = Math.max(d.W, d.D) / 2 + 0.08; let r = base
  for (const e of st.extras || []) { const pts = e.type === 'laundry' ? [e.from, e.to] : e.type === 'barrel' || e.type === 'chest' || e.type === 'urn' || e.type === 'woodpile' ? [e.at] : []
    for (const [x, z] of pts) r = Math.max(r, Math.min(Math.hypot(x, z) - 0.04, base + 0.12)) }
  return r * s + 0.05
}

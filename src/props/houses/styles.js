// Village house STYLES: plain data, one entry per house. buildHouse(id) (./buildHouse.js) turns an entry into a
// baked prop; nothing in here is geometry, so the game's data side (world/villageHouses.js: colliders, chimney smoke)
// can read it without pulling the art. How to add a house: ./README.md.
//
// Units are room units like every prop: y up, base on y = 0, the front door facing +z, x to the right as you face
// the door. Outdoors a house is scaled by HOME_S (1.25). Angles in radians.
//
// Style shape (every field but id / body is optional; see DEFAULTS in buildHouse.js for the rest):
//   archetype  'cottage' (box walls + gable or hip roof). Future: 'aframe', 'roundThatch', 'tower' (ARCHETYPES)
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
//              chest, laundry, barrel, dormer, weathervane
//   shadow     [w, d] contact shadow size
// Faces: 'front' (+z, the door side), 'back', 'left' (-x), 'right' (+x); u runs left-to-right as you face that wall.

export const HOUSE_STYLES = {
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
// where the chimney smoke starts (room units, the house's own frame), or null
export function houseChimneyTop(style) {
  const st = houseStyle(style), c = st.chimney; if (!c || c.smoke === false) return null
  const d = houseDims(st); return [c.x, d.top + d.GH + (c.above ?? 0.2) + 0.035, c.z]
}
// collider radius in world units at scale s: the walls + plinth, stretched toward the solid extras (laundry posts, barrel, chest,
// urn) but never by more than 0.12 room units, so she walks round the house and its posts without a huge dead zone
export function houseRadius(style, s = 1.25) {
  const st = houseStyle(style), d = houseDims(st), base = Math.max(d.W, d.D) / 2 + 0.08; let r = base
  for (const e of st.extras || []) { const pts = e.type === 'laundry' ? [e.from, e.to] : e.type === 'barrel' || e.type === 'chest' || e.type === 'urn' ? [e.at] : []
    for (const [x, z] of pts) r = Math.max(r, Math.min(Math.hypot(x, z) - 0.04, base + 0.12)) }
  return r * s + 0.05
}

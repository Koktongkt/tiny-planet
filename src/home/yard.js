// Her home yard, as data: where the cottage, trees, entrance, garden fence and bench sit around Home (HOUSES[0]).
// House frame, world units: +x is to the right as you face the front door, +z points out of the door, origin at the
// house centre. Props are placed at HOME_S (room units -> world, the same scale as her interior). Pure data (no three
// meshes), so the startup chunk can use it for colliders / bench / garden beds while the art loads lazily
// (home/Exterior.jsx). Edit a number here and everything that depends on it (art, colliders, prompts) follows.
export const HOME_S = 1.25
export const COTTAGE = { chimney: { phi: -50, r: 0.3 } } // cottage opts shared with the smoke
export const YARD = {
  houseR: 0.7, // collider radius (the bulging walls + entrance bushes)
  doorZ: 0.45, outZ: 1.0, // 'Go inside' prompt point; where she steps out to
  trees: [{ x: -0.82, z: -0.56, seed: 1, crown: 0.33 }, { x: 0.86, z: -0.46, seed: 2.3, crown: 0.3 }],
  // her workbench (x, z, yaw): far left, back against the fence, looking over the beds; where she stands to use it
  bench: [-1.95, -0.25, 1.1], benchStand: [-1.53, -0.2], yardView: [1.28, 0.05], // yardView: ?at=home starts beside it, so the measured view stays put
  mailbox: [0.5, 2.12], // the letterbox is just outside the front gate
  stones: [[0.02, 0.98, 0.2], [-0.08, 1.18, -0.4], [0.05, 1.39, 0.9], [-0.04, 1.6, 0.3], [0.03, 2.07, 1.4]],
  // the crop corner: a stone path from the front path to the beds, a watering can, flowering bushes at the bed corners
  gardenStones: [[-0.42, 1.2, 0.6], [-0.72, 1.24, -0.3], [-1.0, 1.16, 1.1]],
  gardenCan: [-0.7, 0.98, -0.6], scarecrow: [-1.24, -0.36, 0.1],
  // x, z, scale, yaw. Two flank the garden rock. Three curl outside the crop-side fence,
  // leaving the swing of the gate, mailbox and Pip's side open.
  gardenBushes: [[-2.02, 0.55, 0.86, 1.14], [-1.68, 1.08, 0.8, 0.48],
    [-1.08, 1.91, 0.69, -0.48], [-0.85, 2.04, 0.96, 0.12], [-0.58, 2.02, 0.78, 0.55]],
  // Pip's dog house: right of the cottage, set back from the fence, turned a little toward the house and the path
  dogHouse: { x: 1.2, z: 0.52, yaw: -0.55, bowlX: -0.18, bowlZ: 0.38 }, // bowl: room units in the dog house's frame (front-left of its door)
  rocks: [[1.32, 1.18, 0.4], [-0.62, 0.32, 2.1], [0.35, -0.75, 1], [-1.85, 0.9, 0.5]],
  sprouts: [[-2.07, 0.39], [-2.02, 0.32], [-1.48, 1.16], [-1.2, 1.81], [-1.26, 1.89], [-0.5, 2.17], [1.18, 1.11]],
  // the yard fence: an oval round the house, trees, bench and crop beds, the gate in front on the stepping stones (x = 0)
  fence: { cx: -0.3, cz: 0.25, rx: 2.0, rz: 1.6, gateW: 0.52, seg: 0.45 },
}
// 2 x 3 beds in the yard, left of the house, 0.36 apart (Stage B plots: systems/World3D.jsx, the lawn keeps tufts off them)
export const GARDEN_BEDS = [[-1.06, 0.02], [-1.42, 0.02], [-1.06, 0.38], [-1.42, 0.38], [-1.06, 0.74], [-1.42, 0.74]]
// the oval's point at parameter t (t = 0 is straight out front of its centre, increasing toward +x)
const ovalAt = (f, t) => [f.cx + f.rx * Math.sin(t), f.cz + f.rz * Math.cos(t)]
// the gate: centred where the oval crosses x = 0 in front; returns its two posts' ends + the parameter span it leaves open
export function yardGate(f = YARD.fence) {
  const t0 = Math.asin(-f.cx / f.rx), dt = f.gateW / 2 / Math.hypot(f.rx * Math.cos(t0), f.rz * Math.sin(t0))
  return { t0, dt, a: ovalAt(f, t0 - dt), b: ovalAt(f, t0 + dt), c: ovalAt(f, t0) }
}
// fence runs [[x0, z0], [x1, z1]] (straight chords ~seg long) round the oval, leaving the gate open
export function fenceRuns(f = YARD.fence) {
  const { t0, dt } = yardGate(f), span = Math.PI * 2 - 2 * dt, n = Math.ceil(span * (f.rx + f.rz) / 2 / f.seg), out = []
  for (let i = 0; i < n; i++) out.push([ovalAt(f, t0 + dt + span * i / n), ovalAt(f, t0 + dt + span * (i + 1) / n)])
  return out
}
// the workbench's footprint: two circles under the top and a small one for the stool (props/items/lane.js 'workbench')
function benchCircles() {
  const [x, z, yaw] = YARD.bench, c = Math.cos(yaw), s = Math.sin(yaw)
  return [[-0.12, 0, 0.13], [0.12, 0, 0.13], [-0.044, 0.238, 0.05]].map(([u, v, r]) => [x + u * c + v * s, z - u * s + v * c, r])
}
// The yard as the planet's seeded scatter has always seen it: the scarecrow's first spot, and no bench. Keep it, or every later
// placement on the planet moves (App.jsx OLD_COLLIDERS). What is solid in the game is yardColliders().
export const scatterYard = () => yardColliders(true, [[-1.37, -0.16, 0.09]])
// circle colliders (house frame x, z, radius in world units): the house, tree trunks, fence posts every ~0.12
export function yardColliders(includeFence = true, garden = [[YARD.scarecrow[0], YARD.scarecrow[1], 0.09], ...benchCircles()]) {
  const c = [[0, 0, YARD.houseR], ...YARD.trees.map(t => [t.x, t.z, 0.13]), [YARD.dogHouse.x, YARD.dogHouse.z, 0.24], ...garden]
  if (includeFence) for (const [[x0, z0], [x1, z1]] of fenceRuns()) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.12)); for (let i = 0; i <= n; i++) c.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0.045]) }
  return c
}
// chimney top, house frame (for the smoke): cottage room units * HOME_S (exterior.js chimneyTop, default wall height)
export const CHIMNEY_TOP = (() => { const { phi, r } = COTTAGE.chimney, d = Math.PI / 180; return [Math.sin(phi * d) * r * HOME_S, 1.12 * HOME_S, -Math.cos(phi * d) * r * HOME_S] })()
// Pip's food bowl in the house frame (world units), from the dog house's spot and turn: where she feeds him (pets/Dog.jsx)
export const DOG_BOWL = (() => { const d = YARD.dogHouse, c = Math.cos(d.yaw), s = Math.sin(d.yaw)
  return { x: d.x + HOME_S * (d.bowlX * c + d.bowlZ * s), z: d.z + HOME_S * (-d.bowlX * s + d.bowlZ * c), yaw: d.yaw } })()

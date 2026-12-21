// The north wood: the camphor forest grown up the north lawn toward Keepers' Peak, with its two flanks filled in
// (KT picked step 3 of the north-lawn ladder and the flank circles, 21 December 2026; docs/camphor-forest.md).
// Pure placement. Every layer has its own seed and runs after the approved passes, so nothing already in the forest
// moves (tests/unit/north-wood.test.mjs). Only camphors grow here: App.jsx clears the other wild trees from this
// ground after the seeded scatter. Coordinates are east/north world units on the forest's tangent plane (the frame of
// forestGround.js), mapped onto the sphere by surface distance because the wood reaches past forestPoint's range.
// ?northwood=0 turns the whole wood off, for before-and-after checks.
import { Vector3, CatmullRomCurve3 } from 'three'
import { R, height, waterAt, pathDir, distToCurve, zv, ZONES } from '../world.js'
import { region } from './regions.js'
import { outsideGrove } from './peakLayout.js'
import { nearTrail, summit } from './keeperTrail.js'
import { forestEdge } from './forestGround.js'
import { HOUSES, onHouse } from './village.js'
import { OLD_WORLD } from './flag.js'
import { TREES_OLD } from './treeFlag.js'
import { mulberry32 } from './scatter.js'
import { forestRounds, umePlan, momoPlan } from '../npc/forestDays.js'

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
export const northWood = !OLD_WORLD && !TREES_OLD && q.get('northwood') !== '0'

const { x, y, z } = region('forest')
const centre = new Vector3(x, y, z).normalize(), east = new Vector3(0, 1, 0).cross(centre).normalize(), north = centre.clone().cross(east)
export const at = (u, v) => { const d = Math.hypot(u, v) / R; return d < 1e-9 ? centre.clone() : centre.clone().multiplyScalar(Math.cos(d)).addScaledVector(east, Math.sin(d) * u / (d * R)).addScaledVector(north, Math.sin(d) * v / (d * R)).normalize() }
export const uvOf = n => { const d = Math.acos(Math.min(1, centre.dot(n) / n.length())) * R, a = east.dot(n), b = north.dot(n), l = Math.hypot(a, b) || 1; return [d * a / l, d * b / l] }
const far = (a, b, d) => a.distanceToSquared(b) >= (d / R) ** 2
const giant = zv(ZONES.giant)
const [gu, gv] = uvOf(giant), [su, sv] = uvOf(summit)

// ---- the ground: the step 3 lobe over the oval's north half, plus the west and east flanks ----
const lobe = (u, v) => v < 2 ? 2 : ((u + 1.2) / 7.25) ** 2 + ((v - 2) / 11.2) ** 2
const westFlank = (u, v) => ((u + 6.6) / 1.8) ** 2 + ((v - 2.2) / 2.8) ** 2
const eastFlank = (u, v) => ((u - 5.4) / 1.5) ** 2 + ((v - 1.6) / 2.3) ** 2
/** < 1 inside the north wood's ground (2 when it is off or far away). Also paints the moss floor (zones.jsx). */
export function northEdge(n) {
  if (!northWood || centre.dot(n) < .2) return 2
  const [u, v] = uvOf(n)
  return Math.min(lobe(u, v), westFlank(u, v), eastFlank(u, v))
}
/** the north wood's ground outside today's oval: where its own layers grow and other wild trees are cleared */
export const inNorthGround = (n, slack = 1) => northEdge(n) < slack && forestEdge(n, R) >= 1
/** for the player and the camera: is she in or beside the north wood */
export const nearNorthWood = n => northEdge(n) < 1.25

// ---- paths: the shrine lane up the glade, and a loop either side of it (KT: option B plus the east loop) ----
const tau = Math.PI * 2
const ROAD = Array.from({ length: 1440 }, (_, i) => pathDir(i / 1440 * tau).normalize())
const onRoad = (u, v) => { const p = at(u, v); return ROAD.reduce((b, r) => r.distanceToSquared(p) < b.distanceToSquared(p) ? r : b).clone() }
const KNOT = [-2.05, 5.4] // where both loops leave the lane
const curve = pts => new CatmullRomCurve3(pts.map(p => Array.isArray(p) ? at(...p) : p))
export const northWalks = northWood ? [
  // from the road north of the sacred camphor, between two old trunks, up the glade to a clearing under the shrine
  curve([onRoad(-1.86, 3.33), [-1.79, 4.27], KNOT, [-1.75, 6.6], [-2.15, 8], [-1.7, 9.7], [-1.55, 11.2]]),
  // the west loop rejoins the road past the edge ring
  curve([KNOT, [-3.6, 6.9], [-5.3, 7], [-6.6, 6], [-7, 4.4], [-6.5, 2.9], onRoad(-5.9, 1.3)]),
  // the east loop passes behind the Hidden Court and comes out across the road from the children's door
  curve([KNOT, [-.3, 6.4], [1.5, 7], [3.2, 7.1], [4.6, 6.3], [5.1, 4.8], [5, 3.4], onRoad(4.65, 2.25)]),
] : []
const walkLine = northWalks.flatMap(c => c.getSpacedPoints(Math.ceil(c.getLength() * R / .12)).map(p => p.normalize()))
export const nearNorthWalk = (n, d) => walkLine.length > 0 && centre.dot(n) > .2 && walkLine.some(p => p.distanceToSquared(n) < (d / R) ** 2)
export const SHRINE_CLEARING = at(-1.5, 10.6)
/** the middle of the north wood, for distance culling of the forest layers (zones.jsx Cull `also`) */
export const NORTH_CENTRE = at(-1, 7.2)

// ---- fixed pieces: two fallen logs (solid, sittable), their mushroom colonies, two firefly pockets ----
export const northTimber = northWood ? [[-4.05, 7.75, -4.8, 7.9, .1], [2.2, 6.3, 2.95, 6.08, .094]]
  .map(([a, b, c, d, r]) => ({ a: at(a, b), b: at(c, d), r })) : []
export const northLogBlocks = northTimber.flatMap(({ a, b, r }) => {
  const steps = Math.ceil(a.angleTo(b) * R / (1.4 * r))
  return Array.from({ length: steps + 1 }, (_, i) => ({ n: a.clone().lerp(b, i / steps).normalize(), r: r / R, what: 'camphorLog' }))
})
export const northCaps = northWood ? [at(-4.92, 7.62), at(3.12, 6.28)] : []
export const northFireflies = northWood ? [SHRINE_CLEARING, at(-2.9, 6.25)] : []

// ---- shared clearances ----
const slope = n => { const [u, v] = uvOf(n), e = .25, h = (a, b) => height(at(a, b))
  return Math.hypot(h(u + e, v) - h(u - e, v), h(u, v + e) - h(u, v - e)) / (2 * e) }
const keep = ['peak', 'cliff', 'terraces'].map(id => { const g = region(id); return { c: new Vector3(g.x, g.y, g.z).normalize(), r: g.r + .6 / R } })
const door9 = HOUSES[9] && [onHouse(9, 0, .52), onRoad(4.78, 1.4)]
// the children's door to the road stays open: distance (units) from the walk between them
const doorGap = n => { if (!door9) return 9; const [a, b] = door9.map(uvOf), [u, v] = uvOf(n), dx = b[0] - a[0], dy = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(u - a[0] - t * dx, v - a[1] - t * dy) }
const gladeGap = n => { const [u, v] = uvOf(n), dx = su - gu, dy = sv - gv; return v < gv + 1 ? 9 : Math.abs((u - gu) * dy - (v - gv) * dx) / Math.hypot(dx, dy) }
const STOPS = [forestRounds, umePlan, momoPlan].flatMap(plan => Object.values(plan).flat().map(stop => stop.n))
/** o: clearances in world units. ctx: { spots, solid } (gathering spots, the non-tree blockers) */
function clear(n, o, ctx) {
  if (!inNorthGround(n) || waterAt(n) || !outsideGrove(n) || nearTrail(n, o.trail)) return false
  if (nearNorthWalk(n, o.walk) || distToCurve(n, pathDir, 300) * R < o.road || gladeGap(n) < o.glade) return false
  if (!far(n, giant, 2.18) || !HOUSES.every(h => far(n, h, o.house)) || doorGap(n) < o.door) return false
  if (!keep.every(p => p.c.angleTo(n) > p.r) || !northLogBlocks.every(b => far(n, b.n, b.r * R + o.log))) return false
  if (!STOPS.every(p => far(n, p, o.stop)) || !ctx.spots.every(p => far(n, p.n, o.spot) && (!p.stand || far(n, p.stand, o.spot)))) return false
  if (!ctx.solid.every(b => far(n, b.n, (b.hw === undefined ? b.r * R : Math.hypot(b.hw, b.hd)) + o.solid))) return false
  return slope(n) <= .33
}
const BOUNDS = { u0: -8.6, u1: 6.9, v0: -.8, v1: 13.3 }
const sample = rng => at(BOUNDS.u0 + rng() * (BOUNDS.u1 - BOUNDS.u0), BOUNDS.v0 + rng() * (BOUNDS.v1 - BOUNDS.v0))

/** big camphors and saplings, [{ n, s, spin, role: 'edge' | 'sapling' }] (the shape denseTrees returns).
 *  trees: every trunk already standing (after the clearing); ctx as clear() */
export function northTrees(trees, ctx) {
  if (!northWood) return []
  const rng = mulberry32(20261230), out = [], others = trees.map(t => t.n)
  const spaced = (n, d) => others.every(o => far(n, o, Math.min(d, .75))) && out.every(t => far(n, t.n, t.role === 'sapling' ? .6 : d))
  const big = { walk: .62, road: .62, trail: .5, glade: 1.35, house: 1.05, door: .7, log: .35, stop: .5, spot: .45, solid: .3 }
  const sap = { walk: .5, road: .55, trail: .4, glade: 1.0, house: 1.05, door: .6, log: .3, stop: .45, spot: .45, solid: .25 }
  for (let i = 0; i < 9000; i++) {
    const n = sample(rng), s = .9 + rng() * .32, spin = rng() * tau
    if (!inNorthGround(n) || !spaced(n, .88) || !clear(n, big, ctx)) continue
    out.push({ n, s, spin, role: 'edge' })
  }
  for (let i = 0; i < 4000; i++) {
    const n = sample(rng), s = .4 + rng() * .16, spin = rng() * tau, keepIt = rng() < .3
    if (!keepIt || !inNorthGround(n) || !spaced(n, .62) || !clear(n, sap, ctx)) continue
    out.push({ n, s, spin, role: 'sapling' })
  }
  return out
}

/** eye-level clumps of the existing plants, [{ id, n, s }] (the shape denseUnderstory returns) */
export function northUnderstory(trees, ctx) {
  if (!northWood) return []
  const rng = mulberry32(20261231), out = [], o = { walk: .33, road: .45, trail: .3, glade: 0, house: 1.04, door: .5, log: .08, stop: .35, spot: .36, solid: .08 }
  const trunk = n => trees.some(t => !far(n, t.n, t.role === 'sapling' ? .26 : .3))
  for (let u = BOUNDS.u0; u <= BOUNDS.u1; u += .43) for (let v = BOUNDS.v0; v <= BOUNDS.v1; v += .43) { // a wider grid than the forest's .36: the open north ground clears less, so this matches its 8 clumps per square unit
    const c = at(u + (rng() - .5) * .3, v + (rng() - .5) * .3)
    if (!inNorthGround(c) || trunk(c) || !clear(c, o, ctx)) { rng(); rng(); continue }
    const roll = rng(), k = 3 + Math.floor(rng() * 3)
    for (let j = 0; j < k; j++) {
      const n = j ? at(u + (rng() - .5) * .5, v + (rng() - .5) * .5) : c
      if (j && (!inNorthGround(n) || trunk(n) || !clear(n, o, ctx))) continue
      const id = roll < .45 ? (j === 0 ? (rng() < .18 ? 'vegFlowerBush' : 'vegBush') : rng() < .55 ? 'vegFern' : 'vegTallGrass')
        : rng() < .7 ? 'vegFern' : 'vegTallGrass'
      out.push({ id, n, s: id === 'vegBush' || id === 'vegFlowerBush' ? 1.35 + rng() * .55 : 1.05 + rng() * .4 })
    }
  }
  return out
}

/** shallow mossy stone faces beside the new paths and round the new trunks, [{ n, a, size }] (as floorPockets) */
const pocketCache = new WeakMap()
export function northPockets(trees, ctx) {
  if (!northWood) return []
  if (pocketCache.has(trees)) return pocketCache.get(trees)
  const rng = mulberry32(20261232), pockets = [], o = { walk: .53, road: .55, trail: .4, glade: 0, house: 1.19, door: .6, log: .31, stop: .45, spot: .4, solid: .31 }
  const tryBank = (n, a) => {
    if (!clear(n, o, ctx) || trees.some(t => !far(n, t.n, .35)) || pockets.some(p => !far(n, p.n, .75))) return false
    pockets.push({ n, a, size: .102 + .058 * rng() }); return true
  }
  for (const c of northWalks) {
    const count = Math.ceil(c.getLength() * R / 1.1)
    for (let i = 0; i < count; i++) {
      const t = (i + .2 + .6 * rng()) / count, n = c.getPointAt(t).normalize(), side = c.getTangentAt(t).cross(n).normalize()
      for (const sign of [1, -1]) if (tryBank(n.clone().addScaledVector(side, sign * (i % 2 ? 1 : -1) * (.56 + .19 * rng()) / R).normalize(), rng() * tau)) break
    }
  }
  for (const { n } of trees) {
    if (!inNorthGround(n)) continue
    const a = rng() * tau, [u0, v0] = uvOf(n)
    for (let j = 0; j < 4; j++) { const d = .4 + .17 * rng(), b = a + j * 1.57; if (tryBank(at(u0 + d * Math.cos(b), v0 + d * Math.sin(b)), b)) break }
  }
  pocketCache.set(trees, pockets)
  return pockets
}

/** the forest's small fern fans at the uphill rim of each stone, and low arcs of plants at the foot of each new
 *  camphor (as vegLayer.js does for the grove), [{ id, n, s }] for the dense list. touch: two fronds, not three */
export function northFronds(trees, pockets, ctx, touch) {
  if (!northWood) return []
  const rng = mulberry32(20261234), out = [], o = { walk: .26, road: .4, trail: .3, glade: 0, house: 1.04, door: .5, log: .04, stop: .3, spot: .3, solid: .04 }
  for (const { n, a, size } of pockets) for (let j = 0; j < (touch ? 2 : 3); j++) {
    const [u0, v0] = uvOf(n), d = size + .028 + j * .016, b = a + 1.7 + j * .82, p = at(u0 + d * Math.cos(b), v0 + d * Math.sin(b))
    if (clear(p, o, ctx)) out.push({ id: 'vegFern', n: p, s: [.81, .64, .55][j] })
  }
  for (const t of trees) {
    if (t.role === 'sapling') continue
    const a = rng() * tau, [u0, v0] = uvOf(t.n)
    for (let i = 0; i < 7; i++) {
      const shrub = i === 0 || i === 3, d = shrub ? .32 : .42 + .14 * rng(), b = a + i * .46, p = at(u0 + d * Math.cos(b), v0 + d * Math.sin(b))
      if (clear(p, { ...o, walk: shrub ? .49 : .32 }, ctx)) out.push({ id: shrub ? 'vegBush' : i % 2 ? 'vegFern' : 'vegTallGrass', n: p, s: shrub ? 1.24 : 1.14 })
    }
  }
  return out
}

/** crown-only puffs between neighbouring crowns, at least one of the pair a new tree; clear of today's fillers */
export function northFillers(old, added, oldFill) {
  if (!northWood) return []
  const rng = mulberry32(20261233), out = [], big = [...old, ...added].filter(t => t.role !== 'sapling'), fresh = new Set(added)
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
    const a = big[i], b = big[j], d = a.n.angleTo(b.n) * R
    if (!fresh.has(a) && !fresh.has(b) || d < 1.35 || d > 2.7) continue
    const n = a.n.clone().add(b.n).normalize()
    if (!far(n, giant, 2.3) || [...oldFill, ...out].some(f => !far(n, f.n, 1.05)) || big.some(t => !far(n, t.n, .62))) continue
    const s = .62 + rng() * .2, top = (a.s + b.s) / 2
    out.push({ n, s, lift: (top - s) * 1.15 + .15 + rng() * .2, spin: rng() * tau })
  }
  return out
}

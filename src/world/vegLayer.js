// The world's wild plants, placed in one pass (pure: no React, no rendering). Every plant is a house-style kit plant
// (src/art/vegetation): short grass, tall grass, fern, bush, flowering bush, wildflower. Regions pick their mix from
// PRESETS; each plant gets a uniform size, a turn, a slight brightness shift (wildflowers: a petal colour) and one of a
// few pre-built variants (leaf / flower counts). Uses its OWN seeded random generator, so nothing else on the planet
// moves. The world supplies its filters and shapes through `env` (see buildVeg); VegLayer.jsx draws the result.
import * as THREE from 'three'
import { PLANT_KIND, PLANT_PALETTE } from '../art/vegetation/kit.js'
import { mulberry32, regionOf } from './scatter.js'
export { mulberry32, regionOf }


const mix = (grass, tall, fern, bush, flBush, flower) => ({ vegGrass: grass, vegTallGrass: tall, vegFern: fern, vegBush: bush, vegFlowerBush: flBush, vegFlower: flower })
const FL = PLANT_PALETTE.flower // cream, yellow, pink, lilac, peach, sky
const even = FL.map(c => [c, 1]), meadowFl = FL.map((c, i) => [c, [1, 2, 2, 2, 1, 1][i]])
const P = (dens, m, flowers = even) => ({ dens, mix: m, flowers })
// dens scales how many plants a lawn patch gets; mix is each plant type's share (sums to 1)
export const PRESETS = {
  default: P(1, mix(0.55, 0.10, 0.05, 0.05, 0.03, 0.22)),
  village: P(0.8, mix(0.50, 0.05, 0, 0.10, 0.10, 0.25)),
  forest: P(1.2, mix(0.25, 0.10, 0.50, 0.10, 0, 0.05)),
  meadow: P(1.3, mix(0.35, 0.10, 0, 0.03, 0.02, 0.50), meadowFl),
  lake: P(0.6, mix(0.55, 0.35, 0, 0.05, 0, 0.05)),
  terraces: P(0.7, mix(0.60, 0.20, 0.05, 0.05, 0, 0.10)),
  peak: P(0.4, mix(0.90, 0, 0, 0.05, 0, 0.05)),
  verge: P(1, mix(0.20, 0.55, 0.05, 0.15, 0.05, 0)),
}
Object.assign(PRESETS, { giant: PRESETS.forest, mills: PRESETS.meadow, ruins: PRESETS.lake, museum: PRESETS.lake, harbour: PRESETS.lake, cliff: PRESETS.peak })

// pre-built shapes per plant (kit opts); phones use the first only
export const VARIANTS = { vegGrass: [{ leaves: 3 }, { leaves: 4 }], vegFlower: [{ leaves: 1 }, { leaves: 2 }], others: [{}] }
const variantsOf = (id) => VARIANTS[id] || VARIANTS.others
export const SWAY = { vegGrass: 1.4, vegTallGrass: 1.4, vegFern: 1, vegBush: 0.35, vegFlowerBush: 0.35, vegFlower: 1.6 }
const LIFT = { vegBush: -0.01, vegFlowerBush: -0.01 }

const pick = (rng, weights) => { let t = rng() * weights.reduce((a, [, w]) => a + w, 0); for (const [k, w] of weights) { t -= w; if (t <= 0) return k } return weights[weights.length - 1][0] }

/**
 * env: { seed, touch, dens (world DENS), LAWN (lawn amount, 1 = today's tuft count), K, R, regions, place(n, lift, spin),
 *        around(c, d, b), busy(n) (patch centres), clear(n) (each plant: path, bridge, water, yard, beds),
 *        verge: { pick(rng) -> n | null (a spot on a path / river verge), ok(n) }, trees: Vector3[],
 *        houses: [{ n, wall(x, z) -> Vector3, own (her cottage: skipped) }], solid(n) (inside a house / mill / zone prop), VERGE (verge amount, 1 = edgeveg's count; default 1) }
 * returns [{ id, variant, opts, kind, petals, sway, items: [{ pos, q, n, s, c }] }]
 */
export function buildVeg(env) {
  const rng = mulberry32(env.seed), sets = new Map(), _c = new THREE.Color()
  const dirR = () => { const u = rng() * 2 - 1, t = rng() * Math.PI * 2, r = Math.sqrt(1 - u * u); return new THREE.Vector3(r * Math.cos(t), u, r * Math.sin(t)) }
  const add = (id, n, preset, rngSource = rng, scale = 1, lift = 0, planted = false) => {
    const vs = variantsOf(id), choice = env.touch && !planted ? 0 : rngSource(), variant = env.touch ? 0 : Math.floor(choice * vs.length), key = id + '|' + variant
    let set = sets.get(key); if (!set) sets.set(key, set = { id, variant, opts: vs[variant], kind: PLANT_KIND[id], petals: id === 'vegFlower', sway: SWAY[id], items: [] })
    const s = 0.8 + rngSource() * 0.45, yaw = rngSource() * Math.PI * 2, b = 0.92 + rngSource() * 0.16
    const c = id === 'vegFlower' ? new THREE.Color(pick(rngSource, preset.flowers)) : _c.setScalar(b).clone()
    const item = { ...env.place(n, (LIFT[id] || 0)+lift, yaw), s: s*scale, c }
    if (planted) item.planted = true
    set.items.push(item)
  }
  const plantOf = (preset) => pick(rng, Object.entries(preset.mix))
  const ok = (n) => env.clear(n) && !(env.solid && env.solid(n)) // every lawn plant, not just its patch centre
  // lawn: clumps with bare ground between them
  const patches = Math.round(750 * env.dens * (env.touch ? 0.52 : 0.62) * env.LAWN)
  for (let i = 0; i < patches; i++) {
    const c = dirR(); if (env.busy(c)) continue
    const preset = PRESETS[regionOf(c, env.regions)], k = Math.round((6 + rng() * 13) * preset.dens), sp = (0.03 + rng() * 0.05) * env.K
    for (let j = 0; j < k; j++) { const n = env.around(c, Math.sqrt(rng()) * sp, rng() * Math.PI * 2); if (ok(n)) add(plantOf(preset), n, preset) }
  }
  // path and river verges
  const verges = Math.round(1300 * env.dens * (env.touch ? 0.42 : 1) * (env.VERGE ?? 1))
  for (let i = 0; i < verges; i++) {
    const pick = env.verge.pick(rng)
    if (!pick) continue
    const n = pick.dry ? pick.n : pick
    if (env.solid && env.solid(n)) continue
    // Shorten the dry approach to the village bridge. Both grass recipes
    // take the same number of draws, preserving the river and later sites.
    const id = plantOf(PRESETS.verge)
    if (pick.dry && id === 'vegTallGrass') add('vegGrass', n, PRESETS.verge, rng, .78)
    else add(id, n, PRESETS.verge)
  }
  // Mark only the original lawn and verge scatter. Wait until after thinning to
  // remove it, or a changed shrub here would move the skip to another region.
  if (env.villageVerge) for (const set of sets.values()) {
    for (const item of set.items) if (!env.villageVerge.keep(item.n)) item.covered = true
  }
  // ferns at tree feet
  for (const t of env.trees) { if (rng() < 0.35) continue; const k = 1 + Math.floor(rng() * 3)
    for (let j = 0; j < k; j++) { const n = env.around(t, (0.12 + rng() * 0.2) / env.R, rng() * Math.PI * 2); if (env.verge.ok(n) && !(env.solid && env.solid(n))) add('vegFern', n, PRESETS.forest) } }
  // bushes hugging house walls (edgeveg's spots)
  env.houses.forEach((h, i) => { if (h.own) return; const w = 0.55 + (i % 3) * 0.1 // her cottage: its yard props hug its walls
    for (const [x, z] of [[-w / 2 - 0.07, -0.18], [w / 2 + 0.07, 0.12], [-w / 2 - 0.06, 0.15], [w / 2 + 0.08, -0.2], [-0.24, -0.33], [0.2, -0.32], [w / 2 - 0.05, 0.36]]) {
      if (rng() < 0.25) continue; const n = h.wall(x, z); add(rng() < 0.5 ? 'vegBush' : 'vegFlowerBush', n, PRESETS.village) } })
  // The low bank follows each cove's own waterline. All three ground
  // recipes share the river's batches, with cream and yellow flowers here.
  if (env.lakeBank) {
    const bank = mulberry32(1306), flowers = { flowers: even.slice(0, 2) }
    for (const p of env.lakeBank.plants) if (env.lakeBank.ok(p.n)) add(p.id, p.n, flowers, bank, p.s, p.lift, true)
  }
  // Keep fern clusters tied to the final camphors, independent of world scatter.
  if (env.grove) {
    const rngWood = mulberry32(161216), thicket = mulberry32(9539)
    for (const tree of env.grove) {
      // A second seed keeps the approved fern positions and other biomes stable.
      const sweep=thicket()*Math.PI*2
      for(let i=0;i<6;i++){
        const n=env.around(tree.n,(.33+thicket()*.29)/env.R,sweep+i*.5)
        const shrub=i<2 && tree.s>1
        if(env.woodClear?.(n,shrub) && env.verge.ok(n))
          add(shrub?'vegBush':i%2?'vegTallGrass':'vegFern',n,PRESETS.forest,thicket)
      }
      const a = rngWood()*Math.PI*2
      for (let i=0;i<3;i++) {
        const n = env.around(tree.n,(.32+rngWood()*.19)/env.R,a+i*.54)
        if (env.verge.ok(n)) add('vegFern',n,PRESETS.forest,rngWood)
      }
    }
  }
  // Use the existing instanced plants in low arcs at the base of the camphors.
  // This separate pass leaves all previous variants and positions untouched.
  if(env.grove && env.understory){
    const leaves=mulberry32(171216)
    for(const tree of env.grove){
      const a=leaves()*2*Math.PI
      for(let i=0;i<7;i++){
        const shrub=i===0||i===3
        const n=env.around(tree.n,(shrub ? .32 : .42+.14*leaves())/env.R,a+i*.46)
        if(!env.understory(n,shrub))continue
        add(shrub?'vegBush':i%2?'vegFern':'vegTallGrass',n,PRESETS.forest,leaves,shrub?1.24:1.14)
      }
    }
  }
  // Small fern fans at the uphill rim of the stones. Keep the same seed
  // and the same anchor points on phones, skipping only the third frond.
  const fronds=mulberry32(9428)
  for(const {n,a,size} of env.pockets || []){
    for(let j=0;j<(env.touch?2:3);j++){
      const base=env.around(n,(size+.028+j*.016)/env.R,a+1.7+j*.82)
      if(env.understory(base,false))add('vegFern',base,PRESETS.forest,fronds,[.81,.64,.55][j])
    }
  }
  // The forest's eye-level clumps (forestDensity.js): own seed, after every approved pass.
  if (env.dense) { const study = mulberry32(20261223); for (const p of env.dense) add(p.id, p.n, PRESETS.forest, study, p.s) }
  // the river's bank pockets (bankPlants.js): own seed
  if (env.bankPlants) {
    const upstream = mulberry32(301227)
    let outlet = mulberry32(2413)
    for (const p of env.bankPlants) {
      if (p.resume) {
        // In the original bank stream each plant drew scale, turn and tint,
        // plus a desktop variant and an extra colour for each flower.
        const [plants, flowers] = p.resume
        outlet = mulberry32(2413 + (plants * (env.touch ? 3 : 4) + flowers) * 0x6d2b79f5)
      }
      add(p.id, p.n, PRESETS.lake, p.planted ? upstream : outlet, p.s, p.lift, p.planted)
    }
  }
  // the sea coast's pockets (coastLife.js): own seed
  if (env.coastPlants) { const coast = mulberry32(2513); for (const p of env.coastPlants) add(p.id, p.n, PRESETS.meadow, coast, p.s, p.lift) }
  // the birch grove's ferns and grass (birchGrove.js): own seed
  if (env.grovePlants) { const birch = mulberry32(2612); for (const p of env.grovePlants) add(p.id, p.n, PRESETS.forest, birch, p.s) }
  // the apple orchard's grass (orchardFlora.js): own seed
  if (env.orchardPlants) { const apple = mulberry32(2712); for (const p of env.orchardPlants) add(p.id, p.n, PRESETS.meadow, apple, p.s, 0, true) }
  if (env.villageVerge) {
    const lane = mulberry32(301226), cream = { flowers: [[FL[0], 1]] }
    for (const p of env.villageVerge.items) if (ok(p.n)) add(p.id, p.n, cream, lane, p.s, 0, true)
    for (const p of env.bridgeFlowers || []) if (ok(p.n)) add(p.id, p.n, cream, lane, p.s, 0, true)
  }
  // the toadstool glade's ferns and grass (gladeFlora.js): own seed
  if (env.gladePlants) { const glade = mulberry32(2713); for (const p of env.gladePlants) add(p.id, p.n, PRESETS.forest, glade, p.s) }
  // the heather rocks' ferns and grass (heatherFlora.js): own seed
  if (env.heathPlants) { const heath = mulberry32(2714); for (const p of env.heathPlants) add(p.id, p.n, PRESETS.forest, heath, p.s) }
  if(env.railPlants){
    const railSeed=mulberry32(6589)
    for(const p of env.railPlants)add(p.id,p.n,PRESETS.verge,railSeed,p.s,p.lift)
  }
  return [...sets.values()]
}

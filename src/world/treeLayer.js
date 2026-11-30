// The world's wild trees, placed by region (pure and synchronous: colliders need them at module load). Uses its OWN
// seeded generator, so nothing else on the planet moves. Each region gets the trees that belong there (TREE_PLAN);
// the in-between lawns get groves of 3–7 with open ground between them. The forest's camphors and the giant tree keep
// their own positions (zones.jsx) and are not in `wild`. Kinds are the house-style trees in src/art/trees.
import * as THREE from 'three'
import { mulberry32, regionOf } from './scatter.js'

// share: fraction of targetCount; kinds: weights; where: how trees sit in the region
//   any (anywhere inside), edge (outer ring), shore (a coast band 1.2–1.45 r: zoneBusy keeps water zones clear out to
//   ~1.15–1.2 r), rim (just outside zoneBusy's ring: terraces, cliff), ring (round the village houses), lone (sparse
//   singles), row (a windbreak arc, jittered per try),
//   near (close to the centre, for the village square's sakura)
export const TREE_PLAN = {
  peak: { share: 0.03, kinds: { treeFir: 1 }, where: 'any' },
  cliff: { share: 0.015, kinds: { treeFir: 1 }, where: 'rim' },
  forest: [{ share: 0.08, kinds: { treeMaple: 0.5, treeChestnut: 0.5 }, where: 'any' }, { share: 0.05, kinds: { treeFir: 1 }, where: 'edge' }],
  village: [{ share: 0.025, kinds: { treePersimmon: 0.7, treePuffy: 0.3 }, where: 'ring' }, { count: 1, kinds: { treeSakura: 1 }, where: 'near' }],
  meadow: [{ share: 0.012, kinds: { treePuffy: 1 }, where: 'lone' }, { count: 6, kinds: { treePuffy: 0.6, treeChestnut: 0.4 }, where: 'row' }],
  lake: { share: 0.02, kinds: { treePuffy: 0.6, treeSakura: 0.4 }, where: 'shore' },
  museum: { count: 2, kinds: { treePuffy: 1 }, where: 'shore' },
  terraces: { share: 0.015, kinds: { treePuffy: 0.6, treeMaple: 0.4 }, where: 'rim' },
  harbour: { count: 8, kinds: { treePine: 1 }, where: 'shore' },
  default: { kinds: { treePuffy: 0.45, treeMaple: 0.15, treeChestnut: 0.1, treeSakura: 0.1, treeFir: 0.2 }, grove: [3, 7] }, // the rest
}
const NONE = new Set(['giant', 'mills', 'ruins']) // no wild trees (clearing, mill field, drowned ruins)
const SCALE = { treeFir: [0.5, 0.85], treePine: [0.6, 0.9], treePersimmon: [0.55, 0.75], treeSakura: [0.55, 0.8] }

/**
 * env: { seed, R, around(c, d, b), regions: [{ id, c, r }], ok(n) (busy-like filters), avoid: Vector3[] (gathering spots),
 *        avoidR, keepOut: [{ c, r }], camphors: Vector3[], targetCount }
 * returns { wild: [{ n, id, s, spin, role }], byId: { id: [...] } }
 */
export function buildTrees(env) {
  const rng = mulberry32(env.seed), wild = [], R = env.R, GAP = 0.32 / R
  const pick = (w) => { const e = Object.entries(w); let t = rng() * e.reduce((a, [, v]) => a + v, 0); for (const [k, v] of e) { t -= v; if (t <= 0) return k } return e[e.length - 1][0] }
  const free = (n, gap = GAP) => env.ok(n) && !env.avoid.some(a => n.angleTo(a) < env.avoidR) && !env.keepOut.some(k => n.angleTo(k.c) < k.r)
    && !env.camphors.some(c => n.angleTo(c) < 0.35 / R) && !wild.some(t => t.n.angleTo(n) < gap)
  const add = (n, id, role) => { const [a, b] = SCALE[id] || [0.6, 0.9]; wild.push({ n, id, role, s: a + rng() * (b - a), spin: rng() * Math.PI * 2 }) }
  const regionOfN = (n) => regionOf(n, env.regions)
  const dirR = () => { const u = rng() * 2 - 1, t = rng() * Math.PI * 2, r = Math.sqrt(1 - u * u); return new THREE.Vector3(r * Math.cos(t), u, r * Math.sin(t)) }
  // regions first
  for (const g of env.regions) {
    const rules = TREE_PLAN[g.id]; if (!rules || NONE.has(g.id)) continue
    for (const rule of Array.isArray(rules) ? rules : [rules]) {
      const want = rule.count ?? Math.max(1, Math.round(rule.share * env.targetCount)), b0 = rng() * Math.PI * 2
      for (let i = 0, tries = 0; i < want && tries < want * 40; tries++) {
        let d, b = rng() * Math.PI * 2
        if (rule.where === 'edge') d = g.r * (0.72 + rng() * 0.26)
        else if (rule.where === 'shore') d = g.r * (1.2 + rng() * 0.25)
        else if (rule.where === 'rim') d = g.r * (1.08 + rng() * 0.25)
        else if (rule.where === 'ring') d = g.r * (1.1 + rng() * 0.5)
        else if (rule.where === 'near') d = (0.7 + rng() * 0.2) / R // clear of the square's villagers
        else if (rule.where === 'row') { d = g.r * (0.78 + rng() * 0.1); b = b0 + ((i + rng() * 0.6 - 0.3) / Math.max(1, want - 1) - 0.5) * 0.7 }
        else d = g.r * Math.sqrt(rng()) * 0.97
        const n = env.around(g.c, d, b)
        if (!['shore', 'rim', 'ring'].includes(rule.where) && regionOfN(n) !== g.id) continue // inside its own region (not a nested one)
        if (!free(n, rule.where === 'lone' ? 2.2 / R : GAP)) continue
        add(n, pick(rule.kinds), rule.where === 'lone' || rule.where === 'row' ? rule.where : g.id); i++
      }
    }
  }
  // in-between lawns: groves of 3–7 round a centre, open ground between groves
  const D = TREE_PLAN.default, [g0, g1] = D.grove
  for (let tries = 0; wild.length < env.targetCount && tries < env.targetCount * 30; tries++) {
    const c = dirR(); if (regionOfN(c) !== 'default' || !free(c, 1.6 / R)) continue
    const k = g0 + Math.floor(rng() * (g1 - g0 + 1)), main = pick(D.kinds)
    for (let j = 0, t = 0; j < k && t < k * 6 && wild.length < env.targetCount; t++) {
      const n = j === 0 ? c : env.around(c, (0.4 + rng() * 0.6) / R, rng() * Math.PI * 2)
      if (regionOfN(n) !== 'default' || !free(n)) continue
      add(n, rng() < 0.75 ? main : pick(D.kinds), 'grove'); j++
    }
  }
  const byId = {}; for (const t of wild) (byId[t.id] = byId[t.id] || []).push(t)
  return { wild, byId }
}

// The camphor forest's dense layers (KT chose step C of the density study, 19 December 2026). Pure placement, each
// layer on its own seed, after every approved pass, so nothing already in the forest moves:
//   understory  original stock of bushes, tall grass and ferns for the planted sweeps in forestBeds.js
//   trees       camphor saplings between the big trees and an edge ring just past the painted oval (blockers in App)
//   fillers     crown-only puffs in the gaps between neighbouring crowns
//   dressing    which big trunks carry ivy and hanging vines (ForestDensity.jsx draws all three)
// Clearances follow forestPockets.js and groveTrees: paths, road, doors, gathering spots, villager stops, ruins, logs
// and the giant's clearing stay open.
import { R, waterAt, pathDir, distToCurve, ZONES, zv } from '../world.js'
import { forestEdge, forestPoint } from './forestGround.js'
import { nearWalk, foundationBlocks, logBlocks, settlementBlocks, rootBlocks } from './forestLayout.js'
import { HOUSES } from './village.js'
import { forestRounds, umePlan, momoPlan } from '../npc/forestDays.js'
import { mulberry32 } from './scatter.js'

const stops = [forestRounds, umePlan, momoPlan].flatMap(plan => Object.values(plan).flat().map(stop => stop.n))
const ruins = [...foundationBlocks, ...logBlocks, ...settlementBlocks, ...rootBlocks]
const giant = zv(ZONES.giant)
const far = (a, b, d) => a.distanceToSquared(b) >= (d / R) ** 2
// u east, v north on the forest tangent plane (forestGround.js); the oval spans u -5.7..4.7, v -4.2..4.2
const at = (u, v) => forestPoint(u, v, R)

function clear(n, o, spots) {
  return forestEdge(n, R) < (o.edge ?? 1) && !nearWalk(n, o.walk) && far(n, giant, o.giant) && !waterAt(n)
    && distToCurve(n, pathDir, 300) * R > o.road
    && HOUSES.every(h => far(n, h, o.house))
    && stops.every(p => far(n, p, o.stop))
    && ruins.every(b => far(n, b.n, b.r * R + o.ruin))
    && spots.every(p => far(n, p.n, o.spot) && (!p.stand || far(n, p.stand, o.spot)))
}

export { clear as clearForestSite }

// Original order and scale for the vegetation layer, [{ id, n, s }]
export function denseUnderstory(grove, spots) {
  const rng = mulberry32(20261219), out = []
  const o = { walk: .33, giant: 1.3, road: .45, house: 1.04, stop: .35, ruin: .08, spot: .36 }
  for (let u = -5.7; u <= 4.7; u += .36) for (let v = -4.2; v <= 4.2; v += .36) {
    const c = at(u + (rng() - .5) * .3, v + (rng() - .5) * .3)
    if (!clear(c, o, spots) || grove.some(t => !far(c, t.n, .3))) { rng(); rng(); continue }
    const roll = rng(), k = 3 + Math.floor(rng() * 3)
    for (let j = 0; j < k; j++) {
      const n = j ? at(u + (rng() - .5) * .5, v + (rng() - .5) * .5) : c
      if (j && (!clear(n, o, spots) || grove.some(t => !far(n, t.n, .26)))) continue
      // a clump: one big bush with ferns and tall grass round it, or a fern bed
      const id = roll < .45 ? (j === 0 ? (rng() < .18 ? 'vegFlowerBush' : 'vegBush') : rng() < .55 ? 'vegFern' : 'vegTallGrass')
        : rng() < .7 ? 'vegFern' : 'vegTallGrass'
      out.push({ id, n, s: id === 'vegBush' || id === 'vegFlowerBush' ? 1.35 + rng() * .55 : 1.05 + rng() * .4 })
    }
  }
  return out
}

// extra camphors, [{ n, s, spin, role: 'sapling' | 'edge' }]
export function denseTrees(grove, spots) {
  const rng = mulberry32(20261220), out = []
  const trunks = () => [...grove, ...out]
  const sap = { walk: .55, giant: 2.18, road: .55, house: 1.05, stop: .45, ruin: .2, spot: .45 }
  for (let i = 0; i < 900 && out.filter(t => t.role === 'sapling').length < 22; i++) {
    const n = at(-5.6 + rng() * 10.2, -4.1 + rng() * 8.2)
    if (!clear(n, { ...sap, edge: .9 }, spots) || trunks().some(t => !far(n, t.n, t.role === 'sapling' ? .6 : .55))) continue
    out.push({ n, s: .4 + rng() * .16, spin: rng() * 6.283, role: 'sapling' })
  }
  // the edge ring: big trunks round the oval, a step past the painted edge, so the sky stops showing between the
  // outer trees (the oval keeps over 4 units to the plot and the railway)
  const ring = { walk: .56, giant: 2.18, road: .6, house: 1.05, stop: .5, ruin: .3, spot: .45, edge: 1.3 }
  for (let k = 0; k < 120; k++) {
    const a = k / 120 * 6.283 + rng() * .04, e = .9 + rng() * .34
    const n = at(-.5 + 5.2 * Math.sqrt(e) * Math.cos(a), 4.2 * Math.sqrt(e) * Math.sin(a))
    if (!clear(n, ring, spots) || trunks().some(t => !far(n, t.n, .82))) continue
    out.push({ n, s: .9 + rng() * .32, spin: rng() * 6.283, role: 'edge' })
  }
  return out
}

// crown-only puffs in the gaps between neighbouring crowns, [{ n, s, lift, spin }]
export function canopyFillers(trees) {
  const rng = mulberry32(20261221), out = []
  const big = trees.filter(t => t.role !== 'sapling')
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
    const a = big[i], b = big[j], d = a.n.angleTo(b.n) * R
    if (d < 1.35 || d > 2.7) continue
    const n = a.n.clone().add(b.n).normalize()
    if (!far(n, giant, 2.3) || out.some(f => !far(n, f.n, 1.05)) || big.some(t => !far(n, t.n, .62))) continue
    const s = .62 + rng() * .2, top = (a.s + b.s) / 2
    out.push({ n, s, lift: (top - s) * 1.15 + .15 + rng() * .2, spin: rng() * 6.283 })
  }
  return out
}

// which big trunks carry ivy and vines (seeded picks; vines trimmed to about three trees in five)
export function dressing(trees) {
  const rng = mulberry32(20261222)
  return trees.filter(t => t.role !== 'sapling').map(t => ({ ...t, ivy: rng() < .6, vine: rng() < .6 }))
}

// Only the railway preview calls this. Move affected camphors before blocker
// registration and keep the original tree records shared by each render list.
export function setBackGrove(grove,trees,spots,offset,point){
  const limits={walk:.58,giant:2.18,road:.6,house:1.05,stop:.55,ruin:.35,spot:.48,edge:1.25}
  for(const tree of grove){
    if(Math.abs(offset(tree.n))*R>=.56)continue
    const l=Math.atan2(tree.n.x,tree.n.z)
    for(const dx of [0,.052,-.052,.095,-.095]){
      const n=point(l+dx,.74)
      if(Math.abs(offset(n))*R<.62 || !clear(n,limits,spots))continue
      if(trees.some(t=>t!==tree&&!far(n,t.n,.72)))continue
      tree.n.copy(n)
      break
    }
  }
}

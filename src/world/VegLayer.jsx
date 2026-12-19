import { floorPockets } from './forestPockets.js'
import { forestEdge } from './forestGround.js'
import { nearWalk, settlementBlocks, logBlocks, woodland } from './forestLayout.js'
import {deckLevel} from './harbourPlan.js'
import { OLD_WORLD } from './flag.js'
import {outsideMuseum} from './museumSite.js'
import { outsideKeeperRocks } from './keeperLayout.js'
// The house-style vegetation layer (lazy chunk, mounted in an idle slot after the first frame): every wild plant on the
// planet, placed by vegLayer.js and drawn as clustered instances (close tier + ink outline hull, then cheaper tiers).
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { R, K, ZONES, zv, waterAt, onBridge, distToCurve, place, around, villageBridgeBlend, pathDir, streamDir, streamHalf } from '../world.js'
import { REGIONS, region } from './regions.js'
import { Instanced } from '../common.jsx'
import { plantGeo, plantMaterial, plantOutline } from '../art/vegetation/kit.js'
import { thinWorldPlantings } from './scatter.js'
import { buildVeg } from './vegLayer.js'
import { DENSE } from './forestDenseFlag.js'
import { denseUnderstory } from './forestDensity.js'

export const LAWN = 0.33 // the lawn's amount: 1 = as many plants as the old lawn tufts (a third: perf, Nov 2026)
const SEED = 20261129
const _s = new THREE.Vector3()
// a spot beside the path (62%) or the river, just off the edge (edgeveg's verge band)
function vergePick(rng, ok) {
  const t = rng() * Math.PI * 2, fn = rng() < 0.62 ? pathDir : streamDir, c = fn(t).normalize(), f = fn(t + 0.01).normalize().sub(c)
  _s.crossVectors(c, f).normalize()
  const off = (rng() < 0.5 ? -1 : 1) * ((fn === streamDir ? streamHalf(t) + 0.05 : 0.2) + rng() * 0.22) / R
  const n = c.clone().addScaledVector(_s, off).normalize()
  return ok(n) ? n : null
}
const MATS = new Map()
const mat = (key, f) => { if (!MATS.has(key)) MATS.set(key, f()); return MATS.get(key) }
const GROUND_COVER = new Set(['vegGrass', 'vegTallGrass', 'vegFern', 'vegFlower'])

export default function VegLayer({ W }) {
  // Filter every placement source after generation so the seeded layout outside the gardens stays fixed.
  const doors = useMemo(()=>OLD_WORLD ? [] : [9,10].map(i=>W.onHouse(i,0,.52)),[])
  const sets = useMemo(() => buildVeg({
    seed: SEED, touch: W.TOUCH, dens: W.DENS, LAWN, K, R, place, around, busy: W.busy, clear: W.clear,
    lakeBank: !OLD_WORLD && {
      c: zv(ZONES.lake),
      ok: n => !waterAt(n) && !onBridge(n) && distToCurve(n,pathDir,360)*R > .23,
    },
    regions: REGIONS.map(g => { const z = region(g.id); return { id: g.id, c: new THREE.Vector3(z.x, z.y, z.z).normalize(), r: g.r } }),
    verge: { pick: (rng) => vergePick(rng, W.vergeOK), ok: W.vergeOK },
    grove: W.grove, pockets: W.grove ? floorPockets(W.grove,W.forestSpots) : [], dense: DENSE && W.grove ? denseUnderstory(W.grove, W.forestSpots || []) : null,
    understory: (n,shrub)=> woodland && forestEdge(n,R)<1.02 && !nearWalk(n,shrub ? .49 : .32)
      && !waterAt(n) && distToCurve(n,pathDir,180)*R>.43
      && !W.HOUSES.some(h=>h.distanceTo(n)*R<1.04)
      && !settlementBlocks.some(b=>n.distanceTo(b.n)<b.r+(shrub ? .19 : .06)/R)
      && !logBlocks.some(b=>n.distanceTo(b.n)<b.r+.1/R),
    woodClear: (n,shrub)=> woodland && forestEdge(n,R)<1.03 && !nearWalk(n,shrub ? .44 : .26)
      && !settlementBlocks.some(b=>n.distanceTo(b.n)<b.r+(shrub ? .18 : .04)/R)
      && !logBlocks.some(b=>n.distanceTo(b.n)<b.r+.04/R),
    trees: [...W.TREES, ...W.FIRS].map(t => t.n),
    houses: W.HOUSES.map((n, i) => ({ n, wall: (x, z) => W.onHouse(i, x, z), own: i === 0 || !!W.catalog?.[i] /* the square's catalog cottages bring their own bushes */ })), solid: W.solid,
  }).map(set => {
    const items = set.items.filter(({ n }) => deckLevel(n,-.14)===null && W.outsideHomeYard(n) && W.outsideMarket(n) && outsideKeeperRocks(n) && (!W.outsideMeadowGrass || W.outsideMeadowGrass(n)))
    const spaced = items.filter(({ n }) => {
      const blend = villageBridgeBlend(n)
      return !blend || Math.sin(n.x * 61 - n.y * 36) > blend * 1.55 - 1
    })
    const clear = set.id === 'vegBush' || set.id === 'vegFlowerBush' ? thinWorldPlantings(spaced) : spaced
    return { ...set, items: clear.filter(({n})=>outsideMuseum(n) && !nearWalk(n,.23) && !doors.some(d=>n.distanceToSquared(d)<(.36/R)**2)) }
  }), [])
  const close = W.TOUCH ? 1 : 0 // phones: one detail step coarser everywhere (as the old lawn)
  return <>{sets.map(s => {
    const g = (t) => plantGeo(s.id, t, s.opts), m = mat(`b${s.sway}|${s.petals}|${s.kind}`, () => plantMaterial(s.sway, s.petals, s.kind))
    const hull = { geo: g(close).outline, mat: mat(`o${s.sway}|${s.kind}`, () => plantOutline(s.sway, s.kind)) }
    const orbitStride = !W.TOUCH && GROUND_COVER.has(s.id) ? 3 : undefined
    return <Instanced foliage key={s.id + s.variant} items={s.items} geo={g(close).body} lo={g(Math.min(2, close + 1)).body} lo2={g(2).body} mat={m} hull={hull} minCluster={1} orbitStride={orbitStride} />
  })}</>
}

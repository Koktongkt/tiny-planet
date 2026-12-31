import { railVerge } from './railVerge.js'
import { transitionPlants } from './transitionBeds.js'
import { railTerrain, railOff } from './railway.js'

import { floorPockets } from './forestPockets.js'
import { forestEdge } from './forestGround.js'
import { nearWalk, settlementBlocks, logBlocks, woodland } from './forestLayout.js'
import {deckLevel} from './harbourPlan.js'
import { OLD_WORLD } from './flag.js'
import { sandAt } from './sandyCoast.js'
import {outsideMuseum} from './museumSite.js'
import { outsideKeeperRocks } from './keeperLayout.js'
// The house-style vegetation layer (lazy chunk, mounted in an idle slot after the first frame): every wild plant on the
// planet, placed by vegLayer.js and drawn as clustered instances (close tier + ink outline hull, then cheaper tiers).
import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { R, K, BRIDGES, waterAt, distToCurve, place, around, villageBridgeBlend, pathDir, streamDir, streamHalf } from '../world.js'
import { REGIONS, region } from './regions.js'
import { Instanced } from '../common.jsx'
import { plantGeo, worldPlantMaterials } from '../art/vegetation/kit.js'
import { buildVeg, thinShrubs } from './vegLayer.js'
import { clearRim, coveGround } from './lakePlanting.js'
import { bankPockets, outsideOutlet } from './bankPlants.js'
import { coastPockets } from './coastLife.js'
import { GROVE_PLANTS, outsideGroveBeds } from './groveFlora.js'
import { villageVerge, bridgeFlowers } from './villageFlora.js'
import { ORCHARD_PLANTS } from './orchardFlora.js'
import { GLADE_PLANTS } from './gladeFlora.js'
import { HEATH_PLANTS, outsideHeathBeds } from './heatherFlora.js'
import { setCover, thicket } from './forestCover.js'
import { woodlandBeds } from './forestBeds.js'
import { harbourBeds, keepHarbourScatter } from './harbourFlora.js'
import { northUnderstory, northPockets, northFronds, nearNorthWalk, nearNorthWood } from './northWood.js'

export const LAWN = 0.33 // the lawn's amount: 1 = as many plants as the old lawn tufts (a third: perf, Nov 2026)
const SEED = 20261129
const _s = new THREE.Vector3()
// a spot beside the path (62%) or the river, just off the edge (edgeveg's verge band)
function vergePick(rng, ok) {
  const t = rng() * Math.PI * 2, fn = rng() < 0.62 ? pathDir : streamDir, c = fn(t).normalize(), f = fn(t + 0.01).normalize().sub(c)
  _s.crossVectors(c, f).normalize()
  const off = (rng() < 0.5 ? -1 : 1) * ((fn === streamDir ? streamHalf(t) + 0.05 : 0.2) + rng() * 0.22) / R
  const n = c.clone().addScaledVector(_s, off).normalize()
  if (!ok(n)) return null
  if (!OLD_WORLD && fn === pathDir && n.distanceToSquared(BRIDGES[0].c) < (3.65 / R) ** 2) return { n, dry: true }
  return n
}
// what could hide a small animal in the camphor forest, from the plants as they are drawn
function reportCover(sets) {
  const bushes = [], low = []
  for (const s of sets) {
    const tall = s.id === 'vegBush' || s.id === 'vegFlowerBush'
    if (!tall && s.id !== 'vegFern' && s.id !== 'vegTallGrass') continue
    const g = plantGeo(s.id, 1, s.opts).body; if (!g.boundingBox) g.computeBoundingBox()
    const { min, max } = g.boundingBox, half = (max.x - min.x + max.z - min.z) / 4
    for (const { n, s: k } of s.items) if (nearNorthWood(n) || forestEdge(n, R) < 1.6) (tall ? bushes : low).push(thicket(n, half * k, max.y * k))
  }
  setCover(bushes, low)
}
const GROUND_COVER = new Set(['vegGrass', 'vegTallGrass', 'vegFern', 'vegFlower'])

// The north wood's eye-level clumps, stone ferns and trunk-foot arcs (world/northWood.js), after the forest's own
const northVeg = (north, touch) => north ? [...northUnderstory(north.anchors, north.ctx),
  ...northFronds(north.trees, northPockets(north.trees, north.ctx), north.ctx, touch)] : []
export default function VegLayer({ W }) {
  // Filter every placement source after generation so the seeded layout outside the gardens stays fixed.
  const doors = useMemo(()=>OLD_WORLD ? [] : [9,10].map(i=>W.onHouse(i,0,.52)),[])
  const sets = useMemo(() => buildVeg({
    railPlants: railTerrain ? railVerge() : null,
    transitionPlants: OLD_WORLD ? null : transitionPlants(),
    keepWild: !OLD_WORLD && (n => outsideOutlet(n) && outsideGroveBeds(n) && outsideHeathBeds(n) && keepHarbourScatter(n)),
    harbourPlants: OLD_WORLD ? null : harbourBeds().plants,
    bankPlants: OLD_WORLD ? null : bankPockets().plants,
    coastPlants: OLD_WORLD ? null : coastPockets().plants,
    grovePlants: OLD_WORLD ? null : GROVE_PLANTS,
    villageVerge: OLD_WORLD ? null : villageVerge(),
    bridgeFlowers: OLD_WORLD ? null : bridgeFlowers(BRIDGES[0]),
    orchardPlants: OLD_WORLD ? null : ORCHARD_PLANTS,
    gladePlants: OLD_WORLD ? null : GLADE_PLANTS,
    heathPlants: OLD_WORLD ? null : HEATH_PLANTS,
    seed: SEED, touch: W.TOUCH, dens: W.DENS, LAWN, K, R, place, around, busy: W.busy, clear: W.clear,
    lakeBank: !OLD_WORLD && {
      plants: coveGround(),
      ok: clearRim,
    },
    regions: REGIONS.map(g => { const z = region(g.id); return { id: g.id, c: new THREE.Vector3(z.x, z.y, z.z).normalize(), r: g.r } }),
    verge: { pick: (rng) => vergePick(rng, W.vergeOK), ok: W.vergeOK },
    grove: W.grove, pockets: W.grove ? floorPockets(W.grove,W.forestSpots) : [],
    dense: W.grove ? woodlandBeds(W.grove, W.forestSpots || [], W.north?.anchors) : null,
    northPlants: W.grove ? northVeg(W.north, W.TOUCH) : null,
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
    const fits = n => (!railTerrain || Math.abs(railOff(n))*R>(GROUND_COVER.has(set.id) ? .28 : .45)) && !nearNorthWalk(n,.24) && deckLevel(n,-.14)===null && W.outsideHomeYard(n) && W.outsideMarket(n) && outsideKeeperRocks(n) && (!W.outsideMeadowGrass || W.outsideMeadowGrass(n)) && (!W.outsideBeeFarm || W.outsideBeeFarm(n))
    // Thin the camphor shrubs in their previous slots so that changing one
    // bed cannot bring back a distant shrub behind a North Wood trunk.
    const items = set.items.filter(({ n, original }) => fits(original || n))
    const spaced = items.filter(({ n, planted }) => {
      // Thin the random verge, keeping the individually spaced bank and lantern beds.
      if (planted) return true
      const blend = villageBridgeBlend(n)
      return !blend || Math.sin(n.x * 61 - n.y * 36) > blend * 1.55 - 1
    })
    const clear = set.id === 'vegBush' || set.id === 'vegFlowerBush' ? thinShrubs(set.id, spaced) : spaced
    return { ...set, items: clear.filter(({n, covered, original})=> !covered && (!original || fits(n)) && (OLD_WORLD || sandAt(n)<.6) && outsideMuseum(n) && !nearWalk(n,.23) && !doors.some(d=>n.distanceToSquared(d)<(.36/R)**2)) }
  }), [])
  useEffect(() => { if (woodland && W.grove) { reportCover(sets); return () => setCover([], []) } }, [sets])
  const close = W.TOUCH ? 1 : 0 // phones: one detail step coarser everywhere (as the old lawn)
  return <>{sets.map(s => {
    const g = (t) => plantGeo(s.id, t, s.opts)
    const { body: m, outline } = worldPlantMaterials(s.sway, s.petals, s.kind)
    const hull = { geo: g(close).outline, mat: outline }
    const orbitStride = !W.TOUCH && GROUND_COVER.has(s.id) ? 3 : undefined
    return <Instanced foliage key={s.id + s.variant} items={s.items} geo={g(close).body} lo={g(Math.min(2, close + 1)).body} lo2={g(2).body} mat={m} hull={hull} minCluster={1} orbitStride={orbitStride} />
  })}</>
}

// The camphor forest's dense layers (forestDensity.js places them; the new trunks are blockers in App.jsx):
//   saplings          the narrow camphor crown between the big trees (the edge ring joins the grove's own tree set)
//   canopy fillers    crown-only puffs between neighbouring crowns
//   ivy and vines     sampled from the camphor's own mesh, so one geometry fits every grove tree (drawn with the
//                     tree's transform). Vines sway from their anchor on the shared wind clock.
// Cost: every set is a clustered foliage batch, so ForestVisibility draws only the on-screen trees in the grove and
// far clusters drop to lighter tiers (ivy and vines: fewer, larger leaves and no ink). Leaves are a 12-triangle lens.
// Everything dithers for the follow camera (cameraFade.js); leaves take the evergreen season tint like the crowns.
import React, { useMemo } from 'react'
import { place } from '../world.js'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { TreeSet } from './TreeSet.jsx'
import { canopyFillers, dressing } from './forestDensity.js'
import { northFillers } from './northWood.js'
import { buildClimbers } from '../art/trees/climbers.js'

// north: the north wood's big trees (already at the end of big); their fillers come in a second pass, so today's stay put
export default function ForestDensity({ big, saplings, north = [] }) {
  const close = TOUCH ? 1 : 0
  const S = useMemo(() => {
    const asTree = t => ({ ...place(t.n, -.02, t.spin), s: t.s }), dressed = dressing(big)
    return {
      ...buildClimbers(close, TOUCH), saplings: saplings.map(asTree),
      fill: (() => { const fresh = new Set(north), old = big.filter(t => !fresh.has(t)), first = canopyFillers(old)
        return [...first, ...northFillers(old, north, first)].map(f => ({ ...place(f.n, f.lift, f.spin), s: f.s })) })(),
      ivyAt: dressed.filter(t => t.ivy).map(asTree), vineAt: dressed.filter(t => t.vine).map(asTree),
    }
  }, [])
  const set = (items, geos, mat, hull, shadows = false) => <Instanced foliage shadows={shadows} items={items} geo={geos[0]} lo={geos[1]} lo2={geos[2]}
    mat={mat} hull={hull} minCluster={1} coarseClusters />
  return <>
    <TreeSet id="treeCamphor" items={S.saplings} cull />
    {set(S.fill, S.crown, S.mats.crown, { geo: S.crownInk, mat: S.mats.crownInk }, true)}
    {set(S.ivyAt, S.ivy, S.mats.climb, { geo: S.ivy[0], mat: S.mats.climbInk })}
    {set(S.vineAt, S.vine, S.mats.climb, { geo: S.vine[0], mat: S.mats.climbInk })}
  </>
}

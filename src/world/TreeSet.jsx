// One house-style tree kind (art/trees) drawn as clustered instances: close tier with an ink hull, cheaper tiers by
// distance (common.jsx Instanced + HorizonCull). Phones start one tier coarser. Trees are not camera blockers: the
// follow camera keeps its angle and the tree dithers out between the camera and her (world/cameraFade.js).
import React, { useMemo } from 'react'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { treeGeo, treeMaterial, treeOutline } from '../art/trees/kit.js'

export function TreeSet({ id, items, minCluster = 1, village = false, grove = false, cull = false }) { // cull: a forest set ForestVisibility may thin to the on-screen trees (grove sets always are) // always clustered (LOD + horizon cull), on the coarse grid
  const close = TOUCH ? 1 : 0, g = (t) => treeGeo(id, t, grove ? {grove} : {}), mat = useMemo(() => treeMaterial(id), [id])
  const hm = useMemo(() => treeOutline(id), [id])
  if (village) return <Instanced shadows items={items} geo={g(close).body} mat={mat} hull={{ geo: g(close).outline, mat: hm }} minCluster={Infinity} />
  return <Instanced shadows foliage={grove || cull} items={items} geo={g(close).body} lo={g(Math.min(2, close + 1)).body} lo2={g(2).body}
    orbitGeo={treeGeo(id, 2, { orbit: true, ...(grove ? {grove} : {}) }).body} mat={mat} hull={{ geo: g(close).outline, mat: hm }} minCluster={minCluster} coarseClusters />
}

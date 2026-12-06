// One house-style tree kind (art/trees) drawn as clustered instances: close tier with an ink hull, cheaper tiers by
// distance (common.jsx Instanced + HorizonCull). Phones start one tier coarser.
import React, { useMemo } from 'react'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { treeGeo, treeMaterial, treeOutline, crownWindShader } from '../art/trees/kit.js'
import { marketTreeInk } from './marketTreeInk.js'
import { wind } from './wind.js'

const puffyTypes = new Set(['treePuffy', 'treeSakura', 'treeMaple', 'treeChestnut'])

export function TreeSet({ id, items, minCluster = 1, village = false }) { // always clustered (LOD + horizon cull), on the coarse grid
  const close = TOUCH ? 1 : 0, g = (t) => treeGeo(id, t), mat = useMemo(() => treeMaterial(id), [id])
  const hm = useMemo(() => village || puffyTypes.has(id)
    ? marketTreeInk(crownWindShader(id), { uTime: wind.time })
    : treeOutline(id), [id, village])
  if (village) return <Instanced items={items} geo={g(close).body} mat={mat} hull={{ geo: g(close).outline, mat: hm }} minCluster={Infinity} isOcc />
  return <Instanced items={items} geo={g(close).body} lo={g(Math.min(2, close + 1)).body} lo2={g(2).body} mat={mat} hull={{ geo: g(close).outline, mat: hm }} isOcc minCluster={minCluster} coarseClusters />
}

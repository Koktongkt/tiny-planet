// Draws the shore kit's ink waterline (src/world/shoreKit.js) as a few vertex-coloured sector meshes, so three.js culls
// off-screen sectors and Cull hides distant ones while walking. Lazy-loaded in an idle slot (keeps props/kit.js out of
// the startup chunk).
import React, { useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { RAMP } from '../props/kit.js'
import { buildShoreKit, chunkKit } from './shoreKit.js'
import { Cull } from '../zones.jsx'

export default function ShoreKit() {
  const chunks = useMemo(() => chunkKit(buildShoreKit()), [])
  const body = useMemo(() => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.12 }), [])
  useEffect(() => { window.__shoreReady = true }, []) // perf script and screenshots wait for this
  // only sectors near the camera draw while walking; every sector shows in planet view
  return <group>{chunks.map((c, i) => <Cull key={i} n={c.n} d={14}><mesh geometry={c.body} material={body} /></Cull>)}</group>
}

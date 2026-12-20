// <Puddles spots? get? /> — all puddles in 1 draw call (0 when dry); mount INSIDE the planet group (spots are planet-local).
// spots: [{ n: unit Vector3, r?: world radius, spin? }] (default: puddleSpots() near the village path)
// get?: () => ({ wet?, rain? }) overrides the hooks (previews); normally __T.wet / __T.rain drive it.
import React, { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { createPuddles, puddleSpots } from './puddles.js'
import { OLD_WORLD } from '../../world/flag.js'
import { studioSpot } from '../../world/square.js'
import { tickWeather, SU } from '../season/hooks.js'
export function Puddles({ spots, get }) {
  const p = useMemo(() => createPuddles(spots || [...puddleSpots(), ...(OLD_WORLD ? [] : [
    { n: studioSpot(.45, 1.75), r: .20 }, { n: studioSpot(-.65, -.93), r: .16 },
    { n: studioSpot(.35, -2.13), r: .22 },
  ])]), [spots])
  useEffect(() => () => { p.object.dispose(); p.object.geometry.dispose(); p.material.dispose() }, [p])
  useFrame((s, dt) => { tickWeather(s.camera, dt); if (get) { const o = get() || {}; if (o.wet != null) SU.uWet.value = o.wet; if (o.rain != null) SU.uRain.value = o.rain } p.update() })
  return <primitive object={p.object} />
}
export default Puddles

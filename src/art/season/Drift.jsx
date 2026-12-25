// <Drift get? count? box? /> — seasonal particles (petals / pollen + fireflies / leaves / snow), 1 draw call, GPU-animated.
// get() -> { p: world Vector3, up?: world Vector3 } | null  (default: her position; hidden in orbit view / indoors)
import React, { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { createDrift } from './drift.js'
import { tickWeather, isTouchTier } from './hooks.js'
import { driftAnchor } from './anchor.js'
import { planetRef } from '../../common.jsx'
import { addSwarm } from '../../world/liveFlies.js'
export function Drift({ get, count, box }) {
  const d = useMemo(() => createDrift({ count: count ?? (isTouchTier() ? 350 : 700), box }), [])
  useEffect(() => () => { d.object.geometry.dispose(); d.material.dispose() }, [])
  useEffect(() => addSwarm(d.flies(planetRef)), [d])
  const anchor = useMemo(() => ({}), [])
  useFrame((s, dt) => { tickWeather(s.camera, dt); d.update(get ? get() : driftAnchor(anchor), s.camera, s.gl) })
  return <primitive object={d.object} />
}
export default Drift

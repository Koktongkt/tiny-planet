// Ume's mortar and pestle on her workbench. She takes them up to grind, so they are gone from the bench while she holds
// them: there is only ever the one (docs/characters/village-moments.md). The same thing she holds (villageItems.js).
import React, { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { mortar, pestle } from '../characters/rig/villageItems.js'
import { NPCS } from '../talk/state.js'
import { MORTAR } from './apothecary.js'
import { onHouse } from './village.js'
import { R } from '../world.js'

const bench = onHouse(10, MORTAR[0], MORTAR[2])
export function ForestKeep() {
  const set = useMemo(() => { const o = mortar(), p = pestle(); p.position.set(.008, .014, 0); p.rotation.z = -.5; o.add(p); o.position.set(...MORTAR); return o }, [])
  useEffect(() => () => set.traverse(m => m.geometry?.dispose()), [set])
  useFrame(() => {
    const her = window.__player?.n, ume = NPCS.find(o => o.key === 'old lady')
    set.visible = (!her || her.distanceTo(bench) * R < 9) && ume?.st.hobby?.pose !== 'grind'
  })
  return <primitive object={set} />
}

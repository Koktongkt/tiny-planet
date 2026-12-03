// The new village houses (dev: ?dev=village-houses), a lazy chunk of their own. Each spot (world/villageHouses.js)
// is one baked house from the house framework (props/houses/buildHouse.js: 1 toon mesh + 1 outline hull + 1 contact
// shadow), stood upright on the real ground at HOME_S like her cottage, geometry shared between copies of one style.
import React, { useMemo } from 'react'
import { spotFrame } from './villageHouses.js'
import { buildHouse } from '../props/houses/buildHouse.js'

function VillageHouse({ s }) {
  const { obj, f } = useMemo(() => { const f = spotFrame(s); return { obj: buildHouse(s.kind, { scale: f.s }), f } }, [])
  return <group position={f.pos} quaternion={f.q}><primitive object={obj} /></group>
}

export default function VillageHouses({ spots }) {
  if (typeof window !== 'undefined') { window.__tealHouse = spots.length; window.__villageHouses = spots.map(s => s.kind) } // for review shots / probes
  return <>{spots.map((s, i) => <VillageHouse key={i} s={s} />)}</>
}

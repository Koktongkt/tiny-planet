// The new village houses (dev: ?dev=village-houses), a lazy chunk of their own. Each spot (world/villageHouses.js)
// is one baked catalog prop (props/items/tealHouse.js: 1 toon mesh + 1 outline hull + 1 contact shadow), stood
// upright on the real ground at HOME_S like her cottage (frames: villageHouses.js spotFrame), geometry shared between copies of the same kind.
import React, { useMemo } from 'react'
import { spotFrame } from './villageHouses.js'
import { buildTealHouse } from '../props/items/tealHouse.js'

export const VILLAGE_HOUSE_KINDS = { tealHouse: buildTealHouse }
function VillageHouse({ s }) {
  const { obj, f } = useMemo(() => { const f = spotFrame(s), obj = VILLAGE_HOUSE_KINDS[s.kind](); obj.scale.setScalar(f.s); return { obj, f } }, [])
  return <group position={f.pos} quaternion={f.q}><primitive object={obj} /></group>
}

export default function VillageHouses({ spots }) {
  if (typeof window !== 'undefined') { window.__tealHouse = spots.length; window.__villageHouses = spots.map(s => spotFrame(s).n) } // for review shots / probes
  return <>{spots.map((s, i) => <VillageHouse key={i} s={s} />)}</>
}

// What a keeper takes up from their own stall: it stands in its place there and is gone while they hold it, so there is
// only ever the one (docs/characters/village-moments.md). It is the same thing they hold (characters/rig/villageItems.js).
import React, { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Matrix4 } from 'three'
import { can, mixbowl, whisk } from '../characters/rig/villageItems.js'
import { compose } from '../props/kit.js'
import { driedFish } from '../props/items/market.js'
import { NPCS } from '../talk/state.js'
import { BAKERY_TABLES } from '../npc/spots.js'
import { TABLE_TOP } from './bakeryTables.js'
import { place, R } from '../world.js'
import { SLOTS } from './square.js'

const make = {
  bowl() { const bowl = mixbowl(), w = whisk(); w.position.set(.012, .022, -.004); w.rotation.set(.25, 0, -.5); bowl.add(w); return bowl },
  can,
  dried: () => compose(k => driedFish(k)),
}
const { n, side, fwd } = BAKERY_TABLES[0], table = new Matrix4().makeBasis(side, n, fwd).setPosition(place(n, 0).pos)
// where: a stall's own frame, or her prep table; size: how large it is in the keeper's hands, in that frame
const KEPT = [
  { what: 'bowl', who: 'baker', pose: 'whisk', table, at: [-.094, TABLE_TOP, -.018], size: 1 },
  { what: 'can', who: 'grandma', pose: 'water', slot: SLOTS.fuku, at: [.212, .333, .317], size: 1.3, turn: Math.PI },
  { what: 'dried', who: 'fishwife', pose: 'dry', slot: SLOTS.oharu, at: [0, 0, 0], size: 1 },
]
export function StallKeep({ Anchor }) {
  const things = useMemo(() => KEPT.map(k => { const o = make[k.what](); o.position.set(...k.at); o.scale.setScalar(k.size); o.rotation.y = k.turn || 0; return o }), [])
  useEffect(() => () => things.forEach(o => o.traverse(m => m.geometry?.dispose())), [things])
  useFrame(() => {
    const her = window.__player?.n
    const near = !her || her.distanceTo(SLOTS.well.n) * R < 9
    KEPT.forEach((k, i) => { const keeper = NPCS.find(o => o.key === k.who); things[i].visible = near && keeper?.st.hobby?.pose !== k.pose })
  })
  return KEPT.map((k, i) => k.slot ? <Anchor key={k.what} slot={k.slot}><primitive object={things[i]} /></Anchor>
    : <group key={k.what} matrixAutoUpdate={false} matrix={k.table}><primitive object={things[i]} /></group>)
}

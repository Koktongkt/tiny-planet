// What the finished stories gave her to wear (lazy, from ChibiHer.jsx): Hana's crown on her head, Sota's beetle on the flap of
// her satchel, and the four star buttons of the blue festival jacket. The crown and the badge go on and off at the keepsake
// shelf, the jacket in her wardrobe. The crown takes in the new flowers that she has given Hana since.
import React, { useEffect, useMemo, useSyncExternalStore } from 'react'
import { G, subscribe } from '../game/store.js'
import { compose } from '../props/kit.js'
import { badge, crown, starButton } from './things/children.js'
import { at } from './things/models.js'

const more = () => G.inCrown?.().join() || ''
const make = {
  hana: flowers => compose(k => crown(k, .061, flowers ? flowers.split(',') : [])),
  beetle: () => compose(k => k.within(at(0, 0, 0, 1, 0, 0, -.3).multiply(at(0, 0, 0, .7, Math.PI, -1.5)), () => badge(k))), // climbing the flap
  stars: () => compose(k => { for (const [x, y, z] of [[.026, -.037, -.011], [.028, -.068, -.006]]) for (const side of [-1, 1]) k.within(at(x * side, y, z, 1, .4 * side), () => starButton(k, .0074, false)) }),
}
const place = { hana: [0, .037, 0], beetle: [.001, .021, .03], stars: [0, 0, 0] }
export default function Wear({ id }) {
  const flowers = useSyncExternalStore(subscribe, () => id === 'hana' ? more() : ''), o = useMemo(() => make[id](flowers), [id, flowers])
  useEffect(() => () => o.traverse(x => x.geometry?.dispose()), [o])
  return <primitive object={o} position={place[id]} />
}

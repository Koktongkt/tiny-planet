// What the farmers and the millers take up in their small moments, in its place while nobody holds it: the lunch box, the
// half-woven basket and the big hat at the paddy hut; the loaf, the sieve and the kite at the mill. The same things they
// hold (characters/rig/villageItems.js), so there is only ever one of each (docs/characters/village-moments.md).
import React, { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Matrix4, Quaternion } from 'three'
import { kite, loaf, lunch, reedbasket, sieve, strawhat } from '../characters/rig/villageItems.js'
import { MAT } from '../props/kit.js'
import { NPCS } from '../talk/state.js'
import { height, R } from '../world.js'
import { hutForward, hutNormal, hutSeatTop } from './farmHut.js'
import { MILL_BENCH, MILL_TABLE, millYard } from './meadowLayout.js'

const frame = (n, fwd, lift) => ({ position: n.clone().multiplyScalar(R + height(n) + lift), quaternion: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(n.clone().cross(fwd), n, fwd)) })
const hut = frame(hutNormal, hutForward, 0), table = frame(MILL_TABLE.n, MILL_TABLE.fwd, .005), bench = frame(MILL_BENCH.n, MILL_BENCH.fwd, .005)
const stump = millYard(1.48, 3.06), rest = frame(stump.n, stump.fwd, .008), quarter = Math.PI / 2
// at: in the frame of the place; turn: round each axis
const KEPT = [
  { make: lunch, who: 'farmer', pose: 'onigiri', frame: hut, at: [-.27, hutSeatTop + .013, -.14], turn: [0, .2, 0], size: 1.05 },
  { make: reedbasket, who: 'farm wife', pose: 'weave', frame: hut, at: [.255, hutSeatTop, -.14], turn: [0, 0, 0], size: 1.05 },
  { make: strawhat, who: 'yui', pose: 'hat', frame: hut, at: [.262, .356, -.194], turn: [quarter - .12, 0, 0], size: [1.15, 1, 1.15] },
  { make: loaf, who: 'genji', pose: 'loaf', frame: rest, at: [0, .183, .04], turn: [0, .12, 0], size: 1.05 },
  { make: sieve, who: 'genji', pose: 'sieve', frame: table, at: [.03, .206, -.02], turn: [0, 0, 0], size: 1.05 },
  { make: kite, who: 'miller girl', pose: 'kite', frame: bench, at: [.262, .088, .108], turn: [-.3, 0, .06], size: 1.2 },
]
// They are only made while she is close enough to see them, and freed when she has gone on.
export function FarmKeep({ at }) {
  const [near, setNear] = useState(false), n = at === 'hut' ? hutNormal : MILL_TABLE.n
  useFrame(() => { const her = window.__player?.n, far = her ? her.distanceTo(n) * R : 0; if (near ? far > 11 : far < 9) setNear(!near) })
  return near ? <Kept at={at} /> : null
}
function Kept({ at }) {
  const kept = useMemo(() => KEPT.filter(k => (k.frame === hut) === (at === 'hut')).map(k => {
    const o = k.make(); o.position.set(...k.at); o.rotation.set(...k.turn); if (Array.isArray(k.size)) o.scale.set(...k.size); else o.scale.setScalar(k.size)
    o.traverse(m => { if (m.isMesh && m.material.side !== BackSide) m.material = MAT }) // lit like the bench it stands on, not like the hands that take it
    return { ...k, o }
  }), [at])
  useEffect(() => () => kept.forEach(k => k.o.traverse(m => m.geometry?.dispose())), [kept])
  useFrame(() => { for (const k of kept) k.o.visible = NPCS.find(o => o.key === k.who)?.st.hobby?.pose !== k.pose })
  return kept.map((k, i) => <group key={i} {...k.frame}><primitive object={k.o} /></group>)
}

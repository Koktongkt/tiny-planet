// The oldest spoon on the planet, in its own case over Hoshino's desk on the museum's back wall, with the card she
// wrote. It lives in the hall's own group (art/museum/layout.js: room units), so it is only there while she is inside.
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { G, emit } from '../game/store.js'
import { HOME } from '../home/state.js'
import { DESK, MUSEUM } from '../art/museum/layout.js'
import { compose } from '../props/kit.js'
import { startAct } from '../act.js'
import { told } from './live.js'
import { spoonCard } from './things/after.js'
import { at, duckSpoon } from './things/models.js'

const HALL = 6 // the layer the hall is drawn on (systems/museumC.js MLAYER)
const X = -.245, Y = .74, Z = MUSEUM.z0, STAND = DESK.z + .26, spot = new THREE.Vector3()
const make = () => compose(k => k.within(at(X, Y, Z, 1.55), () => {
  k.box([.226, .17, .02], [0, 0, .012], '#7a4f37', { r: .004 }); for (const s of [-1, 1]) { k.box([.018, .19, .062], [s * .112, 0, .032], '#a8744c', { r: .004 }); k.box([.242, .018, .066], [0, s * .09, .034], '#a8744c', { r: .004 }) }
  k.box([.188, .125, .03], [0, -.006, .034], '#b5566b', { r: .012, rot: [-.12, 0, 0], out: false }); for (const [x, y] of [[-.08, .045], [.08, .045], [-.08, -.055], [.08, -.055]]) k.ball(.0065, [x, y, .049], '#e9b85a', { out: false, lo: [8, 6] })
  k.within(at(-.004, -.012, .05, 1.42, 0, Math.PI / 2 - .12, .3), () => duckSpoon(k))
  for (const [x, l] of [[-.066, .07], [-.052, .034]]) k.box([.004, l, .002], [x, .04 - l * .2, .064], '#fdf6e6', { r: .001, rot: [0, 0, -.5], out: false }) // the light on the glass
  k.box([.15, .046, .008], [0, -.134, .012], '#fffaf0', { r: .003 }); for (const [y, w] of [[-.126, .104], [-.142, .07]]) k.box([w, .0045, .002], [0, y, .0172], '#7a5a48', { r: .001, out: false })
}))
export default function Spoon() {
  const o = useMemo(make, [])
  useEffect(() => { o.traverse(x => x.layers.set(HALL)); return () => o.traverse(x => x.geometry?.dispose()) }, [o])
  return <primitive object={o} name="story-spoon" />
}
export const inHall = () => told('duck').done != null
const read = () => { startAct('door', { sound: 'page' }); G.ui.paper = { tell: spoonCard(G.s) }; G.ui.panel = 'paper'; emit() }
HOME.near.push(consider => {
  const hall = window.__museum; if (!hall?.inside || hall.busy || G.ui.panel || !inHall()) return
  const d = Math.hypot(hall.mp.x - X, hall.mp.z - STAND); if (d > .34) return
  consider({ kind: 'ext', inside: true, id: 'story:spoon', at: out => hall.obj ? out.set(X, Y + .2, Z).applyMatrix4(hall.obj.matrixWorld) : out.copy(spot), icon: 'note', verb: 'Read', name: 'the card', act: read }, d, .34)
})

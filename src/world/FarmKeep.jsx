// What people take up in their small moments, in its place while nobody holds it: the lunch box, the half-woven basket and
// the big hat at the paddy hut; the loaf, the sieve and the kite at the mill; the smoker, the honey pot and the bee
// costume at the bee farm; the abacus, the sweets and the tins in the general store. The same things they hold (characters/rig/villageItems.js), so there is only ever one of each (docs/characters/village-moments.md).
import React, { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { TABLE, TREES, frame as farmFrame, pt as farmPoint } from '../beefarm/layout.js'
import { dipper, feelers, honeypot, kite, leafwings, loaf, lunch, reedbasket, sieve, smoker, soroban, strawhat, sweetjar, tins } from '../characters/rig/villageItems.js'
import { MAT } from '../props/kit.js'
import { HOME_S } from '../home/yard.js'
import { LOCALS } from '../npc/neighbours.js'
import { NPCS } from '../talk/state.js'
import { height, R } from '../world.js'
import { hutForward, hutNormal, hutSeatTop } from './farmHut.js'
import { MILL_BENCH, MILL_TABLE, millYard } from './meadowLayout.js'
import { SLOTS } from './square.js'
import { KEEPER_SCALE, storeTop } from './storeFit.js'

const frame = (n, fwd, lift) => ({ position: n.clone().multiplyScalar(R + height(n) + lift), quaternion: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(n.clone().cross(fwd), n, fwd)) })
const hut = frame(hutNormal, hutForward, 0), table = frame(MILL_TABLE.n, MILL_TABLE.fwd, .005), bench = frame(MILL_BENCH.n, MILL_BENCH.fwd, .005)
const stump = millYard(1.48, 3.06), rest = frame(stump.n, stump.fwd, .008), quarter = Math.PI / 2
const framed = m => { const position = new Vector3(), quaternion = new Quaternion(); m.decompose(position, quaternion, new Vector3()); return { position, quaternion } }
const honey = framed(farmFrame(TABLE.x, TABLE.y, TABLE.fx, TABLE.fy, 1)), tree = TREES[3], [ldx, ldy, , ls] = tree.ladder // hers leans by the trail
const ladder = framed(farmFrame(tree.x + ldx, tree.y + ldy, tree.x + ldx * .1, tree.y + ldy * .1, 1).multiply(new Matrix4().makeRotationX(.3)))
const { n: door, fwd: out } = SLOTS.store, store = frame(door, out, .012), u = HOME_S * SLOTS.store.scale // the shop's own units
const top = storeTop(HOME_S) * u, rung = HOME_S * ls
const potted = () => { const g = new Group(), d = dipper(); d.position.set(.008, .022, 0); d.rotation.z = -.4; g.add(honeypot(), d); return g }
const shelved = () => { const g = tins(); [[-.1, 0], [.002, 0], [.098, 0], [-.096, .04], [.1, .034]].forEach(([x, y], i) => { const c = g.children[i]; c.position.set(x, y, 0); c.rotation.y = .3 * (i % 3) - .3 }); return g }
// at: in the frame of the place; turn: round each axis
const KEPT = [
  { make: lunch, who: 'farmer', pose: 'onigiri', frame: hut, at: [-.27, hutSeatTop + .013, -.14], turn: [0, .2, 0], size: 1.05 },
  { make: reedbasket, who: 'farm wife', pose: 'weave', frame: hut, at: [.255, hutSeatTop, -.14], turn: [0, 0, 0], size: 1.05 },
  { make: strawhat, who: 'yui', pose: 'hat', frame: hut, at: [.262, .356, -.194], turn: [quarter - .12, 0, 0], size: [1.15, 1, 1.15] },
  { make: loaf, who: 'genji', pose: 'loaf', frame: rest, at: [0, .183, .04], turn: [0, .12, 0], size: 1.05 },
  { make: sieve, who: 'genji', pose: 'sieve', frame: table, at: [.03, .206, -.02], turn: [0, 0, 0], size: 1.05 },
  { make: kite, who: 'miller girl', pose: 'kite', frame: bench, at: [.262, .088, .108], turn: [-.3, 0, .06], size: 1.2 },
  { make: smoker, who: 'mitsuki', pose: 'smoker', frame: honey, at: [.135, .2 + .029, -.1], turn: [0, -quarter + .1, 0], size: 1.08 },
  { make: potted, who: 'mitsuki', pose: 'honeydrop', frame: honey, at: [.004, .2 + .029, -.085], turn: [0, .25, 0], size: .96 },
  { make: feelers, who: 'koharu', pose: 'beesuit', frame: ladder, at: [0, .4 * rung, -.03], turn: [0, Math.PI, .16], size: 1.1 },
  { make: leafwings, who: 'koharu', pose: 'beesuit', frame: ladder, at: [0, .3 * rung, -.03], turn: [0, Math.PI, 0], size: 1.6 },
  { make: soroban, who: 'masaru', pose: 'soroban', frame: store, at: [-.158 * u, top + .008, .432 * u], turn: [-quarter, 0, .06], size: KEEPER_SCALE },
  { make: sweetjar, who: 'masaru', pose: 'sweets', frame: store, at: [-.205 * u, top + .038, .345 * u], turn: [0, .3, 0], size: KEEPER_SCALE * 1.1 },
  { make: shelved, who: 'masaru', pose: 'tins', frame: store, at: [0, .6285 * u, -.155 * u], turn: [0, 0, 0], size: KEEPER_SCALE * .88 },
]
const spots = { hut: [hut], mill: [table, bench, rest], bees: [honey, ladder], store: [store] }, middle = { hut: hutNormal, mill: MILL_TABLE.n, bees: farmPoint(TABLE.x, TABLE.y), store: door }
// Something made of many moving pieces needs only two draws while it stands still.
function still(o) {
  o.updateMatrixWorld(true)
  const fill = [], ink = []; o.traverse(m => { if (m.isMesh) (m.material.side === BackSide ? ink : fill).push(m) })
  const one = list => new Mesh(mergeGeometries(list.map(m => {
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld)
    if (m.material.side === BackSide) for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name) // an ink hull has no colours of its own
    return g
  })), list[0].material)
  const g = new Group(), body = one(fill); g.add(body)
  // a thing that is inked all over draws its hull from the same shape, so it is only kept once
  if (ink.length) g.add(ink.length === fill.length && ink.every((m, i) => m.geometry === fill[i].geometry) ? new Mesh(body.geometry, ink[0].material) : one(ink))
  new Set([...fill, ...ink].map(m => m.geometry)).forEach(x => x.dispose())
  return g
}
// They are only made while she is close enough to see them, and freed when she has gone on.
export function FarmKeep({ at }) {
  const [near, setNear] = useState(false), n = middle[at]
  useFrame(() => { const her = window.__player?.n, far = her ? her.distanceTo(n) * R : 0; if (near ? far > 11 : far < 9) setNear(!near) })
  return near ? <Kept at={at} /> : null
}
const keeperOf = who => { for (const o of LOCALS) if (o.key === who) return o; return NPCS.find(o => o.key === who) }
function Kept({ at }) {
  const kept = useMemo(() => KEPT.filter(k => spots[at].includes(k.frame)).map(k => {
    const o = still(k.make()); o.position.set(...k.at); o.rotation.set(...k.turn); if (Array.isArray(k.size)) o.scale.set(...k.size); else o.scale.setScalar(k.size)
    o.traverse(m => { if (m.isMesh && m.material.side !== BackSide) m.material = MAT }) // lit like the bench it stands on, not like the hands that take it
    return { ...k, o }
  }), [at])
  useEffect(() => () => kept.forEach(k => k.o.traverse(m => m.geometry?.dispose())), [kept])
  useFrame(() => { for (const k of kept) k.o.visible = keeperOf(k.who)?.st.hobby?.pose !== k.pose })
  return kept.map((k, i) => <group key={i} {...k.frame}><primitive object={k.o} /></group>)
}

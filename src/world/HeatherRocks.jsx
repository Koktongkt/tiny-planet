// Draws the heather rocks (heatherLayout.js holds their layout; App.jsx registers the blockers): the small trees, heather, bluebells, gorse
// and cloudberry plants as swaying instances, and the stones as one body and one outline. HeatherPlay.jsx is what she does here.
import React, { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { R, place } from '../world.js'
import { composeStatic } from '../props/kit.js'
import '../props/items/heather.js'
import { plantGeo, worldPlantMaterials } from '../art/vegetation/kit.js'
import { Cull } from '../zones.jsx'
import { TreeSet } from './TreeSet.jsx'
import { HeatherPlay } from './HeatherPlay.jsx'
import { GORSE, HEATH, HEATH_TREES, HOME_S, STACKS, TORS } from './heatherLayout.js'
import { CLOUDBERRIES, PEBBLES, bluebellDrifts, heatherDrifts } from './heatherFlora.js'

export const SINK = .03 // how deep the stones sit in the grass
const TREES = Object.entries(HEATH_TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(t.n, -.02, t.spin), s: t.s }); return o }, {}))
const MIDDLE = HEATH.clone().multiplyScalar(R)
/** the stones, around the middle (ink fades by the distance to a mesh's origin: hull.js) */
export function heathStones() {
  const model = composeStatic(k => {
    const put = (id, { n, spin, s }, sink, o) => { const at = place(n, -sink, spin); k.use(id, new THREE.Matrix4().compose(at.pos.sub(MIDDLE), at.q, new THREE.Vector3().setScalar(s)), o) }
    for (const t of [...TORS, ...STACKS]) put(t.id, t, SINK)
    for (const p of PEBBLES) put('heathPebbles', { ...p, s: p.s * HOME_S }, .01, { seed: p.seed })
  })
  model.position.copy(MIDDLE)
  return model
}
const items = (list, sink = .006) => list.map(p => ({ ...place(p.n, -sink, p.spin), s: p.s, }))
// each plant: its places, sway, and its season kind ('heath' stays as it is all year; bluebells fold away with the wildflowers)
const PLANTS = [
  ...[false, true].map(pink => ['heathHeather', items(heatherDrifts().filter(p => p.pink === pink)), .35, 'heath', { pink }]), ['heathBluebell', items(bluebellDrifts()), 1.2, 'flower'],
  ['heathGorse', items(GORSE, .012), .3, 'heath'], ['cloudberryLeaves', items(CLOUDBERRIES), .8, 'heath'],
]
function Plants({ id, items, sway, kind, opts }) {
  const near = TOUCH ? 1 : 0, g = (t) => plantGeo(id, t, opts), { body, outline } = worldPlantMaterials(sway, false, kind) // phones: one detail step coarser, like the lawn
  return <Instanced items={items} geo={g(near).body} lo={g(Math.min(2, near + 1)).body} lo2={g(2).body} mat={body} hull={{ geo: g(near).outline, mat: outline }} minCluster={1} coarseClusters />
}
export default function HeatherRocks() {
  const stones = useMemo(heathStones, [])
  useEffect(() => () => stones.traverse(m => m.isMesh && m.geometry.dispose()), [stones])
  return <>
    {TREES.map(([id, list]) => <TreeSet key={id} id={id} items={list} />)}
    {PLANTS.map(([id, list, sway, kind, opts], i) => <Plants key={i} id={id} items={list} sway={sway} kind={kind} opts={opts} />)}
    <HeatherPlay />
    <Cull n={HEATH} d={13}><primitive object={stones} /></Cull>
  </>
}

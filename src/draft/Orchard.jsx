// THROWAWAY DRAFT (?orchard): the bee farm on plot B. Trees, plants, bench, fence and stones are approved assets.
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { R, height, place } from '../world.js'
import { compose, makeProp } from '../props/kit.js'
import '../props/items/exterior.js'
import '../props/items/marketBench.js'
import { BEES } from './beeProps.js'
import { BeeLife } from './BeeLife.jsx'
import { orchardGrass } from './meadowEdge.js'
import { Instanced } from '../common.jsx'
import { plantGeo, worldPlantMaterials } from '../art/vegetation/kit.js'
import { TreeSet } from '../world/TreeSet.jsx'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { pt, TREES, GROVE_NESTS, HIVES, BENCH, CRATE, HOUSE, ARCH, trailAt } from './orchardLayout.js'

const S = 1.25
BEES.baked = false
// ground frame at (x, y), local +z facing toward (fx, fy)
export function frame(x, y, fx, fy, s = S, sink = .004) {
  const n = pt(x, y), f = pt(fx, fy).sub(n).projectOnPlane(n).normalize(), r = n.clone().cross(f)
  return new THREE.Matrix4().makeBasis(r, n, f).scale(new THREE.Vector3(s, s, s)).setPosition(n.clone().multiplyScalar(R + height(n) - sink))
}
const M = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
const FRUIT = '#dc6728', FRUIT2 = '#e47b34', LEAF = '#556e33'
function fruit(k, x, y, z, r = .03, i = 0) {
  k.ball([r, r * .8, r], [x, y, z], i % 3 ? FRUIT : FRUIT2, { hi: .2, lo: [10, 7] })
  for (let j = 0; j < 4; j++) k.ball([r * .45, r * .1, r * .2], [x + Math.sin(j * 1.57 + i) * r * .3, y + r * .78, z + Math.cos(j * 1.57 + i) * r * .3], LEAF, { rot: [0, j * 1.57 + i - 1.57, 0], out: false, lo: [6, 4] })
}
function basket(k, seed = 0) {
  k.pill([.1, .09], [0, .046, 0], '#c18a4c', { bevel: .12, taper: .14, seg: 16 }); for (const y of [.03, .062]) k.ring(.1 + y * .1, .006, [0, y, 0], '#e0ae6c', { rot: [Math.PI / 2, 0, 0], out: false })
  k.ring(.107, .011, [0, .094, 0], '#a87340', { rot: [Math.PI / 2, 0, 0] })
  for (let i = 0; i < 8; i++) { const a = i * 2.4 + seed, r = i ? .058 : 0; fruit(k, Math.sin(a) * r, .1 + (i ? 0 : .026), Math.cos(a) * r, .034, i) }
}
const T3 = (m, x, y, z, ry = 0, rx = 0, sc = 1) => m.clone().multiply(M(x, y, z, ry, rx).scale(new THREE.Vector3(sc, sc, sc)))
const put = (id, m, o) => { const g = makeProp(id, o); g.matrixAutoUpdate = false; g.matrix.copy(m); return g }
function hivesAndHouse() {
  const g = new THREE.Group(); g.add(put('house-bee-cottage', frame(HOUSE.x, HOUSE.y, HOUSE.x + .1, HOUSE.y - 1, S, .012)))
  HIVES.forEach(({ x, y, k }, i) => g.add(put('bee-hive-box', frame(x, y, x + 1, y - .42 + (i - 1) * .22), { kind: k })))
  const nest = (t, to) => { const [dx, dy] = t.nest, low = t.id === 'treePersimmon' ? 0 : .045; to.add(put('bee-tree-wild', T3(frame(t.x + dx, t.y + dy, t.x + dx * 3, t.y + dy * 3), 0, .4 - low + .16 * (t.s - .74), 0, 0, 0, .78 + .5 * (t.s - .74)))) }
  for (const t of TREES) if (t.nest) nest(t, g)
  const grove = new THREE.Group(); for (const t of GROVE_NESTS) nest(t, grove); g.add(grove); window.__hive = (v) => { window.__fewer = v === 'fewer'; grove.visible = !window.__fewer }
  return enableOutdoorShadows(g)
}
function dressing() {
  return compose(k => {
    k.use('market-bench', frame(BENCH.x, BENCH.y, .05, -1.15), {})
    for (const t of TREES) if (t.ladder) { const [dx, dy, h, sc] = t.ladder, m = frame(t.x + dx, t.y + dy, t.x + dx * .1, t.y + dy * .1); k.within(m, () => k.shadow(.26, .16)); k.use('bee-ladder', T3(m, 0, 0, 0, 0, .3, sc), { h }) }
    k.use('honey-table', frame(CRATE.x, CRATE.y, CRATE.x - .25, CRATE.y - 1), {})
    k.within(frame(.98, .36, 1, -2), () => { k.shadow(.3, .3); basket(k) })
    for (const [i, [x, y]] of [[1.72, -.28], [.0, -1.98], [-.3, -1.98], [1.86, -.3], [1.72, -1.86]].entries()) k.within(frame(x, y, 0, 0), () => { k.shadow(.075, .075); fruit(k, 0, .024, 0, .034, i) })
    // her side: the yard's own stepping stones, spacing out as they leave the house
    for (let i = 0; i < 15; i++) { const u = .02 + .43 * (i / 14) ** 1.12, p = trailAt(u), o = (i % 2 ? .035 : -.035); k.use('stepStone', frame(p.x - p.ty * o, p.y + p.tx * o, p.x + Math.sin(i * 2), p.y + 1, 1.25 - .02 * i), { r: .1 }) }
    k.use('bee-arch', frame(ARCH.x, ARCH.y, ARCH.x - ARCH.tx, ARCH.y - ARCH.ty), {})
    for (const [x, y, s] of [[4.16, -1.66, .9], [3.28, -2.36, .9], [-.3, .84, .85], [1.0, .74, .7]]) k.use('flowerBush', frame(x, y, x, y - 1, S * s), { flowers: 4 })
  })
}
// soft green leaves at the flowers' feet (the approved lawn tuft, without its ink so the blooms stay the picture)
function Leaves() {
  const [items, geo, mat] = useMemo(() => [orchardGrass().filter((it, i) => it.bare && i % 5 < 3).map((it, i) => ({ pos: it.pos, q: it.q, s: .75 + (i % 7) * .09, c: new THREE.Color().setScalar(.9 + (i % 4) * .05) })), plantGeo('vegTallGrass', 2, {}).body, worldPlantMaterials(1.4, false, 'grass').body], [])
  return <Instanced items={items} geo={geo} mat={mat} minCluster={Infinity} />
}
export default function OrchardDraft() {
  const obj = useMemo(() => { const g = enableOutdoorShadows(dressing()); g.add(hivesAndHouse()); return g }, [])
  const sets = useMemo(() => Object.entries(TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(pt(t.x, t.y), -.02, t.r), s: t.s }); return o }, {})), [])
  return <group userData={{ farm: true }}><primitive object={obj} />{sets.map(([id, items]) => <TreeSet key={id} id={id} items={items} village />)}<Leaves /><BeeLife frame={frame} /></group>
}

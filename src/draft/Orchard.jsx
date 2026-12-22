// THROWAWAY DRAFT (?orchard): the bee farm on plot B. Trees, plants, bench, fence and stones are approved assets.
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { R, height, place } from '../world.js'
import { compose, makeProp } from '../props/kit.js'
import '../props/items/exterior.js'
import '../props/items/marketBench.js'
import './beeProps.js'
import { TreeSet } from '../world/TreeSet.jsx'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { plantGeo, worldPlantMaterials } from '../art/vegetation/kit.js'
import { mulberry32 } from '../world/scatter.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { pt, TREES, HIVES, BENCH, CRATE, HOUSE, BEDS, SIGN, trailAt, trailDist } from './orchardLayout.js'

const S = 1.25
// ground frame at (x, y), local +z facing toward (fx, fy)
function frame(x, y, fx, fy, s = S, sink = .004) {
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
  for (const t of TREES) if (t.nest) { const [dx, dy] = t.nest; g.add(put('bee-tree-wild', T3(frame(t.x + dx, t.y + dy, t.x + dx * 3, t.y + dy * 3), 0, .4 + .16 * (t.s - .74), 0, 0, 0, .78 + .5 * (t.s - .74)))) }
  return enableOutdoorShadows(g)
}
function borders(k) { // one soil ribbon per bed, following the hill; a pebble edge near her side that thins out toward the meadow
  const rng = mulberry32(909), up = (x, y, h) => { const n = pt(x, y); return n.multiplyScalar(R + height(n) + h) }
  for (const { at } of BEDS) {
    const pos = [], idx = [], V = [-1, -.6, 0, .6, 1], H = [-.012, .014, .024, .014, -.012]
    at.forEach((p, i) => { V.forEach((v, j) => pos.push(...up(p.x + p.nx * p.w * v, p.y + p.ny * p.w * v, H[j]).toArray())); if (i) for (let j = 0; j < 4; j++) { const a = (i - 1) * 5 + j, c = i * 5 + j; idx.push(a, a + 1, c, a + 1, c + 1, c) } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    if (new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 7).dot(new THREE.Vector3().fromArray(pos, 21)) < 0) { g.setIndex(idx.map((_, i) => idx[i - i % 3 + 2 - i % 3])); g.computeVertexNormals() }
    k.add(g, [0, 0, 0], '#8a6244', { out: false, hi: 0, shade: 0 })
    let next = 0
    for (const p of at) { if (p.s < next) continue; next = p.s + .082
      for (const v of [-1, 1]) { if (rng() > THREE.MathUtils.smoothstep(p.x, -1.1, .1)) continue
        const r = .029 + rng() * .014, x = p.x + p.nx * (p.w + .012) * v, y = p.y + p.ny * (p.w + .012) * v
        k.within(frame(x, y, x + 1, y + rng(), 1), () => k.ball([r * 1.15, r * .75, r], [0, r * .3, 0], ['#d7c3bd', '#c8b2ab', '#dccdc0'][Math.floor(rng() * 3)], { hi: .2, lo: [7, 5], rot: [0, rng() * 3, 0] })) } }
  }
}
function dressing() {
  return compose(k => {
    k.use('market-bench', frame(BENCH.x, BENCH.y, .05, -1.15), {}); borders(k)
    for (const t of TREES) if (t.ladder) { const [dx, dy, h, sc] = t.ladder, m = frame(t.x + dx, t.y + dy, t.x + dx * .1, t.y + dy * .1); k.within(m, () => k.shadow(.26, .16)); k.use('bee-ladder', T3(m, 0, 0, 0, 0, .3, sc), { h }) }
    k.use('honey-table', frame(CRATE.x, CRATE.y, CRATE.x - .25, CRATE.y - 1), {}); k.use('bee-signpost', frame(SIGN.x, SIGN.y, SIGN.x + .8, SIGN.y - 1, 1.35), {})
    k.within(frame(.98, .36, 1, -2), () => { k.shadow(.3, .3); basket(k) })
    for (const [i, [x, y]] of [[1.72, -.28], [.0, -1.98], [-.3, -1.98], [1.86, -.3], [1.72, -1.86]].entries()) k.within(frame(x, y, 0, 0), () => { k.shadow(.075, .075); fruit(k, 0, .024, 0, .034, i) })
    // her side: the yard's own stepping stones and short fence runs, spacing out as they leave the house
    for (let i = 0; i < 15; i++) { const u = .02 + .43 * (i / 14) ** 1.12, p = trailAt(u), o = (i % 2 ? .035 : -.035); k.use('stepStone', frame(p.x - p.ty * o, p.y + p.tx * o, p.x + Math.sin(i * 2), p.y + 1, 1.25 - .02 * i), { r: .1 }) }
    for (const [x0, y0, x1, y1] of [[3.78, -2.72, 3.22, -2.2], [3.22, -2.2, 2.62, -1.78], [4.42, -1.72, 3.92, -1.32]]) { const m = frame((x0 + x1) / 2, (y0 + y1) / 2, (x0 + x1) / 2 + (y1 - y0), (y0 + y1) / 2 - (x1 - x0)); k.use('fence', m, { len: Math.hypot(x1 - x0, y1 - y0) / S, every: .24 }) }
    for (const [x, y, s] of [[4.05, -2.78, 1], [3.72, -1.02, .95], [4.62, -1.98, .9], [2.72, .04, .9], [1.72, -2.3, .85], [2.28, -1.92, .85], [-.4, -2.16, .9], [-1.04, -1.72, .95], [-1.06, -.92, .9], [-.36, 1.62, .9], [1.02, .74, .7]]) k.use('flowerBush', frame(x, y, x, y - 1, S * s), { flowers: 4 })
  })
}
// Planted in drifts: each colour holds for a stretch, then hands over to the next with a little mingling. Tall lavender stands along
// the back, flowers step down toward the front, tall grass breaks the line now and then.
const DRIFT = [['#f7a8c0', '#f9c3d2'], ['#fff6e6', '#fff1d0'], ['#ffd047', '#ffc45c'], ['#a9b8f2', '#c9b6ee']].map(p => p.map(c => new THREE.Color(c)))
function plants() {
  const rng = mulberry32(4242), sets = { vegFlower: [], vegGrass: [], vegTallGrass: [] }, lavender = []
  for (const { at, back, start, low } of BEDS) { let next = 0
    for (const p of at) { if (p.s < next) continue; next = p.s + .068
      const rows = Math.max(2, Math.round(p.w * 2 / .076))
      for (let r = 0; r < rows; r++) { const f = (r + .5) / rows, v = (1 - 2 * f) * back * .88, x = p.x + (p.nx * p.w * v) + (rng() - .5) * .036, y = p.y + (p.ny * p.w * v) + (rng() - .5) * .036
        if (TREES.some(t => Math.hypot(t.x - x, t.y - y) < .13)) continue
        const it = { ...place(pt(x, y), .012, rng() * 6.28) }, d = (p.s + .13 * Math.sin(r * 2.1 + p.s * 3)) / .62 + start, mix = rng()
        const c = DRIFT[(Math.floor(d) + (mix < .1 ? 1 : 0)) % 4]
        if (!low && f < .4 && Math.floor(d) % 4 !== 1) lavender.push({ ...it, s: (.98 + rng() * .28) * S })
        else if (mix > .94) sets.vegTallGrass.push({ ...it, s: 1 + rng() * .3, c: new THREE.Color(1, 1, 1) })
        else sets.vegFlower.push({ ...it, s: (low ? .92 : 1.32 - .42 * f) + rng() * .16, c: c[mix < .55 ? 0 : 1] }) } } }
  // spills: small clumps that tumble over the pebbles onto the lawn, in the colour of the drift they fall from
  const clump = (x, y, d, n, reach) => { for (let i = 0; i < n; i++) { const q = i * 2.4 + d, r = reach * Math.sqrt((i + .3) / n), X = x + Math.cos(q) * r, Y = y + Math.sin(q) * r; if (trailDist(X, Y) > .2) (i % 5 === 4 ? sets.vegGrass : sets.vegFlower).push({ ...place(pt(X, Y), 0, rng() * 6.28), s: .8 + rng() * .3, c: i % 5 === 4 ? new THREE.Color(1, 1, 1) : DRIFT[Math.floor(d) % 4][i % 2] }) } }
  for (const { at, back, start, low } of BEDS) { if (low) continue; let next = .5
    for (const p of at) { if (p.s < next) continue; next = p.s + .62 + rng() * .5; const o = -back * (p.w + .07); clump(p.x + p.nx * o, p.y + p.ny * o, p.s / .62 + start, 4 + Math.floor(rng() * 4), .085) } }
  HIVES.forEach(({ x, y }, i) => { clump(x - .17, y + .15, i, 5, .07); clump(x - .13, y - .19, i + 1, 6, .08); clump(x + .2, y - .17, i + 2, 3, .045) })
  TREES.slice(0, 4).forEach((t, i) => clump(t.x + .3 * (i < 2 ? 1 : -1), t.y + .06, i + 1, 5, .09))
  return { ...sets, lavender }
}
const SWAY = { vegGrass: 1.4, vegTallGrass: 1.4, vegFlower: 1.6 }, KIND = { vegGrass: 'grass', vegTallGrass: 'grass', vegFlower: 'flower' }
export default function OrchardDraft() {
  const obj = useMemo(() => { const g = enableOutdoorShadows(dressing()); g.add(hivesAndHouse()); return g }, [])
  const lav = useMemo(() => { const g = makeProp('bee-lavender').children.filter(m => m.isMesh); return { body: g[0], ink: g.find(m => m.userData.outline) } }, []), veg = useMemo(plants, [])
  const sets = useMemo(() => Object.entries(TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(pt(t.x, t.y), -.02, t.r), s: t.s }); return o }, {})), [])
  const close = TOUCH ? 1 : 0
  return <><primitive object={obj} />
    {sets.map(([id, items]) => <TreeSet key={id} id={id} items={items} village />)}
    {Object.entries(veg).filter(([id]) => id !== 'lavender').map(([id, items]) => { const m = worldPlantMaterials(SWAY[id], id === 'vegFlower', KIND[id]), g = plantGeo(id, close, {}); return <Instanced key={id} items={items} geo={g.body} mat={m.body} hull={{ geo: g.outline, mat: m.outline }} minCluster={Infinity} /> })}
    <Instanced items={veg.lavender} geo={lav.body.geometry} mat={lav.body.material} hull={{ geo: lav.ink.geometry, mat: lav.ink.material }} minCluster={Infinity} />
  </>
}

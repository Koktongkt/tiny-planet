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
import { pt, TREES, HIVES, BENCH, CRATE, HOUSE, BORDERS, inBorder, SIGN, trailAt, trailDist, wild, room } from './orchardLayout.js'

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
  HIVES.forEach(({ x, y, k }, i) => g.add(put('bee-hive-box', frame(x, y, x + .72 + .1 * Math.sin(i * 2), y - .7), { kind: k })))
  for (const t of TREES) if (t.nest) { const [dx, dy] = t.nest; g.add(put('bee-tree-wild', T3(frame(t.x + dx, t.y + dy, t.x + dx * 3, t.y + dy * 3), 0, .4 + .16 * (t.s - .74), 0, 0, 0, .78 + .5 * (t.s - .74)))) }
  return enableOutdoorShadows(g)
}
const SOIL = new THREE.SphereGeometry(1, 20, 4, 0, Math.PI * 2, 0, Math.PI / 2)
function borders(k) { // soil beds that follow the hill; pebble edging near her side
  const rng = mulberry32(909)
  for (const [x, y, a, b, t, , edged] of BORDERS) {
    const c = Math.cos(t), s = Math.sin(t), P = (u, v) => [x + u * c - v * s, y + u * s + v * c]
    const [fx, fy] = P(0, -1); k.within(frame(x, y, fx, fy, 1, .012), () => k.add(SOIL, [0, 0, 0], edged ? '#8a6244' : '#7f8f48', { scale: [a, .03, b], out: false, hi: .08 }))
    if (!edged) continue
    const per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), n = Math.round(per / .088)
    for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2, r = .03 + rng() * .014, [px, py] = P(Math.cos(q) * (a + .018), Math.sin(q) * (b + .018)); k.within(frame(px, py, px + 1, py + rng(), 1), () => k.ball([r * 1.15, r * .75, r], [0, r * .3, 0], ['#d7c3bd', '#c8b2ab', '#dccdc0'][i % 3], { hi: .2, lo: [7, 5], rot: [0, rng() * 3, 0] })) }
  }
}
function dressing() {
  return compose(k => {
    k.use('market-bench', frame(BENCH.x, BENCH.y, -3.2, 1.13), {}); borders(k)
    for (const t of TREES) if (t.ladder) { const [dx, dy, h, sc] = t.ladder, m = frame(t.x + dx, t.y + dy, t.x + dx * .1, t.y + dy * .1); k.within(m, () => k.shadow(.26, .16)); k.use('bee-ladder', T3(m, 0, 0, 0, 0, .3, sc), { h }) }
    k.use('honey-table', frame(CRATE.x, CRATE.y, CRATE.x - .25, CRATE.y - 1), {}); k.use('bee-signpost', frame(SIGN.x, SIGN.y, SIGN.x + .8, SIGN.y - 1, 1.35), {})
    k.within(frame(2.15, -.62, 1, -2), () => { k.shadow(.3, .3); basket(k) })
    k.within(frame(-1.45, -1.2, -1, 0), () => { k.shadow(.3, .3); basket(k, 1) })
    for (const [i, [x, y]] of [[1.75, -.2], [-.5, -1.95], [-1.36, -1.75], [2.05, -.36], [1.62, -1.75], [-.75, -1.1], [2.35, -.52]].entries()) k.within(frame(x, y, 0, 0), () => { k.shadow(.075, .075); fruit(k, 0, .024, 0, .034, i) })
    // her side: the yard's own stepping stones and short fence runs, spacing out as they leave the house
    for (let i = 0; i < 15; i++) { const u = .02 + .43 * (i / 14) ** 1.12, p = trailAt(u), o = (i % 2 ? .035 : -.035); k.use('stepStone', frame(p.x - p.ty * o, p.y + p.tx * o, p.x + Math.sin(i * 2), p.y + 1, 1.25 - .02 * i), { r: .1 }) }
    for (const [x0, y0, x1, y1] of [[3.78, -2.72, 3.22, -2.2], [3.22, -2.2, 2.62, -1.78], [4.42, -1.72, 3.92, -1.32]]) { const m = frame((x0 + x1) / 2, (y0 + y1) / 2, (x0 + x1) / 2 + (y1 - y0), (y0 + y1) / 2 - (x1 - x0)); k.use('fence', m, { len: Math.hypot(x1 - x0, y1 - y0) / S, every: .24 }) }
    for (const [x, y, s] of [[4.05, -2.78, 1], [3.58, -1.28, .95], [4.62, -1.98, .9], [-.27, .8, .85], [-.32, 1.5, .95], [1.72, 1.14, .85], [-.32, -1.9, .85], [1.24, -1.9, .9], [2.72, -1.78, .85], [3.22, -.88, .8], [2.24, .34, .75]]) k.use('flowerBush', frame(x, y, x, y - 1, S * s), { flowers: 4 })
  })
}
const COL = ['#fff6e6', '#f7a8c0', '#ffd95c', '#8fb4f0', '#c9a4ea', '#f58b6c'].map(c => new THREE.Color(c))
function plants() { // garden flowers near her thinning westward while the meadow's own flowers take over
  const rng = mulberry32(4242), sets = { vegFlower: [], vegGrass: [], vegTallGrass: [] }
  for (let i = 0; i < 1500; i++) {
    const x = -2.4 + rng() * 6.9, y = -2.3 + rng() * 4.6, a = rng(), b = rng(), s = .8 + rng() * .45, spin = rng() * 6.28
    const d = trailDist(x, y), k = room(x, y); if (k < .5 || d < .19) continue
    if (x > 2.6 && y > .9) continue
    const w = wild(x, y), patch = .5 + .5 * Math.sin(x * 2.3 + 1) * Math.cos(y * 2.9 - x), edge = Math.exp(-(((d - .3) / .24) ** 2))
    if (a < .5 * edge * patch * (1 - .6 * w) + .09 * patch) sets.vegFlower.push({ ...place(pt(x, y), 0, spin), s: s * 1.1, c: COL[Math.floor((b * .55 + .45 * (.5 + .5 * Math.sin(x * 1.7 + y))) * 5.99)] })
    else if (a > .9 && w < .6) sets[b < .3 ? 'vegTallGrass' : 'vegGrass'].push({ ...place(pt(x, y), 0, spin), s, c: new THREE.Color().setScalar(.92 + b * .1) })
  }
  const PALS = { pink: ['#f7a8c0', '#f9c3d2', '#fff6e6'], white: ['#fff6e6', '#ffe9a8', '#fff6e6'], gold: ['#ffd047', '#ffb84a', '#fff0bf'], lavender: ['#c9a4ea', '#fff6e6', '#b79be0'], wild: ['#fff6e6', '#8fb4f0', '#f7a8c0'] }
  sets.lavender = []
  for (const B of BORDERS) { const [bx, by, a, b, t, pal] = B, c = Math.cos(t), sn = Math.sin(t), n = Math.round(a * b * (pal === 'wild' ? 330 : 520)) + 6
    for (let i = 0; i < n; i++) { const r = Math.sqrt((i + .5) / n) * .9, q = i * 2.39996, u = Math.cos(q) * r * a, v = Math.sin(q) * r * b, x = bx + u * c - v * sn, y = by + u * sn + v * c
      if (trailDist(x, y) < .15) continue
      const it = { ...place(pt(x, y), .014, rng() * 6.28), s: .95 + rng() * .5 }
      if (pal === 'lavender' ? i % 5 : i % 9 === 4 && pal !== 'wild') sets.lavender.push({ ...it, s: (1.0 + rng() * .35) * S }); else if (i % 7 === 3) sets.vegTallGrass.push({ ...it, c: new THREE.Color(1, 1, 1) }); else sets.vegFlower.push({ ...it, c: new THREE.Color(PALS[pal][i % 3]) }) } }
  // small rings of flowers at the feet of the fruit trees
  for (const t of TREES) for (let i = 0; i < 16; i++) { const q = i * 2.4, r = .2 + .16 * rng(), x = t.x + Math.cos(q) * r, y = t.y + Math.sin(q) * r; if (trailDist(x, y) > .2 && !BORDERS.some(b => inBorder(b, x, y) < 1)) sets.vegFlower.push({ ...place(pt(x, y), 0, rng() * 6.28), s: .9 + rng() * .4, c: COL[(i + Math.round(t.x * 3 + 9)) % 5] }) }
  return sets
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

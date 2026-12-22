// THROWAWAY DRAFT (?orchard=a straw skeps | b painted box hives). Trees, plants, bench, fence and stones are approved assets.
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
import { DRAFT, pt, TREES, HIVES, BENCH, CRATE, HOUSE, BEDS, SIGN, trailAt, trailDist, wild, room } from './orchardLayout.js'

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
function wall(k) { // low tumbled boundary wall, in the yard rocks' colours
  const rng = mulberry32(77), run = (y0, y1) => { const L = Math.abs(y1 - y0), n = Math.round(L / .15)
    for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, end = Math.min(i, n - i), rows = end === 0 ? 1 : i % 4 === 2 ? 1 : 2, x = -2.02 + .1 * Math.sin(y * 2.2)
      for (let j = 0; j < rows; j++) { const r = .075 + rng() * .025; k.within(frame(x + (rng() - .5) * .05, y + (rng() - .5) * .03 + j * .07, x + 1, y, 1), () => k.ball([r * 1.12, r * .74, r * .9], [0, r * .42 + j * .098, 0], ['#d7c3bd', '#c8b2ab', '#dccdc0'][Math.floor(rng() * 3)], { hi: .2, lo: [10, 7], rot: [0, rng() * 3, 0] })) }
      if (i % 3 === 1) k.within(frame(x, y, x + 1, y, 1), () => k.ball([.05, .02, .045], [.01, .17, 0], '#8fbd3f', { lo: [8, 5], out: false })) } }
  run(-1.55, -.32); run(.78, 1.95)
}
const T3 = (m, x, y, z, ry = 0, rx = 0, sc = 1) => m.clone().multiply(M(x, y, z, ry, rx).scale(new THREE.Vector3(sc, sc, sc)))
const FAMILY = { painted: ['house-bee-hall', 'bee-hive-box', 'bee-tree-box'], straw: ['bee-skep-house', 'bee-hive-skep', 'bee-tree-skep'], rustic: ['house-bee-cottage', 'bee-hive-log', 'bee-tree-wild'] }
const put = (id, m, o) => { const g = makeProp(id, o); g.matrixAutoUpdate = false; g.matrix.copy(m); return g }
function family(name) { // one matching set: bee house, bee-yard hives and tree hives
  const g = new THREE.Group(), [house, hive, tree] = FAMILY[name]
  g.add(put(house, frame(HOUSE.x, HOUSE.y, HOUSE.x + .05, HOUSE.y - 1, S, .012)))
  HIVES.forEach(({ x, y, k }) => g.add(put(hive, frame(x, y, x + .45, y - 1), hive === 'bee-hive-box' ? { tone: k } : {})))
  TREES.forEach((t, i) => {
    if (t.honey) { const m = frame(t.x, t.y, t.x + .12, t.y + 1); g.add(put('bee-tree-box', T3(m, 0, .345, .125, 0, 0, 1), { tone: name === 'straw' ? 1 : name === 'rustic' ? 2 : 0 })) }
    if (t.hang) { const m = frame(t.x + t.hang[0], t.y + t.hang[1], t.x + t.hang[0] * 3, t.y + t.hang[1] * 3); g.add(put(name === 'rustic' ? tree : 'bee-tree-skep', T3(m, 0, name === 'rustic' ? .43 : .5, 0, 0, 0, .86), name === 'rustic' ? {} : { drop: .09 })) }
    void i })
  return enableOutdoorShadows(g)
}
function dressing() {
  return compose(k => {
    k.use('market-bench', frame(BENCH.x, BENCH.y, .24, 1), {})
    for (const [t, dx, dy, h, sc] of [[TREES[0], .3, .42, .66, 1], [TREES[1], -.42, .04, .5, .9]]) { const m = frame(t.x + dx, t.y + dy, t.x + dx * .15, t.y); k.within(m, () => k.shadow(.26, .16)); k.use('bee-ladder', T3(m, 0, 0, 0, 0, .3, sc), { h }) }
    k.use('honey-table', frame(CRATE.x, CRATE.y, CRATE.x - .25, CRATE.y - 1), {}); k.use('bee-signpost', frame(SIGN.x, SIGN.y, SIGN.x + .8, SIGN.y - 1, 1.35), {})
    for (const [x, y] of BEDS) k.use('bee-flower-bed', frame(x, y, x + .1, y - 1), {})
    k.within(frame(1.2, -.78, 1, -2), () => { k.shadow(.3, .3); basket(k) })
    k.within(frame(-1.42, -.86, -1, 0), () => { k.shadow(.3, .3); basket(k, 1) })
    for (const [i, [x, y]] of [[1.36, -.62], [-.42, -1.4], [-1.36, -1.4], [2.05, -.3], [.3, -1.7], [-.62, -.9], [2.2, -.42]].entries()) k.within(frame(x, y, 0, 0), () => { k.shadow(.075, .075); fruit(k, 0, .024, 0, .034, i) })
    // her side: the yard's own stepping stones and short fence runs, spacing out as they leave the house
    for (let i = 0; i < 15; i++) { const u = .02 + .43 * (i / 14) ** 1.12, p = trailAt(u), o = (i % 2 ? .035 : -.035); k.use('stepStone', frame(p.x - p.ty * o, p.y + p.tx * o, p.x + Math.sin(i * 2), p.y + 1, 1.25 - .02 * i), { r: .1 }) }
    for (const [x0, y0, x1, y1] of [[3.78, -2.72, 3.22, -2.2], [3.22, -2.2, 2.62, -1.78], [4.42, -1.72, 3.92, -1.32]]) { const m = frame((x0 + x1) / 2, (y0 + y1) / 2, (x0 + x1) / 2 + (y1 - y0), (y0 + y1) / 2 - (x1 - x0)); k.use('fence', m, { len: Math.hypot(x1 - x0, y1 - y0) / S, every: .24 }) }
    for (const [x, y, s] of [[4.05, -2.78, 1], [3.58, -1.28, .95], [2.75, -.36, .85], [.72, .62, .8], [4.62, -1.98, .9]]) k.use('flowerBush', frame(x, y, x, y - 1, S * s), { flowers: 4 })
    wall(k)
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
  const bedC = [['#b79be0', '#c9b2ea'], ['#fff6e6', '#ffe9a8'], ['#f7a8c0', '#f9c3d2'], ['#ffd047', '#ffb84a']]
  for (const [bx, by, b] of BEDS) for (let j = -1; j <= 1; j++) for (let i = 0; i < 8; i++) { const x = bx + (i - 3.5) * .068 + (rng() - .5) * .02, y = by + j * .096 + (rng() - .5) * .02, q = place(pt(x, y), .078, rng() * 6.28); sets.vegFlower.push({ ...q, s: 1.0 + rng() * .35 + (b === 0 ? .25 : 0), c: new THREE.Color(bedC[b][(i + j + 2) % 2]) }) }
  return sets
}
const SWAY = { vegGrass: 1.4, vegTallGrass: 1.4, vegFlower: 1.6 }, KIND = { vegGrass: 'grass', vegTallGrass: 'grass', vegFlower: 'flower' }
export default function OrchardDraft() {
  const obj = useMemo(() => { const g = enableOutdoorShadows(dressing()), F = Object.fromEntries(Object.keys(FAMILY).map(n => [n, family(n)])); g.add(...Object.values(F)); window.__hive = (s) => { for (const n in F) F[n].visible = n === s }; window.__hive(FAMILY[DRAFT] ? DRAFT : 'painted'); return g }, []), veg = useMemo(plants, [])
  const sets = useMemo(() => Object.entries(TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(pt(t.x, t.y), -.02, t.r), s: t.s }); return o }, {})), [])
  const close = TOUCH ? 1 : 0
  return <><primitive object={obj} />
    {sets.map(([id, items]) => <TreeSet key={id} id={id} items={items} village />)}
    {Object.entries(veg).map(([id, items]) => { const m = worldPlantMaterials(SWAY[id], id === 'vegFlower', KIND[id]), g = plantGeo(id, close, {}); return <Instanced key={id} items={items} geo={g.body} mat={m.body} hull={{ geo: g.outline, mat: m.outline }} minCluster={Infinity} /> })}
  </>
}
void makeProp

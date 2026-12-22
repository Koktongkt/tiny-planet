// THROWAWAY DRAFT (?orchard=a straw skeps | b painted box hives). Trees, plants, bench, fence and stones are approved assets.
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { R, height, place } from '../world.js'
import { compose, makeProp } from '../props/kit.js'
import '../props/items/exterior.js'
import '../props/items/marketBench.js'
import { TreeSet } from '../world/TreeSet.jsx'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { plantGeo, worldPlantMaterials } from '../art/vegetation/kit.js'
import { mulberry32 } from '../world/scatter.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { DRAFT, pt, TREES, HIVES, BENCH, CRATE, trailAt, trailDist, wild, room } from './orchardLayout.js'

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
function stand(k) {
  k.box([.27, .022, .23], [0, .105, 0], '#d7a263', { seg: 1, r: .006 })
  for (const x of [-.1, .1]) for (const z of [-.08, .08]) k.box([.03, .1, .03], [x, .05, z], '#a56f45', { seg: 1, r: .005 })
}
function skep(k, i) { // woven straw dome: stacked rolls, a bound doorway, a cap knot
  stand(k)
  const tones = ['#f0c566', '#e3b250', '#f5d07a'], n = 8
  for (let j = 0; j < n; j++) { const t = j / (n - 1), r = .118 * Math.sqrt(Math.max(.03, 1 - (t * .97) ** 2.3)); k.ball([r, .0185, r], [0, .132 + j * .0265, 0], tones[(j + i) % 3], { lo: [16, 7], hi: .2, shade: .25 }) }
  k.ring(.02, .009, [0, .338, 0], '#c98f3f', { rot: [0, .4 * i, 0], lo: true })
  k.ball([.032, .036, .014], [0, .152, .108], '#6b4430', { lo: [10, 7], out: false })
  k.ring(.033, .0085, [0, .154, .112], '#c98f3f')
}
const PAINT = ['#fff0cf', '#7fb0a2', '#f0c25e']
function box(k, i) { // painted hive: two boxes, a pitched lid, a landing lip
  stand(k)
  const c = PAINT[i]
  k.box([.2, .098, .18], [0, .166, 0], c, { seg: 2, r: .012 }); k.box([.19, .08, .17], [0, .256, 0], c, { seg: 2, r: .012, hi: .1 })
  k.box([.206, .01, .186], [0, .215, 0], '#a56f45', { seg: 1, r: .003, out: false })
  for (const s of [-1, 1]) k.box([.142, .022, .222], [s * .058, .322, 0], '#d9774a', { seg: 1, r: .008, rot: [0, 0, -s * .42] })
  k.box([.03, .026, .226], [0, .352, 0], '#b85c38', { seg: 1, r: .008 })
  k.box([.15, .03, .15], [0, .288, 0], c, { seg: 1, r: .004, out: false }); k.box([.072, .034, .15], [0, .299, 0], c, { seg: 1, r: .004, out: false })
  k.box([.09, .02, .008], [0, .131, .091], '#5c3a2a', { seg: 1, r: .004, out: false }); k.box([.12, .01, .045], [0, .12, .108], '#d7a263', { seg: 1, r: .003 })
  for (const s of [-1, 1]) k.box([.05, .014, .012], [s * .0, .262 - .001, .087], '#a56f45', { seg: 1, r: .004, out: false })
}
function bee(k, x, y, z, a) {
  k.within(M(x, y, z, a), () => { k.ball([.0125, .0125, .017], [0, 0, 0], '#ffc93c', { lo: [8, 6] }); k.ball([.0129, .0129, .0042], [0, 0, .004], '#5a3a26', { lo: [8, 5], out: false }); k.ball([.0129, .0129, .0038], [0, 0, -.007], '#5a3a26', { lo: [8, 5], out: false })
    for (const s of [-1, 1]) k.ball([.013, .003, .008], [s * .013, .013, -.001], '#fffaf0', { lo: [6, 4], rot: [0, 0, s * .5], out: false }) })
}
function basket(k, seed = 0) {
  k.pill([.1, .09], [0, .046, 0], '#c18a4c', { bevel: .12, taper: .14, seg: 16 }); for (const y of [.03, .062]) k.ring(.1 + y * .1, .006, [0, y, 0], '#e0ae6c', { rot: [Math.PI / 2, 0, 0], out: false })
  k.ring(.107, .011, [0, .094, 0], '#a87340', { rot: [Math.PI / 2, 0, 0] })
  for (let i = 0; i < 8; i++) { const a = i * 2.4 + seed, r = i ? .058 : 0; fruit(k, Math.sin(a) * r, .1 + (i ? 0 : .026), Math.cos(a) * r, .034, i) }
}
function jar(k, x, z, y = 0) {
  k.pill([.026, .05], [x, y + .026, z], '#f0a52b', { bevel: .25, seg: 14, hi: .35 }); k.pill([.028, .013], [x, y + .057, z], '#fff0cf', { seg: 14, bevel: .3 }); k.box([.026, .02, .004], [x, y + .026, z + .026], '#fff7e4', { seg: 1, r: .002, out: false })
}
function crate(k) {
  for (const z of [-.085, .085]) for (const y of [.03, .075]) k.box([.27, .036, .014], [0, y, z], '#d7a263', { seg: 1, r: .004 })
  for (const x of [-.13, .13]) for (const y of [.03, .075]) k.box([.014, .036, .17], [x, y, 0], '#c18a4c', { seg: 1, r: .004 })
  k.box([.28, .014, .19], [0, .1, 0], '#e3b77a', { seg: 1, r: .004 })
  jar(k, -.07, .02, .107); jar(k, 0, -.025, .107); jar(k, .066, .026, .107)
}
function ladder(k) {
  k.within(M(0, 0, 0, 0, .3), () => { for (const s of [-1, 1]) k.box([.024, .74, .024], [s * (.075), .36, 0], '#d7a263', { seg: 1, r: .006, rot: [0, 0, s * .045] }); for (let i = 0; i < 6; i++) k.box([.19 - i * .011, .019, .022], [0, .08 + i * .115, 0], '#b97f4c', { seg: 1, r: .005 }) })
}
function wall(k) { // low tumbled boundary wall, in the yard rocks' colours
  const rng = mulberry32(77), run = (y0, y1) => { const L = Math.abs(y1 - y0), n = Math.round(L / .15)
    for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, end = Math.min(i, n - i), rows = end === 0 ? 1 : i % 4 === 2 ? 1 : 2, x = -2.02 + .1 * Math.sin(y * 2.2)
      for (let j = 0; j < rows; j++) { const r = .075 + rng() * .025; k.within(frame(x + (rng() - .5) * .05, y + (rng() - .5) * .03 + j * .07, x + 1, y, 1), () => k.ball([r * 1.12, r * .74, r * .9], [0, r * .42 + j * .098, 0], ['#d7c3bd', '#c8b2ab', '#dccdc0'][Math.floor(rng() * 3)], { hi: .2, lo: [10, 7], rot: [0, rng() * 3, 0] })) }
      if (i % 3 === 1) k.within(frame(x, y, x + 1, y, 1), () => k.ball([.05, .02, .045], [.01, .17, 0], '#8fbd3f', { lo: [8, 5], out: false })) } }
  run(-1.55, -.32); run(.78, 1.95)
}
function hives(style) {
  return compose(k => HIVES.forEach(({ x, y, k: i }) => k.within(frame(x, y, x + .12, y - 1), () => { k.shadow(.4, .36); (style === 'b' ? box : skep)(k, i) })))
}
function dressing() {
  return compose(k => {
    HIVES.forEach(({ x, y }, h) => { for (let i = 0; i < 4; i++) k.within(frame(x, y, x + .12, y - 1), () => bee(k, Math.sin(i * 2.4 + h) * (.13 + .04 * i), .24 + .075 * i, .16 + .05 * Math.cos(i * 1.7 + h), i * 1.9)) })
    k.use('market-bench', frame(BENCH.x, BENCH.y, -3.2, .9), {})
    const t = TREES[1]; k.within(frame(t.x + .3, t.y - .5, t.x, t.y), () => { k.shadow(.26, .16); ladder(k) })
    k.within(frame(CRATE.x, CRATE.y, CRATE.x - .2, CRATE.y - 1), () => { k.shadow(.36, .28); crate(k) })
    k.within(frame(1.02, .3, 1, -1), () => { k.shadow(.3, .3); basket(k) })
    k.within(frame(.72, -1.12, 1, 0), () => { k.shadow(.3, .3); basket(k, 1) })
    for (const [i, [x, y]] of [[1.2, .62], [.62, .55], [1.0, -1.25], [1.66, -1.15], [1.1, -1.05], [.36, -.98], [2.3, .28]].entries()) k.within(frame(x, y, 0, 0), () => { k.shadow(.075, .075); fruit(k, 0, .024, 0, .034, i) })
    if (new URLSearchParams(location.search).has('shake')) for (const [i, [dx, dy, h]] of [[-.26, .3, .16], [.2, .3, .29], [-.06, .36, .4], [.34, .1, .2]].entries()) k.within(frame(TREES[3].x + dx, TREES[3].y + dy, 0, 0), () => fruit(k, 0, h, 0, .036, i))
    // her side: the yard's own stepping stones and short fence runs, spacing out as they leave the house
    for (let i = 0; i < 15; i++) { const u = .02 + .43 * (i / 14) ** 1.12, p = trailAt(u), o = (i % 2 ? .035 : -.035); k.use('stepStone', frame(p.x - p.ty * o, p.y + p.tx * o, p.x + Math.sin(i * 2), p.y + 1, 1.25 - .02 * i), { r: .1 }) }
    for (const [x0, y0, x1, y1] of [[3.78, -2.72, 3.22, -2.2], [3.22, -2.2, 2.62, -1.78], [4.42, -1.72, 3.92, -1.32]]) { const m = frame((x0 + x1) / 2, (y0 + y1) / 2, (x0 + x1) / 2 + (y1 - y0), (y0 + y1) / 2 - (x1 - x0)); k.use('fence', m, { len: Math.hypot(x1 - x0, y1 - y0) / S, every: .24 }) }
    for (const [x, y, s] of [[4.05, -2.78, 1], [3.58, -1.28, .95], [2.36, -1.62, .9], [2.72, -.42, .85], [4.62, -1.98, .9]]) k.use('flowerBush', frame(x, y, x, y - 1, S * s), { flowers: 4 })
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
  return sets
}
const SWAY = { vegGrass: 1.4, vegTallGrass: 1.4, vegFlower: 1.6 }, KIND = { vegGrass: 'grass', vegTallGrass: 'grass', vegFlower: 'flower' }
export default function OrchardDraft() {
  const obj = useMemo(() => { const g = enableOutdoorShadows(dressing()), A = enableOutdoorShadows(hives('a')), B = enableOutdoorShadows(hives('b')); g.add(A, B); window.__hive = (s) => { A.visible = s !== 'b'; B.visible = s === 'b' }; window.__hive(DRAFT); return g }, []), veg = useMemo(plants, [])
  const sets = useMemo(() => Object.entries(TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(pt(t.x, t.y), -.02, t.r), s: t.s }); return o }, {})), [])
  const close = TOUCH ? 1 : 0
  return <><primitive object={obj} />
    {sets.map(([id, items]) => <TreeSet key={id} id={id} items={items} village />)}
    {Object.entries(veg).map(([id, items]) => { const m = worldPlantMaterials(SWAY[id], id === 'vegFlower', KIND[id]), g = plantGeo(id, close, {}); return <Instanced key={id} items={items} geo={g.body} mat={m.body} hull={{ geo: g.outline, mat: m.outline }} minCluster={Infinity} /> })}
  </>
}
void makeProp

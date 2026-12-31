// What finished stories leave about the village (lazy, in World.jsx): the stone bread on Kiko's counter, a loaf on her own step
// some mornings, the candle in Masaru's shop from evening until morning, Daikichi's hat and slate, Shizuka's hook, board and
// jar, a small bear at the great camphor, seven jars of moss along the dark bit, the moths at Granny Ume's, Goro's wall, Kenta's
// rocks, Sota's jars, and the rules at the bee farm. Each is made
// only while she is near. The spoon's case is indoors: Spoon.jsx
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { G, emit, subscribe, toast } from '../game/store.js'
import { actLocked, startAct } from '../act.js'
import { TALK, talkActor } from '../talk/state.js'
import { T } from '../common.jsx'
import { height, place, R } from '../world.js'
import { HOME } from '../home/state.js'
import { HOME_S } from '../beefarm/layout.js'
import { BAKERY_TABLES } from '../npc/spots.js'
import { TABLE_TOP } from '../world/bakeryTables.js'
import { SLOTS } from '../world/square.js'
import { storeTop } from '../world/storeFit.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { isRainDay } from '../systems/weather.js'
import { told } from './live.js'
import { BOWL, RULES, bowlToday, goroTurned, kin, loafToday, queenToday } from './things/after.js'
import { JARS, SITES, frameAt } from './things/sites.js'
import { onHouse } from '../world/village.js'
import { breadOnCounter, breadOnStep, candle, bearsPlace, folded, jars, jarsOnShelf, lamp, named, note, onStall, onTea, sign, wall } from './things/remains.js'
import { state } from './things/lids.js'
import { west, harbourLift } from '../world/harbourPlan.js'

const over = id => told(id).done != null
const frame = (n, fwd, lift) => new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, fwd).normalize(), n, fwd).setPosition(n.clone().multiplyScalar(R + height(n) + lift))
const { n, fwd, scale } = SLOTS.store, u = HOME_S * scale, bread = BAKERY_TABLES[1]
const dark = () => T.night + T.dusk * .8 > .35
/** a stall's own frame, in the units its prop is built in (props/items/market.js) */
const stall = (slot, k = HOME_S * (slot.scale || 1)) => frame(slot.n, slot.fwd, .012).multiply(new THREE.Matrix4().makeScale(k, k, k))
const facing = (n, to, lift = 0) => frame(n, to.clone().addScaledVector(n, -n.dot(to)).normalize(), lift)
const rail = west.at(-.1, .34)
const porch = onHouse(10, -.4, .5), step = onHouse(10, -.4, 1), mid = JARS[3].n
// `on` answers with which version of it is there now, or nothing. `make` gets that version.
const KEPT = [
  { id: 'counter', n: bread.n, on: () => over('stone-bread') && 'counter', make: () => breadOnCounter(told('stone-bread').set), matrix: frame(bread.n, bread.fwd, 0).multiply(new THREE.Matrix4().makeTranslation(.117, TABLE_TOP, 0)) },
  { id: 'step', n: SITES.step.n, on: () => loafToday(G.s, isRainDay) && 'step', make: () => breadOnStep(told('stone-bread').set), matrix: frameAt(SITES.step, SITES.step.along).multiply(new THREE.Matrix4().makeTranslation(0, .008, 0)) },
  { id: 'candle', n, on: () => over('gloves') && 'candle', make: candle, when: dark, matrix: frame(n, fwd, .012).multiply(new THREE.Matrix4().makeTranslation(.066 * u, storeTop(HOME_S) * u + .003, .44 * u)) },
  { id: 'stall', n: SLOTS.daikichi.n, on: () => over('taste') && 'hat', make: onStall, matrix: stall(SLOTS.daikichi) },
  { id: 'tea', n: SLOTS.tea.n, on: () => over('marmalade') && (told('marmalade').set.tea || 'warm'), make: onTea, matrix: stall(SLOTS.tea) },
  // whoever passes leaves him something, most days
  { id: 'bear', n: SITES.half.at, on: () => over('bear') && ['alone', 'nut', 'biscuit'][G.s.day % 3], make: bearsPlace, matrix: facing(SITES.half.at, SITES.half.n.clone().sub(SITES.half.at), .004) },
  { id: 'jars', n: mid, on: () => over('dark-bit') && (dark() ? 'lit' : 'day'), make: v => { const back = place(mid); back.m = new THREE.Matrix4().compose(back.pos, back.q, new THREE.Vector3(1, 1, 1)).invert(); return jars(JARS.map(({ n }) => { const p = place(n, .002); return back.m.clone().multiply(new THREE.Matrix4().compose(p.pos, p.q, new THREE.Vector3(1, 1, 1))) }), v === 'lit') },
    matrix: (p => new THREE.Matrix4().compose(p.pos, p.q, new THREE.Vector3(1, 1, 1)))(place(mid)) },
  { id: 'moths', n: porch, on: () => over('moths') && 'moths', make: folded, matrix: facing(porch, step.clone().sub(porch), 0) },
  { id: 'lamp', n: SITES.moth.lamp, on: () => told('moths').ch >= 2 && T.phase < -.6 && !dark() && 'lamp', make: lamp, shade: false, matrix: facing(SITES.moth.lamp, SITES.moth.n.clone().sub(SITES.moth.lamp), .358 * HOME_S) },
  // Goro's family, from the day three stones came; while he is with Kenta there is a place for him
  { id: 'wall', n: SITES.wall.at, on: () => { const e = told('goro'); const { many, faces } = kin(G.s); return e.ch >= 2 && `${many}${e.ch < 3 ? '-' : goroTurned(G.s) ? 't' : 'f'}/${Object.keys(faces).join('')}` }, make: v => wall(v.split('/')[0], kin(G.s).faces), matrix: facing(SITES.wall.at, SITES.wall.n.clone().sub(SITES.wall.at), -.006) },
  { id: 'rocks', n: rail, on: () => over('sock') && 'named', make: named, matrix: facing(rail, west.at(0, -.3).sub(rail), harbourLift(rail)) },
  { id: 'nine', n: SITES.jars.at, on: () => { const x = state(); return x && x.open + ' ' + x.home }, make: jarsOnShelf, matrix: facing(SITES.jars.at, SITES.jars.n.clone().sub(SITES.jars.at), 0) },
  { id: 'sign', n: SITES.sign.at, on: () => over('queen') && (RULES[told('queen').set.rule] ? told('queen').set.rule : 'snacks'), make: sign, matrix: facing(SITES.sign.at, SITES.sign.n.clone().sub(SITES.sign.at), -.01) },
  { id: 'note', n: SITES.hive.at, on: () => queenToday(G.s) && 'note', make: note, matrix: facing(SITES.hive.at, SITES.hive.n.clone().sub(SITES.hive.at), .3) },
]
/** she comes by worn out, and Daikichi hands her a bowl before she has said a word */
function handBowl() {
  const cook = talkActor('cook'), P = window.__player
  if (!cook?.ready || !cook.obj?.visible || !P || P.n.distanceTo(cook.n) * R > 1.3 || HOME.inside || HOME.alt || HOME.busy || G.ui.panel || TALK.open || actLocked()) return
  G.s.taken.bowl = G.s.day; G.s.energy = Math.min(100, G.s.energy + BOWL.energy)
  P.target = null; P.fwd.copy(cook.n).addScaledVector(P.n, -cook.n.dot(P.n)).normalize()
  startAct('pick', { item: 'harbourbowl', dur: 2.2, sound: 'bag' }); toast(BOWL.said, null, 4800, 'cook'); window.__tpAudio?.recall?.('cook', 'happy'); emit()
}
function Kept({ id, make, matrix, when, version, shade = true }) {
  const o = useMemo(() => make(version), [make, version]), root = useRef()
  useEffect(() => { if (shade) enableOutdoorShadows(o); else o.updateWorldMatrix(true, true); return () => o.traverse(x => x.geometry?.dispose()) }, [o, shade])
  useFrame(() => { root.current.visible = !when || when() })
  return <group ref={root} name={`story-${id}`} matrixAutoUpdate={false} matrix={matrix}><primitive object={o} /></group>
}
export default function Remains() {
  const [list, set] = useState(''), clock = useRef(0)
  const look = () => { const her = window.__player?.n; set(old => KEPT.map(k => { const v = her && her.distanceTo(k.n) * R < (old.includes(k.id + ':') ? 12 : 10) && k.on(); return v && k.id + ':' + v }).filter(Boolean).join()) }
  useEffect(() => subscribe(look), [])
  useFrame((_, dt) => {
    if ((clock.current += dt) < .5) return
    clock.current = 0
    if (!HOME.inside) look()
    const near = !HOME.inside && window.__player?.n.distanceTo(SITES.wall.at) * R // Goro knows when she last came by: he is turned once she has gone again
    if (over('goro') && near) { if (near < 3) clock.goro = true; else if (clock.goro && near > 8 || G.s.taken.goro == null) { clock.goro = false; G.s.taken.goro = G.s.day } }
    if (over('stone-bread') && G.s.energy < 25) G.s.taken.tired = G.s.day // Kiko's bread knows a day that wore her out
    if (bowlToday(G.s)) handBowl()
  })
  return list && list.split(',').map(x => { const [id, version] = x.split(':'); return <Kept key={x} {...KEPT.find(k => k.id === id)} version={version} /> })
}

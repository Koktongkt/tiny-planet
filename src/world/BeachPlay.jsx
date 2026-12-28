// What she does on the dune beaches: build a sandcastle that the night's tide takes, and pick sea holly, beach grass and the one sand dollar
// that washes up somewhere new each morning. The rules are in ./beachWork.js. Guide: docs/sandy-coast.md.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height, place } from '../world.js'
import '../props/items/dunes.js'
import { composeStatic } from '../props/kit.js'
import { Cull } from '../zones.jsx'
import { startAct } from '../act.js'
import { activity } from '../collections/activity.js'
import { NEAR } from '../game/near.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { ITEMS } from '../game/items.js'
import { G, emit, toast } from '../game/store.js'
import { Growing, findsAt, gather } from './growing.jsx'
import { handsFree } from './shakeTrees.jsx'
import { BEACH_PICKS, castles } from './coastFinds.js'
import { CASTLE, buildCastle, castleGrown, castleStands, pick as takeOne, ready } from './beachWork.js'

const NEARBY = 10 // world units from the camera: beyond this the beach is behind the planet's curve
// ---------- picking ----------
const matrix = (sink) => ({ n, spin, s }) => { const at = place(n, -sink, spin); return new THREE.Matrix4().compose(at.pos, at.q, new THREE.Vector3().setScalar(s)) }
const growing = {
  beach_grass: { prop: 'marramTall', sink: .006, wide: true, high: .22 },
  sea_holly: { prop: 'seaHollyTall', sink: .006, high: .2 },
  sand_dollar: { prop: 'sandDollar', sink: 0, high: .06, whole: true },
}
for (const [item, g] of Object.entries(growing)) {
  g.list = BEACH_PICKS[item]; g.at = g.list.map(matrix(g.sink)); g.finds = findsAt(item, g.at, g); g.pos = g.at.map((m, i) => new THREE.Vector3().setFromMatrixPosition(m).addScaledVector(g.list[i].n, g.high))
  g.there = (i) => ready(G.s.taken, item, i, G.s.day, g.list.length)
}
// they are spread round the whole coast, so each stretch of beach draws only its own
const stretches = []
for (const [item, g] of Object.entries(growing)) g.list.forEach((s, i) => {
  let b = stretches.find(b => b.n.angleTo(s.n) * R < 4); if (!b) stretches.push(b = { n: s.n, sets: {} })
  const set = b.sets[item] ||= { at: [], finds: [], of: [] }; set.at.push(g.at[i]); set.finds.push(g.finds[i]); set.of.push(i); set.there = (k) => g.there(set.of[k])
})
export function pick(P, item, i) {
  const g = growing[item]; if (handsFree(P) && g.there(i)) gather(item, g.list[i].n, () => takeOne(G.s.taken, item, i, G.s.day, g.list.length), i)
}

// ---------- the sandcastle ----------
const REACH = .36, STAND = .285 // world units: where the prompt shows from its side, and how far from its middle she kneels
const sites = castles.map((c, i) => ({ ...c, i, pos: c.n.clone().multiplyScalar(R + height(c.n)) }))
const now = { site: null, P: null, from: new THREE.Vector3(), to: new THREE.Vector3(), t0: 0, pats: 0, told: false } // one at a time
export function build(P, i) {
  const c = sites[i]; if (now.site || !handsFree(P) || !buildCastle(G.s.taken, i, G.s.day)) return
  const f = c.n.clone().sub(P.n).projectOnPlane(P.n).normalize()
  P.target = null; P.fwd.copy(f); P.face?.copy(f); P.move = 0
  Object.assign(now, { site: c, P, t0: performance.now(), pats: 0, told: false }); now.from.copy(P.n); now.to.copy(c.n).addScaledVector(f, -STAND / R).normalize()
  startAct('pick', { item: 'sandcastle', dur: CASTLE.dur, sound: false }); emit()
}

function offer({ P, consider }) {
  if (!handsFree(P)) return
  for (const [item, g] of Object.entries(growing)) if (ITEMS[item]) g.list.forEach((s, i) => {
    const d = P.n.distanceTo(s.n) * R
    if (d < .36 && g.there(i)) consider({ kind: 'ext', id: `beach-${item}-${i}`, icon: item, verb: 'Pick', name: ITEMS[item].name, at: atPlanet(g.pos[i], .08), act: () => pick(P, item, i), find: g.finds[i] }, d * .6, .36)
  })
  for (const c of sites) { const d = P.n.distanceTo(c.n) * R - .15 * c.s; if (d < REACH && !castleStands(G.s.taken, c.i, G.s.day)) consider({ kind: 'ext', id: `castle-${c.i}`, icon: 'craft', verb: 'Build', name: 'a sandcastle', at: atPlanet(c.pos, .2), act: () => build(P, c.i) }, Math.max(0, d), REACH) }
}

/** a heap of damp sand by day's start; three pats raise the castle out of it and the flag goes in last */
function Castle({ c }) {
  const sand = useRef(), flag = useRef()
  const parts = useMemo(() => ['heap', 'sand', 'flag'].map(part => composeStatic(k => part === 'heap' ? k.use('sandHeap', new THREE.Matrix4()) : k.use('sandcastle', new THREE.Matrix4(), { part }))), [])
  useEffect(() => () => parts.forEach(p => p.traverse(m => m.isMesh && m.geometry.dispose())), [parts])
  const at = useMemo(() => place(c.n, 0, c.spin), [c])
  useFrame(() => {
    const mine = now.site === c, e = mine ? (performance.now() - now.t0) / 1000 : 0, up = castleStands(G.s.taken, c.i, G.s.day)
    const h = !up ? 0 : mine ? castleGrown(e) : 1, f = !up ? 0 : mine ? Math.min(1, Math.max(0, (e - CASTLE.flag + .4) / .4)) : 1
    sand.current.visible = h > .02; sand.current.scale.set(.86 + .14 * Math.min(1, h), Math.max(.02, h), .86 + .14 * Math.min(1, h))
    flag.current.visible = f > 0; flag.current.position.y = .09 * (1 - f * f); flag.current.scale.setScalar(Math.min(1, .3 + f * 3))
    if (!mine) return
    const P = now.P, k = THREE.MathUtils.smoothstep(e, .02, .45); if (P) P.n.copy(now.from).lerp(now.to, k).normalize()
    while (now.pats < CASTLE.pats.length && e >= CASTLE.pats[now.pats]) { now.pats++; activity('sand', .8, 'Sand pats') }
    if (e >= CASTLE.flag && !now.told) { now.told = true; activity('twig', .5, 'Flag goes in'); toast('A fine castle! The tide will take it tonight.', 'shell') }
    if (e >= CASTLE.dur) now.site = now.P = null
  })
  return <Cull n={c.n} d={NEARBY}><group position={at.pos} quaternion={at.q} scale={c.s}>
    <primitive object={parts[0]} /><group ref={sand}><primitive object={parts[1]} /></group><group ref={flag}><primitive object={parts[2]} /></group>
  </group></Cull>
}
export function BeachPlay() {
  useEffect(() => { NEAR.add(offer); return () => { NEAR.delete(offer); now.site = now.P = null } }, [])
  return <>
    {stretches.map((b, j) => <Cull key={j} n={b.n} d={NEARBY}>{Object.entries(b.sets).map(([item, s]) => <Growing key={item} item={item} prop={growing[item].prop} at={s.at} finds={s.finds} there={s.there} whole={growing[item].whole} />)}</Cull>)}
    {sites.map(c => <Castle key={c.i} c={c} />)}
  </>
}
if (typeof window !== 'undefined') window.__beach = { pick, build, growing, castles: sites, stretches }

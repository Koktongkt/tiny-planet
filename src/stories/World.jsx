// What the stories put into the world (lazy, after stories/live.js): the signs over the neighbours who have a chapter for her.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { NPCS, TALK } from '../talk/state.js'
import { HOME } from '../home/state.js'
import { VIEW } from '../common.jsx'
import { G, subscribe } from '../game/store.js'
import { staying, told, waiting } from './live.js'
import { makeSign } from './things/notes.js'
import { open, raceAgain } from './things/deeds.js'
import { SITES, frameAt, uphill } from './things/sites.js'
import { makeRibbon } from './things/ribbon.js'
import Shelf from './Shelf.jsx'
import Painting from './Painting.jsx'
import LastPage from './LastPage.jsx'
import Spoon, { inHall } from './Spoon.jsx'
import Remains from './Remains.jsx'
import Finds from './Finds.jsx'
import Fields from './Fields.jsx'
import Coast from './Coast.jsx'
import { tick as tickScene } from './things/scenes.js'
import { tick as tickWalk } from './things/walk.js'
import { tick as tickRace } from './things/race.js'
import { tick as tickLids } from './things/lids.js'
import { tick as tickFollow } from './things/follow.js'
import { tick as tickFields } from './things/fieldwork.js'
import { tick as tickCoast } from './things/coastwork.js'
import { makeShawl } from './things/shawl.js'
import { LAYOUT } from '../home/interior.jsx'
import { enableOutdoorShadows } from '../world/outdoorLight.js'

const MOST = 4, FAR = 9 // signs at once; world units
const at = new THREE.Vector3(), up = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), side = new THREE.Vector3(), m = new THREE.Matrix4(), inv = new THREE.Matrix4()

/** The sign over a head: an exclamation bubble for a new story, a thought for one under way. It rests while she talks with them,
 *  and while they are indoors. */
function Signs() {
  const root = useRef(), camera = useThree(s => s.camera)
  const signs = useMemo(() => { const looks = [makeSign('fresh'), makeSign('cloud')] // one set of shapes for all of them
    return Array.from({ length: MOST }, () => { const o = new THREE.Group(); o.add(...looks.map(x => x.clone())); o.visible = false; o.matrixAutoUpdate = false; return o }) }, [])
  useEffect(() => () => signs[0].traverse(o => o.geometry?.dispose()), [signs])
  const who = useRef([]), clock = useRef(0), grow = useRef(new Map())
  useFrame((_, dt) => {
    const t = clock.current += dt
    if (VIEW.mode !== 'follow' || HOME.inside || HOME.alt || G.ui.panel) { for (const o of signs) o.visible = false; return }
    if (!who.current.next || t > who.current.next) { // who has something is asked twice a second
      const P = window.__player, all = TALK.keeper?.ready ? [...NPCS, ...TALK.locals, TALK.keeper] : [...NPCS, ...TALK.locals]
      const near = all.filter(o => o.ready && o.obj?.visible && o.n && P.n.angleTo(o.n) * 10.4 < FAR)
      who.current = near.map(npc => ({ npc, has: waiting(npc) })).filter(x => x.has).slice(0, MOST); who.current.next = t + .5
    }
    inv.copy(root.current.matrixWorld).invert(); camera.getWorldPosition(eye).applyMatrix4(inv)
    signs.forEach((o, i) => {
      const it = who.current[i]; o.visible = !!it; if (!it) return
      const { npc, has } = it; o.children[0].visible = has.fresh; o.children[1].visible = !has.fresh
      const talking = TALK.open === npc, k0 = grow.current.get(npc.key) || 0, k = k0 + ((talking ? 0 : 1) - k0) * Math.min(1, dt * 7); grow.current.set(npc.key, k)
      if (k < .02) { o.visible = false; return }
      npc.obj.getWorldPosition(at).applyMatrix4(inv); up.copy(at).normalize()
      const d = eye.distanceTo(at), s = k * Math.min(1.6, Math.max(.8, d * .26))
      at.addScaledVector(up, (npc.h || .92) + .03 + .045 * s + Math.sin(t * 1.9 + i * 1.7) * .014)
      look.copy(eye).sub(at).addScaledVector(up, -look.dot(up)).normalize(); side.crossVectors(up, look)
      m.makeBasis(side, up, look).scale(eye.set(s, s, s)).setPosition(at); o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; camera.getWorldPosition(eye).applyMatrix4(inv)
    })
  })
  return <group ref={root} name="story-signs">{signs.map((o, i) => <primitive key={i} object={o} />)}</group>
}


/** a drop that points at the gate, the letterbox or the place for a ribbon while a story asks for it */
function Marks() {
  const drops = useMemo(() => { const one = makeSign('here'); return Array.from({ length: 4 }).map(() => { const o = one.clone(); o.visible = false; return o }) }, [])
  useEffect(() => () => drops[0].traverse(o => o.geometry?.dispose()), [drops])
  const now = useRef([]), clock = useRef(0), next = useRef(0)
  useFrame((_, dt) => {
    const t = clock.current += dt, off = VIEW.mode !== 'follow' || HOME.inside || HOME.alt || G.ui.panel || TALK.open
    if (t > next.current) { next.current = t + .5; now.current = open().filter(x => x[0] !== 'loaf').map(x => x[1]).filter((s, i, all) => all.findIndex(o => o.n === s.n) === i) }
    drops.forEach((o, i) => { const s = now.current[i]; o.visible = !off && !!s; if (!o.visible) return
      o.position.copy(s.pos).addScaledVector(s.n, (s.up || .5) + .24 + Math.sin(t * 2.4 + i) * .022); o.quaternion.setFromUnitVectors(UP, s.n).multiply(turn.setFromAxisAngle(UP, t * 1.1)) })
  })
  return <group name="story-marks">{drops.map((o, i) => <primitive key={i} object={o} />)}</group>
}
const UP = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion()

/** Suzu's ribbons, where she has tied them. They point uphill; the one on the Peak goes round, and then straight up. */
const ORDER = ['ribbon mill', 'ribbon pier', 'ribbon rice', 'ribbon tree']
const tied = () => { const e = told('ribbons'); return [...ORDER.filter((_, i) => e.ch >= 1 || e.step >= 1 && e.got?.includes(i)), ...e.ch >= 3 ? ['ribbon peak'] : []].join() }
function Ribbon({ name, colour }) {
  const site = SITES[name], peak = name === 'ribbon peak'
  const r = useMemo(() => { const r = makeRibbon(colour); frameAt(site, uphill(peak ? around(site.n) : site.n)).decompose(r.root.position, r.root.quaternion, r.root.scale); enableOutdoorShadows(r.root); return r }, [site, colour, peak])
  useEffect(() => () => r.dispose(), [r])
  const t = useRef(0)
  useFrame((_, dt) => {
    r.root.visible = !!window.__player && window.__player.n.angleTo(site.n) * 10.4 < 14
    if (peak && r.root.visible) { t.current += dt; const k = t.current % 9; r.flag.rotation.set(0, Math.min(k, 6) * 2.1, THREE.MathUtils.smoothstep(k, 5.4, 6.6) * (1 - THREE.MathUtils.smoothstep(k, 8.2, 9)) * 1.35, 'YZX') }
  })
  return <primitive object={r.root} />
}
const around = n => new THREE.Vector3(0, 1, 0).cross(n).add(n).normalize()
function Ribbons() {
  const [list, set] = useState(tied)
  useEffect(() => subscribe(() => set(tied())), [])
  return list && list.split(',').map(name => <Ribbon key={name} name={name} colour={told('ribbons').set.colour || 'red'} />)
}

/** Fuku's shawl, over the reading chair once it is hers */
const worn = () => { const e = told('blanket'); return e.done == null ? null : e.set.stripe || 'sunpetal' }
function Shawl() {
  const [stripe, set] = useState(worn), o = useMemo(() => stripe && makeShawl(stripe), [stripe]), { x, z, yaw } = LAYOUT.armchair
  useEffect(() => subscribe(() => set(worn())), [])
  useEffect(() => { o?.traverse(x => x.layers.enable(5)); return () => o?.traverse(x => x.geometry?.dispose()) }, [o])
  return o && <primitive object={o} position={[x, 0, z]} rotation-y={yaw} name="story-shawl" />
}
/** what the stories bring into the cottage: it lives in the room's own group, like the furniture */
function Indoors() {
  const [room, set] = useState(HOME.roomObj)
  useFrame(() => { if (HOME.roomObj !== room) set(HOME.roomObj) })
  return room && createPortal(<><Shelf /><Shawl /><Painting /><LastPage /></>, room)
}

/** and into the museum's hall, while she is in it */
function Hall() {
  const [hall, set] = useState(null)
  useFrame(() => { const m = window.__museum, now = m?.inside && inHall() ? m.obj : null; if (now !== hall) set(now) })
  return hall && createPortal(<Spoon />, hall)
}

/** the talk at a door, the walk with the jar, the race, the jars' lids, a petal or a bee to follow, a quiet minute, whatever goes on at the harbour, and the guests who sit a little longer because she is coming to pour */
function Scenes() {
  const clock = useRef(0), kept = useRef([])
  useFrame((_, dt) => {
    tickScene(); tickWalk(Math.min(dt, .1)); tickRace(Math.min(dt, .1) || .016); tickLids(); tickFollow(Math.min(dt, .1)); tickFields(Math.min(dt, .1)); tickCoast(Math.min(dt, .1))
    if ((clock.current += dt) < .5) return
    clock.current = 0
    for (const npc of kept.current) npc.stays = false
    kept.current = staying().map(key => NPCS.find(o => o.key === key)).filter(Boolean); for (const npc of kept.current) npc.stays = true
  })
  return null
}

window.__stories.race = raceAgain
export default function StoriesWorld() { return <><Signs /><Marks /><Ribbons /><Remains /><Finds /><Fields /><Coast /><Scenes /><Indoors /><Hall /></> }

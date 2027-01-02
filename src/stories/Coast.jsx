// What there is to see in the stories of the lake's dock and the harbour, while they happen and afterwards (lazy, in World.jsx):
// the Mayor and his flies, the coats of paint and the two names on Gonta's bow, Margaret in the end tray and on her way home,
// Mina's bottle, her list and her bell, the hooks at Nagi's stall, a heron with a float, and a tune that floats along behind her.
// Shapes: things/coast.js. Where: things/shores.js. What she does there: things/coastwork.js. What stays: things/afterCoast.js
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { G, toast } from '../game/store.js'
import { outfits } from '../home/personal.js'
import { HOME } from '../home/state.js'
import { HOME_S } from '../beefarm/layout.js'
import { T } from '../common.jsx'
import { TALK, talkActor } from '../talk/state.js'
import { compose } from '../props/kit.js'
import { R, SEA_W, height } from '../world.js'
import { SLOTS } from '../world/square.js'
import { east, harbourLift, stalls } from '../world/harbourPlan.js'
import { waterRadius } from '../world/lakeRide.js'
import { WATER_DROP } from '../world/shoreSetting.js'
import { followWave } from '../world/harbourSwell.js'
import { THIRD } from '../world/thirdBuoy.js'
import { makeGull } from '../world/gull.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { deed, told } from './live.js'
import { Near, groundAt } from './Finds.jsx'
import { sheen } from './Fields.jsx'
import { freeToday, todays } from './things/afterCoast.js'
import { MOUTH, THREAD, bell, bellBuoy, bottle, bow, float, fly, goesHome, heron, heronFoot, heronHead, hooks, list, margaret, mayor, mayorTail, mine, note } from './things/coast.js'
import { BUOY, SHOW, TIED, ring, tune } from './things/coastwork.js'
import { LAMP, LILY } from './things/shores.js'
import { SITES } from './things/sites.js'
import { at } from './things/models.js'

const PI = Math.PI, V = THREE.Vector3, over = id => told(id).done != null, smooth = THREE.MathUtils.smoothstep, SEA = R + SEA_W - WATER_DROP
const a = new V(), b = new V(), q = new THREE.Quaternion()
/** a frame on the water at `n`: z toward `to`, y up */
const onWater = (n, to, radius = SEA) => { const z = to.clone().addScaledVector(n, -n.dot(to)).normalize(); return new THREE.Matrix4().makeBasis(new V().crossVectors(n, z), n, z).setPosition(n.clone().multiplyScalar(radius)) }
const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g }
const made = fn => compose(fn)
const free = o => o?.traverse(x => { if (!x.userData.shared) x.geometry?.dispose() })
/** rings that open on the water, one after another, from `t0` on */
const ripple = () => { const o = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#f2fff9', transparent: true, depthWrite: false, opacity: 0 })); o.material.userData.own = true; o.renderOrder = 3; return o }
function open(rings, t, t0, size = 1) { rings.forEach((o, i) => { const u = (t - t0 - i * .38) / 1.7; o.visible = u > 0 && u < 1; if (o.visible) { o.scale.setScalar(size * (.03 + .24 * u)); o.material.opacity = .62 * (1 - u) } }) }

// ---------- the Mayor ----------
/** everything about him is slow: `up` how far he has come, and the rest is which way he looks */
const big = () => {
  const body = group(made(k => mayor(k))), tail = group(made(k => mayorTail(k))), other = made(k => k.within(at(...MOUTH), () => mine(k, SHOW.on?.mine))), fish = group(body, tail, other)
  tail.position.z = -.18; const dark = sheen(['#22423f', '#3c6a63']); dark.scale.setScalar(.34)
  const { kind } = SHOW.on, lure = ['visit', 'lamp'].includes(kind) ? null : group(made(k => k.within(at(0, 0, 0, 1.7), () => kind === 'take' ? mine(k, SHOW.on.mine) : fly(k, THREAD[kind])))), rings = [0, 1, 2].map(ripple), bubble = made(k => k.ball(.02, [0, 0, 0], '#eafcff', { lo: [12, 9] }))
  const g = group(dark, fish, ...rings, bubble); if (lure) g.add(lure); g.userData = { fish, tail, other, dark, lure, rings, bubble }; return g
}
const lampAt = (() => { const inv = onWater(LILY, SITES.board.n, waterRadius).invert(); return LAMP.clone().multiplyScalar(waterRadius).applyMatrix4(inv) })()
function swim(g, t) {
  const { fish, tail, other, dark, lure, rings, bubble } = g.userData, { kind, long } = SHOW.on, u = smooth(t, .4, 2.6) * (1 - smooth(t, long - 2.4, long - .3))
  let x = 0, z = -.1, yaw = 0, pitch = 0, y = -.3 + .262 * u
  if (kind === 'blue') { const s = smooth(t, 1.6, 6.2), k = -s * 2 * PI + PI; x = Math.sin(k) * .27; z = Math.cos(k) * .24; yaw = k - PI / 2 }
  if (kind === 'yellow') { z = -.3 + .06 * smooth(t, 1, 3); const s = smooth(t, 2.7, 4.6); yaw = PI * s; z += .2 * s; pitch = .34 * smooth(t, 4.2, 5) * (1 - smooth(t, 5.8, 6.6)) }
  if (kind === 'green') { z = -.5 + .24 * smooth(t, 1, 3.4); pitch = -.3 * smooth(t, 2.6, 3.6) * (1 - smooth(t, 5.8, 6.6)) }
  if (kind === 'take') { z = -.52 + .32 * smooth(t, 1, 3.2) - .5 * smooth(t, 5.2, 7.4); yaw = PI * smooth(t, 4, 5.6); pitch = -.16 * smooth(t, 2.4, 3.2) * (1 - smooth(t, 3.4, 4.2)) }
  if (kind === 'lamp' || kind === 'visit') { const s = smooth(t, .6, 3.4); x = lampAt.x * .9; z = lampAt.z - .62 + .36 * s; yaw = .22 * Math.sin(t * .7); pitch = -.22 * smooth(t, 2.6, 3.8) * (1 - smooth(t, long - 3.4, long - 2.2)) }
  fish.position.set(x, y + Math.sin(t * 1.1) * .006, z); fish.rotation.set(pitch, yaw + Math.sin(t * 2.1) * .05, 0, 'YXZ'); tail.rotation.y = Math.sin(t * 2.1 - .9) * .26 + (kind === 'yellow' ? Math.sin(t * 7) * .22 * smooth(t, 4.4, 4.9) * (1 - smooth(t, 5.9, 6.3)) : 0)
  other.visible = kind === 'visit' || kind === 'take' && t > 3.3
  dark.position.set(x, .004, z); dark.rotation.y = yaw + PI / 2; dark.material.opacity = .8 * smooth(t, 0, 1.6) * (1 - smooth(t, long - 1.2, long)) * (1 - .55 * u)
  if (lure) { lure.visible = kind === 'take' ? t < 3.25 : t < long - .6; lure.position.y = .004 + Math.sin(t * 2.6) * .004 - (kind === 'green' ? .01 * smooth(t, 3.5, 3.7) : 0); lure.rotation.y = Math.sin(t * .8) * .3 }
  for (const r of rings) r.position.set(kind === 'green' || kind === 'take' ? 0 : x, .006, kind === 'green' || kind === 'take' ? .02 : z); open(rings, t, kind === 'take' ? 3.1 : kind === 'green' ? 3.6 : 2.1, 1.3)
  const p = (t - 3.5) / 1.9; bubble.visible = (kind === 'green' || kind === 'visit') && p > 0 && p < 1; if (bubble.visible) { bubble.scale.setScalar(.5 + 1.3 * Math.min(1, p * 1.6)); bubble.position.set(x, .012 + .02 * p, z + .25) }
}

// ---------- somebody goes home, and a bottle goes round ----------
/** out of her hands and into the water: how high, and how far along, at `u` */
const arc = (o, u, from, high = .22) => { o.position.set(0, from[1] * (1 - u) + high * Math.sin(PI * u), from[2] * (1 - u)) }
const seaside = () => { // beside the boat, on her right
  const p = window.__player, n = p.harbour && p.sailing ? p.n.clone() : p.n, f = p.fwd, right = new V().crossVectors(f, n); return onWater(n.clone().addScaledVector(right, .52 / R).addScaledVector(f, .22 / R).normalize(), n)
}
const waterFor = on => {
  if (on.spot) return onWater(on.spot.n, window.__player.n, on.spot.surface)
  if (SITES[on.place].sea) return seaside()
  const { water, n } = SITES[on.place]; return on.place === 'margaret rocks' ? groundAt(water, n, .012) : onWater(water, n)
}
const leaving = () => { const fish = group(made(k => k.within(at(0, 0, 0, 1.5), () => margaret(k, SHOW.on.kind)))), rings = [0, 1, 2].map(ripple), air = Array.from({ length: 5 }, () => made(k => k.ball(.007, [0, 0, 0], '#eafcff', { lo: [8, 6], out: false }))), g = group(fish, ...rings, ...air); g.userData = { fish, rings, air, body: fish.children[0] }; return g }
function goHome(g, t) {
  const { fish, rings, air, body } = g.userData, { place, kind } = SHOW.on, rocks = place === 'margaret rocks', sea = SITES[place]?.sea
  const u = Math.min(1, Math.max(0, (t - .55) / .7)); fish.visible = t > .55; body.rotation.y = -PI / 2
  arc(fish, u, sea ? [0, .2, .1] : [0, .4, .42]); fish.rotation.set(0, 0, 0)
  const off = rocks ? 4.4 : 3.6, down = smooth(t, off, off + 1.3)
  if (rocks) { fish.position.z -= .42 * down; fish.position.y += .05 * Math.sin(PI * down) - .1 * smooth(down, .5, 1); fish.rotation.y = PI * smooth(t, 1.4, 2) + (t > 1.3 && t < off ? Math.sin(t * 9) * .05 * (1 - smooth(t, 1.3, 2.4)) : 0); open(rings, t, off + .9, .8); for (const r of rings) r.position.set(0, .0, -.4) }
  else {
    const look = smooth(t, 1.5, 2) * (1 - smooth(t, off - .3, off)); body.rotation.z = (kind === 'flounder' ? .5 : .95) * look - .9 * down; if (u >= 1) fish.position.y = -.045 + .012 * Math.sin(t * 3) + .03 * look - .2 * down; fish.position.z -= .2 * down; open(rings, t, 1.2); if (kind === 'puffer') body.scale.setScalar(1 - .36 * smooth(t, 2.3, 3.5)) }
  air.forEach((o, i) => { const p = (t - 2.3 - i * .24) / .9; o.visible = kind === 'puffer' && p > 0 && p < 1; if (o.visible) o.position.set(Math.sin(i * 2.4) * .03, .03 + p * .12, .06 + Math.cos(i * 2.4) * .03) })
}
const sent = () => { const glass = group(made(k => k.within(at(0, 0, 0, 1.5), () => bottle(k)))), rings = [0, 1, 2].map(ripple), g = group(glass, ...rings); g.userData = { glass, rings }; return g }
function setsOff(g, t) {
  const { glass, rings } = g.userData, shore = !SITES[SHOW.on.place].sea, from = shore ? [0, .45, .95] : [0, .2, .1], begins = shore ? .8 : .5, u = Math.min(1, Math.max(0, (t - begins) / (shore ? 1.1 : .5))), go = Math.max(0, t - begins - 2.2)
  glass.visible = t > begins; arc(glass, u, from, shore ? .55 : .12); glass.rotation.set(0, u < 1 ? t * 6 : .5 * Math.sin(t * .9), u < 1 ? 0 : .22 * Math.sin(t * 2.2)); if (u >= 1) { glass.position.y = -.022 + .01 * Math.sin(t * 2.6); glass.position.z = -.05 * go * go; glass.position.x = .05 * go }
  open(rings, t, begins + (shore ? 1.1 : .5))
}

// ---------- the letter at the gate ----------
const envelope = () => { const o = made(k => { k.box([.075, .052, .004], [0, 0, 0], '#fff6e0', { r: .002 }); for (const s of [-1, 1]) k.box([.046, .0022, .001], [s * .018, .009, .0026], '#c9a98a', { r: 0, out: false, rot: [0, 0, s * .55] }); k.ball([.005, .005, .002], [0, -.002, .0028], '#d9655b', { out: false, lo: [8, 6] }) }), g = group(o); g.userData.o = o; return g }
function blownAway(g, t) { const { o } = g.userData, u = Math.max(0, t - 1); o.visible = u > 0; o.position.set(.16 * u + .22 * Math.sin(u * 1.3), .5 + .1 * u * u + .1 * Math.sin(u * 2.1), -.24 * u); o.rotation.set(.5 * Math.sin(u * 2.4), u * 1.6, .7 * Math.sin(u * 1.7)); o.scale.setScalar(1.15 * (1 - smooth(u, 6.2, 7.8))) }
const ACTS = {
  mayor: { make: big, move: swim, frame: () => onWater(LILY, SITES.board.n, waterRadius) },
  margaret: { make: leaving, move: goHome, frame: waterFor },
  bottle: { make: sent, move: setsOff, frame: on => on.place === 'bottle shore' ? onWater(SITES['bottle shore'].at.clone().addScaledVector(SITES['bottle shore'].water.clone().sub(SITES['bottle shore'].at), .55).normalize(), SITES['bottle shore'].n) : waterFor(on) },
  letter: { make: envelope, move: blownAway, frame: () => { const o = talkActor('postman'), n = o?.n || SITES.post.at; return groundAt(n.clone(), SITES.post.n) } },
}
/** whatever is going on now, for as long as it goes on */
function Acts() {
  const [now, set] = useState(null), root = useRef(), o = useMemo(() => now && ACTS[now.what] ? ACTS[now.what].make() : null, [now]), frame = useMemo(() => o && ACTS[now.what].frame(now), [o, now])
  useEffect(() => () => { free(o); o?.traverse(x => { if (x.material?.userData.own) x.material.dispose() }) }, [o])
  useFrame(() => { if (SHOW.on !== now) return set(SHOW.on); if (o && now) { ACTS[now.what].move(o, now.t); if (root.current) root.current.visible = true } })
  return o && <group ref={root} visible={false} name={'story-act-' + now.what} matrixAutoUpdate={false} matrix={frame} onUpdate={g => { g.matrixWorldNeedsUpdate = true }}><primitive object={o} /></group>
}

// ---------- the bow ----------
/** the board at the bow, in the boat's own frame: on the side that faces the pier */
const PROW = at(-.102, .158, .43, .98).multiply(new THREE.Matrix4().makeRotationY(-.93)).multiply(new THREE.Matrix4().makeRotationX(-.3))
/** which coats are gone, how much of the first word can be read, what is under it, and who has walked over it */
function bowNow() {
  const { ch, set } = told('biscuit'), done = over('biscuit'), rub = TIED.rub || [0, 0], first = ch > 2 ? [4, 5] : rub, t = SHOW.on?.what === 'gull' ? SHOW.on.t : 0
  return [...first, done ? set.paint || 'rust' : TIED.paint || '-', +(done || t > 3.2)].join()
}
function Bow() {
  const [now, set] = useState(''), clock = useRef(0), bird = useRef(null)
  useFrame((_, dt) => {
    const her = window.__player?.n, near = G.boat && her && her.distanceTo(SITES.bow.at) * R < (now ? 12 : 10)
    if ((clock.current += dt) > .2) { clock.current = 0; set(near ? bowNow() : '') }
    const on = near && SHOW.on?.what === 'gull', g = bird.current // Gerald
    if (on && !g) { const gull = bird.current = makeGull(); gull.root.scale.setScalar(.082); G.boat.add(gull.root) }
    else if (!on && g) { g.root.removeFromParent(); bird.current = null } // (every gull borrows the same shapes, world/gull.js keeps them)
    if (on && g) { const { t } = SHOW.on, down = smooth(t, .2, 1.7), up = smooth(t, 9.4, 11.6), air = 1 - down + up, walk = smooth(t, 2.2, 4.4); g.root.position.set(-.06 - .5 * (1 - down), .172 + .9 * (1 - down) + 1.1 * up, .33 + .2 * walk - .6 * (1 - down) + .8 * up); g.root.rotation.y = .1 + (walk >= 1 && up <= 0 ? -1.5 * smooth(t, 4.6, 5.2) : 0); g.pose(t, Math.min(1, air * 2.4), Math.sin(t * 11) * .7 * Math.min(1, air * 2), 0, 0, 0) }
  })
  useEffect(() => {
    const boat = G.boat; if (!now || !boat) return
    const [rubbed, word, under, gull] = now.split(','), o = made(k => bow(k, { rubbed: +rubbed, word: +word, under: under === '-' ? undefined : under, gull: gull === '1' }))
    o.applyMatrix4(PROW); o.name = 'story-bow'; boat.add(o); enableOutdoorShadows(o)
    return () => { boat.remove(o); free(o) }
  }, [now])
  useEffect(() => () => { bird.current?.root.removeFromParent() }, [])
  return null
}

// ---------- what hangs, stands and lies about ----------
const dark = () => T.night + T.dusk * .8 > .35
const counter = (s, k) => new THREE.Matrix4().makeBasis(new V().crossVectors(s.n, s.fwd).normalize(), s.n, s.fwd).setPosition(s.n.clone().multiplyScalar(R + height(s.n) + (s === SLOTS.oharu ? .012 : harbourLift(s.n)))).multiply(new THREE.Matrix4().makeScale(k, k, k))
const tackle = new THREE.Matrix4().makeBasis(new V().crossVectors(stalls[0].n, stalls[0].fwd).normalize(), stalls[0].n, stalls[0].fwd).setPosition(stalls[0].n.clone().multiplyScalar(R + east.level)).multiply(at(-.02, .43, .372)), fishmonger = counter(SLOTS.oharu, HOME_S * SLOTS.oharu.scale), TRAY = [-.235, .405, .262]
/** who is in the end tray today, if anybody */
function inTray() {
  const { ch, step, done } = told('margaret'); if (done != null) return freeToday(G.s) ? todays(G.s) : null
  return step === 0 && deedFor('margaret') ? ['mackerel', 'flounder', 'puffer'][ch] : null
}
const deedFor = id => TALK.lines?.story?.id === id || window.__stories?.R.entryOf(G.s, id).day !== G.s.day
const MY = () => { const o = outfits[G.s.look?.outfit] || outfits.denim; return [o.scarf, '#fff3d6', '#37566b'] }
const hung = () => over('float') ? 'mine' : TIED.hung ? 'full' : 'loose'
const has = () => told('float').ch > 1 || told('float').got?.includes(2)
/** he looks at whoever comes near, and then he looks at the lake again, which is more interesting */
const bird = () => { const body = made(k => heron(k)), head = group(made(k => heronHead(k))), foot = group(made(k => heronFoot(k))), cork = made(k => k.within(at(0, 0, 0, 1.15), () => float(k, ['#7f9fb8', '#fff3d6', '#d8955a']))), g = group(body, head, foot, cork); head.position.set(0, .29, .055); foot.position.set(.03, .2, .025); g.userData = { head, foot, cork }; return g }
function wades(g, t) {
  const { head, foot, cork } = g.userData, on = SHOW.on?.what === 'heron' ? SHOW.on.t : null, mineNow = has() || on > .9, her = window.__player.n, near = her.distanceTo(SITES.heron.at) * R
  const look = on != null ? smooth(on, 1, 1.9) * (1 - smooth(on, 5.4, 6.2)) : 0, step = has() && on == null ? 1 : on != null ? smooth(on, 3.3, 4) : 0, turn = near < 3 && Math.sin(t * .23) > -.2 ? .55 * Math.sin(t * .31) : 1.1 * Math.sin(t * .17)
  head.rotation.set(.55 * look + .03 * Math.sin(t * .9), (1 - look) * turn, 0, 'YXZ'); cork.visible = mineNow; cork.position.set(.075, .135, .115); cork.rotation.set(PI / 2, 0, -.7)
  foot.position.set(.03 + .018 * step, .2 - .005 * step, .025 + .04 * step); foot.rotation.x = .9 * (1 - step) - .12 * step
}
const LIST = [
  ...['loose', 'full', 'mine'].map(v => ({ id: 'hooks-' + v, n: stalls[0].n, on: () => hung() === v, make: () => made(k => hooks(k, { full: v !== 'loose', mine: v === 'mine' ? MY() : null })), matrix: tackle })),
  // it has been on for twenty years. It's a very good lamp
  { id: 'hook-lamp', n: stalls[0].n, on: () => true, shade: false, matrix: tackle.clone().multiply(at(.3, .02, .02)), make: () => { const shell = made(k => { k.box([.04, .01, .04], [0, .052, 0], '#5f5a55', { r: .002 }); k.box([.04, .008, .04], [0, -.03, 0], '#5f5a55', { r: .002 }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.stick([.0024, .08], [x * .016, .01, z * .016], '#5f5a55'); k.ring(.012, .0025, [0, .066, 0], '#5f5a55') }), glow = made(k => { k.pill([.0125, .05], [0, .01, 0], '#ffdb85', { glow: true, out: false }); k.halo([0, .01, 0], .17, '#ffcf7d', { flicker: true }) }), out = made(k => k.pill([.0125, .05], [0, .01, 0], '#f2e6c8', { out: false })), g = group(shell, glow, out); g.userData = { glow, out }; return g },
    move(g) { const { glow, out } = g.userData; glow.visible = dark() && performance.now() > TIED.dark; out.visible = !glow.visible } },
  ...['mackerel', 'flounder', 'puffer'].map(kind => ({ id: 'tray-' + kind, n: SLOTS.oharu.n, on: () => inTray() === kind, shade: false, make: () => made(k => k.within(at(...TRAY, 1.45, .35), () => margaret(k, kind))), matrix: fishmonger })),
  { id: 'goes-home', n: SLOTS.oharu.n, on: () => told('margaret').ch > 2, make: () => made(k => k.within(at(-.4, .305, .285, 1.25, .16), () => goesHome(k))), matrix: fishmonger },
  ...['party', 'snow', 'listening'].map(sound => ({ id: 'list-' + sound, n: SITES.list.at, on: () => over('buoy') && (told('buoy').set.sound || 'snow') === sound, make: () => made(k => list(k, sound)), matrix: groundAt(SITES.list.at, SITES.list.n, harbourLift(SITES.list.at)) })),
  { id: 'bottle', n: SITES['bottle shore'].at, on: () => !!deed('bottle shore') && SHOW.on?.what !== 'bottle', shade: false, make: () => made(k => k.within(at(0, 0, 0, 1.5, .5), () => bottle(k))), matrix: groundAt(SITES['bottle shore'].at, SITES['bottle shore'].n, -.006) },
  { id: 'heron', n: SITES.heron.at, on: () => told('float').ch > 0, make: bird, move: wades, matrix: onWater(SITES.heron.at, SITES.heron.n, waterRadius - .035) },
]
/** her bell, further out than anything else. It rings when a good wave comes by, and it can be heard from the pier */
const BELL = [{ id: 'buoy', n: THIRD.n, on: () => over('buoy'), make() { const hangs = group(made(k => k.within(at(0, 0, 0, 1.3), () => bell(k)))), g = group(group(made(bellBuoy), hangs)); hangs.position.set(0, .275, 0); g.userData = { hangs, next: 2 }; return g }, matrix: onWater(THIRD.n, east.n),
  move(g, t) { const o = g.children[0], { hangs } = g.userData, rung = (performance.now() - BUOY.rung) / 1000; followWave(o, THIRD.n, AWAY, ACROSS, 1.85); hangs.rotation.z = Math.sin(t * 2.2) * .12 + (rung < 3 ? Math.sin(rung * 9) * .55 * (1 - rung / 3) : 0); if (t > g.userData.next) { g.userData.next = t + 7 + 5 * Math.abs(Math.sin(t)); ring(.55) } } }]
const AWAY = east.fwd.clone().addScaledVector(THIRD.n, -east.fwd.dot(THIRD.n)).normalize(), ACROSS = new V().crossVectors(THIRD.n, AWAY)

// ---------- a tune that she carries about ----------
const COLOUR = ['#5f8fb5', '#d9655b', '#7fb069', '#c98fc0']
/** it goes along behind her, a few notes at a time. Past Sachi's it comes back with soup in it */
function Tune() {
  const [on, set] = useState(false), root = useRef(), clock = useRef(0), past = useRef([]), soup = useRef(null)
  const notes = useMemo(() => on && Array.from({ length: 4 }, (_, i) => made(k => k.within(at(0, 0, 0, 1.25), () => note(k, COLOUR[i], i === 2)))), [on])
  useEffect(() => () => { if (notes) notes.forEach(free) }, [notes])
  useFrame(({ camera }, dt) => {
    const p = window.__player, e = told('tune'), carries = e.done == null && (e.ch === 1 || e.ch === 2), loud = performance.now() < tune.until, now = !!p && !HOME.inside && !HOME.alt && (carries || loud) && !p.sailing
    if (now !== on) return void set(now)
    if (!on || !notes || !root.current) return
    const t = clock.current += dt, way = past.current; a.copy(p.n).multiplyScalar(R + height(p.n) + harbourLift(p.n) + .5)
    if (!way.length || way[0].distanceTo(a) > .07) way.unshift((way.length < 24 ? new V() : way.pop()).copy(a))
    root.current.getWorldQuaternion(q).invert().multiply(camera.quaternion)
    notes.forEach((o, i) => {
      const k = way[Math.min(way.length - 1, 4 + i * 5)], n = b.copy(k).normalize(), rest = way.length < 6 || way[0].distanceTo(k) < .1, s = loud ? 1 : .62 + .2 * Math.sin(t * .8 + i * 1.7)
      o.position.copy(k).addScaledVector(n, .05 + .05 * Math.sin(t * 1.7 + i * 1.4) + (loud ? .1 : 0)); if (rest) { a.crossVectors(n, p.fwd); o.position.addScaledVector(a, Math.sin(t * .6 + i * 1.6) * .22).addScaledVector(p.fwd, -.14 - .05 * i) }
      o.quaternion.copy(q); o.rotateZ(Math.sin(t * 2 + i) * .18); o.scale.setScalar(Math.max(.01, s))
    })
    if (carries && !soup.current) { const o = talkActor('farm wife'); if (o?.ready && o.n && o.obj?.visible && o.n.distanceTo(p.n) * R < 1.7 && !TALK.open) { soup.current = true; toast('There’s a little ginger in the tune now. It’ll wear off.', 'music', 4400) } }
  })
  return <group ref={root} name="story-tune">{notes && notes.map((o, i) => <primitive key={i} object={o} />)}</group>
}
/** hers, in the colours of her scarf. It goes on her line (art/chibi/fishing.js), and its middle sits at the water */
function Mine() {
  const [colours, set] = useState(''), clock = useRef(0)
  useFrame((_, dt) => { if ((clock.current += dt) > .6) { clock.current = 0; set(over('float') ? MY().join() : '') } })
  useEffect(() => {
    if (!colours) return
    const o = G.ownFloat = group(made(k => k.within(at(0, .0355, 0, .65), () => float(k, colours.split(',')))))
    return () => { if (G.ownFloat === o) G.ownFloat = null; o.removeFromParent(); free(o) }
  }, [colours])
  return null
}

export default function Coast() { return <><Near list={LIST} name="story-coast" /><Near list={BELL} far={20} name="story-bell" /><Bow /><Mine /><Acts /><Tune /></> }

import {roomWalk} from '../physics/roomWalk.js'
import {roomActors} from '../physics/actorSpace.js'
// Her house, inside: the door transition, the interior camera (an elevated look into the cut-away room, like a
// diorama), her interior movement, the lights, and crafted decor placed indoors. The furniture lives in interior.jsx.
// The room is built in planet-local space at the planet's centre. While she is inside, the camera only renders
// layer 5 (room + her + lights), so the outside world costs nothing and can never show through.
import * as THREE from 'three'
import { actLocked, startAct } from '../act.js'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HOME, ROOM, DOOR, resolve, freeAt, clearFloorLine, roomToWorld } from './state.js'
import { planWalk } from './path.js'
import { speedEase } from '../animation/playerGait.js'
import { advanceMotion, easeMovement } from '../animation/controller.js'
import { atRoom, atPlanet } from '../game/prompt/anchors.js'
import { O, Merge, GEO, tm, OUT, canvasTex } from './kit.jsx'
import { T, q, VIEW, setViewMode } from '../common.jsx'
import { R, height } from '../world.js'
import { onHouse } from '../world/village.js'
import { yardGate } from './yard.js'
import { gateHasBody } from './fenceWorld.js'
import { PLAYER_RADIUS, DOG_RADIUS } from './fence.js'
import { W, Box, Shell, Floor, Backdrop, Windows, Sunbeam, WindowLight, DoorWay, Smoke, Alcove, BathWalls, LAMP, LAYOUT } from './interior.jsx'
import { Bedding } from './Bedding.jsx'
import { Prop } from '../props/Prop.jsx'
import { PAD, CAM, onTap } from '../touch.jsx'
import { SproutPin, PIN_ROOM } from './pin.jsx'
import { moveIntent, screenYaw, turnStep, walkFactor, clampInYaw, ZMIN, zoomRef, cameraEase, zoomActive } from '../camInput.js'
import { G, emit, toast } from '../game/store.js'
import { CAT } from '../pets/catState.js'
import { BOOT, BootMark, bootStage, prioritizeExit } from '../boot.js'
import { NPCS } from '../talk/state.js'
import { visibleWalkersReady } from './exitFrame.js'
const Cat = React.lazy(() => import('../pets/Cat.jsx').then(m => ({ default: m.Cat })))
// round7: home activities (sleep, cook, bath, tea, read, water plants, feed the pets) + the refined interior clutter: own chunk
const Activities = React.lazy(() => import('./Activities.jsx'))
const PETCAM = q.get('petcam') // debug: close camera on the cat (?petcam=1, or an angle in radians)

const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3()
const LAYER = 5
const tryingOn = () => G.ui.panel === 'cottage' && G.ui.furniture === 'outfits'
export { W, Box }

// ---------- transitions ----------
let snapFrames = HOME.inside ? 3 : 0
// rAF paints the iris; the timer finishes it on wall-clock time so a stalled frame cannot hold the door lock.
function fadeTo(v, ms, ease = (k) => k * k * (3 - 2 * k)) { return new Promise(res => { const v0 = HOME.fade, t0 = performance.now(); let done = false; const step = () => { if (done) return; const k = Math.min(1, (performance.now() - t0) / ms); if (k < 1) { HOME.fade = v0 + (v - v0) * ease(k); requestAnimationFrame(step); return } done = true; HOME.fade = v; res() }; setTimeout(step, ms); step() }) }
// the front door uses the game's opening iris shape (index.html #ld.out), in black (KT: the sky is for the start only),
// with the same soft 18vmax edge (HomeOverlay 'door'). The overlay maps fade v to ring radius -18 + (1 - v) * 198 vmax.
// Closing: v 0.3 -> 1 on a smootherstep over 0.7 s, the ring from just off the screen's corners down past zero until
// the soft edge has covered her. Opening is that close played backwards, from the moment the ring reached zero: the
// same speeds at the same sizes, so it starts as briskly as the close ended its visible part (the old 2.2 s
// cubic-bezier(.6, 0, .3, 1) open lingered at the start), and starting at radius 0 she is revealed once, not faded
// in through the covered edge and then revealed again.
const IRIS_CLOSE = (k) => k * k * k * (k * (6 * k - 15) + 10), IRIS_V0 = 0.3, IRIS_V_ZERO = 1 - 18 / 198 // v at radius 0
const IRIS_K_ZERO = (() => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (IRIS_V0 + (1 - IRIS_V0) * IRIS_CLOSE(m) < IRIS_V_ZERO) lo = m; else hi = m } return lo })() // when the close crosses radius 0
const IRIS_OPEN = (k) => (IRIS_V_ZERO - (IRIS_V0 + (1 - IRIS_V0) * IRIS_CLOSE((1 - k) * IRIS_K_ZERO))) / (IRIS_V_ZERO - IRIS_V0)
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const irisClose = () => { HOME.iris = 'door'; HOME.fade = Math.max(HOME.fade, 0.3); return fadeTo(1, REDUCED ? 250 : 700, IRIS_CLOSE) } // from 0.3: the ring starts just off the screen's corners
const irisOpen = () => { HOME.fade = IRIS_V_ZERO; return fadeTo(IRIS_V0, (REDUCED ? 250 : 700) * IRIS_K_ZERO, IRIS_OPEN).then(() => { if (HOME.fade === IRIS_V0) { HOME.fade = 0; HOME.iris = null } }) }
const fading = () => HOME.fade > 0.02
HOME.enter = async () => {
  if (HOME.busy || HOME.inside || fading()) return; HOME.busy = true; startAct('door'); await new Promise(r => setTimeout(r, 300)); HOME.doorOpen = 1
  await irisClose()
  HOME.inside = true; Object.assign(HOME.hp, { x: DOOR.x, z: DOOR.z - 0.3, yaw: Math.PI, target: null }); snapFrames = 3; HOME.inYaw = 0 // the indoor orbit starts at the front
  HOME.onEnter && HOME.onEnter()
  setTimeout(() => { HOME.doorOpen = 0 }, 350)
  HOME.busy = false // lock ends with the cut; the iris reopening must not wait on the next stalled frame
  await irisOpen()
}
HOME.exit = async () => {
  if (HOME.busy || !HOME.inside || fading()) return
  if (HOME.cancelIdle) HOME.cancelIdle()
  HOME.busy = true
  // Use the door gesture and closing iris to finish nearby models first.
  const walkersReady = prioritizeExit() ? () => visibleWalkersReady(HOME.cam, NPCS, BOOT.done) : null
  startAct('door'); await new Promise(r => setTimeout(r, 300)); HOME.doorOpen = 1
  await irisClose(); clearWalk()
  const P = HOME.P; HOME.inside = false; roomActors.clear()
  if (P && HOME.outN) { P.n.copy(HOME.outN); const f = HOME.outN.clone().sub(HOME.homeN); P.fwd.copy(f.addScaledVector(P.n, -f.dot(P.n)).normalize()); /* she faces straight out from the door; camFront puts the camera in front of her looking back at the house: a front view of her and her cottage */ P.target = null; P.h = 0; P.vy = 0; if (HOME.camFront) HOME.camFront() /* the camera lands in front of her, looking at her */ }
  const outside = new Promise(resolve => { HOME.exitFrame = { resolve, culled: false, walkersReady } })
  HOME.onExit && HOME.onExit()
  setTimeout(() => { HOME.doorOpen = 0 }, 300)
  await outside
  HOME.busy = false
  await irisOpen()
}
// ---------- tap to walk: a route round the furniture (path.js), followed one leg at a time; HOME.tapGoal is the sprout ----------
const moveRoom = roomWalk(resolve)
const WALK_R = 0.09 // her body radius for collisions (resolve below)
const BOUNDS = { x0: -ROOM.A, x1: ROOM.A, z0: -ROOM.B, z1: ROOM.B, cell: 0.05 }
const WK = { left: 0, stuck: 0, replans: 0, goal: null } // left: distance to go at the last check; stuck: s without progress
function clearWalk(arrived = false) {
  if (WK.action) {
    WK.action.status = arrived ? 'arrived' : 'cancelled'
    WK.action = null
  }
  const hp = HOME.hp; hp.target = null; hp.path = null; HOME.tapGoal = null; WK.goal = null
}
function walkTo(gx, gz, action = null) {
  const hp = HOME.hp, plan = planWalk(hp.x, hp.z, gx, gz, { free: (x, z) => freeAt(x, z, WALK_R - 0.005), clear: (ax, az, bx, bz) => clearFloorLine(ax, az, bx, bz, WALK_R - 0.01), bounds: BOUNDS })
  if (WK.action && WK.action !== action) clearWalk()
  if (!plan || (action && plan.snapped)) { clearWalk(); return false }
  WK.action = action
  hp.path = plan.points.map(([x, z]) => ({ x, z })); hp.target = hp.path[0]
  const [ex, ez] = plan.points[plan.points.length - 1]; WK.goal = { x: ex, z: ez }; WK.left = Infinity; WK.stuck = 0
  HOME.tapGoal = action ? null : { x: ex, z: ez, snapped: plan.snapped } // a new object each tap: the sprout drops in again
  return true
}
HOME.walkTo = (x, z, action) => { WK.replans = 0; return walkTo(x, z, action) }
// ---------- her movement inside: camera-relative (keyboard and stick), like outdoors; the drag orbits the camera ----------
HOME.inYaw = 0
HOME.stepInside = (dt, KEYS, P, obj, footLimit=0) => {
  HOME.P = P; HOME.playerObj = obj; const hp = HOME.hp
  let f = 0, turn = 0
  if (CAM.yaw) { HOME.inYaw = clampInYaw(HOME.inYaw - CAM.yaw); CAM.yaw = 0 }
  const mi = moveIntent(KEYS, PAD)
  if (mi.mag > 0) { if (hp.target) clearWalk(); if (HOME.cancelIdle) HOME.cancelIdle() } // part A: any input ends an idle walk / idle pose at once
  if (mi.mag > 0 && !HOME.busy && !actLocked()) { const t = turnStep(hp.yaw, screenYaw(HOME.camYaw, mi.x, mi.y), dt, 10); hp.yaw = t.yaw; f = mi.mag * walkFactor(t.gap); turn = 1 }
  if (hp.target) { // a tapped walk: head for the next corner of the route, ease off only on the last leg
    const last = !hp.path || hp.path.length <= 1, dx = hp.target.x - hp.x, dz = hp.target.z - hp.z, d = Math.hypot(dx, dz)
    if (d < (last ? 0.05 : 0.1)) { if (last) clearWalk(true); else { hp.path.shift(); hp.target = hp.path[0] } }
    if (hp.target) { let dd = Math.atan2(hp.target.x - hp.x, hp.target.z - hp.z) - hp.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); hp.yaw += dd * Math.min(1, dt * 10); f = Math.abs(dd) < 1.2 ? 1 : 0.2 }
  }
  if (HOME.busy || (G.ui.panel) || actLocked()) f = turn = 0
  P.playIntent = Math.abs(f)
  const run = KEYS.shift || (PAD.active && PAD.run)
  const eMul = window.__energyMul ? window.__energyMul() : 1 // Stage E: low energy slows her indoors too; the bicycle cannot be ridden inside
  P.gs = f === 0 && (HOME.busy || G.ui.panel || actLocked()) ? 0 : speedEase(P.gs || 0, f, dt) // gait.js: sets off a little slower than she stops
  const x0 = hp.x, z0 = hp.z, sp = P.gs * (run ? 0.81 : 0.52) / ROOM.S * 1.15 * dt * eMul
  moveRoom(hp, sp, f && !hp.target) // polish: ~22% slower indoors
  // Tucked up in bed she no longer stands on the floor, so Mochi can use that spot to hop up beside her.
  if (HOME.pose?.kind === 'sleep' && HOME.pose.sit > .9) roomActors.remove(hp)
  else roomActors.floor(hp,.102,p=>freeAt(p.x,p.z,.09),!!hp.target)
  const distance = Math.hypot(hp.x - x0, hp.z - z0) * ROOM.S
  const mw = f ? Math.max(0.35, Math.abs(f)) : 0
  easeMovement(P, footLimit && distance<1e-7 ? 0 : mw, dt)
  P.h = 0; P.vy = 0
  // step cycle from how far she really went (after the push-out from walls and furniture), as outdoors: no sliding feet,
  // no stepping on the spot against the table; indoors she walks a little slower, so her steps are a little shorter
  advanceMotion(P, distance, dt, null, 1, false, false, footLimit)
  // stuck on a tapped walk (the cat, a moved prop, a corner the grid missed): no progress for 0.7 s -> plan again from
  // here, once; still stuck -> stop and let the sprout go, rather than push into it
  if (hp.target && WK.goal && !HOME.busy && !G.ui.panel && !actLocked()) { const left = Math.hypot(WK.goal.x - hp.x, WK.goal.z - hp.z)
    if (left < WK.left - 0.03) { WK.left = left; WK.stuck = 0 } else if ((WK.stuck += dt) > 0.7) { if (WK.replans++ < 1) walkTo(WK.goal.x, WK.goal.z, WK.action); else clearWalk() } }
  if (tryingOn()) {
    const turn = -1.02 - hp.yaw
    hp.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-9 * dt))
  }
  obj.position.set(hp.x * ROOM.S, ROOM.y, hp.z * ROOM.S); obj.quaternion.setFromAxisAngle(UP, hp.yaw)
  const ps = HOME.pose
  ps?.sample?.(ps, performance.now() / 1000)
  if (ps && (ps.k > 0.001 || ps.height > 0)) { // round7: home activities place her (bed / tub / chair), eased by ps.k
    _a.set(ps.x * ROOM.S, ROOM.y + ps.y * ROOM.S, ps.z * ROOM.S); obj.position.lerp(_a, ps.k); if (ps.height != null) obj.position.y = ROOM.y + ps.height * ROOM.S; _q.setFromAxisAngle(UP, ps.yaw); if (ps.tilt) _q.multiply(_q2.setFromAxisAngle(_X, ps.tilt)); obj.quaternion.slerp(_q, ps.k) }
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _X = new THREE.Vector3(1, 0, 0)
// interior camera: high above the cut-away front rim looking down into the room (there is no ceiling, so it can never
// clip a wall), easing after her and leaning toward the cat when he's close. Zoom / pitch from the touch + wheel controls.
const camL = new THREE.Vector3(), lookL = new THREE.Vector3(), _goal = new THREE.Vector3(), _look = new THREE.Vector3()
const WIDE = q.get('homecam') === 'wide' // debug: the whole room, concept-style
const FREECAM = /,/.test(q.get('homecam') || '') ? q.get('homecam').split(',').map(Number) : null // debug: ?homecam=x,y,z,lookX,lookY,lookZ (room units)
let fov0 = null
HOME.camera = (camera, g, dt) => {
  if (HOME.fade > 0.001 && HOME.playerObj) { // the iris centres on her (chest height), in or out
    const o = HOME.playerObj; o.updateWorldMatrix(true, false); camera.updateMatrixWorld(); _c.set(0, 0.22, 0).applyMatrix4(o.matrixWorld).project(camera)
    if (_c.z < 1) HOME.irisAt = [Math.min(0.92, Math.max(0.08, _c.x * 0.5 + 0.5)), Math.min(0.92, Math.max(0.08, 0.5 - _c.y * 0.5))] }
  HOME.cam = camera // debug + screenshot tooling: project room points to the screen
  if (!HOME.inside) { if (fov0 != null) { camera.fov = fov0; fov0 = null; camera.updateProjectionMatrix(); camera.layers.set(0) } return HOME.camOverride ? HOME.camOverride(camera, g) : false }
  if (VIEW.mode !== 'follow') setViewMode('follow')
  if (fov0 == null) { fov0 = camera.fov; camera.fov = 46; camera.updateProjectionMatrix(); camera.layers.set(LAYER) }
  // The touch loop can advance after the room module loads but before
  // its group commits. Preserve the last camera until its transform exists.
  if (!HOME.roomObj) return true
  const hp = HOME.hp, z = Math.max(ZMIN, zoomRef(CAM.zoom)), wide = Math.min(1, Math.max(0, (z - 1.6) / 0.8)) // wide: centre on the whole room
  const dc = Math.hypot(CAT.x - hp.x, CAT.z - hp.z), w = dc < 0.9 ? 0.4 * (1 - dc / 0.9) : 0, fx = hp.x + (CAT.x - hp.x) * w, fz = hp.z + (CAT.z - hp.z) * w
  const nearDoor = Math.min(1, Math.max(0, (hp.z - 0.55) / 0.65)) // by the front rim the door wall would hide her: look down more steeply
  const el = 0.66 + 0.3 * CAM.pitch + 0.55 * nearDoor * (1 - wide), D = (2.25 + 1.1 * (z - ZMIN)) * (camera.aspect < 1 ? 1.3 : 1) // elevation (rad) + distance, room units (zoom 0.55 close .. 2.4 the whole room; further back on a tall phone screen)
  _look.set(Math.max(-1.2, Math.min(1.2, fx)) * 0.8, 0.14 + CAT.y * w * 0.5, Math.max(-1.0, Math.min(1.3, fz)) * 0.85 - 0.04)
  _look.lerp(_b.set(0, 0.12, -0.1), wide)
  { const a = HOME.inYaw || 0, hd = Math.cos(el) * D; _goal.set(_look.x * 0.7 * (1 - wide) + Math.sin(a) * hd, _look.y + Math.sin(el) * D, _look.z + Math.cos(a) * hd) } // orbit round the front (±0.7 rad)
  if (tryingOn()) {
    // Leave room for the swatches on the left, or below her on a phone.
    const sheet = window.innerWidth <= 780
    const offset = sheet ? 0 : Math.min(.31, camera.aspect * .145)
    _goal.set(hp.x - .82, .54, hp.z + .35 - offset)
    _look.set(hp.x, sheet ? .10 : .215, hp.z - offset)
  }
  if (WIDE) { _look.set(0, 0.12, -0.15); _goal.set(0, 2.75, 4.45) }
  if (FREECAM) { _goal.set(FREECAM[0], FREECAM[1], FREECAM[2]); _look.set(FREECAM[3], FREECAM[4], FREECAM[5]) }
  if (PETCAM) { const a = window.__camA ?? (+PETCAM || 0.5), dd = window.__camD ?? 0.55; _goal.set(CAT.x + Math.sin(a) * dd, CAT.y + (window.__camH ?? 0.32 * dd / 0.55 * 0.8 + 0.06), CAT.z + Math.cos(a) * dd); _look.set(CAT.x, CAT.y + 0.07, CAT.z) }
  const ps = HOME.pose; if (ps && !PETCAM && !WIDE && !FREECAM && ps.cam !== false) { const pk = ps.camera ?? Math.min(1, ps.k) // activities frame the bed / tub / desk ...
    if (ps.cam && ps.cam.p) {
      _a.fromArray(ps.cam.p); _b.fromArray(ps.cam.l)
      if (ps.pan) { _c.fromArray(ps.panBy).multiplyScalar(ps.pan); _a.add(_c); _b.add(_c) }
      if (ps.follow && camera.aspect < 1) _a.sub(_b).multiplyScalar(1.35).add(_b) // step back so a tall phone still fits both sides
      _goal.lerp(_a, pk); _look.lerp(_b, pk)
    }
    else { _b.set(ps.x * 0.85, 0.16 + (ps.y || 0), ps.z - 0.04); _look.lerp(_b, pk); _goal.lerp(_a.set(_b.x * 0.8, _b.y + 1.25, _b.z + 1.1), pk) } }
  const k = snapFrames > 0 ? 1 : cameraEase(dt, HOME.pose?.follow ?? 2.0, zoomActive(CAM.zoomAt, performance.now())); snapFrames = Math.max(0, snapFrames - 1) // polish: softer interior cam
  camL.lerp(_goal, k); lookL.lerp(_look, k); HOME.camYaw = Math.atan2(lookL.x - camL.x, lookL.z - camL.z); /* yaw the interior camera faces (≈π) */ if (k === 1) { camL.copy(_goal); lookL.copy(_look) }
  camera.position.copy(roomToWorld(camL.x, camL.y, camL.z, _a)); camera.up.copy(_b.copy(UP).transformDirection(HOME.roomObj.matrixWorld)); camera.lookAt(roomToWorld(lookL.x, lookL.y, lookL.z, _c))
  return true
}
// the sun while inside: low, through the window on the left wall
HOME.sun = () => { if (HOME.roomObj) T.sun.copy(_a.set(-0.8, 0.55 - 0.85 * T.night, 0.35).normalize().transformDirection(HOME.roomObj.matrixWorld)) }

// night: warm pools of light on the floor under the lamp and in front of the stove (additive decals, no extra
// lights: a new light would recompile every material in the world). The cool fill is dimmed in Lights() while inside.
const glowTex = () => canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h) })
function NightGlow() {
  // part C: the desk and bedside patches follow her lamp switches (HOME.lampK, eased 0..1), the stove patch the log flare (HOME.fire)
  const [lamp, stove, desk, night] = useMemo(() => { const t = glowTex(); const mk = (c) => new THREE.MeshBasicMaterial({ map: t, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); return [mk('#ffb860'), mk('#ff8a3a'), mk('#ffb860'), mk('#ffb860')] }, [])
  useFrame(() => { if (!HOME.inside) return; const t = performance.now() / 1000, k = Math.min(1, 0.22 + T.night + 0.4 * T.dusk), lk = HOME.lampK || { desk: 1, night: 1 }, fl = HOME.heat || 0
    lamp.opacity = 0.42 * k; desk.opacity = 0.62 * k * lk.desk; night.opacity = 0.62 * k * lk.night // a lamp's own pool reads stronger, so switching it off shows
    stove.opacity = fl * (.42 + .45 * k) * (.95 + .04 * Math.sin(t * 7) + .025 * Math.sin(t * 13)) })
  return <group>
    <mesh position={[0, 0.007, 0.1]} rotation={[-Math.PI / 2, 0, 0]} material={lamp} renderOrder={2}><planeGeometry args={[1.6, 1.3]} /></mesh>
    <mesh position={[LAMP.lx, 0.008, LAMP.lz + 0.3]} rotation={[-Math.PI / 2, 0, 0]} material={lamp} renderOrder={2}><planeGeometry args={[1.0, 0.7]} /></mesh>
    <mesh position={[LAYOUT.nightstand.x - 0.12, 0.008, LAYOUT.nightstand.z]} rotation={[-Math.PI / 2, 0, 0]} material={night} renderOrder={2}><planeGeometry args={[0.8, 0.8]} /></mesh>
    <mesh position={[LAYOUT.desk.x + 0.18, 0.008, LAYOUT.desk.z]} rotation={[-Math.PI / 2, 0, 0]} material={desk} renderOrder={2}><planeGeometry args={[0.8, 0.8]} /></mesh>
    <mesh position={[LAYOUT.stove.x + .207, .009, LAYOUT.stove.z + .174]} rotation={[-Math.PI / 2, 0, 0]} material={stove} renderOrder={2}><planeGeometry args={[0.8, 0.7]} /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[DOOR.x + s * 0.38, 0.009, DOOR.z - 0.2]} rotation={[-Math.PI / 2, 0, 0]} material={lamp} renderOrder={2}><planeGeometry args={[0.5, 0.45]} /></mesh>)}
  </group>
}
// the hanging lantern in front of the kitchen wall + the room's one warm point light (no new lights: a new light would
// recompile every material in the world)
function Lamp() {
  const light = useRef(), sway = useRef()
  useFrame(() => { const t = performance.now() / 1000; if (light.current) light.current.intensity = HOME.inside ? (0.9 + 2.4 * T.night + 0.7 * T.dusk) * (1 + Math.sin(t * 9) * 0.01) : 0; if (HOME.inside && sway.current) sway.current.rotation.z = Math.sin(t * 0.7) * 0.04 })
  return <group>
    <group position={[LAMP.x, LAMP.y, LAMP.z]} rotation-y={LAMP.yaw}><Box p={[0, 0.015, 0.09]} s={[0.035, 0.035, 0.2]} c={W.dark} /></group>
    <group ref={sway} position={[LAMP.lx, LAMP.y, LAMP.lz]}><Prop id="lantern" opts={{ hang: true }} position={[0, -0.27, 0]} scale={1.3} /></group>
    <pointLight ref={light} position={[0.05, 0.85, -0.05]} color="#ffc98a" distance={3.8} decay={1.4} intensity={0} />
  </group>
}
// crafted decor placed inside (persisted in the same save as outdoor decor, with an `in: [x, z]` room position)
function InsideDecor() {
  const [D, setD] = useState(null), [, force] = React.useReducer(x => x + 1, 0)
  useEffect(() => { let on = true; import('../game/World.jsx').then(m => { if (on) setD(() => m.Decor) }); let previous = ''
    const u = () => {
      let key = ''
      for (const p of G.s.placed) if (p.in) key += JSON.stringify([p.uid, p.item, p.in, p.rot])
      if (previous !== key) { previous = key; force() }
    }
    u()
    const subs = (window.__gameSub = window.__gameSub || []); subs.push(u); return () => { on = false; const k = subs.indexOf(u); if (k >= 0) subs.splice(k, 1) } }, [])
  if (!D) return null
  return G.s.placed.filter(p => p.in).map(p => <group key={p.uid} position={[p.in[0], 0, p.in[1]]} rotation={[0, p.rot, 0]} scale={0.92}><D item={p.item} /></group>)
}
// placement ghost inside: just ahead of her, valid on free floor
HOME.ghost = (gh, pl, GHOST) => { gh.traverse(o => o.layers.enable(LAYER)); const hp = HOME.hp, x = hp.x + Math.sin(hp.yaw) * 0.26, z = hp.z + Math.cos(hp.yaw) * 0.26; gh.position.set(x * ROOM.S, 0, z * ROOM.S); gh.quaternion.setFromAxisAngle(UP, pl.rot); gh.scale.setScalar(1.15); pl.in = [x, z]; pl.n = HOME.homeN ? HOME.homeN.toArray() : [0, 1, 0]; pl.ok = freeAt(x, z, 0.08); GHOST.color.set(pl.ok ? '#bff0c8' : '#ffb8a8') }

// proximity: door (both sides) + indoor decor pick-up
const gateN = onHouse(0, ...yardGate().c)
const gatePos = gateN.clone().multiplyScalar(R + height(gateN))
function toggleGate() {
  if (HOME.inside || HOME.busy || actLocked()) return
  if (HOME.gateOpen && (gateHasBody(HOME.P?.n, PLAYER_RADIUS) || gateHasBody(HOME.dogN, DOG_RADIUS))) {
    toast('Move clear of the gate before closing it.', 'leaf', 1800); return
  }
  startAct('door', { sound: G.s.stories?.['gate-letter']?.ch >= 2 ? 'place' : 'door' }) // it stops squeaking once she has mended it (stories/tanabe.js)
  HOME.gateOpen = !HOME.gateOpen
  if (!HOME.gateOpen) HOME.gatePassable = false
  emit()
}
const _door = new THREE.Vector3(), _doorL = new THREE.Vector3()
const atDoor = (out) => HOME.doorN ? atPlanet(_doorL.copy(HOME.doorN).multiplyScalar(R + height(HOME.doorN)), 0.75)(out) : out
HOME.near.push((consider, pp) => {
  if (HOME.busy) return
  const hp = HOME.hp
  if (HOME.inside) {
    consider({ kind: 'ext', inside: true, id: 'door-out', at: atRoom(DOOR.x, DOOR.z, 0.75), icon: 'door', verb: 'Step', name: 'outside', act: HOME.exit }, Math.hypot(hp.x - DOOR.x, hp.z - (DOOR.z - 0.14)), 0.3)
    if (!G.ui.place) for (const p of G.s.placed) if (p.in) consider({ kind: 'decor', inside: true, id: 'decor' + p.uid, uid: p.uid, item: p.item, at: atRoom(p.in[0], p.in[1], 0.3) }, Math.hypot(hp.x - p.in[0], hp.z - p.in[1]), 0.26)
  } else if (HOME.doorN) {
    consider({ kind: 'ext', id: HOME.gateOpen ? 'gate-close' : 'gate-open', at: atPlanet(gatePos, 0.34), icon: 'door', verb: HOME.gateOpen ? 'Close' : 'Open', name: 'gate', act: toggleGate }, pp.distanceTo(gatePos), 0.58)
    _door.copy(HOME.doorN).multiplyScalar(R + height(HOME.doorN))
    consider({ kind: 'ext', id: 'door-in', at: atDoor, icon: 'door', verb: 'Go', name: 'inside', act: HOME.enter }, pp.distanceTo(_door), 0.5)
  }
})

// ---------- the tap marker: a little two-leaf sprout that drops in with a bounce where she's going, bobs while she walks,
// and lifts away when she gets there (or the walk is cancelled). Room units: she is ~0.39 tall, the sprout ~0.17.
// the tap marker on her floor (src/home/pin.jsx); size in room units: about a third of her height
const roomGoal = () => { const g = HOME.inside ? HOME.tapGoal : null; if (!g) return null; if (g !== roomGoal.g) { roomGoal.g = g; roomGoal.v = { p: new THREE.Vector3(g.x, 0, g.z), up: UP } } return roomGoal.v }
const TapPin = () => <SproutPin read={roomGoal} size={PIN_ROOM} />
export function Room() {
  const ref = useRef(), scene = useThree(s => s.scene), camera = useThree(s => s.camera), n = useRef(0)
  window.__cam3 = camera
  React.useLayoutEffect(() => {
    const room = ref.current
    HOME.roomObj = room
    return () => { if (HOME.roomObj === room) HOME.roomObj = null }
  }, [])
  useFrame(() => {
    const g = ref.current; g.visible = HOME.inside
    if (!HOME.inside) { n.current = 0; return } // outdoors: nothing to tag (this used to walk the whole scene graph every second)
    // The very first tick can precede player, cat and prop mounts. The
    // title must not reveal a partial room for the next 90 frames.
    const committed = BOOT.done.roomCommitted && !BOOT.done.roomTagged && HOME.playerObj
    if (n.current++ % 90 === 0 || committed) { // layer 5 = what the interior camera renders: the room, her, and the lights
      g.traverse(o => o.layers.enable(LAYER)); scene.traverse(o => { if (o.isLight) o.layers.enable(LAYER) })
      if (HOME.playerObj) HOME.playerObj.traverse(o => o.layers.enable(LAYER))
      if (committed) bootStage('roomTagged')
    }
  })
  const onDown = (e) => { if (!HOME.inside) return; e.stopPropagation(); const l = ref.current.worldToLocal(e.point.clone()); onTap(e.nativeEvent || e, () => { if (HOME.busy || actLocked()) return; if (HOME.cancelIdle) HOME.cancelIdle(); WK.replans = 0; walkTo(l.x, l.z) }) } // a clean click / tap walks (round the furniture); a drag orbits
  return <group ref={ref} userData={{ memoryRegion: 'home' }} visible={HOME.inside} scale={ROOM.S}>
    <Backdrop /><Floor onDown={onDown} /><Windows /><Sunbeam /><DoorWay /><Smoke /><WindowLight /><Lamp /><NightGlow /><TapPin />
    <Merge><Shell /></Merge><Bedding placement={LAYOUT.bed} /><Alcove /><BathWalls />
    <React.Suspense fallback={null}><Activities /><BootMark name="activities" /></React.Suspense>
    <InsideDecor />
    <React.Suspense fallback={null}><Cat /><BootMark name="cat" /></React.Suspense>
  </group>
}

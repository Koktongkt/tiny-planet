// round7: her home life. Activities at the house (E / touch Action), each with a pose for her, a short toast and a
// little particle flourish: sleep in bed (till morning or a nap, with a fade, on the day clock), cook at the stove
// (Food recipes from the crafting system, using what she gathered), a soak in the tub (steam), make tea
// (kettle + teapot + cup), read in the armchair, water the indoor plants (they perk up), feed Mochi (his bowl by the
// pet corner; Pip's bowl is outside by the porch, in Dog.jsx). The furniture itself is in interior.jsx; this chunk
// adds the plants, the bowls and everything that moves (teapot, cup, book, quilt, bath water, particles).
// Lazy chunk: mounted inside the room group (room-local coordinates, scaled by ROOM.S).
import { handContact, furnitureContact } from './contacts.js'
import { Hearth } from './Hearth.jsx'
import { breeze, curtainPoint, curtainPull, lampPress, logLift, logPush, turnToFire } from './household.js'
import { afterSleep, quiltState } from '../props/items/quilt.js'
import { ease, bedEntry, furniturePose, timing, sampleFurniture } from './furniture.js'
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HOME, ROOM, DOOR, freeAt, clearFloorLine, roomToWorld } from './state.js'
import { atRoom } from '../game/prompt/anchors.js'
import { O, Merge, GEO, tm, OUT, canvasTex } from './kit.jsx'
import { Box, W } from './interior.jsx'
import { SPOTS, LAYOUT, VISTAS, polar, local } from './interior.jsx'
import { Prop } from '../props/Prop.jsx'
import { makeProp } from '../props/index.js'
import { leafMats, setBend } from './leafBend.js'
import { Outlook } from './Outlook.jsx'
import { T, q } from '../common.jsx'
import { makeWalk, stepWalk, makeIdle, stepIdle, pickSpot, pickGlance, homeState, fireFlare, tossVel } from './homeLife.js'
import { GLOW, MAT, RAMP } from '../props/kit.js'
import { books } from './personal.js'
import { G, setPanel, emit, toast, newDay, save } from '../game/store.js'
import { haveFor, RECIPES, ITEMS, playFood, finishDish } from '../game/craft.js'
import { blip, startAct, POSES, ACT } from '../act.js'
import { CAT } from '../pets/catState.js'
import HousePip from '../pets/HousePip.jsx'

// ---------- layout (room-local) ----------
// everything comes from the prop layout in interior.jsx
const TUB = SPOTS.tub, STOOL = SPOTS.chair /* reading happens in the red armchair */, TABLE = SPOTS.table, BED = SPOTS.bed, BOWL = SPOTS.bowl, COOK = SPOTS.cook
const toward = (x, z, d) => { const r = Math.hypot(x, z) || 1; return [x - x / r * d, z - z / r * d] } // a point d closer to the room's centre
const STOOL_DIR = [Math.sin(STOOL.face), Math.cos(STOOL.face)], READ_STAND = [STOOL.x + STOOL_DIR[0] * 0.3, STOOL.z + STOOL_DIR[1] * 0.3] // in front of the chair
const BED_SIDE = [Math.cos(BED.yaw), -Math.sin(BED.yaw)]
const BED_ENTRIES = [1, -1].map(sign => ({
  sign, stand: local(BED, sign * .38, .09), yaw: BED.yaw + sign * Math.PI / 2,
}))
// from the foot she faces the bed, then hops over the footboard
const BED_FOOT = { sign: 0, stand: local(BED, 0, .5), yaw: BED.yaw + Math.PI }
const BED_PROMPTS = [local(BED, 0, .50), ...BED_ENTRIES.flatMap(({ sign, stand }) => [stand, local(BED, sign * .35, .37)])]
const BED_HEAD = local(BED, 0, -.24)
const BATH_STAND = SPOTS.bath.stand, FEED_STAND = toward(BOWL.x, BOWL.z, 0.25)
// where she stands to water: d from the pot, straight toward the room if that is clear, else a little round to one side
const besidePot = (pl, d, turn = 0) => { const a = Math.atan2(-pl.x, -pl.z) + turn; for (const t of [0, .15, -.15, .3, -.3, .45, -.45, .6, -.6, .8, -.8]) { const x = pl.x + Math.sin(a + t) * d, z = pl.z + Math.cos(a + t) * d; if (freeAt(x, z, .09)) return [x, z] } return toward(pl.x, pl.z, d) }
const plant = (id, prop, pl, y, d, lim, cam, turn) => ({ id, prop, soil: id === 'big' ? .15 : id === 'kitchen' ? .11 : .1, r: id === 'big' ? .1 : id === 'kitchen' ? .068 : .065, x: pl.x, z: pl.z, y, yaw: pl.yaw || 0, s: 1, stand: besidePot(pl, d, turn), lim, cam })
const PLANTS = [
  plant('big', 'bigPlant', SPOTS.plants.big, 0, 0.27, 0.26, { p: [-.29, .58, 1.3], l: [-.86, .21, .75] }),
  plant('kitchen', 'plant', SPOTS.plants.counter, SPOTS.plants.counter.y, 0.4, 0.22, { p: [-.78, .6, -.27], l: [-.37, .33, -1.02] }, .4),
  plant('door', 'flowerPot', SPOTS.plants.door, 0, 0.215, 0.22, { p: [-.16, .66, 1.42], l: [.26, .14, 1.03] }),
]

// ---------- her poses for the activities (called from her rig: B bones, mix eases toward a target by w) ----------
const SIDES = ['L', 'R']
const seat = (B, mix, w, drop) => { B.root.position.y -= drop * w; for (const k of ['L', 'R']) { mix(B['th' + k], 'x', -1.5); mix(B['th' + k], 'z', 0); mix(B['sh' + k + 'n'], 'x', 1.45); mix(B['ft' + k], 'x', 0.05) } }
Object.assign(POSES, {
  tidy(B, mix, st) {
    const p = st.furniture
    if (p?.kind !== 'tidy') return
    const { reach, shake, sweep, pat, entrySign } = p
    mix(B.head, 'x', .22 * reach)
    mix(B.chest, 'x', .53 * reach - .25 * shake + .09 * pat)
    mix(B.chest, 'y', -.28 * entrySign * sweep)
    for (const k of SIDES) {
      const sd = k === 'L' ? -1 : 1
      mix(B['up' + k], 'x', -1.49 * reach - .19 * shake + .08 * pat)
      mix(B['up' + k], 'z', sd * (.14 + .25 * sweep) - .23 * entrySign * sweep)
      mix(B['fo' + k], 'x', -.16 * reach - .08 * shake)
      mix(B['th' + k], 'x', -.39 * reach)
      mix(B['sh' + k + 'n'], 'x', .66 * reach)
    }
  },
  sleep(B, mix, st, t) {
    const p = st.furniture
    if (!p?.kind) return
    const { sit, swing, lie, yawn, hold, tuck, joy, entrySign, air = 0 } = p
    const pull = hold * tuck, breath = Math.sin(t * 1.6) * lie
    mix(B.head, 'z', .2 * lie * (1 - joy) + .16 * joy)
    mix(B.head, 'y', .34 * lie * p.closed + .72 * p.wake)
    mix(B.head, 'x', .2 * (sit - lie) * (1 - yawn) - .08 * lie - .12 * yawn + .3 * hold * (1 - tuck))
    mix(B.chest, 'x', .2 * (sit - lie) * (1 - yawn) + breath * .022 - .08 * yawn)
    mix(B.chest, 'y', .34 * p.wake)
    mix(B.chest, 'z', -.12 * entrySign * Math.sin(Math.PI * swing))
    for (const k of SIDES) {
      const sd = k === 'L' ? -1 : 1
      const brace = sd === -entrySign ? (sit - lie) * (1 - yawn) : 0
      mix(B['up' + k], 'z', sd * (.16 - .2 * lie * (1 - hold) - .2 * hold + .31 * brace + 1.42 * yawn + 1.15 * air))
      mix(B['up' + k], 'x', .46 * brace - .07 * lie * (1 - hold) - .5 * yawn - hold * THREE.MathUtils.lerp(1.05, .5, tuck))
      mix(B['fo' + k], 'x', -.19 + .1 * lie - hold * THREE.MathUtils.lerp(0, 1.95, pull))
      mix(B['fo' + k], 'z', sd * .5 * yawn)
      mix(B['th' + k], 'x', -1.5 * sit + 1.37 * lie - .15 * sd * entrySign * Math.sin(Math.PI * swing))
      mix(B['sh' + k + 'n'], 'x', 1.47 * sit - 1.27 * swing)
    }
  },
  bath(B, mix, st, t, w) {
    const p = st.furniture
    if (!p?.kind) return
    B.root.position.y -= .05 * w * p.sit
    const { scoop = 0, puff = 0, closed } = p, sway = Math.sin(t * 1.5) * closed
    mix(B.head, 'x', -.1 * p.sit + .12 * scoop - .1 * puff - .1 * closed + Math.sin(t * .7) * .04)
    mix(B.head, 'z', .12 * p.sit * (1 - scoop) + .07 * sway)
    mix(B.chest, 'x', -.12 * p.sit)
    for (const k of SIDES) {
      mix(B['th' + k], 'x', -1.45 * p.sit)
      mix(B['sh' + k + 'n'], 'x', 1.4 * p.sit)
      // arms under the foam, or up through it with a handful
      const sd = k === 'L' ? -1 : 1, rest = p.sit * (1 - scoop)
      mix(B['up' + k], 'z', sd * (.3 * rest - .3 * scoop))
      mix(B['up' + k], 'x', -.2 - .35 * rest - 1.4 * scoop)
      mix(B['up' + k], 'y', -.28 * sd * scoop)
      mix(B['fo' + k], 'x', -.5 + .2 * rest - .75 * scoop)
    }
  },
  read(B, mix, st, t, w) {
    const p = st.furniture
    if (!p?.kind) return
    const flip = p.book ? Math.abs(Math.sin(Math.PI * p.page)) : 0
    const hold = p.book
    mix(B.head, 'x', .31 * hold + Math.sin(t * .7) * .035)
    mix(B.chest, 'x', .24 * Math.sin(Math.PI * p.sit) + .09 * hold - .07 * p.sit)
    for (const k of SIDES) {
      const sd = k === 'L' ? -1 : 1
      const turn = k === 'R' ? flip : 0
      mix(B['th' + k], 'x', -1.57 * p.sit)
      mix(B['sh' + k + 'n'], 'x', 1.37 * p.sit)
      mix(B['sh' + k + 'n'], 'z', 0)
      mix(B['up' + k], 'x', -.36 - (.65 - .12 * p.lap) * hold - .15 * turn)
      mix(B['up' + k], 'z', sd * (.10 - .38 * hold - .21 * turn))
      mix(B['up' + k], 'y', -.28 * sd * hold)
      mix(B['fo' + k], 'x', -.66 - .44 * hold - .24 * turn + .42 * p.lap * hold)
    }
  },
  tableSit(B, mix, st, t, w) {
    const p = st.furniture
    if (p?.kind !== 'tableSit') return
    POSES.read(B, mix, st, t, w)
    if (p.reach) POSES.tea(B, (bone, axis, angle) => {
      mix(bone, axis, THREE.MathUtils.lerp(bone.rotation[axis], angle, p.reach))
    }, st)
  },
  tea(B, mix, st) {
    const p = st.furniture
    if (!p?.kind) return
    const pour = p.pour ?? 0
    mix(B.chest, 'x', .21 * pour + .07 * p.blow)
    mix(B.head, 'x', .18 + .15 * pour + .12 * p.blow - .26 * p.sip)
    for (const k of SIDES) {
      const right = k === 'R'
      const sd = right ? 1 : -1
      mix(B['up' + k], 'x', -.62 - (right ? .42 : .12) * pour - .44 * p.lift - (right ? .8 : .5) * p.sip)
      mix(B['up' + k], 'y', right ? -.3 * p.lift - 1.2 * p.sip : .4 * (p.lift + p.sip))
      mix(B['up' + k], 'z', sd * (-.08 - .42 * p.lift - (right ? .3 : .1) * p.sip))
      mix(B['fo' + k], 'x', -.81 - .59 * p.lift + sd * .2 * p.sip)
    }
  },
  feed(B, mix, st, t, w) { const at = st.actT || 0, shake = Math.sin(at * 16) * 0.08 * Math.min(1, at / 0.3)
    B.root.position.y -= 0.07 * w; mix(B.root, 'x', 0.3); mix(B.chest, 'x', 0.4); mix(B.head, 'x', 0.4)
    for (const k of ['L', 'R']) { mix(B['th' + k], 'x', k === 'L' ? -1.25 : -0.55); mix(B['sh' + k + 'n'], 'x', k === 'L' ? 1.55 : 1.05); mix(B['ft' + k], 'x', -0.25) }
    mix(B.upR, 'x', -1.2 + shake); mix(B.upR, 'z', 0.15); mix(B.foR, 'x', -0.6); mix(B.upL, 'x', -1.1); mix(B.upL, 'z', -0.15); mix(B.foL, 'x', -0.7) },
  // ---- part A: idle moments (eased in and out by her act weight w; small, readable gestures) ----
  perch(B, mix, st, t, w) { seat(B, mix, w, 0); const k = st.actT || 0
    mix(B.head, 'y', Math.sin(k * 0.45) * 0.4); mix(B.head, 'x', 0.05 + Math.sin(k * 0.3) * 0.05); mix(B.chest, 'x', 0.1); mix(B.head, 'z', Math.sin(k * 0.8) * 0.05)
    for (const [k2, sd] of [['L', -1], ['R', 1]]) { mix(B['up' + k2], 'x', -0.55); mix(B['up' + k2], 'z', sd * -0.12); mix(B['fo' + k2], 'x', -0.55) } },
  smell(B, mix, st, t, w) { const k = st.actT || 0, lean = Math.min(1, k / 0.8), ah = Math.max(0, Math.sin(Math.min(1, Math.max(0, (k - 1.6) / 1.2)) * Math.PI))
    mix(B.root, 'x', 0.1 * lean); mix(B.chest, 'x', 0.2 * lean - 0.12 * ah); mix(B.head, 'x', 0.22 * lean - 0.2 * ah); mix(B.head, 'z', 0.15 * ah)
    for (const [k2, sd] of [['L', -1], ['R', 1]]) { mix(B['up' + k2], 'x', 0.45); mix(B['up' + k2], 'z', sd * 0.08); mix(B['fo' + k2], 'x', -0.35) } },
  leaf(B, mix, st, t, w) { const k = st.actT || 0, stroke = Math.sin(k * 4) * 0.12 * Math.min(1, k / 0.6)
    mix(B.chest, 'x', 0.15); mix(B.head, 'x', 0.15); mix(B.head, 'z', 0.1); mix(B.upR, 'x', -1.15 + stroke); mix(B.upR, 'z', 0.12); mix(B.foR, 'x', -0.35 - stroke)
    mix(B.upL, 'x', -0.15); mix(B.foL, 'x', -0.4) },
  browse(B, mix, st, t, w) { const k = st.actT || 0
    mix(B.head, 'x', -0.3); mix(B.head, 'y', Math.sin(k * 0.9) * 0.25); mix(B.head, 'z', 0.08); mix(B.chest, 'x', -0.05)
    mix(B.upR, 'x', -0.85); mix(B.upR, 'z', -0.15); mix(B.foR, 'x', -1.9); mix(B.upL, 'x', -0.45); mix(B.upL, 'z', 0.2); mix(B.foL, 'x', -1.25) },
  warm(B, mix, st, t, w) { const k = st.actT || 0, rub = Math.sin(k * 7) * 0.1 * (Math.sin(k * 0.8) > 0.2 ? 1 : 0)
    mix(B.chest, 'x', 0.12); mix(B.head, 'x', 0.12); mix(B.root, 'x', 0.05)
    for (const [k2, sd] of [['L', -1], ['R', 1]]) { mix(B['up' + k2], 'x', -1.5); mix(B['up' + k2], 'z', sd * -0.12); mix(B['fo' + k2], 'x', -0.7); mix(B['fo' + k2], 'y', sd * rub) } }, // hands up at chest height, palms to the fire
  gaze(B, mix, st, t, w) { const k = st.actT || 0
    // the sill is above her head: hands clasped behind her, chin up, a slow look along the view, up on her toes now and then
    const toe = Math.max(0, Math.sin(k * 1.3) - 0.6) * 2.5
    mix(B.head, 'x', -0.3); mix(B.head, 'y', Math.sin(k * 0.6) * 0.3); mix(B.chest, 'x', -0.06); mix(B.hips, 'z', Math.sin(k * 0.5) * 0.04); B.root.position.y += 0.008 * toe * w
    for (const [k2, sd] of [['L', -1], ['R', 1]]) { mix(B['up' + k2], 'x', 0.5); mix(B['up' + k2], 'z', sd * -0.1); mix(B['fo' + k2], 'x', -0.4); mix(B['ft' + k2], 'x', 0.5 * toe) } },
  // ---- part C: using things ----
  lamp(B, mix, st) {
    const press = lampPress(st.actT)
    mix(B.chest, 'x', .37 * press)
    mix(B.head, 'x', .16 * press)
    mix(B.upR, 'x', -.45 - 1.85 * press)
    mix(B.upR, 'z', -.21 * press)
    mix(B.foR, 'x', -.28 - .19 * press)
    mix(B.upL, 'x', .15 * press)
  },
  curtain(B, mix, st) {
    const t = st.actT, r = Math.min(1, t / .34, Math.max(0, (1.5 - t) / .36))
    const sweep = (curtainPull(t) - .5) * (A.opening ? 1 : -1)
    mix(B.head, 'x', -.3 * r); mix(B.chest, 'x', .15 * r)
    for (const k of SIDES) {
      mix(B['up' + k], 'x', -2.65 * r)
      mix(B['up' + k], 'z', (k === 'L' ? -1 : 1) * (.14 + .92 * sweep) * r)
      mix(B['fo' + k], 'x', -.24 * r)
      mix(B['ft' + k], 'x', .35 * r)
    }
    B.root.position.y += .026 * r
  },
  log(B, mix, st, t, w) { const k = st.actT || 0, sm = (a, b) => { const x = Math.min(1, Math.max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x) }
    const pick = sm(0, 0.35) * (1 - sm(0.8, 1.15)), push = sm(1.5, 1.85) * (1 - sm(2.55, 2.9)), c = Math.max(pick, push), hold = sm(0.7, 1.0) * (1 - sm(2.3, 2.5)), fwd = sm(1.6, 2.2) * (1 - sm(2.55, 2.9))
    B.root.position.y -= 0.07 * c * w; mix(B.root, 'x', 0.3 * c); mix(B.chest, 'x', 0.3 * c + 0.05); mix(B.head, 'x', 0.3 * c + 0.05)
    for (const k2 of ['L', 'R']) { mix(B['th' + k2], 'x', (k2 === 'L' ? -1.25 : -0.55) * c); mix(B['sh' + k2 + 'n'], 'x', (k2 === 'L' ? 1.55 : 1.05) * c); mix(B['ft' + k2], 'x', -0.25 * c) }
    for (const [k2, sd] of [['L', -1], ['R', 1]]) { mix(B['up' + k2], 'x', -0.9 - 0.35 * fwd - 0.2 * pick); mix(B['up' + k2], 'z', sd * -0.16 * hold); mix(B['fo' + k2], 'x', -0.9 * hold + 0.5 * fwd - 0.3) } },
  toss(B, mix, st) { const fling = Math.min(1, (st.actT || 0) / 0.15)
    mix(B.chest, 'x', 0.08 * fling); mix(B.upR, 'x', -0.4 - 1.3 * fling); mix(B.upR, 'z', 0.1); mix(B.foR, 'x', -1.2 + fling) },
})

// ---------- particles: soft steam, gold sparkles, sleepy z's (one Points call each, room-local) ----------
const sprite = (draw) => canvasTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); draw(x) })
const TEX = {}
const PVS = `attribute float aS; attribute float aA; varying float vA; uniform float uScale; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = aS*uScale/max(0.05,-mv.z); vA = aA; gl_Position = projectionMatrix*mv; }`
const PFS = `uniform sampler2D map; uniform vec3 uCol; varying float vA; void main(){ vec4 t = texture2D(map, vec2(gl_PointCoord.x, 1. - gl_PointCoord.y)); if (t.a*vA < 0.01) discard; gl_FragColor = vec4(uCol*t.rgb, t.a*vA); }`
class Emitter {
  constructor(n, tex, col, o = {}) {
    this.n = n; this.o = o; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.s = new Float32Array(n); this.a = new Float32Array(n); this.t = new Float32Array(n).fill(1); this.life = new Float32Array(n).fill(1); this.s0 = new Float32Array(n)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 1)); g.setAttribute('aA', new THREE.BufferAttribute(this.a, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4)
    this.m = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uCol: { value: new THREE.Color(col) }, uScale: { value: 400 } }, vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, toneMapped: false })
    this.obj = new THREE.Points(g, this.m); this.obj.visible = false; this.obj.frustumCulled = false; this.obj.renderOrder = 4; this.g = g
  }
  emit(x, y, z, k = 1, o = {}) { for (let i = 0, j = 0; i < this.n && j < k; i++) { if (this.t[i] < 1) continue; j++; const sp = o.spread ?? 0.03
    this.p.set([x + (Math.random() - 0.5) * sp, y + (Math.random() - 0.5) * sp * 0.4, z + (Math.random() - 0.5) * sp], i * 3)
    this.v.set([(Math.random() - 0.5) * (o.vx ?? 0.04), (o.up ?? 0.12) * (0.7 + Math.random() * 0.6), (Math.random() - 0.5) * (o.vx ?? 0.04)], i * 3)
    if (o.push) { this.v[i * 3] += o.push[0]; this.v[i * 3 + 2] += o.push[1] }
    this.obj.visible = true; this.t[i] = 0; this.life[i] = (o.life ?? 1.6) * (0.75 + Math.random() * 0.5); this.s0[i] = (o.size ?? 0.05) * (0.7 + Math.random() * 0.6) } }
  tick(dt, scale) {
    if (!this.obj.visible) return
    this.obj.visible = false
    this.m.uniforms.uScale.value = scale; const g = this.o.grav ?? 0
    for (let i = 0; i < this.n; i++) { if (this.t[i] >= 1) { this.a[i] = 0; continue } this.obj.visible = true; this.t[i] += dt / this.life[i]; const k = this.t[i]
      this.v[i * 3 + 1] -= g * dt; for (let c = 0; c < 3; c++) this.p[i * 3 + c] += this.v[i * 3 + c] * dt
      this.v[i * 3] += Math.sin(k * 9 + i) * 0.02 * dt
      this.s[i] = this.s0[i] * (this.o.grow ? 0.5 + k * 1.3 : Math.min(1, k * 6) * (1 - 0.4 * k)); this.a[i] = Math.min(1, k * 5) * (1 - k) * (this.o.alpha ?? 1) }
    this.g.attributes.position.needsUpdate = this.g.attributes.aS.needsUpdate = this.g.attributes.aA.needsUpdate = true }
}
function mkFx() {
  TEX.steam = TEX.steam || sprite(x => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64) })
  TEX.spark = TEX.spark || sprite(x => { x.translate(32, 32); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 28, a = i * Math.PI / 4; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r) } x.closePath(); x.fill(); x.strokeStyle = 'rgba(122,82,54,.8)'; x.lineWidth = 3; x.stroke() })
  TEX.z = TEX.z || sprite(x => { x.font = '700 50px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = '#5a4636'; x.strokeText('z', 32, 34); x.fillStyle = '#fff'; x.fillText('z', 32, 34) })
  TEX.bubble = TEX.bubble || sprite(x => { const g = x.createRadialGradient(28, 26, 4, 32, 32, 27); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(.7, 'rgba(190,226,244,.34)'); g.addColorStop(1, 'rgba(246,190,214,.62)'); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.lineWidth = 2.6; x.strokeStyle = 'rgba(112,140,168,.75)'; x.stroke(); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(22, 21, 7, 4.5, -.7, 0, 7); x.fill(); x.beginPath(); x.arc(42, 43, 2.6, 0, 7); x.fill() })
  TEX.heart = TEX.heart || sprite(x => { x.translate(32, 34); x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(-34, -4, -20, -27, 0, -11); x.bezierCurveTo(20, -27, 34, -4, 0, 20); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = '#7a4a42'; x.stroke(); x.fillStyle = '#ff9fa6'; x.fill(); x.fillStyle = '#ffd6d6'; x.beginPath(); x.ellipse(-10, -8, 5, 3.5, -.6, 0, 7); x.fill() })
  return { steam: new Emitter(40, TEX.steam, '#ffffff', { grow: true, alpha: 0.55 }), spark: new Emitter(28, TEX.spark, '#ffe28a', { grav: 0.25 }), z: new Emitter(6, TEX.z, '#ffffff', {}), heart: new Emitter(6, TEX.heart, '#ffffff', {}), bubble: new Emitter(26, TEX.bubble, '#ffffff', { alpha: 2.2 }) }
}
let FX = null

// ---------- the activity runner ----------
const wait = (ms) => new Promise(r => setTimeout(r, ms))
// same iris deadline as the house door: rAF paints, the timer finishes the fade if frames stall (sleep / nap)
function fadeTo(v, ms) { return new Promise(res => { const v0 = HOME.fade, t0 = performance.now(); let done = false; const step = () => { if (done) return; const k = Math.min(1, (performance.now() - t0) / ms); if (k < 1) { HOME.fade = v0 + (v - v0) * (k * k * (3 - 2 * k)); requestAnimationFrame(step); return } done = true; HOME.fade = v; res() }; setTimeout(step, ms); step() }) }
const A = { doing: null, dish: 0, watered: () => (G.s.watered = G.s.watered || {}) }
function placeAt(x, z, yaw) { Object.assign(HOME.hp, { x, z, yaw, target: null }) }
function pose(o) { HOME.pose = { k: 0, goal: 1, rate: 6, y: 0, tilt: 0, ...o } }
const unpose = () => { if (HOME.pose) HOME.pose.goal = 0 }
async function begin(kind, dur) { if (HOME.busy || A.doing) return false; HOME.busy = true; A.doing = kind; A.t0 = performance.now(); startAct(kind, { dur, lock: dur, sound: false }); return true }
function end() { unpose(); HOME.busy = false; A.doing = null }
const morningA = (a) => { const P2 = Math.PI * 2; let k = Math.ceil((a + 1.2 + 0.4) / P2); return k * P2 - 1.2 }
function skipTime(toMorning) { const rot = window.__rot; if (!rot) return; const a0 = rot.a, a1 = toMorning ? morningA(a0) : a0 + 2 / 24 * Math.PI * 2; rot.a = a1; T.h += (a1 - a0) / (Math.PI * 2) * 24; newDay(Math.max(0, Math.floor((a1 + Math.PI / 2) / (Math.PI * 2)))) }
const bedCamera = { p: [BED.x - .97, 1.32, BED.z + .27], l: [BED.x, .22, BED.z] }
const sleepCamera = { p: [BED.x - .74, .8, BED.z + .34], l: [BED.x + .02, .17, BED.z + .06] }
const BED_PAN = [-BED.head[0] * .26, .05, -BED.head[1] * .26]
const bedAnchor = { ...BED, side: BED_SIDE }
const chairAnchor = { x: STOOL.x + STOOL_DIR[0] * .056, z: STOOL.z + STOOL_DIR[1] * .056, h: STOOL.h + .004, yaw: STOOL.face }
const readCamera = { p: [STOOL.x + Math.sin(STOOL.face - .5) * .95, .66, STOOL.z + Math.cos(STOOL.face - .5) * .95], l: [STOOL.x + STOOL_DIR[0] * .05, .25, STOOL.z + STOOL_DIR[1] * .05] }
const bathAnchor = { x: TUB.x, z: TUB.z + .02, yaw: -.5 }
const teaAnchor = { x: TABLE.x, z: TABLE.z - .31, yaw: 0 }
function releaseSeat() {
  if (HOME.pose?.drinking) return
  const resume = A.resume
  A.resume = null
  resume?.()
}
const holdSeat = () => new Promise(resolve => { A.resume = resolve })

async function furniture(kind, anchor, stand, options, middle) {
  if (!HOME.inside || HOME.busy || A.doing) return
  HOME.cancelIdle()
  HOME.busy = true
  A.doing = kind
  if (options.cut) await fadeTo(1, 420)
  placeAt(stand[0], stand[1], options.standYaw ?? anchor.yaw)
  // The prop, rather than the camera cut, owns each contact.
  startAct(kind, { dur: Infinity, ease: kind === 'bath' ? .001 : .32, sound: false })
  if (kind === 'read' && !options.free) handContact('page', 910)
  const p = HOME.pose = furniturePose(kind, anchor, ACT.t0 / 1000, options)
  p.sample = sampleFurniture
  sampleFurniture(p, p.start)
  try {
    if (options.cut) {
      await wait(200)
      await fadeTo(0, 520)
    }
    await wait(timing[p.kind].enter * 1000)
    if (p.free) await holdSeat()
    else await middle?.()
    if (p.after != null && quiltState(G.s.home) !== p.after) {
      H().quilt = p.after
      save()
      emit()
    }
    if (options.cut) await fadeTo(1, 420)
    if (options.leaveYaw != null) HOME.hp.yaw = options.leaveYaw // out of sight until she is back on her feet
    p.release = performance.now() / 1000
    ACT.dur = ACT.lock = p.release - p.start + timing[p.kind].exit
    await wait(timing[p.kind].exit * 1000)
  } finally {
    if (ACT.kind === kind) ACT.kind = null
    A.resume = null
    HOME.pose = null
    if (options.cut) {
      await wait(200)
      await fadeTo(0, 520)
    }
    HOME.busy = false
    A.doing = null
  }
}
function tidy(entry, stand) {
  const before = quiltState(G.s.home)
  if (!before) return
  const yaw = entry.yaw + Math.PI
  // Account for where the walk actually stopped, including its arrival tolerance.
  const [edgeX, edgeZ] = local(BED, entry.sign * .307, .075)
  return furniture('tidy', { x: stand[0], z: stand[1], yaw }, stand,
    { entrySign: entry.sign, edgeX, edgeZ, cam: bedCamera, before, after: 0 })
}
function sleep(full, entry = bedEntry(HOME.hp, [...BED_ENTRIES, BED_FOOT], (x, z) => freeAt(x, z, .09)), stand = entry?.stand) {
  if (!entry) return
  const before = quiltState(G.s.home)
  return furniture('sleep', bedAnchor, stand, { from: stand, before, after: afterSleep(before, entry.sign || 1, full), entrySign: entry.sign, standYaw: entry.yaw, leaveYaw: entry.sign ? entry.yaw : BED.yaw, cam: sleepCamera, panBy: BED_PAN, follow: 4.6,
    free: full == null }, async () => {
    await wait(full ? 1500 : 1300)
    await fadeTo(1, 900)
    skipTime(full)
    HOME.fire = HOME.heat = 0
    await wait(full ? 700 : 300)
    await fadeTo(0, 900)
    toast(full ? `Good morning! Day ${G.s.day + 1} — the light is soft through the window.` : 'A short, cosy nap. You wake up rested.', full ? 'sun' : 'moon', 3400)
  })
}
const FOODS = () => RECIPES.filter(r => r.cat === 'Food' && r.id !== 'teacup')
const dish = () => FOODS()[A.dish % FOODS().length]
const need = (r) => haveFor(r).filter(h => !h.ok).map(({ need: [id, n], have: h }) => `${n - h} ${typeof id === 'string' ? ITEMS[id].name : 'Herbs or Tea'}`).join(', ')
async function cook() {
  // pick the chosen dish, or the first one she has the ingredients for
  let r = dish(); if (!haveFor(r).every(h => h.ok)) { const ok = FOODS().find(x => haveFor(x).every(h => h.ok)); if (ok) r = ok }
  if (!haveFor(r).every(h => h.ok)) { toast(`To cook ${ITEMS[r.makes].name} you need ${need(r)}.`, r.makes, 3000); return }
  if (HOME.busy || A.doing) return
  HOME.busy = true
  A.doing = 'cook'
  placeAt(COOK.stand[0], COOK.stand[1], COOK.yaw)
  try {
    const result = await playFood(r)
    if (result) finishDish(r, result, { activity: 'cook' })
  } finally {
    A.doing = null
    HOME.busy = false
  }
}
function bath() {
  return furniture('bath', bathAnchor, BATH_STAND, { cam: { p: [.66, .8, .04], l: [TUB.x, .24, TUB.z] }, follow: 3.4, cut: true }, async () => {
    toast('Ahh… a warm soak, with far too many bubbles. ♨', 'water', 3200)
    await wait(5400)
    toast('Warm and rosy-cheeked.', 'leaf', 2000)
  })
}
function sitAtTable(seat) {
  const { x, z, yaw } = HOME.hp
  if (Math.hypot(x - seat.x, z - seat.z) > .31) return
  // Keep the actual clear floor position for standing back up.
  return furniture('tableSit', seat, [x, z], { free: true, standYaw: yaw })
}
function drinkTea() {
  const p = HOME.pose
  if (!A.resume || p?.kind !== 'tableSit' || p.drinking) return
  p.drinkAt = performance.now() / 1000
  sampleFurniture(p, p.drinkAt)
}
function tea() {
  return furniture('tea', teaAnchor, [TABLE.x, TABLE.z - .32], {}, async () => {
    const r = RECIPES.find(x => x.id === 'teacup')
    if (!r || !haveFor(r).every(h => h.ok)) {
      toast('A cup of warm barley tea. The kettle sings softly.', 'teacup', 3000)
      return
    }
    const result = await playFood(r)
    if (result) finishDish(r, result)
  })
}
function read(free = false) {
  return furniture('read', chairAnchor, READ_STAND, { free, cam: readCamera, follow: 3 }, async () => {
    const T_ = ['"The Moving Castle" — you lose yourself for a few pages.', 'A field guide to mushrooms. You learn which ones glow.', 'An old book of sea stories. The harbour feels closer.', 'A cookbook: "rice, fish, a pinch of salt and patience."', 'Poems about the wind. Mochi pretends not to listen.']
    toast(books[G.s.personal.book]?.[1] ?? T_[Math.floor(Math.random() * T_.length)], 'read', 3600)
    await wait(4800)
  })
}
// She pours on the open soil between herself and the camera, clear of the front leaves.
function pourAt({ x, y, z, soil, r, stand, cam }) {
  const near = [stand[0] - x, stand[1] - z], front = [cam.p[0] - x, cam.p[2] - z]
  const a = r * .38 / Math.hypot(...near), b = r * .34 / Math.hypot(...front)
  return [x + near[0] * a + front[0] * b, y + soil, z + near[1] * a + front[1] * b]
}
async function water(pl) {
  if (!await begin('water', 3.4)) return
  handContact('water', 690)
  const [x, z] = pl.stand, yaw = faceTo(pl.stand, pl.x, pl.z)
  placeAt(x, z, yaw)
  const raised = pl.y > .1
  // Afterwards she turns her smile partway to the camera.
  const [cx, , cz] = pl.cam.p, turn = Math.atan2(cx - x, cz - z) - yaw
  const smile = Math.max(-.7, Math.min(.7, Math.atan2(Math.sin(turn), Math.cos(turn)) * .7))
  const near = raised ? .2 : 0 // on the step stool she can stand right up against the counter
  pose({ x: x + (pl.x - x) * near, z: z + (pl.z - z) * near, yaw, rate: 8, cam: pl.cam, follow: 3.6, smile,
    y: raised ? .15 : 0, step: raised, high: raised ? .04 : pl.soil > .12 ? .026 : 0,
    waterTarget: roomToWorld(...pourAt(pl), new THREE.Vector3()) })
  await wait(900) // wait for the stream to reach the pot
  const first = A.watered()[pl.id] !== G.s.day
  A.watered()[pl.id] = G.s.day
  pl.perkT = A.t0 + 900
  emit()
  await wait(1700) // the can tips back: a thank-you from the leaves
  FX?.heart.emit(pl.x, pl.y + pl.soil + .13, pl.z, first ? 3 : 1, { spread: .13, up: .1, vx: .05, size: .062, life: 1.5 })
  if (first) FX?.spark.emit(pl.x, pl.y + pl.soil + .1, pl.z, 5, { spread: .16, up: .14, size: .032, life: .95 })
  toast(first ? 'The leaves lift and brighten — thank you, they seem to say.' : 'Still happy from earlier. A little sip anyway.', 'can', 2600)
  await wait(800)
  end()
}
async function feedCat() {
  if (CAT.bowl > 0) { toast(`${CAT.name}'s bowl is still full.`, 'fish', 2000); return }
  if (!await begin('feed', 1.3)) return
  handContact('feed', 430)
  const [fx0, fz0] = FEED_STAND; placeAt(fx0, fz0, Math.atan2(BOWL.x - fx0, BOWL.z - fz0)); pose({ x: fx0, z: fz0, yaw: Math.atan2(BOWL.x - fx0, BOWL.z - fz0), rate: 8 })
  setTimeout(() => { CAT.bowl = 1; FX && FX.spark.emit(BOWL.x, 0.08, BOWL.z, 5, { spread: 0.06, up: 0.2, size: 0.035, life: 0.8 }) }, 700)
  toast(`You fill ${CAT.name}'s bowl. She trots over, tail up.`, 'fish', 2600)
  await wait(1300); end()
}
if (typeof window !== 'undefined') window.__homeAct = { sleep: () => sleep(true), nap: () => sleep(false), rest: () => sleep(null), sit: () => read(true), cook, bath, tea, read, water: (i = 0) => water(PLANTS[i]), feed: feedCat, A }

// ---------- part A: she walks the last steps to an activity, turns to face it, then starts ----------
// (the __homeAct debug calls above stay direct: no walk)
const faceTo = (from, x, z) => Math.atan2(x - from[0], z - from[1])
function goThen(stand, yaw, fn, idle = false) {
  if (HOME.busy || A.doing) return
  if (HOME.cancelIdle) HOME.cancelIdle()
  A.doing = 'walk'; A.walk = { W: makeWalk(HOME.hp, stand, yaw), fn, idle }
}
function stepWalkTo(dt) {
  const w = A.walk; if (!w) return
  if (w.route) {
    if (w.route.status === 'walking' && HOME.inside) return
    A.walk = null; A.doing = null
    if (w.route.status === 'arrived' && HOME.inside) {
      // Turn on the actual arrival point so the last stride never snaps.
      const stand = [HOME.hp.x, HOME.hp.z]
      goThen(stand, w.entry.yaw + (w.tidy ? Math.PI : 0), () => w.action(w.entry, stand))
    }
    return
  }
  const st = HOME.inside ? stepWalk(w.W, HOME.hp, dt) : 'cancelled'
  if (st === 'walking' || st === 'turning') return
  A.walk = null; A.doing = null
  if (st === 'done' || st === 'stuck') w.fn()
}
function approachBed(action, entries = BED_ENTRIES) {
  if (HOME.busy || A.doing) return
  HOME.cancelIdle()
  const route = { status: 'walking' }
  const entry = bedEntry(HOME.hp, entries, (x, z) => freeAt(x, z, .09) && HOME.walkTo(x, z, route))
  if (!entry) return
  A.doing = 'walk'
  A.walk = { route, entry, action, tidy: action === tidy }
}
const GO = {
  sleep: full => approachBed((entry, stand) => sleep(full, entry, stand), [...BED_ENTRIES, BED_FOOT]),
  tidy: () => approachBed(tidy),
  cook: () => goThen(COOK.stand, COOK.yaw, cook),
  bath: () => goThen(BATH_STAND, bathAnchor.yaw, bath),
  tea: () => goThen([TABLE.x, TABLE.z - 0.32], 0, tea),
  read: () => goThen(READ_STAND, STOOL.face, read),
  water: (pl) => goThen(pl.stand, faceTo(pl.stand, pl.x, pl.z), () => water(pl)),
  feed: () => { if (CAT.bowl > 0) return feedCat(); goThen(FEED_STAND, faceTo(FEED_STAND, BOWL.x, BOWL.z), feedCat) },
}

// ---------- part A: idle moments. After a long stand she walks to one thing close by and does something small ----------
// a spot: where to stand (the first free candidate), which way to face, her pose and for how long; poufs seat her
const firstFree = (cands) => cands.find(([x, z]) => freeAt(x, z, 0.09))
const spot = (id, cands, look, pose, dur, o = {}) => { const stand = firstFree(cands); return stand && { id, stand, face: o.face ?? faceTo(stand, look[0], look[1]), pose, dur, ...o } }
const STOVE = LAYOUT.stove, STOVE_FIRE = local(STOVE, 0, .12)
HOME.stoveFire = STOVE_FIRE
const along = (pl, d) => { const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw); return [pl.x + d * s, pl.z + d * c] } // d in front of a placed item
const WIN = SPOTS.window, WIN_AT = polar(-112, ROOM.A)
const pouf = (id, pl) => spot(id, [[pl.x, pl.z + 0.2], [pl.x + Math.sign(pl.x) * 0.2, pl.z + 0.1]], [pl.x, pl.z + 1], 'perch', 60,
  { face: Math.atan2(Math.sign(pl.x) * 0.35, 1), seat: { x: pl.x, z: pl.z, y: 0.015, seatTop: .103 } })
const tableSeats = ['poufL', 'poufR'].map(id => {
  const { x, z } = LAYOUT[id]
  return { id, x, z, h: .103, yaw: Math.atan2(TABLE.x - x, TABLE.z - z) }
})
const IDLE_SPOTS = [
  pouf('poufL', LAYOUT.poufL), pouf('poufR', LAYOUT.poufR),
  spot('flowers', [PLANTS[2].stand, toward(PLANTS[2].x, PLANTS[2].z, 0.34)], [PLANTS[2].x, PLANTS[2].z], 'smell', 3.2),
  spot('plant', [PLANTS[0].stand, toward(PLANTS[0].x, PLANTS[0].z, 0.4), toward(PLANTS[0].x, PLANTS[0].z, 0.48)], [PLANTS[0].x, PLANTS[0].z], 'leaf', 3),
  spot('books', [polar(-37, 1.05), polar(-33, 0.95), polar(-40, 0.9)], polar(-37, ROOM.A), 'browse', 3.6),
  spot('stove', [along(STOVE, 0.45), along(STOVE, 0.55)], [STOVE.x, STOVE.z], 'warm', 4.5, { when: () => HOME.fire > 0 }),
  spot('window', [polar(-100, 1.05), polar(-124, 1.05), polar(-112, 0.85)], WIN_AT, 'gaze', 4, { when: c => c.day > 0.5 }),
].filter(Boolean)
const IDLE = makeIdle(), _last = { x: 0, z: 0, yaw: 0 }
function startIdle(sp) {
  goThen(sp.stand, sp.face, () => {
    if (!HOME.inside) return
    startAct(sp.pose, { dur: sp.dur, lock: sp.dur, ease: 0.35, sound: false }); HOME.idleAct = sp.pose
    if (sp.seat) pose({ ...sp.seat, yaw: sp.face, rate: 6, cam: false, idle: true })
  }, true)
}
// any key, stick or tap, or leaving the house: she stops at once (off a pouf, an eased stand-up)
HOME.cancelIdle = () => {
  if (A.walk && A.walk.idle) { if (HOME.hp.target === A.walk.W.tgt) HOME.hp.target = null; A.walk = null; A.doing = null }
  if (!HOME.idleAct) return
  if (ACT.kind === HOME.idleAct) ACT.kind = null
  if (HOME.pose && HOME.pose.idle) HOME.pose.goal = 0
  HOME.idleAct = null
}
function stepIdleDirector(dt) {
  const hp = HOME.hp, moved = Math.abs(hp.x - _last.x) + Math.abs(hp.z - _last.z) + Math.abs(hp.yaw - _last.yaw) > 1e-4
  _last.x = hp.x; _last.z = hp.z; _last.yaw = hp.yaw
  if (HOME.idleAct && ACT.kind !== HOME.idleAct) HOME.cancelIdle() // it ran its course
  if (A.walk || HOME.idleAct) return // her own idle walk / pose: still the same idle stretch
  const still = !document.getElementById('ld') && HOME.inside && !moved && !HOME.busy && !A.doing && !G.ui.panel && !CAT.ball.held
  const blocked = /^cat/.test(G.near?.id || '') || CAT.state === 'rub' || CAT.state === 'petted' || (window.__herNoIdleWalk ?? false)
  if (stepIdle(IDLE, { still, blocked }, dt) !== 'walk') return
  const sp = pickSpot(hp, IDLE_SPOTS, { day: T.day, night: T.night, curt: (HOME.curtK ?? 1) > 0.5 }); if (sp) startIdle(sp)
}
if (typeof window !== 'undefined') window.__homeIdle = { spots: IDLE_SPOTS, start: (id) => { const sp = IDLE_SPOTS.find(s => s.id === id); if (sp) startIdle(sp) }, IDLE }

// ---------- part A: glances. Now and then she looks at Mochi (when he's up to something), the window, the fire ----------
const GL = { what: null, until: 0, next: 3 }, _gv = new THREE.Vector3()
const CAT_BUSY = new Set(['wander', 'chase', 'groom', 'stretch', 'knead', 'rub', 'bat', 'eat', 'pounce', 'stalk'])
function stepGlance(now) {
  const hp = HOME.hp, d = (p) => Math.hypot(hp.x - p[0], hp.z - p[1])
  if (typeof window === 'undefined') return
  window.__herNearStove = HOME.inside && HOME.fire > 0 && d(STOVE_FIRE) < 0.6
  window.__herOnRug = HOME.inside && Math.hypot(hp.x, hp.z) < 0.95
  if (now < GL.next) return
  GL.next = now + 5 + Math.random() * 4; GL.until = now + 1.6 + Math.random() * 1.0
  GL.what = pickGlance({ catD: Math.hypot(hp.x - CAT.x, hp.z - CAT.z), catBusy: CAT_BUSY.has(CAT.state), day: T.day ?? 1 - T.night, night: T.night, windowD: d([WIN.x, WIN.z]), stoveD: HOME.fire ? d(STOVE_FIRE) : Infinity })
}
if (typeof window !== 'undefined') window.__herInterest = () => {
  if (!HOME.inside || !GL.what || performance.now() / 1000 > GL.until || !HOME.roomObj) return null
  if (GL.what === 'cat') return roomToWorld(CAT.x, (CAT.y || 0) + 0.08, CAT.z, _gv)
  if (GL.what === 'window') return roomToWorld(WIN.x, WIN.y + 0.12, WIN.z, _gv)
  return roomToWorld(STOVE_FIRE[0], 0.12, STOVE_FIRE[1], _gv)
}

// ---------- part C: things she can use (lamps, curtains, the stove, Mochi's yarn ball) ----------
const H = () => homeState(G.s) // Saved curtains, lamps and optional quilt folds.
HOME.lampK = { desk: 1, night: 1 }; HOME.curtK = 1; HOME.fire = HOME.heat = 0
const firstFreeOr = (cands) => firstFree(cands) || cands[0]
const DESK = LAYOUT.desk, NS = LAYOUT.nightstand
const LAMPS = {
  desk: { name: 'the desk lamp', stand: firstFreeOr([local(DESK, 0.17, 0.4), local(DESK, 0.24, 0.42), local(DESK, 0.12, 0.48)]), at: local(DESK, 0.07, -0.08), y: 0.42 },
  night: { name: 'the bedside lamp', stand: local(NS, 0, 0.23), at: local(NS, -0.01, 0), y: 0.27 },
}
for (const k in LAMPS) {
  const l = LAMPS[k], desk = k === 'desk'
  l.switch = desk ? local(DESK, .145, .14) : local(NS, -.015, .067)
  l.height = desk ? .252 : .185
  l.face = faceTo(l.stand, ...l.switch)
  l.button = [l.switch[0] - Math.sin(l.face) * .15, l.switch[1] - Math.cos(l.face) * .15]
}
// the kitchen window (back wall, facing the camera; the sunny side window is edge-on to it): she draws them from the sink
const CURT = { stand: firstFreeOr([local(LAYOUT.counter, -0.12, 0.36), local(LAYOUT.counter, -0.18, 0.4)]), pl: LAYOUT.kitchenWindow, w: 0.36, h: 0.4 }
CURT.face = LAYOUT.counter.yaw + Math.PI
const WOOD = LAYOUT.firewood, STOVE_STAND = firstFreeOr([local(STOVE, .226, .245), local(STOVE, .20, .29), along(WOOD, .34)])
async function lampSwitch(which) {
  if (!await begin('lamp', 1.15)) return
  handContact('lamp_click', 420)
  A.which = which
  const l = LAMPS[which]; placeAt(l.stand[0], l.stand[1], l.face)
  pose({ x: l.button[0], z: l.button[1], yaw: l.face, cam: false, rate: 9 })
  setTimeout(() => { const h = H(); h.lamps[which] = !h.lamps[which]; save(); emit() }, 420)
  await wait(1150); end()
}
async function curtains() {
  if (!await begin('curtain', 1.5)) return
  handContact('curtain', 355)
  A.opening = !H().curtains
  placeAt(CURT.stand[0], CURT.stand[1], CURT.face)
  setTimeout(() => { const h = H(); h.curtains = A.opening; save(); emit(); toast(h.curtains ? 'Sunlight spills back across the floor.' : 'The room goes soft and dim behind the curtains.', h.curtains ? 'sun' : 'moon', 2200) }, 450)
  await wait(1500); end()
}
function approachStove(stack = false) {
  if (HOME.busy || A.doing) return
  HOME.cancelIdle()
  const route = { status: 'walking' }
  if (!HOME.walkTo(...STOVE_STAND, route)) return
  A.doing = 'walk'
  A.walk = { route, entry: {yaw:faceTo(STOVE_STAND,WOOD.x,WOOD.z)}, action:()=>stoveLog(stack) }
}
async function stoveLog(stack = false) {
  const {x,z} = HOME.hp
  if (Math.hypot(x-STOVE_STAND[0],z-STOVE_STAND[1]) > .08) return
  if (!await begin(stack ? 'pick' : 'log', stack ? 1.4 : 3)) return
  handContact('fire_log', stack ? 910 : 2320)
  HOME.hp.yaw = faceTo([x,z], WOOD.x, WOOD.z)
  pose({ x, z, yaw: HOME.hp.yaw, cam: false, rate: 12 })
  if (stack) {
    A.stack = true
    await wait(1400)
    A.stack = false
    A.stacked = true
    end()
    return
  }
  await wait(2350)
  A.stacked = false
  HOME.fire = 1
  toast('The log catches. Warm light spills across the floor.', 'leaf', 2300)
  if (CAT.state !== 'nap' && CAT.state !== 'petted' && CAT.state !== 'eat' && !CAT.hop) Object.assign(CAT, { state: 'hearth', t: 0, dur: 28 + Math.random() * 10, target: null, sub: 0, sitT: null, forced: false })
  await wait(650); end()
}
const ballAtRest = (b) => !b.held && Math.hypot(b.vx, b.vz) < 0.05
function ballStand(b, hp) {
  const yaw = Math.atan2(hp.x - b.x, hp.z - b.z)
  return firstFree([0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, Math.PI].map(a => [
    b.x + 0.15 * Math.sin(yaw + a), b.z + 0.15 * Math.cos(yaw + a),
  ]).filter(([x, z]) => clearFloorLine(hp.x, hp.z, x, z, 0.085) && clearFloorLine(x, z, b.x, b.z, 0.03)))
}
async function pickUpBall() {
  const b = CAT.ball, hp = HOME.hp
  if (!HOME.inside || !ballAtRest(b) || Math.hypot(b.x - hp.x, b.z - hp.z) > 0.23 || !clearFloorLine(hp.x, hp.z, b.x, b.z, 0.03)) return
  if (!await begin('pick', 0.8)) return
  hp.yaw = Math.atan2(b.x - hp.x, b.z - hp.z)
  await wait(340)
  if (HOME.inside && ballAtRest(b) && Math.hypot(b.x - hp.x, b.z - hp.z) <= 0.23) {
    blip('yarn')
    Object.assign(b, { held: true, vx: 0, vz: 0, hx: hp.x, hy: 0.17, hz: hp.z })
  }
  await wait(460); end()
}
function tossBall() {
  const b = CAT.ball, hp = HOME.hp
  if (!HOME.inside || HOME.busy || !b.held) return
  const [vx, vz] = tossVel(hp.yaw)
  const x = hp.x + Math.sin(hp.yaw) * 0.12, z = hp.z + Math.cos(hp.yaw) * 0.12
  const clear = freeAt(x, z, 0.03)
  Object.assign(b, { held: false, x: clear ? x : hp.x, z: clear ? z : hp.z, vx, vz })
  startAct('toss', { dur: 0.48, lock: 0, sound: 'yarn' })
  if (CAT.state !== 'eat') Object.assign(CAT, { state: 'chase', t: 0, dur: 12, target: null, sub: 0, forced: false, hits: 0 })
}
// the baked lamp props in the room: per-instance materials so a switch never rebakes or recompiles
const LIT = { found: false, lamps: {} }
function findProps() {
  const room = HOME.roomObj; if (!room) return
  room.traverse(o => { const id = o.userData && o.userData.prop; if (id !== 'desk' && id !== 'nightstand') return
    const which = id === 'desk' ? 'desk' : 'night', parts = LIT.lamps[which] = { glow: [], halo: [] }
    o.traverse(m => { if (m.isSprite) { m.material = m.material.clone(); parts.halo.push({ m, o: m.material.opacity }) } else if (m.isMesh && m.material === GLOW) { m.material = m.material.clone(); parts.glow.push(m) } }) })
  LIT.found = Object.keys(LIT.lamps).length === 2
}
const approach = (v, to, r, dt) => Math.abs(to - v) < 0.0001 ? to : v + (to - v) * Math.min(1, dt * r)
function stepThings(dt) {
  if (!LIT.found) findProps()
  const h = H(), hp = HOME.hp
  const elapsed = (performance.now() - A.t0) / 1000
  const pulling = A.doing === 'curtain'
  const pull = pulling ? curtainPull(elapsed) : 0
  HOME.curtK = pulling ? (A.opening ? pull : 1 - pull) : Number(h.curtains)
  HOME.sway = pulling ? Math.sin(pull * Math.PI) * (A.opening ? -1 : 1) : 0
  HOME.fire = fireFlare(HOME.fire, dt)
  for (const k of ['desk', 'night']) {
    const lamp = LAMPS[k]
    const press = A.doing === 'lamp' && A.which === k ? lampPress(elapsed) : 0
    if (lamp.mesh) lamp.mesh.position.y = lamp.height - .007 * press
    HOME.lampK[k] = approach(HOME.lampK[k], Number(h.lamps[k]), 1, 1 - Math.exp(-dt * 7))
    const p = LIT.lamps[k]
    if (!p) continue
    if (p.last === HOME.lampK[k]) continue
    p.last = HOME.lampK[k]
    for (const m of p.glow) m.material.color.setScalar(0.28 + 0.72 * HOME.lampK[k]); for (const s2 of p.halo) s2.m.material.opacity = s2.o * HOME.lampK[k] }
  if ((A.doing === 'log' || A.stack) && HOME.pose) {
    const task = HOME.pose
    const start = Math.atan2(WOOD.x-task.x,WOOD.z-task.z)
    const delta = Math.atan2(STOVE_FIRE[0]-task.x,STOVE_FIRE[1]-task.z) - start
    task.yaw = hp.yaw = start + Math.atan2(Math.sin(delta), Math.cos(delta)) * (A.stack ? 0 : turnToFire(elapsed))
  }
}
if (typeof window !== 'undefined') Object.assign(window.__homeAct, { lamp: lampSwitch, curtains, log: approachStove, pickUpBall, toss: tossBall, spotsC: { LAMPS, CURT, STOVE_STAND, hearth: SPOTS.hearth } })
// Leave the yarn ball inside when stepping outside.
const dropBall = () => { const b = CAT.ball; if (b.held) { b.held = false; b.x = HOME.hp.x; b.z = HOME.hp.z; b.vx = b.vz = 0 } }

const wardrobe = LAYOUT.wardrobe
const dressing = firstFreeOr([along(wardrobe, .34), along(wardrobe, .4)])
const shelf = IDLE_SPOTS.find(s => s.id === 'books')
function openFurniture(mode, stand, face) {
  goThen(stand, face, () => {
    if (!HOME.inside || G.ui.panel || G.ui.place) return
    G.ui.furniture = mode
    setPanel('cottage')
  })
}
// ---------- prompts ----------
if (!HOME.actHooked) { HOME.actHooked = true
  HOME.near.push((consider) => {
    if (HOME.inside && A.resume) {
      if (HOME.pose?.drinking) return
      const alt = HOME.pose?.kind === 'tableSit' ? { verb: 'Drink tea', icon: 'teacup', key: 'F', act: drinkTea } : null
      consider({ kind: 'ext', inside: true, id: 'furniture-up', icon: 'boots', verb: 'Get up', alt, act: releaseSeat }, 0, 1)
      return
    }
    if (!HOME.inside || HOME.busy || A.doing) return
    const hp = HOME.hp, d = (x, z) => Math.hypot(hp.x - x, hp.z - z)
    const b = CAT.ball
    if (b.held) {
      const alt = d(DOOR.x, DOOR.z - 0.14) < 0.3 ? { verb: 'Step outside', icon: 'door', act: HOME.exit } : null
      consider({ kind: 'ext', inside: true, id: alt ? 'yarn-throw-door' : 'yarn-throw', at: (out) => roomToWorld(hp.x, 0.42, hp.z, out), icon: 'yarn', verb: 'Throw', name: 'the yarn ball', act: tossBall, alt }, 0, 1)
      return
    }
    consider({ kind: 'ext', inside: true, id: 'bed', at: atRoom(BED.x, BED.z, 0.45), icon: 'moon', verb: 'Sleep',
      tidy: quiltState(G.s.home) ? { verb: 'Tidy bed', icon: 'quilt', key: 'T', act: GO.tidy } : null,
      extra: { verb: 'Rest', icon: 'rest', key: 'G', act: () => GO.sleep(null) }, name: 'till morning', chip: true, alt: { verb: 'Nap', icon: 'nap', key: 'F', act: () => GO.sleep(false) }, act: () => GO.sleep(true) }, Math.min(...BED_PROMPTS.map(([x, z]) => d(x, z))), .255)
    const r = dish(); consider({ kind: 'ext', inside: true, id: 'stove' + r.id, at: atRoom(COOK.stand[0], COOK.stand[1], 0.75), icon: r.makes, verb: 'Cook', name: ITEMS[r.makes].name, chip: true, extra: G.making ? {verb:'Cookbook',key:'G',icon:'recipes',act:()=>G.making.cookbook('soup',true)} : null, alt: { verb: 'Other dish', icon: 'swap', key: 'F', act: () => { A.dish++; emit() } }, act: GO.cook }, d(COOK.stand[0], COOK.stand[1]), 0.22)
    consider({ kind: 'ext', inside: true, id: 'tub', at: atRoom(BATH_STAND[0], BATH_STAND[1], 0.6), icon: 'water', verb: 'Take', name: 'a bath', act: GO.bath }, d(BATH_STAND[0], BATH_STAND[1]), 0.3)
    for (const seat of tableSeats) {
      consider({ kind: 'ext', inside: true, id: seat.id, at: atRoom(seat.x, seat.z, .34),
        icon: 'chair', verb: 'Sit', name: 'at the table', act: () => sitAtTable(seat) }, d(seat.x, seat.z), .31)
    }
    consider({ kind: 'ext', inside: true, id: 'tea', at: atRoom(TABLE.x, TABLE.z, 0.55), icon: 'teacup', verb: 'Make', name: 'tea', act: GO.tea }, d(TABLE.x, TABLE.z - 0.32), 0.2)
    if (d(...dressing) < .225 && clearFloorLine(hp.x, hp.z, ...dressing, .085)) {
      const open = mode => openFurniture(mode, dressing, wardrobe.yaw + (mode === 'decor' ? 0 : Math.PI))
      consider({ kind: 'ext', inside: true, id: 'wardrobe', at: atRoom(wardrobe.x, wardrobe.z, .52),
        icon: 'outfit', verb: 'Change outfit', act: () => open('outfits'),
        alt: { verb: 'Decorate', icon: 'wreath', key: 'F', act: () => open('decor') } }, d(...dressing), .225)
    }
    if (shelf) consider({ kind: 'ext', inside: true, id: 'bookshelf', at: atRoom(LAYOUT.bookShelf.x, LAYOUT.bookShelf.z, .7),
      icon: 'book', verb: 'Choose book', act: () => openFurniture('books', shelf.stand, shelf.face) }, d(...shelf.stand), .18)
    consider({ kind: 'ext', inside: true, id: 'read', extra: { verb: 'Books', icon: 'book', key: 'G', act: () => openFurniture('books', READ_STAND, STOOL.face) }, at: atRoom(STOOL.x, STOOL.z, 0.6), icon: 'read', verb: 'Read', alt: { verb: 'Sit', icon: 'sit', key: 'F', act: () => goThen(READ_STAND, STOOL.face, () => read(true)) }, name: books[G.s.personal.book]?.[0] ?? 'a book', act: GO.read }, d(READ_STAND[0], READ_STAND[1]), 0.22)
    for (const pl of PLANTS) consider({ kind: 'ext', inside: true, id: 'plant-' + pl.id, at: atRoom(pl.stand[0], pl.stand[1], 0.55), icon: 'can', verb: 'Water', name: A.watered()[pl.id] === G.s.day ? 'the happy plant' : 'the thirsty plant', act: () => GO.water(pl) }, d(pl.stand[0], pl.stand[1]), pl.lim)
    // part C
    const h = H()
    for (const k of ['desk', 'night']) { const l = LAMPS[k], dist = d(l.stand[0], l.stand[1]), range = k === 'night' ? 0.3 : 0.22
      if (dist >= range || (k === 'night' && !clearFloorLine(hp.x, hp.z, ...l.stand, 0.085))) continue
      consider({ kind: 'ext', inside: true, id: 'lamp-' + k, at: atRoom(l.at[0], l.at[1], l.y + 0.1), icon: h.lamps[k] ? 'moon' : 'sun', verb: h.lamps[k] ? 'Switch off' : 'Switch on', name: l.name,
        alt: { verb: k === 'desk' ? 'Write' : 'Drawer', icon: k === 'desk' ? 'book' : 'bag', key: 'F',
          act: () => openFurniture(k === 'desk' ? 'desk' : 'drawer', l.stand, l.face) },
        act: () => goThen(l.stand, l.face, () => lampSwitch(k)) }, dist, range)
    }
    consider({ kind: 'ext', inside: true, id: 'curtains', at: atRoom(CURT.pl.x * 0.95, CURT.pl.z * 0.95, 0.9), icon: h.curtains ? 'moon' : 'sun', verb: h.curtains ? 'Close' : 'Open', name: 'the curtains', act: () => goThen(CURT.stand, CURT.face, curtains) }, d(CURT.stand[0], CURT.stand[1]), 0.24)
    consider({ kind: 'ext', inside: true, id: 'stove-log', at: atRoom(WOOD.x, WOOD.z, .33), icon: 'wood', verb: 'Add a log', name: 'to the stove', act: () => approachStove(), alt: { verb: 'Tidy', name: 'the woodpile', key: 'F', icon: 'wood', act: () => approachStove(true) } }, d(WOOD.x, WOOD.z), .40)
    if (ballAtRest(b) && d(b.x, b.z) < 0.3) {
      const stand = ballStand(b, hp)
      if (stand) consider({ kind: 'ext', inside: true, id: 'yarn', at: atRoom(b.x, b.z, 0.25), icon: 'yarn', verb: 'Pick up', name: 'the yarn ball', act: () => goThen(stand, faceTo(stand, b.x, b.z), pickUpBall) }, d(b.x, b.z), 0.3)
    }
    consider({ kind: 'ext', inside: true, id: 'feedcat', at: atRoom(BOWL.x, BOWL.z, 0.3), icon: 'fish', verb: 'Feed', name: CAT.name, act: GO.feed }, d(FEED_STAND[0], FEED_STAND[1]), 0.22)
  })
}

// ---------- props ----------
// teapot (tilts to pour) + her cup (follows her hand when she sips), pot on the stove while cooking, cat-bowl kibble,
// a book in her hands, quilt over her in bed
const _w = new THREE.Vector3(), _l = new THREE.Vector3()
// Foam keeps a bright, cool white in the warm room light, so it stands out from the cream tub.
const FOAM = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: '#7f9fc0', emissiveIntensity: .5 })
const Suds = ({ id }) => <group ref={g => g?.traverse(m => { if (m.material === MAT) m.material = FOAM })}><Prop id={id} /></group>
function Dynamic() {
  const foam = useRef(), duck = useRef(), handful = useRef(), blanket = useRef(), step = useRef(), pot = useRef(), leftCup = useRef(), rightCup = useRef(), kib = useRef(), book = useRef(), page = useRef(), water = useRef(), logM = useRef()
  const gl = useThree(s => s.gl), size = useThree(s => s.size), camera = useThree(s => s.camera)
  const fx = useMemo(() => (FX = mkFx()), [])
  const grp = useRef()
  const hands = useRef({})
  const toRoom = (obj, x, y, z, out) => { out.set(x, y, z); obj.localToWorld(out); return HOME.roomObj.worldToLocal(out) }
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    stepWalkTo(dt)
    if (!HOME.inside) {
      if (HOME.fire) HOME.fire = fireFlare(HOME.fire, dt)
      if (HOME.idleAct) HOME.cancelIdle()
      if (CAT.ball.held) dropBall()
      for (const k in fx) if (fx[k].obj.visible) {
        fx[k].t.fill(1)
        fx[k].obj.visible = false
      }
      return
    }
    const now = performance.now() / 1000, ps = HOME.pose
    if (ps && !ps.kind) { ps.k += ((ps.goal) - ps.k) * Math.min(1, dt * ps.rate); if (ps.goal === 0 && ps.k < 0.01) HOME.pose = null }
    const scale = size.height * gl.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); for (const k in fx) fx[k].tick(dt, scale)
    stepThings(dt)
    if (!HOME.fade && !HOME.alt && ACT.kind === ps?.kind) furnitureContact(ps, blip)
    // part C: the ball in her right hand, the log in both hands (and on its way into the firebox)
    { const o = HOME.playerObj, b = CAT.ball; if (b.held && o) {
        if (hands.current.owner !== o) hands.current = { owner: o }
        const hand = hands.current.right ??= o.getObjectByName('right-hand')
        if (hand) toRoom(hand, 0, -0.035, 0.02, _l)
        else toRoom(o, 0.07, 0.17, 0.09, _l)
        b.hx = _l.x; b.hy = _l.y; b.hz = _l.z
      }
      const log = logM.current
      const feed = A.doing === 'log'
      const t = (performance.now() - A.t0) / 1000
      const lift = feed ? logLift(t) : 0, push = feed ? logPush(t) : 0
      const adjust = A.stack ? logLift(t) : A.stacked ? 1 : 0
      log.visible = push < 1
      if (log.visible) {
        log.position.set(WOOD.x, .168 + .023 * Math.sin(Math.PI * adjust), WOOD.z)
        const start = WOOD.yaw - Math.PI / 2 + .14 * (1 - adjust)
        log.rotation.y = start
        if (lift && o) {
          toRoom(o, 0, .208 - .059 * push, .12, _l)
          log.position.lerp(_l, lift).lerp(_w.set(STOVE_FIRE[0], .136, STOVE_FIRE[1]), push)
          log.position.y += .018 * Math.sin(push * Math.PI)
          const angle = HOME.hp.yaw + Math.PI - start
          log.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * lift
        }
        log.scale.setScalar(1.5 - .5 * lift - .18 * push)
      }
    }
    stepIdleDirector(dt); stepGlance(now)
    // steam: always a wisp from the tub, a little more behind her while she soaks; the kettle while making tea
    if (Math.random() < dt * (ps?.soak ? 3 : 1.2)) fx.steam.emit(TUB.x + (Math.random() - 0.5) * 0.24, TUB.h, TUB.z + (ps?.soak ? -.11 : (Math.random() - 0.5) * 0.2), 1, { spread: 0.05, up: 0.09, size: ps?.soak ? 0.16 : 0.11, life: 2.4 })
    if (ps?.pour && Math.random() < dt * 6) fx.steam.emit(TABLE.x + 0.08, TABLE.h + 0.05, TABLE.z - 0.04, 1, { spread: 0.02, up: 0.08, size: 0.05, life: 1.2 })
    if ((HOME.wear ?? null) !== (ps?.wear ?? null)) { // into her pyjamas or a towel, or back into her clothes, in one twinkle
      HOME.wear = ps?.wear ?? null
      emit()
      if (ps?.kind !== 'bath') fx.spark.emit(HOME.hp.x, .2, HOME.hp.z, 9, { spread: .26, up: .16, vx: .1, size: .034, life: .8 })
    }
    if (ps?.closed > .85) {
      // One z with every breath, each a little bigger and further along.
      const n = Math.floor(ps.time / .85)
      if (n !== A.z) fx.z.emit(BED_HEAD[0] - .05 - .012 * (n % 3), .4, BED_HEAD[1] - .03, 1, { spread: .01, up: .085, vx: .03, size: .1 + .02 * (n % 3), life: 2.4 })
      A.z = n
    }
    if (A.doing === 'read' && Math.random() < dt * 0.5) fx.spark.emit(STOOL.x, 0.42, STOOL.z, 1, { spread: 0.15, up: 0.05, size: 0.03, life: 1.6 })
    const seated = ps?.kind === 'tableSit'
    const side = seated ? Math.sign(ps.x - TABLE.x) : 1
    const cup = side < 0 ? leftCup : rightCup
    if (ps?.lift && Math.random() < dt * 5) { const c = cup.current.position; fx.steam.emit(c.x, c.y + .03, c.z, 1, { spread: .01, up: .06, size: .04, life: 1 }) }
    water.current.position.y = TUB.h + .002 + .006 * (ps?.soak ?? 0) + Math.sin(now * 1.3) * .001
    const bubbly = ps?.foam ?? 0
    foam.current.visible = duck.current.visible = bubbly > .01
    if (foam.current.visible) {
      const y = water.current.position.y
      foam.current.position.y = y
      foam.current.scale.set(.86 + .14 * bubbly, bubbly * (1 + .03 * Math.sin(now * 2.1)), .86 + .14 * bubbly)
      duck.current.position.set(TUB.x + .115, y + .022 + .006 * Math.sin(now * 2.3), TUB.z + .075)
      duck.current.rotation.set(.06 * Math.sin(now * 1.9), .5 + .25 * Math.sin(now * .8), .1 * Math.sin(now * 2.3 + 1))
      duck.current.scale.setScalar(bubbly)
      if (Math.random() < dt * 2.2 * bubbly) fx.bubble.emit(TUB.x + (Math.random() - .5) * .24, y + .05, TUB.z + (Math.random() - .3) * .2, 1, { spread: .02, up: .07, size: .026, life: 2.6 })
    }
    handful.current.visible = (ps?.scoop ?? 0) > .3 && !!HOME.playerObj
    if (handful.current.visible) {
      const left = 1 - ease(ps.time, 2.2, 3.05), f = ps.yaw
      toRoom(HOME.playerObj, 0, .158, .1, _l)
      handful.current.position.copy(_l)
      handful.current.rotation.y = f
      handful.current.scale.setScalar(Math.max(.001, ps.scoop * left * 1.15))
      if (ps.puff > .3 && Math.random() < dt * 20) {
        fx.bubble.emit(_l.x, _l.y + .012, _l.z, 1, { spread: .03, up: .15, vx: .1, size: .034, life: 2.2, push: [Math.sin(f) * .1, Math.cos(f) * .1] })
      }
    }
    // teapot pours, then rests
    const pk = ps?.pour ?? 0
    pot.current.rotation.z = -.9 * pk
    pot.current.position.y = TABLE.h + .04 * pk
    const o = HOME.playerObj
    blanket.current.visible = (ps?.lap ?? 0) > .01
    if (blanket.current.visible) {
      blanket.current.position.set(ps.x + Math.sin(ps.yaw) * .062, STOOL.h + .046 + .05 * (1 - ps.lap), ps.z + Math.cos(ps.yaw) * .062)
      blanket.current.rotation.y = ps.yaw
      blanket.current.scale.set(ps.lap, .4 + .6 * ps.lap, ps.lap)
    }
    const yaw = seated ? ps.yaw : 0
    // Each place setting stays by its cushion, clear of the vase and lantern.
    cup.current.position.set(TABLE.x + side * .157, TABLE.h, TABLE.z - .042)
    cup.current.rotation.set(-.31 * (ps?.sip ?? 0), yaw, 0, 'YXZ')
    if (ps?.lift && o) {
      if (hands.current.owner !== o) hands.current = { owner: o }
      const hand = hands.current.right ??= o.getObjectByName('right-hand')
      if (hand) {
        toRoom(hand, 0, 0, 0, _l)
        // Centre the cup between her hands in her own facing direction.
        const x = seated ? ps.x : TABLE.x, z = seated ? ps.z : teaAnchor.z
        const depth = (_l.x - x) * Math.sin(yaw) + (_l.z - z) * Math.cos(yaw) + .012
        _l.set(x + depth * Math.sin(yaw), _l.y - .015, z + depth * Math.cos(yaw))
      } else toRoom(o, 0, .267 + .041 * ps.sip, .119 - .026 * ps.sip, _l)
      cup.current.position.lerp(_l, ps.lift)
    }
    book.current.visible = !!ps?.book && !!o
    if (book.current.visible) {
      toRoom(o, 0, .157 + (ps.lap ? .056 : .038) * ps.book, .104, _l)
      book.current.position.copy(_l)
      book.current.scale.setScalar(ps.book)
      book.current.rotation.set(-.63, ps.yaw, 0, 'YXZ')
      page.current.rotation.z = Math.PI * (ps.page % 1)
    }
    kib.current.visible = CAT.bowl > 0
    // The step stool is out only while she needs it: it pops up under her feet and settles.
    step.current.visible = !!ps?.step && ps.k > .02
    if (step.current.visible) {
      const k = Math.min(1, ps.k * 1.05), squash = .12 * Math.sin(k * Math.PI)
      step.current.position.set(ps.x, 0, ps.z)
      step.current.rotation.y = ps.yaw
      step.current.scale.set(k * (1 + squash), k * (1 - squash), k * (1 + squash))
    }
    // Only the foliage bends, about the foot of the plant (leafBend.js). The soil darkens where the water lands and
    // spreads to the rim; it dries again by the next day.
    for (const pl of PLANTS) {
      if (!pl.mats) continue
      const happy = A.watered()[pl.id] === G.s.day ? 1 : 0
      pl.h = approach(pl.h ?? happy, happy, 1.9, dt)
      setBend(pl.mats.uBend, pl.h, (performance.now() - pl.perkT) / 1000)
      pl.wet = approach(pl.wet ?? happy, happy, happy ? 1.5 : 0.4, dt)
      const w = pl.wetMesh
      if (w) { w.visible = pl.wet > .02; w.scale.set(pl.r * (.25 + .69 * pl.wet), pl.r * .24, pl.r * (.25 + .69 * pl.wet)); w.material.opacity = .5 * Math.min(1, pl.wet * 2) }
    }
  })
  return <group ref={grp}>
    {Object.values(fx).map((e, i) => <primitive key={i} object={e.obj} />)}
    <mesh ref={water} position={[TUB.x, 0.25, TUB.z]} rotation={[-Math.PI / 2, 0, 0]} material={WATER} scale={TUB.r - .021}><circleGeometry args={[1, 28]} /></mesh>
    <group ref={pot} position={[TABLE.x - 0.08, TABLE.h, TABLE.z + 0.06]}><Prop id="teapot" /></group>
    {[-1, 1].map(side => <group key={side} ref={side < 0 ? leftCup : rightCup} position={[TABLE.x + side * .157, TABLE.h, TABLE.z - .042]}><Prop id="teacup" /></group>)}
    <group ref={foam} position={[TUB.x, 0, TUB.z]} visible={false}><Suds id="bathFoam" /></group>
    <group ref={duck} visible={false}><Prop id="rubberDuck" /></group>
    <group ref={handful} visible={false}><Suds id="foamPuff" /></group>
    <group ref={blanket} visible={false}><Prop id="lapBlanket" /></group>
    <Hearth stove={STOVE} />
    <group ref={step} visible={false}><Prop id="stepStool" /></group>
    <group ref={kib} position={[BOWL.x, 0.028, BOWL.z]} visible={false}><Merge>{[...Array(7)].map((_, i) => <mesh key={i} geometry={GEO.sphL} material={tm('#a8683a')} position={[Math.cos(i * 2.4) * 0.022 * (i % 3) / 2, 0.004 * (i % 2), Math.sin(i * 2.4) * 0.022 * (i % 3) / 2]} scale={0.012} />)}</Merge></group>
    <group ref={book} visible={false}><O geo={GEO.box} mat={tm('#5f8fc4')} scale={[0.1, 0.012, 0.075]} out={OUT.fine} /><mesh geometry={GEO.box} material={tm('#fffaf0')} position={[0, 0.008, 0]} scale={[0.094, 0.006, 0.068]} />
      <group ref={page} position={[0,.012,0]}><mesh geometry={GEO.box} material={tm('#f6e6c5')} position={[.023,0,0]} scale={[.046,.001,.068]} /></group>
    </group>
    <group ref={logM} visible={false}><Prop id="log" rotation-y={Math.PI / 2} /></group>
    {Object.entries(LAMPS).map(([key, l]) =>
      <mesh key={key} ref={m => (l.mesh = m)} geometry={GEO.sphL} material={tm('#f8b845')} position={[l.switch[0], l.height, l.switch[1]]} scale={[.015, .014, .015]} />)}
    <Curtains />
  </group>
}
// part C: cream curtains on a rod at the kitchen window; HOME.curtK 1 = gathered at the sides with tie-backs, 0 = drawn
function Drape({ side }) {
  const tie = useRef(), last = useRef()
  const cloth = useMemo(() => {
    const g = new THREE.PlaneGeometry(.22, .45, 32, 12)
    const colors = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) {
      const c = new THREE.Color(Math.floor(i / 33) === 11 ? '#efb666' : '#fff2d5')
      colors.setXYZ(i, c.r, c.g, c.b)
    }
    g.setAttribute('color', colors)
    return g
  }, [])
  useFrame(() => {
    const c = HOME.curtK
    if (!HOME.inside) return
    const air = breeze(performance.now() / 1000, c) * side
    const sway = (HOME.sway || 0) + air
    if (last.current?.c === c && Math.abs(last.current.sway - sway) < .012) return
    if (!last.current) last.current = {}
    last.current.c = c
    last.current.sway = sway
    for (let j = 0; j <= 12; j++) for (let i = 0; i <= 32; i++) {
      curtainPoint(cloth.attributes.position, j * 33 + i, side === 1 ? i / 32 : 1 - i / 32, j / 12, side, c, sway)
    }
    cloth.attributes.position.needsUpdate = true
    cloth.computeVertexNormals()
    tie.current.position.x = side * (.11 + .1 * c + sway * .007)
    tie.current.scale.setScalar(Math.max(.001, c))
  })
  return <>
    <mesh geometry={cloth} material={MAT} />
    <group ref={tie} position={[0, .21, .097]}>
      <O geo={GEO.sph} mat={tm('#f2b04a')} scale={[.032, .012, .016]} out={OUT.fine} />
    </group>
  </>
}
function Curtains() { // the rod is part of the window prop (archWindow, rod)
  const { pl } = CURT
  return <group position={[pl.x, pl.y, pl.z]} rotation-y={pl.yaw}><Drape side={-1} /><Drape side={1} /></group>
}
const WATER = new THREE.MeshToonMaterial({ color: '#9fd6e8', transparent: true, opacity: 0.85 })
// the leaves of her indoor plants (the pots stand still, in interior.jsx Shell) and the wet patch on each one's soil
const WET_GEO = new THREE.SphereGeometry(1, 20, 5, 0, Math.PI * 2, 0, Math.PI / 2)
function Leaves({ pl }) {
  const [leaves, mats, wet] = useMemo(() => { const g = makeProp(pl.prop, { part: 'leaves', shadow: false }), mats = leafMats(pl.soil)
    g.traverse(m => { if (m.isMesh) m.material = m.userData.outline ? mats.ink : mats.fill })
    return [g, mats, new THREE.MeshBasicMaterial({ color: '#3d2415', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })] }, [pl])
  useEffect(() => { pl.mats = mats; return () => { pl.mats = null; mats.dispose(); wet.dispose() } }, [pl, mats, wet])
  return <group position={[pl.x, pl.y, pl.z]} rotation-y={pl.yaw}>
    <primitive object={leaves} />
    <mesh ref={m => (pl.wetMesh = m)} geometry={WET_GEO} material={wet} position-y={pl.soil * .955} visible={false} />
  </group>
}
export default function Activities() {
  return <group>
    {PLANTS.map(pl => <Leaves key={pl.id} pl={pl} />)}{VISTAS.map(v => <Outlook key={v.o.phi} {...v} />)}<Dynamic /><HousePip />
  </group>
}

// round7: her home life. Activities at the house (E / touch Action), each with a pose for her, a short toast and a
// little particle flourish: sleep in bed (till morning or a nap, with a fade, on the day clock), cook at the stove
// (Food recipes from the crafting system, using what she gathered), a soak in the tub (steam), make tea
// (kettle + teapot + cup), read in the armchair, water the indoor plants (they perk up), feed Mochi (his bowl by the
// pet corner; Pip's bowl is outside by the porch, in Dog.jsx). The furniture itself is in interior.jsx; this chunk
// adds the plants, the bowls and everything that moves (teapot, cup, book, quilt, bath water, particles).
// Lazy chunk: mounted inside the room group (room-local coordinates, scaled by ROOM.S).
import { Hearth } from './Hearth.jsx'
import { breeze, curtainPoint, curtainPull, lampPress, leafWave, logLift, logPush, turnToFire } from './household.js'
import { afterSleep, quiltState } from '../props/items/quilt.js'
import { ease, bedEntry, furniturePose, sampleFurniture, timing } from './furniture.js'
import * as THREE from 'three'
import React, { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HOME, ROOM, DOOR, freeAt, clearFloorLine, roomToWorld } from './state.js'
import { atRoom } from '../game/prompt/anchors.js'
import { O, Merge, GEO, tm, OUT, canvasTex } from './kit.jsx'
import { Box, W } from './interior.jsx'
import { SPOTS, LAYOUT, polar, local } from './interior.jsx'
import { Prop } from '../props/Prop.jsx'
import { T, q } from '../common.jsx'
import { makeWalk, stepWalk, makeIdle, stepIdle, pickSpot, pickGlance, homeState, fireFlare, tossVel } from './homeLife.js'
import { GLOW, MAT } from '../props/kit.js'
import { books } from './personal.js'
import { G, setPanel, emit, toast, newDay, save } from '../game/store.js'
import { haveFor, RECIPES, ITEMS, playFood, finishDish } from '../game/craft.js'
import { startAct, POSES, ACT } from '../act.js'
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
const BED_PROMPTS = [local(BED, 0, .50), ...BED_ENTRIES.flatMap(({ sign, stand }) => [stand, local(BED, sign * .35, .37)])]
const BED_HEAD = local(BED, 0, -.24)
const BATH_STAND = SPOTS.bath.stand, FEED_STAND = toward(BOWL.x, BOWL.z, 0.25)
const plant = (id, prop, pl, y, d, lim, cam) => ({ id, prop, soil: id === 'big' ? .15 : id === 'kitchen' ? .11 : .1, x: pl.x, z: pl.z, y, yaw: pl.yaw || 0, s: 1, stand: toward(pl.x, pl.z, d), lim, cam })
const PLANTS = [
  plant('big', 'bigPlant', SPOTS.plants.big, 0, 0.32, 0.26),
  plant('kitchen', 'plant', SPOTS.plants.counter, SPOTS.plants.counter.y, 0.4, 0.22),
  plant('door', 'flowerPot', SPOTS.plants.door, 0, 0.26, 0.22),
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
    const { sit, swing, lie, stretch, entrySign } = p
    mix(B.head, 'z', .16 * lie)
    mix(B.head, 'x', .22 * (sit - lie) - .08 * lie)
    mix(B.chest, 'x', .22 * (sit - lie) + Math.sin(t * 1.6) * .022 * lie)
    mix(B.chest, 'z', -.12 * entrySign * Math.sin(Math.PI * swing))
    for (const k of SIDES) {
      const sd = k === 'L' ? -1 : 1
      const brace = sd === -entrySign ? sit - lie : 0
      mix(B['up' + k], 'z', sd * (.16 - .24 * lie + .31 * brace + .48 * stretch))
      mix(B['up' + k], 'x', .46 * brace - .07 * lie - 2.44 * stretch)
      mix(B['fo' + k], 'x', -.19 + .1 * lie)
      mix(B['th' + k], 'x', -1.5 * sit + 1.37 * lie - .15 * sd * entrySign * Math.sin(Math.PI * swing))
      mix(B['sh' + k + 'n'], 'x', 1.47 * sit - 1.27 * swing)
    }
  },
  bath(B, mix, st, t, w) {
    const p = st.furniture
    if (!p?.kind) return
    B.root.position.y -= .05 * w * p.sit
    mix(B.head, 'x', -.2 * p.sit + Math.sin(t * .7) * .04)
    mix(B.head, 'z', .12 * p.sit)
    mix(B.chest, 'x', -.12 * p.sit + .22 * p.step)
    for (const k of SIDES) {
      const lift = p.step * (k === 'L' ? 1.22 : .48)
      mix(B['th' + k], 'x', -1.45 * p.sit - lift)
      mix(B['sh' + k + 'n'], 'x', 1.4 * p.sit + lift)
      mix(B['up' + k], 'z', (k === 'L' ? 1 : -1) * (.68 * p.step + 1.05 * p.sit))
      mix(B['up' + k], 'x', -.2 - .55 * p.step)
      mix(B['fo' + k], 'x', -.5)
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
      mix(B['up' + k], 'x', -.36 - .65 * hold - .15 * turn)
      mix(B['up' + k], 'z', sd * (.10 - .38 * hold - .21 * turn))
      mix(B['up' + k], 'y', -.28 * sd * hold)
      mix(B['fo' + k], 'x', -.66 - .44 * hold - .24 * turn)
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
const PFS = `uniform sampler2D map; uniform vec3 uCol; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); if (t.a*vA < 0.01) discard; gl_FragColor = vec4(uCol*t.rgb, t.a*vA); }`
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
  TEX.drop = TEX.drop || sprite(x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 6); x.bezierCurveTo(48, 28, 50, 44, 32, 56); x.bezierCurveTo(14, 44, 16, 28, 32, 6); x.fill() })
  return { steam: new Emitter(40, TEX.steam, '#ffffff', { grow: true, alpha: 0.55 }), spark: new Emitter(28, TEX.spark, '#ffe28a', { grav: 0.25 }), z: new Emitter(6, TEX.z, '#ffffff', {}), drop: new Emitter(24, TEX.drop, '#9fd6f0', { grav: 1.6 }) }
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
async function begin(kind, dur, sound) { if (HOME.busy || A.doing) return false; HOME.busy = true; A.doing = kind; A.t0 = performance.now(); startAct(kind, { dur, lock: dur, sound }); return true }
function end() { unpose(); HOME.busy = false; A.doing = null }
const morningA = (a) => { const P2 = Math.PI * 2; let k = Math.ceil((a + 1.2 + 0.4) / P2); return k * P2 - 1.2 }
function skipTime(toMorning) { const rot = window.__rot; if (!rot) return; const a0 = rot.a, a1 = toMorning ? morningA(a0) : a0 + 2 / 24 * Math.PI * 2; rot.a = a1; T.h += (a1 - a0) / (Math.PI * 2) * 24; newDay(Math.max(0, Math.floor((a1 + Math.PI / 2) / (Math.PI * 2)))) }
const bedCamera = { p: [BED.x - .97, 1.32, BED.z + .27], l: [BED.x, .22, BED.z] }
const bedAnchor = { ...BED, side: BED_SIDE }
const chairAnchor = { x: STOOL.x + STOOL_DIR[0] * .056, z: STOOL.z + STOOL_DIR[1] * .056, h: STOOL.h + .004, yaw: STOOL.face }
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
  placeAt(stand[0], stand[1], options.standYaw ?? anchor.yaw)
  startAct(kind, { dur: Infinity, ease: kind === 'bath' ? .001 : .32 })
  const p = HOME.pose = furniturePose(kind, anchor, ACT.t0 / 1000, options)
  p.sample = sampleFurniture
  sampleFurniture(p, p.start)
  try {
    await wait(timing[kind].enter * 1000)
    if (p.free) await holdSeat()
    else await middle?.()
    if (p.after != null && quiltState(G.s.home) !== p.after) {
      H().quilt = p.after
      save()
      emit()
    }
    p.release = performance.now() / 1000
    ACT.dur = ACT.lock = p.release - p.start + timing[kind].exit
    await wait(timing[kind].exit * 1000)
  } finally {
    if (ACT.kind === kind) ACT.kind = null
    A.resume = null
    HOME.pose = null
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
function sleep(full, entry = bedEntry(HOME.hp, BED_ENTRIES, (x, z) => freeAt(x, z, .09)), stand = entry?.stand) {
  if (!entry) return
  const before = quiltState(G.s.home)
  return furniture('sleep', bedAnchor, stand, { before, after: afterSleep(before, entry.sign, full), entrySign: entry.sign, standYaw: entry.yaw, cam: bedCamera, free: full == null, nap: full === false }, async () => {
    await wait(full ? 1500 : 950)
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
  return furniture('bath', bathAnchor, BATH_STAND, { cam: { p: [.55, 1.3, .35], l: [TUB.x, .14, TUB.z] } }, async () => {
    toast('Ahh… a warm soak in the tub. ♨', 'water', 3200)
    await wait(4700)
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
  return furniture('read', chairAnchor, READ_STAND, { free }, async () => {
    const T_ = ['"The Moving Castle" — you lose yourself for a few pages.', 'A field guide to mushrooms. You learn which ones glow.', 'An old book of sea stories. The harbour feels closer.', 'A cookbook: "rice, fish, a pinch of salt and patience."', 'Poems about the wind. Mochi pretends not to listen.']
    toast(books[G.s.personal.book]?.[1] ?? T_[Math.floor(Math.random() * T_.length)], 'book', 3600)
    await wait(4800)
  })
}
async function water(pl) {
  if (!await begin('water', 2.6, 'water')) return
  const [x, z] = pl.stand, yaw = faceTo(pl.stand, pl.x, pl.z)
  placeAt(x, z, yaw)
  const raised = pl.y > .1
  pose({ x, z, yaw, rate: 8, cam: pl.cam,
    waterTarget: roomToWorld(pl.x, pl.y + pl.soil, pl.z, new THREE.Vector3()), raised })
  await wait(950) // wait for the stream to reach the pot
  const first = A.watered()[pl.id] !== G.s.day
  A.watered()[pl.id] = G.s.day
  pl.perkT = A.t0 + 950
  emit()
  if (first) FX?.spark.emit(pl.x, pl.y + pl.soil + .1, pl.z, 4, { spread: .12, up: .14, size: .028, life: .82 })
  toast(first ? 'The leaves lift and brighten — thank you, they seem to say.' : 'Still happy from earlier. A little sip anyway.', 'can', 2600)
  await wait(1650)
  end()
}
async function feedCat() {
  if (CAT.bowl > 0) { toast(`${CAT.name}'s bowl is still full.`, 'fish', 2000); return }
  if (!await begin('feed', 1.3)) return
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
function approachBed(action) {
  if (HOME.busy || A.doing) return
  HOME.cancelIdle()
  const route = { status: 'walking' }
  const entry = bedEntry(HOME.hp, BED_ENTRIES, (x, z) => freeAt(x, z, .09) && HOME.walkTo(x, z, route))
  if (!entry) return
  A.doing = 'walk'
  A.walk = { route, entry, action, tidy: action === tidy }
}
const GO = {
  sleep: full => approachBed((entry, stand) => sleep(full, entry, stand)),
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
  if (!await begin('lamp', 1.15, 'pick')) return
  A.which = which
  const l = LAMPS[which]; placeAt(l.stand[0], l.stand[1], l.face)
  pose({ x: l.button[0], z: l.button[1], yaw: l.face, cam: false, rate: 9 })
  setTimeout(() => { const h = H(); h.lamps[which] = !h.lamps[which]; save(); emit() }, 420)
  await wait(1150); end()
}
async function curtains() {
  if (!await begin('curtain', 1.5, 'place')) return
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
  if (!await begin(stack ? 'pick' : 'log', stack ? 1.4 : 3, 'pick')) return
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
  startAct('toss', { dur: 0.48, lock: 0, sound: 'pick' })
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
      consider({ kind: 'ext', inside: true, id: 'furniture-up', icon: 'leaf', verb: 'Get up', alt, act: releaseSeat }, 0, 1)
      return
    }
    if (!HOME.inside || HOME.busy || A.doing) return
    const hp = HOME.hp, d = (x, z) => Math.hypot(hp.x - x, hp.z - z)
    const b = CAT.ball
    if (b.held) {
      const alt = d(DOOR.x, DOOR.z - 0.14) < 0.3 ? { verb: 'Step outside', icon: 'leaf', act: HOME.exit } : null
      consider({ kind: 'ext', inside: true, id: alt ? 'yarn-throw-door' : 'yarn-throw', at: (out) => roomToWorld(hp.x, 0.42, hp.z, out), icon: 'hand', verb: 'Throw', name: 'the yarn ball', act: tossBall, alt }, 0, 1)
      return
    }
    consider({ kind: 'ext', inside: true, id: 'bed', at: atRoom(BED.x, BED.z, 0.45), icon: 'moon', verb: 'Sleep',
      tidy: quiltState(G.s.home) ? { verb: 'Tidy bed', icon: 'hand', key: 'T', act: GO.tidy } : null,
      extra: { verb: 'Rest', icon: 'leaf', key: 'G', act: () => GO.sleep(null) }, name: 'till morning', chip: true, alt: { verb: 'Nap', icon: 'sun', key: 'F', act: () => GO.sleep(false) }, act: () => GO.sleep(true) }, Math.min(...BED_PROMPTS.map(([x, z]) => d(x, z))), .255)
    const r = dish(); consider({ kind: 'ext', inside: true, id: 'stove' + r.id, at: atRoom(COOK.stand[0], COOK.stand[1], 0.75), icon: r.makes, verb: 'Cook', name: ITEMS[r.makes].name, chip: true, extra: G.making ? {verb:'Cookbook',key:'G',icon:'book',act:()=>G.making.cookbook('soup',true)} : null, alt: { verb: 'Other dish', icon: 'rotate', key: 'F', act: () => { A.dish++; emit() } }, act: GO.cook }, d(COOK.stand[0], COOK.stand[1]), 0.22)
    consider({ kind: 'ext', inside: true, id: 'tub', at: atRoom(BATH_STAND[0], BATH_STAND[1], 0.6), icon: 'water', verb: 'Take', name: 'a bath', act: GO.bath }, d(BATH_STAND[0], BATH_STAND[1]), 0.3)
    for (const seat of tableSeats) {
      consider({ kind: 'ext', inside: true, id: seat.id, at: atRoom(seat.x, seat.z, .34),
        icon: 'leaf', verb: 'Sit', name: 'at the table', act: () => sitAtTable(seat) }, d(seat.x, seat.z), .31)
    }
    consider({ kind: 'ext', inside: true, id: 'tea', at: atRoom(TABLE.x, TABLE.z, 0.55), icon: 'teacup', verb: 'Make', name: 'tea', act: GO.tea }, d(TABLE.x, TABLE.z - 0.32), 0.2)
    if (d(...dressing) < .225 && clearFloorLine(hp.x, hp.z, ...dressing, .085)) {
      const open = mode => openFurniture(mode, dressing, wardrobe.yaw + (mode === 'decor' ? 0 : Math.PI))
      consider({ kind: 'ext', inside: true, id: 'wardrobe', at: atRoom(wardrobe.x, wardrobe.z, .52),
        icon: 'bag', verb: 'Change outfit', act: () => open('outfits'),
        alt: { verb: 'Decorate', icon: 'wreath', key: 'F', act: () => open('decor') } }, d(...dressing), .225)
    }
    if (shelf) consider({ kind: 'ext', inside: true, id: 'bookshelf', at: atRoom(LAYOUT.bookShelf.x, LAYOUT.bookShelf.z, .7),
      icon: 'book', verb: 'Choose book', act: () => openFurniture('books', shelf.stand, shelf.face) }, d(...shelf.stand), .18)
    consider({ kind: 'ext', inside: true, id: 'read', extra: { verb: 'Books', icon: 'book', key: 'G', act: () => openFurniture('books', READ_STAND, STOOL.face) }, at: atRoom(STOOL.x, STOOL.z, 0.6), icon: 'book', verb: 'Read', alt: { verb: 'Sit', icon: 'leaf', key: 'F', act: () => goThen(READ_STAND, STOOL.face, () => read(true)) }, name: books[G.s.personal.book]?.[0] ?? 'a book', act: GO.read }, d(READ_STAND[0], READ_STAND[1]), 0.22)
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
    consider({ kind: 'ext', inside: true, id: 'stove-log', at: atRoom(WOOD.x, WOOD.z, .33), icon: 'leaf', verb: 'Add a log', name: 'to the stove', act: () => approachStove(), alt: { verb: 'Tidy', name: 'the woodpile', key: 'F', icon: 'wood', act: () => approachStove(true) } }, d(WOOD.x, WOOD.z), .40)
    if (ballAtRest(b) && d(b.x, b.z) < 0.3) {
      const stand = ballStand(b, hp)
      if (stand) consider({ kind: 'ext', inside: true, id: 'yarn', at: atRoom(b.x, b.z, 0.25), icon: 'hand', verb: 'Pick up', name: 'the yarn ball', act: () => goThen(stand, faceTo(stand, b.x, b.z), pickUpBall) }, d(b.x, b.z), 0.3)
    }
    consider({ kind: 'ext', inside: true, id: 'feedcat', at: atRoom(BOWL.x, BOWL.z, 0.3), icon: 'fish', verb: 'Feed', name: CAT.name, act: GO.feed }, d(FEED_STAND[0], FEED_STAND[1]), 0.22)
  })
}

// ---------- props ----------
// teapot (tilts to pour) + her cup (follows her hand when she sips), pot on the stove while cooking, cat-bowl kibble,
// a book in her hands, quilt over her in bed
const _w = new THREE.Vector3(), _l = new THREE.Vector3()
function Dynamic() {
  const pot = useRef(), leftCup = useRef(), rightCup = useRef(), kib = useRef(), book = useRef(), page = useRef(), ripple = useRef(), water = useRef(), logM = useRef()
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
    // steam: always a wisp from the tub, lots while she soaks; the kettle while making tea
    if (Math.random() < dt * (ps?.soak ? 14 : 1.2)) fx.steam.emit(TUB.x + (Math.random() - 0.5) * 0.2, TUB.h, TUB.z + (Math.random() - 0.5) * 0.2, 1, { spread: 0.05, up: 0.09, size: ps?.soak ? 0.16 : 0.11, life: 2.4 })
    if (ps?.pour && Math.random() < dt * 6) fx.steam.emit(TABLE.x + 0.08, TABLE.h + 0.05, TABLE.z - 0.04, 1, { spread: 0.02, up: 0.08, size: 0.05, life: 1.2 })
    if (ps?.closed > .85 && Math.random() < dt * 1.3) fx.z.emit(BED_HEAD[0], 0.36, BED_HEAD[1], 1, { spread: 0.02, up: 0.07, vx: 0.05, size: 0.06, life: 2.2 })
    if (A.doing === 'read' && Math.random() < dt * 0.5) fx.spark.emit(STOOL.x, 0.42, STOOL.z, 1, { spread: 0.15, up: 0.05, size: 0.03, life: 1.6 })
    const seated = ps?.kind === 'tableSit'
    const side = seated ? Math.sign(ps.x - TABLE.x) : 1
    const cup = side < 0 ? leftCup : rightCup
    if (ps?.lift && Math.random() < dt * 5) { const c = cup.current.position; fx.steam.emit(c.x, c.y + .03, c.z, 1, { spread: .01, up: .06, size: .04, life: 1 }) }
    water.current.position.y = TUB.h + .002 + .006 * (ps?.soak ?? 0) + Math.sin(now * 1.3) * .001
    const wave = ps?.ripple ?? 0
    ripple.current.visible = wave > 0 && wave < 1
    if (ripple.current.visible) {
      ripple.current.position.y = water.current.position.y + .003
      ripple.current.scale.setScalar(.05 + .09 * wave)
      ripple.current.material.opacity = .62 * Math.sin(Math.PI * wave)
    }
    // teapot pours, then rests
    const pk = ps?.pour ?? 0
    pot.current.rotation.z = -.9 * pk
    pot.current.position.y = TABLE.h + .04 * pk
    const o = HOME.playerObj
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
      toRoom(o, 0, .157 + .038 * ps.book, .099, _l)
      book.current.position.copy(_l)
      book.current.scale.setScalar(ps.book)
      book.current.rotation.set(-.63, ps.yaw, 0, 'YXZ')
      page.current.rotation.z = Math.PI * (ps.page % 1)
    }
    kib.current.visible = CAT.bowl > 0
    // Only the foliage bends. The ceramic pot stays planted on the floor.
    for (const pl of PLANTS) {
      const g = pl.g
      if (!g) continue
      const happy = A.watered()[pl.id] === G.s.day ? 1 : 0
      pl.h = approach(pl.h ?? happy, happy, 3.6, dt)
      const age = (performance.now() - pl.perkT) / 1000
      const wave = leafWave(age) + .36 * leafWave(age - .57)
      g.scale.y = .76 + .24 * pl.h + .19 * wave
      g.rotation.z = (1 - pl.h) * .09 + wave * .16
      g.rotation.x = -.09 * wave
    }
  })
  return <group ref={grp}>
    {Object.values(fx).map((e, i) => <primitive key={i} object={e.obj} />)}
    <mesh ref={ripple} visible={false} position={[TUB.x, 0, TUB.z]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[.964, 1, 36]} /><meshBasicMaterial color="#fffdf1" transparent depthWrite={false} />
    </mesh>
    <mesh ref={water} position={[TUB.x, 0.25, TUB.z]} rotation={[-Math.PI / 2, 0, 0]} material={WATER} scale={TUB.r - .021}><circleGeometry args={[1, 28]} /></mesh>
    <group ref={pot} position={[TABLE.x - 0.08, TABLE.h, TABLE.z + 0.06]}><O geo={GEO.sph} mat={tm('#8cc084')} position={[0, 0.04, 0]} scale={[0.045, 0.038, 0.045]} out={OUT.fine} /><O geo={GEO.cone} mat={tm('#8cc084')} position={[0.05, 0.05, 0]} scale={[0.012, 0.045, 0.012]} rotation={[0, 0, -1.0]} out={null} /><O geo={GEO.sph} mat={tm(W.dark)} position={[0, 0.08, 0]} scale={0.012} out={null} /><O geo={GEO.tor} mat={tm(W.dark)} position={[-0.045, 0.045, 0]} scale={[0.022, 0.022, 0.02]} out={null} /></group>
    {[-1, 1].map(side => <group key={side} ref={side < 0 ? leftCup : rightCup} position={[TABLE.x + side * .157, TABLE.h, TABLE.z - .042]}><O geo={GEO.cyl} mat={tm('#fffaf0')} position={[0, 0.018, 0]} scale={[0.017, 0.034, 0.017]} out={OUT.fine} /><mesh geometry={GEO.circ} material={tm('#c98a4a')} position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.014} /></group>)}
    <group position={[COOK.x, COOK.y, COOK.z]}>
      <O geo={GEO.cyl} mat={tm(W.orange)} position={[0, 0.038, 0]} scale={[0.058, 0.076, 0.058]} out={OUT.fine} />
      {[-1, 1].map(s => <O key={s} geo={GEO.box} mat={tm('#d9722a')} position={[s * 0.066, 0.06, 0]} scale={[0.018, 0.012, 0.03]} out={null} />)}
      <group position={[0, 0.082, 0]}><O geo={GEO.half} mat={tm('#e0782c')} scale={[0.06, 0.022, 0.06]} out={OUT.fine} /><O geo={GEO.sph} mat={tm(W.dark)} position={[0, 0.026, 0]} scale={0.01} out={null} /></group>
    </group>
    <Hearth stove={STOVE} />
    <group ref={kib} position={[BOWL.x, 0.028, BOWL.z]} visible={false}><Merge>{[...Array(7)].map((_, i) => <mesh key={i} geometry={GEO.sphL} material={tm('#a8683a')} position={[Math.cos(i * 2.4) * 0.022 * (i % 3) / 2, 0.004 * (i % 2), Math.sin(i * 2.4) * 0.022 * (i % 3) / 2]} scale={0.012} />)}</Merge></group>
    <group ref={book} visible={false}><O geo={GEO.box} mat={tm('#5f8fc4')} scale={[0.1, 0.012, 0.075]} out={OUT.fine} /><mesh geometry={GEO.box} material={tm('#fffaf0')} position={[0, 0.008, 0]} scale={[0.094, 0.006, 0.068]} />
      <group ref={page} position={[0,.012,0]}><mesh geometry={GEO.box} material={tm('#f6e6c5')} position={[.023,0,0]} scale={[.046,.001,.068]} /></group>
    </group>
    <group ref={logM} visible={false}><O geo={GEO.cyl} mat={tm('#9a5e36')} rotation={[0, 0, Math.PI / 2]} scale={[0.022, 0.13, 0.022]} out={OUT.fine} />{[-1, 1].map(s2 => <mesh key={s2} geometry={GEO.circ} material={tm('#f0c890')} position={[s2 * 0.066, 0, 0]} rotation={[0, s2 * Math.PI / 2, 0]} scale={0.02} />)}</group>
    {Object.entries(LAMPS).map(([key, l]) =>
      <group key={key} position={[l.switch[0], 0, l.switch[1]]}>
        <mesh geometry={GEO.cyl} material={tm(W.dark)} position-y={l.height} scale={[.021, .008, .021]} />
        <mesh ref={m => (l.mesh = m)} geometry={GEO.sphL} material={tm('#f8b845')} position-y={l.height} scale={[.015, .014, .015]} />
      </group>)}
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
function Curtains() {
  const { pl, w, h } = CURT, ry = h + .05, rw = w + .22
  return <group position={[pl.x, pl.y, pl.z]} rotation-y={pl.yaw}>
    <O geo={GEO.cyl} mat={tm(W.dark)} position={[0, ry, .07]} rotation-z={Math.PI / 2} scale={[.009, rw, .009]} out={OUT.fine} />
    {[-1, 1].map(side => <group key={side}>
      <O geo={GEO.sph} mat={tm(W.dark)} position={[side * rw / 2, ry, .07]} scale={.017} out={OUT.fine} />
      <Drape side={side} />
    </group>)}
  </group>
}
const WATER = new THREE.MeshToonMaterial({ color: '#9fd6e8', transparent: true, opacity: 0.85 })
// indoor plants: chibi props in a group that droops when thirsty and springs up when watered
function Plants() {
  return <>{PLANTS.map(pl => <group key={pl.id} position={[pl.x, pl.y, pl.z]} rotation-y={pl.yaw}>
    <Prop id={pl.prop} opts={{ part: 'pot' }} />
    <group ref={el => (pl.g = el)} position-y={pl.soil}>
      <Prop id={pl.prop} opts={{ part: 'leaves', shadow: false }} position-y={-pl.soil} />
    </group>
  </group>)}</>
}
export default function Activities() {
  return <group>
    <Plants /><Dynamic /><HousePip />
  </group>
}

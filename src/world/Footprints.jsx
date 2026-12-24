// Damp footprints on the path and the market square after rain: hers, the villagers' and Pip's. One instanced draw,
// and only while the ground is wet. The shader ages each print, so the CPU writes one instance per step.
import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, bridgeLift, distToCurve, height, pathDir } from '../world.js'
import { T, VIEW } from '../common.jsx'
import { NPCS } from '../talk/state.js'
import { LOCALS } from '../npc/neighbours.js'
import { inSquare } from './square.js'
import { wind } from './wind.js'
import { FITTED_LAND, footfall, HER_LAND, printStrength } from './footfall.js'

const N = 144, LIFE = 17, NEAR = 4.5 / R, ROAD = .19 / R
const TONE = { value: .65 } // KT picked .65 from .4, .65 and .9
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3(), _u = new THREE.Vector3()

const vertexShader = `attribute vec3 aPrint; uniform float uTime; varying vec2 vAt; varying float vShow, vPaw;
void main() {
  float age = uTime - aPrint.x;
  vAt = position.xz * 2.; vPaw = aPrint.z;
  vShow = aPrint.y * smoothstep(0., .12, age) * (1. - smoothstep(${(LIFE * .35).toFixed(1)}, ${LIFE.toFixed(1)}, age));
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
}`
// A boot is a rounded sole and a heel. A paw is a pad and three toes. The edge is soft, like damp paper.
const fragmentShader = `uniform float uTone; varying vec2 vAt; varying float vShow, vPaw;
float oval(vec2 p, vec2 c, vec2 r) { return length((p - c) / r) - 1.; }
void main() {
  if (vShow < .01) discard;
  float d = vPaw < .5 ? min(oval(vAt, vec2(0., .24), vec2(.56, .6)), oval(vAt, vec2(0., -.62), vec2(.44, .3)))
    : min(oval(vAt, vec2(0., -.25), vec2(.6, .48)), min(oval(vAt, vec2(0., .55), vec2(.24, .32)), min(oval(vAt, vec2(-.55, .36), vec2(.22, .3)), oval(vAt, vec2(.55, .36), vec2(.22, .3)))));
  float a = (1. - smoothstep(-.22, .1, d)) * (.82 + .18 * smoothstep(-.5, -.05, d));
  gl_FragColor = vec4(.30, .19, .13, a * vShow * uTone);
  #include <colorspace_fragment>
}`

export const printable = n => bridgeLift(n) < .002 && (inSquare(n, .15) || distToCurve(n, pathDir, 720) < ROAD)

export default function Footprints({ P, st, home }) {
  const print = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    const data = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(-1e3), 3)
    data.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute('aPrint', data)
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uTime: wind.time, uTone: TONE },
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })
    const mesh = new THREE.InstancedMesh(geometry, material, N)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 1; mesh.name = 'footprints'
    for (let i = 0; i < N; i++) mesh.setMatrixAt(i, _m.makeScale(0, 0, 0))
    return { mesh, data, next: 0, last: -1e3, steps: new WeakMap() }
  }, [])
  useEffect(() => () => { print.mesh.geometry.dispose(); print.mesh.material.dispose(); print.mesh.dispose() }, [print])
  // side: -1 the left boot. ahead and out are world units from the walker's centre to the boot that just landed.
  function stamp(n, facing, side, ahead, out, long, wide, strength, paw = 0) {
    _f.copy(facing).addScaledVector(n, -facing.dot(n)).normalize()
    _s.crossVectors(n, _f)
    _p.copy(n).addScaledVector(_f, ahead / R).addScaledVector(_s, side * out / R).normalize()
    if (!printable(_p)) return
    // Lay it on the slope under the boot.
    const h = height(_p), reach = .05, up = height(_u.copy(_p).addScaledVector(_f, reach / R).normalize()) - h, across = height(_u.copy(_p).addScaledVector(_s, reach / R).normalize()) - h
    if (Math.abs(up) > .04 || Math.abs(across) > .04) return
    _f.addScaledVector(n, up / reach).normalize(); _s.addScaledVector(n, across / reach).normalize(); _u.crossVectors(_f, _s).normalize(); _s.crossVectors(_u, _f)
    _q.setFromRotationMatrix(_m.makeBasis(_s, _u, _f))
    const i = print.next; print.next = (i + 1) % N
    print.mesh.setMatrixAt(i, _m.compose(_p.multiplyScalar(R + h + .016), _q, _u.set(wide, 1, long)))
    print.data.setXYZ(i, wind.time.value, strength, paw)
    print.mesh.instanceMatrix.needsUpdate = print.data.needsUpdate = true
    print.last = wind.time.value
  }
  const track = who => { let m = print.steps.get(who); if (!m) print.steps.set(who, m = {}); return m }
  function walked(o, strength) {
    if (!o.ready || !o.n || !o.facing || !o.st.pilot || !o.obj?.visible || o.indoors || o.n.distanceToSquared(P.n) > NEAR * NEAR) return
    const side = footfall(track(o), o.st.phase, FITTED_LAND), size = Math.max(.75, (o.st.tall || .5) / .5)
    if (side && o.st.move > .4) stamp(o.n, o.facing, side, o.st.pilot.stride * .27, .026 * size, .062 * size, .032 * size, strength)
  }
  useFrame(() => {
    const now = wind.time.value, strength = printStrength(T.wet || 0, T.rain || 0), shown = now - print.last < LIFE
    print.mesh.visible = shown && !home.inside && !home.alt && VIEW.mode !== 'orbit'
    if (strength < .02 || home.inside || home.alt || VIEW.mode === 'orbit') return
    if (st.footFrame && st.act == null && !(st.air > .01)) {
      const side = footfall(track(P), P.phase, HER_LAND)
      if (side && st.stepK > .3) stamp(P.n, P.face, side, (st.stepLength || .3) * .22, .027, .066, .034, strength)
    }
    for (const o of NPCS) walked(o, strength)
    for (const o of LOCALS) walked(o, strength)
    const dog = window.__dog
    if (dog?.n && dog.speed > .15 && dog.state !== 'onBike' && dog.n.distanceToSquared(P.n) < NEAR * NEAR) {
      const m = track(dog); m.far = (m.far || 0) + (m.at ? m.at.distanceTo(dog.n) * R : 0); (m.at ||= new THREE.Vector3()).copy(dog.n)
      if (m.far > .085) { m.far = 0; m.side = -(m.side || 1); stamp(dog.n, dog.f, m.side, .04 * m.side, .026, .03, .03, strength, 1) }
    }
  })
  return <primitive object={print.mesh} />
}

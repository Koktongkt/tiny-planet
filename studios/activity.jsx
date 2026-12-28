// Sota and Ren with the things they carry (src/characters/rig/activities.js).
// window.shot('Sota jar', yaw) renders the approved still; pass { t, u } for a moment of the motion.
import { Vector3 } from 'three'
import React, { useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { approvedInk, lineSteps } from '../src/art/chibi/outlineStudy.js'
import { approvedWalk } from '../src/art/chibi/villagerWalk.js'
import { T } from '../src/common.jsx'
import { PilotModel } from './Pilot.jsx'
import { activityLayer, activityPoses } from '../src/characters/rig/activities.js'

T.sun.set(0.52, 0.76, 0.68).normalize()
const now = { who: 'Sota', pose: 'jar', yaw: 0, t: null, u: 1 }
const walking = new Set(['free', 'net', 'ball', 'book', 'bread'])
const controls = { value: new Vector3() }
const layers = {}
let clock = 0
function Model({ name }) {
  function update(ref, cfg, st, state, dt) {
    const p = activityPoses[name][now.pose]
    ref.current.visible = now.who === name && !!p
    if (!ref.current.visible) return
    ref.current.rotation.y = (now.yaw * Math.PI) / 180
    st.grip = 0
    cfg.grips.forEach((g) => { if (g?.item) g.item.visible = false })
    st.style = approvedWalk[name]
    st.t = clock += dt; st.turn = 0; st.force = true
    st.move = walking.has(now.pose) && now.t == null ? 1 : 0
    st.phase = 0
    cfg.walks[st.style]?.sample(st, st.move ? 0.03 : 0, st.move)
    st.life = { mood: 'happy', open: 1, gx: 0, gy: 0, squint: 0, blush: 0, idle: 0, arc: 0, ...p.face }
    ref.current.traverse((o) => { if (o.isMesh && o.material?.transparent && o.geometry?.type === 'CircleGeometry' && o.material.type === 'MeshBasicMaterial') o.visible = false })
    const layer = layers[name] ??= activityLayer(name, cfg)
    ref.current.getObjectByName('root').add(layer.group)
    st.hobby = { pose: now.pose, t: now.t ?? p.still ?? 0, u: now.u, turn: 0, still: now.t == null }
    st.actionPose = (B) => layer.pose(B, st)
  }
  return <PilotModel name={name} update={update} controls={controls} surface={1} />
}
function Scene() {
  const { camera, gl, scene, size, advance } = useThree()
  useFrame(() => controls.value.set(lineSteps[approvedInk.strength], Number(approvedInk.adaptive), size.height), -2)
  useLayoutEffect(() => {
    let stamp = 0
    window.shot = (id, yaw, { span = 0.8, y = 0.33, x = 0, pitch = 0.1, t = null, u = 1, settle = 30 } = {}) => {
      [now.who, now.pose] = id.split(' '); Object.assign(now, { yaw, t, u })
      camera.position.set(x, y + 3 * Math.sin(pitch), 3 * Math.cos(pitch)); camera.lookAt(x, y, 0)
      camera.zoom = size.height / span; camera.updateProjectionMatrix()
      for (let i = 0; i < settle; i++) advance((stamp += 1 / 20)) // let the springs settle
      return gl.domElement.toDataURL()
    }
  }, [camera, gl, scene, size, advance])
  return ['Sota', 'Ren'].map((n) => <Model key={n} name={n} />)
}
createRoot(document.querySelector('main')).render(
  <Canvas frameloop="never" orthographic dpr={1} gl={{ antialias: true, alpha: true, toneMapping: 0, preserveDrawingBuffer: true }} camera={{ position: [0, 0.33, 3], near: 0.01, far: 10 }}>
    <Scene />
  </Canvas>,
)

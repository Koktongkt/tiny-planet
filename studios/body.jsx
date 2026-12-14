import { approvedInk, lineSteps } from '../src/art/chibi/outlineStudy.js'
import { Vector3 } from 'three'
import React, { useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { approvedWalk } from '../src/art/chibi/villagerWalk.js'
import { T } from '../src/common.jsx'
import { PilotModel } from './Pilot.jsx'
import { fits, approvedTailoring } from './bodyProfiles.js'

T.sun.set(0.52, 0.76, 0.68).normalize()
const params = new URLSearchParams(location.search)
const form = document.querySelector('form'),
  who = form.querySelector('#who'),
  angle = form.querySelector('#angle'),
  walk = form.querySelector('#walk')
form.elements.finish.value = params.get('finish') || 'approved'
form.elements.surface.value = params.get('surface') || '2'
const surface = form.elements.surface.selectedIndex > 0 ? Number(form.elements.surface.value) / 2 : 0
const ink = form.elements.ink
ink.value = params.get('ink') || approvedInk.strength
const adaptive = form.elements.adaptive
adaptive.checked = params.has('adaptive') ? params.get('adaptive') !== '0' : approvedInk.adaptive && ink.value === approvedInk.strength
const controls = { value: new Vector3() }
ink.onchange = adaptive.onchange = () => {
  if (!surface) {
    form.elements.surface.value = '2'
    form.elements.surface.dispatchEvent(new Event('change'))
  }
}
const hold = form.elements.hold
hold.value = params.get('hold') || 'approved'
const names = Object.keys(fits)
const lineup = params.has('lineup')
const motion = form.elements.motion
motion.value = params.get('motion') || 'still'
const matched = form.elements.matched
matched.checked = params.has('matched')
const trim = form.elements.trim
trim.value = params.get('trim') || 'approved'
for (const n of names) who.add(new Option(n, n))
who.value = params.get('id') || 'Ren'
form.elements.step.value = params.get('step') || 'approved'
angle.value = params.get('angle') || '0'
walk.checked = params.has('walk')
form.elements.surface.onchange =
  form.elements.finish.onchange =
  trim.onchange =
  form.elements.step.onchange =
    () => {
      params.set('motion', motion.value)
      if (matched.checked) params.set('matched', '1')
      else params.delete('matched')
      params.set('ink', ink.value)
      if (adaptive.checked) params.set('adaptive', '1')
      else params.set('adaptive', '0')
      params.set('surface', form.elements.surface.value)
      params.set('hold', hold.value)
      params.set('finish', form.elements.finish.value)
      params.set('trim', trim.value)
      params.set('step', form.elements.step.value)
      params.set('id', who.value)
      params.set('angle', angle.value)
      params.delete('walk')
      if (walk.checked) params.set('walk', '1')
      location.search = params.toString()
    }
const step = form.elements.step.value === 'approved' ? null : Number(form.elements.step.value)
const options = {step, trim: trim.value, cut: form.elements.finish.value}
function Model({name}) {
  function update(ref, cfg, st, state, dt) {
    ref.current.visible = lineup || who.value === name
    if (lineup) ref.current.position.x = (names.indexOf(name)-2.5)*.5
    ref.current.rotation.y = ((window.motionFrame?.yaw ?? Number(angle.value)) * Math.PI) / 180
    st.grip = ref.current.visible
      ? hold.value === 'approved'
        ? approvedTailoring[name].grip
        : Number(hold.value)
      : 0
    cfg.grips.forEach((grip, i) => {
      if (grip?.item) grip.item.visible = i === st.grip
    })
    st.style = motion.value === "approved" ? approvedWalk[name] : motion.value
    st.tipZ = st.tipY = 0
    const gait = cfg.walks[st.style]
    if (st.style === 'still') {
      st.move = walk.checked ? 1 : 0
      st.phase = st.move * 1.2
      st.t = st.travel = st.turn = 0
    } else {
      const speed = matched.checked ? .14 : gait?.speed ?? .16
      const frame = window.motionFrame
      const delta = Math.min(.05,dt)
      st.t = frame ? frame.t : st.t + delta
      st.turn = frame?.turn ?? 0
      st.travel = frame ? frame.distance ?? frame.t * speed : (st.travel ?? 0) + delta * speed
      st.move = frame?.move ?? 1
      if (gait) gait.sample(st, st.travel, st.move)
      else st.phase = st.travel * (cfg.walk.rate ?? 9) / .16
    }
  }
  return <PilotModel name={name} options={options} update={update} controls={controls} surface={surface} combine={!params.has('looseTrim')}/>
}
function Scene() {
  const { camera, gl, scene, size, advance, frameloop } = useThree()
  useFrame(() => controls.value.set(lineSteps[ink.value] ?? 0, Number(adaptive.checked), size.height), -2)
  useLayoutEffect(() => {
    camera.lookAt(0, 0.33, 0)
    camera.zoom = Math.min(size.height / 0.76, size.width / (lineup ? 3 : .5))
    camera.updateProjectionMatrix()
    // Re-render the same pose synchronously so idle motion cannot move a comparison.
    let stamp = 0
    window.walkShot = async (style, frame, yaw, grip = 'approved', match = false) => {
      motion.value = style
      matched.checked = match
      window.motionFrame = frame
      hold.value = String(grip)
      angle.value = String(yaw)
      if (frameloop === 'never') advance(stamp += 1/16)
      else {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        gl.render(scene, camera)
      }
      return gl.domElement.toDataURL()
    }
    window.captureInk = () => {
      const previous = controls.value.clone()
      try {
        return Object.entries(lineSteps).map(([label, gain]) => {
          controls.value.set(gain, 0, size.height)
          gl.render(scene, camera)
          return [label, gl.domElement.toDataURL(), gl.info.render.calls, gl.info.render.triangles]
        })
      } finally {
        controls.value.copy(previous)
      }
    }
    window.captureBody = async (n, a, moving = false, grip = 0, strength = ink.value, distance = adaptive.checked) => {
      ink.value = strength
      adaptive.checked = distance
      hold.value = String(grip)
      who.value = n
      angle.value = String(a)
      walk.checked = moving
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame)
      gl.render(scene, camera)
      return [gl.domElement.toDataURL(), gl.info.render.calls, gl.info.render.triangles]
    }
  }, [camera, gl, scene, size, advance, frameloop])
  return names.map((name) => <Model key={name} name={name} />)
}
createRoot(document.querySelector('main')).render(
  <Canvas
    frameloop={params.has('manual') ? 'never' : 'always'}
    orthographic
    dpr={1}
    gl={{ antialias: true, alpha: true, toneMapping: 0 }}
    camera={{ position: [0, 0.33, 3], near: 0.01, far: 10 }}
  >
    <Scene />
  </Canvas>,
)

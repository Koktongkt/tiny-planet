// One villager's moments (src/characters/rig/villagePoses.js), played by the game's own player: /momentstudio.html?who=Kiko&pose=tray
// window.shot('tray', yaw, { at: [1, 2.5] }) plays it from the start and returns a picture at each time.
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Group, Vector3 } from 'three'
import { T } from '../src/common.jsx'
import { batches } from '../src/art/chibi/batches.js'
import { CAST_SCALE } from '../src/art/chibi/castScale.js'
import BatchMember from '../src/characters/rig/BatchMember.jsx'
import Pilot from '../src/characters/rig/Pilot.jsx'
import { villagePoses } from '../src/characters/rig/villagePoses.js'
import { models, scales } from './castModels.js'
import { makeProp } from '../src/props/kit.js'
import '../src/props/items/beefarm.js'
import { BEE_SIZE } from '../src/beefarm/bees.js'

T.sun.set(0.52, 0.76, 0.68).normalize()
const q = new URLSearchParams(location.search), name = q.get('who') || 'Kiko', free = !q.has('shots')
const now = { pose: q.get('pose') || Object.keys(villagePoses[name])[0], yaw: +(q.get('yaw') || 0), walk: false, talk: false }
const member = batches.flat().find(m => m[1] === name), M = models[name]
window.__rot = { a: 0.3 }

function Model() {
  const ref = useRef(), st = useMemo(() => ({ contextual: true, force: true, seed: 0, phase: 0, t: 0, move: 0, actW: 0, act: null, look: 0, wave: 0, turn: 0, basket: false }), [])
  // the farm's bees stand in here, where the game would send its own
  const swarm = useMemo(() => { const g = new Group(), way = new Vector3(); st.bee = (i, root, x, y, z, yaw = 0) => { const b = g.children[i] || g.add(makeProp('honey-bee')).children[i]; b.scale.setScalar(BEE_SIZE); root.localToWorld(b.position.set(x, y, z)); way.set(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(root.matrixWorld); b.rotation.y = Math.atan2(way.x, way.z); b.visible = true }; return g }, [st])
  const npc = useMemo(() => ({ st, key: member?.[0] ?? 'yukata lady', stage: 'studio', ready: true, w: { mode: 'anchor' } }), [st])
  useFrame((_, real) => {
    const dt = free ? Math.min(real, 0.05) : 1 / 20
    window.__npcs = [npc]; window.__moment = { [name]: now.pose }
    for (const b of swarm.children) b.visible = false
    ref.current.rotation.y = now.yaw * Math.PI / 180
    npc.w.talking = now.talk; st.t += dt; st.move = now.walk ? 1 : 0; st.phase += now.walk ? dt * 8 : 0; st.courtRest = false
    st.stepIdle?.(dt, now.walk, false, 'studio', true)
  }, -2)
  return <><primitive object={swarm} /><group ref={ref}>{['Shizuka', 'Ume', 'Mina', 'Jiro'].includes(name) ? <Pilot name={name} st={st} /> : !member ? <M st={st} /> : <BatchMember member={member} st={st}>{M && <M st={st} scale={scales[name] ?? CAST_SCALE[name.toLowerCase()]} res={52} />}</BatchMember>}</group></>
}
function Scene() {
  const { camera, gl, scene, size, advance } = useThree()
  useLayoutEffect(() => {
    let clock = 0
    const look = ({ span = 0.86, y = 0.3, x = 0, pitch = 0.1 } = {}) => { camera.position.set(x, y + 3 * Math.sin(pitch), 3 * Math.cos(pitch)); camera.lookAt(x, y, 0); camera.zoom = size.height / span; camera.updateProjectionMatrix() }
    look()
    const step = () => advance(clock += 1 / 20)
    window.shot = (pose, yaw, { at = [2], walk = false, talk = false, ...view } = {}) => {
      look(view); Object.assign(now, { pose: 'free', yaw, walk, talk: false }); for (let i = 0; i < 24; i++) step()
      Object.assign(now, { pose, talk }); let t = 0
      return at.map(end => { for (; t < end + 0.05; t += 1 / 20) step(); return gl.domElement.toDataURL() })
    }
  }, [camera, gl, scene, size, advance])
  return <Model />
}
createRoot(document.querySelector('main')).render(
  <Canvas frameloop={free ? 'always' : 'never'} orthographic dpr={free ? [1, 2] : 1} gl={{ antialias: true, alpha: true, toneMapping: 0, preserveDrawingBuffer: true }} camera={{ position: [0, 0.3, 3], near: 0.01, far: 10 }}>
    <Scene />
  </Canvas>,
)

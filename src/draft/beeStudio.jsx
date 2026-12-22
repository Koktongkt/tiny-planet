// DRAFT review page: /src/draft/bees.html?set=hives|cottage|nest   (studio light as /propstudio.html)
import React, { Suspense, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useThree } from '@react-three/fiber'
import { makeProp } from '../props/kit.js'
import '../props/items/exterior.js'
import '../art/trees/recipes.js'
import './beeProps.js'
import { ChibiHer } from '../art/chibi/ChibiHer.jsx'
const q = new URLSearchParams(location.search), set = q.get('set') || 'hives', S = 1.25
const st = { phase: 0, move: 0, t: 0, turn: 0, dist: 0, seed: 0 }
const P = ({ id, at = [0, 0, 0], yaw = 0, pitch = 0, s = 1, o }) => { const g = useMemo(() => makeProp(id, o), []); return <group position={at} rotation={[pitch, yaw, 0, 'YXZ']} scale={S * s}><primitive object={g} /></group> }
const Her = ({ at, yaw = .2 }) => <group position={at} rotation={[0, yaw, 0]}><Suspense fallback={null}><ChibiHer st={st} /></Suspense></group>
const SETS = {
  hives: { cam: [0, 1.75, 9.2], look: [.12, .24, 0], fov: 8, el: <><Her at={[-1.72, 0, 0]} yaw={.42} />{[-1.15, -.6, -.03, .53, 1.09, 1.76].map((x, i) => <P key={i} id="bee-hive-box" at={[x, 0, 0]} yaw={.32} o={{ kind: i }} />)}</> },
  cottage: { cam: [0, 1.75, 9.4], look: [.12, .6, 0], fov: 10.6, el: <><Her at={[-.95, 0, .35]} yaw={.42} /><P id="house-bee-cottage" at={[0, 0, 0]} yaw={.12} /></> },
  nest: { cam: [0, .8, 8.6], look: [0, .8, 0], fov: 12, el: <><P id="treePersimmon" yaw={2.4} s={1.2} /><P id="bee-tree-wild" at={[-.34, .74, .2]} yaw={.25} s={1.1} /><P id="bee-ladder" at={[.03, 0, .42]} pitch={-.32} s={1.02} o={{ h: .66 }} /><Her at={[-.8, 0, .4]} yaw={.35} /></> },
}
const C = SETS[set]
function Cam() { const c = useThree(s => s.camera); c.position.set(...C.cam); c.lookAt(...C.look); return null }
createRoot(document.getElementById('root')).render(<Canvas dpr={+(q.get('dpr') || 1)} camera={{ fov: C.fov, near: .1, far: 40 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
  <color attach="background" args={['#f8edde']} /><hemisphereLight args={['#fff4e8', '#f0d6c8', 1.25]} /><directionalLight position={[-2, 4, 3]} intensity={2} color="#fff1da" /><Cam />{C.el}</Canvas>)

// DRAFT review page: /src/draft/bees.html?set=hives|trees|houses   (studio light as /propstudio.html)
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
  hives: { cam: [-.12, 1.75, 9.2], look: [-.12, .25, 0], fov: 5.5, el: <><Her at={[-1.0, 0, 0]} yaw={.42} /><P id="bee-hive-skep" at={[-.48, 0, 0]} yaw={.32} /><P id="bee-hive-box" at={[.12, 0, 0]} yaw={.32} /><P id="bee-hive-log" at={[.72, 0, 0]} yaw={.32} /></> },
  trees: { cam: [0, .8, 8.6], look: [0, .8, 0], fov: 16.6, el: <>
    {[[-1.66, 'bee-tree-skep'], [0, 'bee-tree-box'], [1.66, 'bee-tree-wild']].map(([x, id], i) => <group key={id} position={[x, 0, 0]}><P id="treePersimmon" yaw={[1.15, 1.9, 2.4][i]} s={1.2} />
      {i === 0 && <P id={id} at={[-.34, .84, .2]} yaw={.25} s={1.05} o={{ drop: .13 }} />}{i === 1 && <P id={id} at={[0, .47, .17]} yaw={.05} s={1.1} />}{i === 2 && <P id={id} at={[-.34, .74, .2]} yaw={.25} s={1.1} />}
      <P id="bee-ladder" at={i === 1 ? [.27, 0, .42] : [.03, 0, .42]} pitch={-.32} yaw={i === 1 ? .22 : .0} s={1.02} o={{ h: .66 }} /></group>)}<Her at={[-.82, 0, .4]} yaw={.35} /></> },
  houses: { cam: [0, 1.75, 9.4], look: [-.1, .6, 0], fov: 15, el: <><Her at={[-2.7, 0, .3]} yaw={.42} /><P id="house-bee-cottage" at={[-1.8, 0, 0]} yaw={.22} /><P id="house-bee-hall" at={[.42, 0, 0]} yaw={.3} /><P id="bee-skep-house" at={[1.92, 0, 0]} yaw={-.05} /></> },
}
const C = SETS[set]
function Cam() { const c = useThree(s => s.camera); c.position.set(...C.cam); c.lookAt(...C.look); return null }
createRoot(document.getElementById('root')).render(<Canvas dpr={+(q.get('dpr') || 1)} camera={{ fov: C.fov, near: .1, far: 40 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
  <color attach="background" args={['#f8edde']} /><hemisphereLight args={['#fff4e8', '#f0d6c8', 1.25]} /><directionalLight position={[-2, 4, 3]} intensity={2} color="#fff1da" /><Cam />{C.el}</Canvas>)

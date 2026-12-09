// The Keeper's court props side by side, at their court scale, with a ruin for the stone colour.
// keeperstudio.html  (#yaw=30 turns them; ?night lights the lanterns)
import React, {useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas, useFrame, useThree} from '@react-three/fiber'
import * as THREE from 'three'
import {T} from '../src/common.jsx'
import {KeeperLantern, KeeperGuardian, KeeperRuin, setLanternGlow} from '../src/KeeperAssets.jsx'

T.sun.set(.52,.76,.68).normalize()
const night = new URLSearchParams(location.search).has('night')
setLanternGlow(night ? 1 : 0)
if (night) document.body.style.background = '#2a2a3a'
const yawOf = () => THREE.MathUtils.degToRad(Number(new URLSearchParams(location.hash.slice(1)).get('yaw') ?? 24))
function Lineup() {
  const {camera, size} = useThree(), turn = useRef([])
  const frame = .78, width = frame*size.width/size.height
  useFrame(() => {
    camera.zoom = size.height/frame
    camera.position.set(0, .3+3*Math.sin(.3), 3*Math.cos(.3)); camera.lookAt(0, .3, 0); camera.updateProjectionMatrix()
    turn.current.slice(0, 3).forEach(g => { if (g) g.rotation.y = yawOf() }) // the ruin stays put: it is only the colour reference
  })
  const at = f => [width*(f-.5), 0, 0], props = [[.17, 1.3, <KeeperLantern/>], [.39, 1.3, <KeeperGuardian worn={0}/>], [.61, 1.3, <KeeperGuardian worn={1}/>], [.82, .8, <KeeperRuin/>]]
  return <>
    {night
      ? <><hemisphereLight args={['#5d6f9e', '#2c2a3a', .8]}/><directionalLight position={[-2, 3, 2]} intensity={.7} color="#9db4ff"/></>
      : <><hemisphereLight args={['#fff4e4', '#e8d8c0', 1.15]}/><directionalLight position={[1.5, 3, 4]} intensity={2.2} color="#fff3dc"/></>}
    <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, -.001, 0]}><circleGeometry args={[width*.6, 48]}/><meshBasicMaterial color={night ? "#3b3a4c" : "#e8dfcb"}/></mesh>
    {props.map(([f, s, el], i) => <group key={i} position={at(f)} scale={s} rotation={[0, .42, 0]} ref={g => { turn.current[i] = g }}>{el}</group>)}
  </>
}
createRoot(document.querySelector('#root')).render(<Canvas orthographic dpr={1.5} gl={{antialias: true, alpha: true, toneMapping: THREE.NoToneMapping}} camera={{near: .01, far: 10}}><Lineup/></Canvas>)

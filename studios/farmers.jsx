import React, {useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas, useFrame,useThree} from '@react-three/fiber'
import * as THREE from 'three'
import {Tetsuo,Sachi,FieldHoe,HarvestBasket} from '../src/art/chibi/ChibiFarmers.jsx'

import {T} from '../src/common.jsx'

T.sun.set(.52,.76,.68).normalize()
const pose = {move:0,phase:0,t:0,seed:0}
const options = new URLSearchParams(location.search)
const close = options.has('faces')
document.body.classList.toggle('face-study',close)
function getAngle() {
  const view = new URLSearchParams(location.hash.slice(1))
  return {
    yaw: view.has('yaw') ? THREE.MathUtils.degToRad(Number(view.get('yaw'))) : null,
    pitch: THREE.MathUtils.degToRad(Number(view.get('pitch') || 3)),
  }
}
function Lineup() {
  const left=useRef(),right=useRef(), calibrated=useRef(false)
  const {camera,size}=useThree()
  const angle=useRef(getAngle())
  React.useEffect(()=>{
    const update = () => { angle.current=getAngle() }
    window.addEventListener('hashchange',update)
    return () => window.removeEventListener('hashchange',update)
  },[])
  const frameHeight = close ? .325 : .86
  const width=frameHeight*size.width/size.height
  const targetY=close ? .435 : .286
  useFrame(()=>{
    const {yaw,pitch}=angle.current
    if (yaw!==null) {
      left.current.rotation.y=yaw
      right.current.rotation.y=yaw
    }
    camera.zoom=size.height/frameHeight
    camera.position.set(0,targetY+3*Math.sin(pitch),3*Math.cos(pitch))
    camera.lookAt(0,targetY,0)
    camera.updateProjectionMatrix()
    if (!calibrated.current) {
      for(const [ref,target] of [[left,.57],[right,.53]]) {
        ref.current.updateWorldMatrix(true,true)
        const bounds=new THREE.Box3().setFromObject(ref.current,true)
        ref.current.scale.setScalar(target/(bounds.max.y-bounds.min.y))
      }
      if (options.has('bareHead')) {
        right.current.getObjectByName('sachi-hair-and-kerchief').visible=false
      }
      calibrated.current=true
    }
  })
  const rear = options.has('rear')
  return <>
    <group ref={left} position={[-width*(close ? .25 : .18),0,0]} rotation={[0,rear?2.85:.12,0]}><Tetsuo st={pose}/></group>
    <group ref={right} position={[width*(close ? .25 : .18),close ? .031 : 0,0]} rotation={[0,rear?3.43:-.12,0]}><Sachi st={pose}/></group>
    {!close && <><group position={[-width*.18-.169,.091,.002]} rotation={[0,.28,-.24]}><FieldHoe/></group>
    <group position={[width*.18+.151,.032,.027]} scale={1.38}><HarvestBasket/></group></>}
  </>
}
createRoot(document.querySelector('#root')).render(<Canvas orthographic dpr={close ? 1 : 1.5} gl={{antialias:true,alpha:true,toneMapping:THREE.NoToneMapping}} camera={{near:.01,far:10}}><Lineup/></Canvas>)

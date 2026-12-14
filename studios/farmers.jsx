import PathVillager from '../src/art/chibi/ChibiPath.jsx'
import Lakeside from '../src/art/chibi/ChibiLakeside.jsx'
import {Harbour,HarbourProp} from '../src/art/chibi/ChibiHarbour.jsx'
import React, {useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas, useFrame,useThree} from '@react-three/fiber'
import * as THREE from 'three'
import {Tetsuo,Sachi,FieldHoe,HarvestBasket} from '../src/art/chibi/ChibiFarmers.jsx'

import {ChibiGonta} from '../src/art/chibi/ChibiGonta.jsx'
import Oharu from '../src/art/chibi/ChibiOharu.jsx'
import Yui from '../src/art/chibi/ChibiYui.jsx'
import Shizuka from '../src/art/chibi/ChibiShizuka.jsx'
import {T} from '../src/common.jsx'

T.sun.set(.52,.76,.68).normalize()
const options = new URLSearchParams(location.search)
// Motion review: ?act=harvest|hoe|inspectBund|checkWater|inspectRice|repairScarecrow (loops &dur= seconds), ?walk=1 (in place).
// &only=sachi|tetsuo shows one farmer (&only=shizuka: the tea host, with teaWelcome|teaPour|teaLaugh|teaIdle); tools/farmer-clip.mjs drives the clock one frame at a time.
const act = options.get('act'), walking = options.has('walk'), only = options.get('only')
const loop = +(options.get('dur') || 6)
const pose = {move:walking?1:0,phase:0,t:0,seed:0,act:act||undefined,actW:act?1:0,farmTime:0}
const poseS = {...pose, seed:1.3}
const family=only==='family'
const exchange=only==='oharu' && act==='fishReceive'
if(exchange){
  pose.fishPartner={st:poseS}; poseS.fishPartner={st:pose}
  pose.fetching=poseS.fetching=true
}
const close = options.has('faces')
document.body.classList.toggle('face-study',close)
document.body.classList.toggle('motion',!!(act||walking||only))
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
  const frameHeight = close ? .325 : .86/(+options.get('zoom')||1)
  const width=frameHeight*size.width/size.height
  const targetY=close ? .435 : +(options.get('ty')||.286)
  useFrame((_,dt)=>{
    dt=Math.min(dt,.05)
    for(const st of [pose,poseS]){
      st.t+=options.has('still')?0:dt; st.phase+=dt*8*st.move
      if(act)st.farmTime=st.teaTime=(st.farmTime+dt)%loop
      if(only==='oharu' && act){
        st.fishAction=exchange && st===poseS?'fishGive':act
        st.fishTime=options.has('frame')?Number(options.get('frame')):st.farmTime
        st.atCounter=!exchange
      }
    }
    const {yaw,pitch}=angle.current
    if(exchange){left.current.rotation.y=1.22;right.current.rotation.y=-1.25}
    else if (yaw!==null) {
      left.current.rotation.y=yaw
      right.current.rotation.y=yaw
    }
    camera.zoom=size.height/frameHeight
    camera.position.set(0,targetY+3*Math.sin(pitch),3*Math.cos(pitch))
    camera.lookAt(0,targetY,0)
    camera.updateProjectionMatrix()
    if (!family && !calibrated.current) {
      for(const [ref,target] of [[left,only==='oharu'?.54:.57],[right,exchange?.60:.53]]) {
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
    {options.has('prop') && (only==='mina'||only==='kenta') && <group position={[.23,.27,0]}><HarbourProp kid={only==='kenta'}/></group>}
    <group ref={left} visible={only!=='sachi'} position={[family?-.38:exchange?-.125:only?0:-width*(close ? .25 : .18),0,0]} rotation={[0,rear?2.85:.12,0]}>{['ren','ume','sota'].includes(only)?<PathVillager id={only} st={pose} equipped={options.has('gear')}/>:only==='jiro'||only==='aiko'?<Lakeside angler={only==='jiro'} st={pose} equipped={options.has('gear')}/>:only==='mina'||only==='kenta'?<Harbour kid={only==='kenta'} st={pose}/>:only==='yui'?<Yui st={pose}/>:only==='oharu'?<Oharu st={pose} basket={!!act||options.has('basket')}/>:only==='shizuka'?<Shizuka st={pose}/>:<Tetsuo st={pose} scale={family?1.05:1}/>}</group>
    <group ref={right} visible={family||exchange||!only||only==='sachi'} position={[family?.38:exchange?.125:only?0:width*(close ? .25 : .18),close ? .031 : 0,0]} rotation={[0,rear?3.43:-.12,0]}>{exchange?<ChibiGonta st={poseS} scale={1.06}/>:<Sachi st={poseS} scale={family?1.10:1}/>}</group>
    {family && <Yui st={pose}/>}
    {!close && !act && !walking && !only && <><group position={[-width*.18-.169,.091,.002]} rotation={[0,.28,-.24]}><FieldHoe/></group>
    <group position={[width*.18+.151,.032,.027]} scale={1.38}><HarvestBasket/></group></>}
  </>
}
createRoot(document.querySelector('#root')).render(<Canvas orthographic dpr={options.has('still')?1:close ? 1 : 1.5} gl={{antialias:true,alpha:true,toneMapping:THREE.NoToneMapping}} camera={{near:.01,far:10}}><Lineup/></Canvas>)

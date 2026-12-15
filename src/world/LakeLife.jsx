import React,{useMemo,useRef} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {around,R,wind} from '../world.js'
import {T} from '../common.jsx'
import {Frame} from '../zones.jsx'
import {G} from '../game/store.js'
import {rot} from '../time/clock.js'
import {periodAt} from '../talk/state.js'
import {makeBirdRig} from '../home/RoofVisitor.jsx'
import {birdMorning} from './lookoutEvents.js'
import {birdTime,fishTime,jumpHeight,firelight} from './lakeEvents.js'
import {lake,waterRadius} from './lakeRide.js'
import {compose} from '../props/kit.js'

const perch=around(lake,.315,4.43)
const shoal=around(lake,.192,4.17)
const glade=around(lake,.327,3.72)

function BankBird(){
  const bird=useMemo(makeBirdRig,[])
  useFrame(()=>{
    const t=wind.time.value,k=birdTime(t,G.s.day)
    const air=Math.max(0,(2-k)/2,(k-17)/2)
    bird.root.visible=k<19 && birdMorning(G.s.day,periodAt(rot.a),T.rain||0)
    if(!bird.root.visible)return
    const drink=k>2 && k<17 ? Math.max(0,Math.sin((k-2)*Math.PI*.4))**4 : 0
    bird.root.position.set((k<2?-.5:.5)*air,.007+air*air*.97-.015*drink,air*.9)
    bird.root.rotation.set(drink*.71,k<2?Math.PI*(1-air):Math.sin(t)*.12,0)
    bird.perch.visible=air===0
    bird.flight.visible=air>0
    bird.wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*Math.sin(t*25)*.85})
  })
  return <Frame n={perch} fwd={lake}><primitive object={bird.root}/></Frame>
}

function Skip(){
  const fish=useMemo(()=>compose(k=>{
    k.add(new THREE.IcosahedronGeometry(1,1),[0,0,0],'#538892',{scale:[.076,.031,.021]})
    k.add(new THREE.IcosahedronGeometry(1,0),[.01,-.012,0],'#c9dac2',{scale:[.053,.025,.02]})
    for(const s of [-1,1]){
      k.add(new THREE.OctahedronGeometry(1),[-.079,s*.014,0],'#437681',{scale:[.034,.017,.007],rot:[0,0,-s*.58]})
      k.add(new THREE.OctahedronGeometry(.005),[.045,.008,.017*s],'#322f37')
    }
  }),[])
  const wave=useRef(),active=useRef(false),prev=useRef(-1)
  useFrame(()=>{
    const t=fishTime(wind.time.value,G.s.day)
    if(t<prev.current || prev.current<0)active.current=T.day>.4 && (T.rain||0)<.5
    prev.current=t
    const boat=window.__player
    if(boat?.rowing && boat.n.dot(shoal)>Math.cos(.86/R))active.current=false
    fish.visible=active.current && t<.7
    if(fish.visible){
      const u=t/.7
      fish.position.set(.52*(u-.5),jumpHeight(u)-.014,0)
      fish.rotation.z=Math.atan2(.84*(1-2*u),.52)
    }
    const p=(t-.68)/1.42
    wave.current.visible=active.current && p>=0 && p<1
    if(wave.current.visible){
      wave.current.scale.setScalar(.04+.36*p)
      wave.current.material.opacity=.62*(1-p)
    }
  })
  return <Frame n={shoal} fwd={lake} rad={waterRadius}>
    <primitive object={fish}/>
    <mesh ref={wave} rotation-x={-Math.PI/2} position={[.25,.009,0]}>
      <ringGeometry args={[.955,1,36]}/><meshBasicMaterial color="#fff4d2" transparent depthWrite={false}/>
    </mesh>
  </Frame>
}

function Fireflies(){
  const ref=useRef(),dummy=useMemo(()=>new THREE.Object3D(),[])
  useFrame(()=>{
    const t=wind.time.value,m=ref.current
    const strength=firelight(T.dusk,T.night,T.rain||0)
    m.visible=strength>.02
    if(!m.visible)return
    m.material.opacity=strength
    for(let i=0;i<m.count;i++){
      const a=i*2.4+t*(.33+i*.012)
      dummy.position.set(.68*Math.cos(a),.21+.105*Math.sin(a*1.7+i),.19*Math.sin(a))
      dummy.scale.setScalar(.004+.012*(.5+.5*Math.sin(t*2.2+i*8))**3)
      dummy.updateMatrix()
      m.setMatrixAt(i,dummy.matrix)
    }
    m.instanceMatrix.needsUpdate=true
  })
  return <Frame n={glade} fwd={lake}>
    <instancedMesh ref={ref} args={[null,null,11]} frustumCulled={false}>
      <icosahedronGeometry args={[1,0]}/><meshBasicMaterial color="#fff197" transparent depthWrite={false} toneMapped={false}/>
    </instancedMesh>
  </Frame>
}

export default function LakeLife(){
  return <><BankBird/><Skip/><Fireflies/></>
}

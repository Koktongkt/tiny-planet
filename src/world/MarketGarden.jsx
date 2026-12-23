import {GateDelivery} from './GateDelivery.jsx'
import {useMemo, useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import {composeStatic as compose} from '../props/kit.js'
import {Basis} from '../common.jsx'
import {HOME_S} from '../home/yard.js'
import {SLOTS, studioSpot, studioFacing, APRICOT} from './square.js'
import '../props/items/exterior.js'
import {buildPuffCrown} from '../art/trees/puffCrown.js'
import {puffTreeOptions} from '../art/trees/puffTreeVariants.js'
import {wind} from './wind.js'
import {WEATHER} from '../talk/state.js'

const small = {lo:[6,4], out:false}
function flowers() {
  return compose(k => {
    for (let i=0; i<10; i++) {
      const a=i*2.4, r=.047*Math.sqrt(i), x=r*Math.cos(a), z=.6*r*Math.sin(a)
      const h=.036+.015*(i%3)
      k.leaf([x,0,z],h*1.5,a,.55,'#86a368',{out:false})
      k.leaf([x,0,z],h*1.2,a+2,.8,'#6e9255',{out:false})
      k.stick([.003,h],[x,h/2,z],'#718958',{out:false})
      if (i%3) {
        for(let j=0;j<6;j++) {
          const b=j*Math.PI/3
          k.ball([.015,.005,.009],[x+.014*Math.cos(b),h,z+.014*Math.sin(b)],'#fff1cc',{...small,rot:[0,-b,0]})
        }
        k.ball([.009,.007,.009],[x,h+.003,z],'#e3ad49',small)
      } else {
        for(let j=0;j<4;j++) k.ball(.012,[x+.01*Math.cos(j*2),h+j*.007,z+.01*Math.sin(j*2)],j%2?'#c49ac4':'#b68db8',small)
      }
    }
  })
}

function apricotTree() {
  const opts = puffTreeOptions({ shape: 'spreading', foliage: 'sage', h: 0.47, crown: 0.345, seed: 1 })
  return compose(k => {
    k.use('puffTree', new THREE.Matrix4(), opts)
    let lobe = 0
    buildPuffCrown(opts, ([rx, ry, rz], [x, y, z]) => {
      const i = lobe++
      if (![1, 3, 4, 5, 6, 7, 8, 11, 12].includes(i)) return
      const angle = Math.atan2(x, z), sin = Math.sin(angle), cos = Math.cos(angle)
      const reach = i > 7 ? 1.06 : 0.94
      const offsets = i === 1 || i === 6 ? [-0.025, 0.026] : [0]
      offsets.forEach((offset, j) => {
        const px = x + sin * rx * reach + cos * offset
        const pz = z + cos * rz * reach - sin * offset
        const py = y - ry * (i > 7 ? 0.1 : 0.52) - 0.013 - j * 0.018
        k.stick([0.0045, 0.043], [px, py + 0.041, pz], '#84623e', { out: false })
        k.ball([0.032, 0.035, 0.032], [px, py, pz], (i + j) % 2 ? '#ec9652' : '#f1ad65',
          { hi: 0.16, lo: [14, 10], out: false })
        if (!j) k.leaf([px, py + 0.04, pz], 0.032, angle + 0.8, 0.65, '#70914a', { out: false })
      })
    })
  })
}

function fabricCarp() {
  return compose(k=>{
    const rings=[[0,.064],[.06,.081],[.15,.088],[.23,.076],[.31,.058],[.39,.033]]
    for(let i=1;i<rings.length;i++){
      const [a,r]=rings[i-1], [b,s]=rings[i]
      const tube=new THREE.CylinderGeometry(s,r,b-a,12,1,true)
      k.add(tube,[(a+b)/2,0,0],['#c64d43','#fff2dc','#cb5045','#fff2dc','#c64d43'][i-1],{rot:[0,0,-Math.PI/2],out:false})
      tube.dispose()
    }
    k.ring(.064,.006,[0,0,0],'#eed2a1',{rot:[0,Math.PI/2,0],out:false})
    for(const side of [-1,1]) {
      k.ball([.026,.028,.012],[.063,.012,side*.076],'#fff3cf',small)
      k.ball(.014,[.059,.013,side*.086],'#493d39',small)
      k.ball([.079,.028,.013],[.437,side*.027,0],'#c64d43',{...small,rot:[0,0,side*.42]})
    }
  })
}

const patches=[[-.83,2.87],[-1.26,2.98],[-1.94,2.97],[.81,2.85],[1.49,2.94],[2.04,2.88]]
export function MarketGarden() {
  const tree=useMemo(apricotTree,[]), beds=useMemo(()=>{const g=flowers();return patches.map(()=>g.clone())},[])
  const carp=useMemo(fabricCarp,[]), cloth=useRef(), lift=useRef(0)
  useFrame((_,dt)=>{
    const t=wind.time.value
    const breeze = WEATHER.kind === 'breezy' ? 1 : WEATHER.kind === 'rain' ? .55 : 0
    lift.current = THREE.MathUtils.damp(lift.current,breeze,2.2,dt)
    const air = lift.current * (.83 + .17*Math.sin(t*1.15))
    cloth.current.rotation.set(.09*air*Math.sin(t*3.7), .22*air*Math.sin(t*2.1), -1.39 + 1.36*air)
    cloth.current.scale.set(1,.62+.38*air,.76+.24*air)
  })
  return <group name="market-garden">
    <GateDelivery/>
    <Basis n={studioSpot(...APRICOT)} fwd={studioFacing(...APRICOT,0)}><primitive object={tree}/></Basis>
    {patches.map(([x,z],i)=><Basis key={x} n={studioSpot(x,z)} fwd={studioFacing(x,z,i)}><primitive object={beds[i]}/></Basis>)}
    <Basis n={SLOTS.oharu.n} fwd={SLOTS.oharu.fwd} lift={.012}><group scale={HOME_S*SLOTS.oharu.scale}>
      {/* Socket on the left end of the counter, forward of the awning. */}
      <group position={[-.39,.30,.345]}>
        <mesh position={[0,.53,0]}><cylinderGeometry args={[.012,.017,1.06,8]}/><meshStandardMaterial color="#976741"/></mesh>
        <mesh position={[0,1.06,0]}><sphereGeometry args={[.023,8,6]}/><meshStandardMaterial color="#dca966"/></mesh>
        <group position={[0,1.035,0]} rotation-y={Math.PI}>
          <mesh position={[.034,0,0]} rotation-z={Math.PI/2}><cylinderGeometry args={[.004,.004,.068,6]}/><meshStandardMaterial color="#9a7355"/></mesh>
          <group position={[.068,0,0]} ref={cloth}><primitive object={carp}/></group>
        </group>
      </group>
    </group></Basis>
  </group>
}

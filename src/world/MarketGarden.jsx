import {GateDelivery} from './GateDelivery.jsx'
import {useMemo, useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import {compose} from '../props/kit.js'
import {Basis} from '../common.jsx'
import {HOME_S} from '../home/yard.js'
import {SLOTS, studioSpot, studioFacing, APRICOT} from './square.js'
import {matureTreeInk} from './marketTreeInk.js'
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
  const tree = compose(k=>{
    k.shadow(.51,.45)
    k.stick([.072,.45],[.022,.20,0],'#956443',{rot:[0,0,-.16]})
    k.stick([.052,.48],[-.013,.59,0],'#a3724d',{rot:[0,0,.31]})
    k.stick([.035,.42],[.15,.54,0],'#9b6a46',{rot:[0,0,-.66]})
    const crowns=[[-.20,.86,.05,.29],[.16,.82,-.07,.30],[.03,1.05,.00,.32],[-.02,.86,.20,.25]]
    crowns.forEach(([x,y,z,r],i)=>k.ball([r,r*.87,r*.92],[x,y,z],['#95af64','#839f55','#aac677','#97b466'][i],{lo:[12,8]}))
    for(const [x,y,z] of [[-.34,.79,.23],[-.26,.91,.27],[.13,.79,.31],[.25,.76,.15],[.23,1.04,.18],[-.05,1.13,.27],[-.37,.88,-.08],[.28,.91,-.29],[-.03,.82,-.29]]) {
      k.ball([.048,.054,.048],[x,y,z],'#efa05a',{lo:[9,6],out:false})
      k.leaf([x,y+.049,z],.048,x*13,.4,'#728e50',{out:false})
    }
  })
  for (const child of tree.children) if (child.userData.outline) child.material = matureTreeInk
  return tree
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

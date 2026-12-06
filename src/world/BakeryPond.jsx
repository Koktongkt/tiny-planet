import {useMemo,useRef,useLayoutEffect} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import {Basis,T} from '../common.jsx'
import {compose} from '../props/kit.js'
import {pondBank,pondForward,pondOpening} from './bakeryPondSite.js'

const moonlitWater = new THREE.Color(.085, .105, .18)
const daylightWater = new THREE.Color(1, 1, 1)
const waterLevel=.013
const shoreShape = angle => 1+.038*Math.cos(3*angle-.5)-.026*Math.sin(2*angle)
const leftShelf = (x,z) => THREE.MathUtils.smoothstep(-x+.38*z,.145,.355)
function bedDepth(x,z){
  const a=Math.atan2(z/.435,x/.46)
  const radius=Math.hypot(x/.46,z/.435)/shoreShape(a)
  const shelf=leftShelf(x,z)
  const shore=THREE.MathUtils.smoothstep(1-radius,.044,.23)
  return shore*(.151-.129*shelf)
}
function basin() {
  const positions=[], colors=[], indices=[]
  const rim=[[1.05,-.018,'#91a557'],[1.02,.008,'#88a553'],[.972,.014,'#819e52'],
    [.969,.014,'#141612'],[.959,.014,'#141612']]
  const rings=[...rim,[.956],[.948],[.940],...Array.from({length:33},(_,i)=>[.932*(1-i/32)])]
  const shallowBlue=new THREE.Color('#7ebde0'), deepBlue=new THREE.Color('#609fcc')
  const sand=new THREE.Color('#aed0ce'), waterline=new THREE.Color('#d5e7e7'), color=new THREE.Color()
  const count=72
  for(const [r,y,tint] of rings){
    for(let j=0;j<count;j++){
      const a=j/count*Math.PI*2, shape=shoreShape(a)
      const x=.46*r*shape*Math.cos(a), z=.435*r*shape*Math.sin(a)
      const depth=bedDepth(x,z)
      positions.push(x,y??(waterLevel-depth),z)
      if(tint)color.set(tint)
      else {
        const shelf=leftShelf(x,z)
        color.copy(shallowBlue).lerp(deepBlue,THREE.MathUtils.smoothstep(depth,.025,.151))
        color.lerp(sand,.68*shelf*(1-depth/.151))
        const glint=THREE.MathUtils.smoothstep(r,.940,.956)
        color.lerp(waterline,glint*(.44+.18*Math.cos(a-.4)))
      }
      colors.push(color.r,color.g,color.b)
    }
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<count;j++){
    const a=(i-1)*count+j,b=(i-1)*count+(j+1)%count
    indices.push(a,a+count,b,b,a+count,b+count)
  }
  const inner=(rings.length-1)*count
  for(let j=1;j<count-1;j++)indices.push(inner,inner+j+1,inner+j)
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}
function bankside(){
  return compose(k=>{
    // Small, uneven clumps lean across the ink line toward the shallows.
    for(const angle of [.18,.81,1.06,1.94,2.61,3.55,4.34,5.48,5.68]){
      for(let blade=0;blade<3;blade++){
        const a=angle+.039*blade, radius=.98*shoreShape(a)
        k.leaf([.46*radius*Math.cos(a),.012,.435*radius*Math.sin(a)],
          .032+.012*Math.sin(angle+blade),-Math.PI/2-a+.35*(blade-1),.82,
          blade===1?'#91aa58':'#79914c',{out:false,w:.46})
      }
    }
    for(const [x,z,s] of [[-.42,-.20,.075],[-.34,-.26,.05],[-.447,-.1,.058]]){
      k.ball([s,s*.5,s*.72],[x,.022,z],'#aa9e82',{lo:[8,5],rot:[0,x*4,.12]})
    }
    for(const [x,z,size] of [[-.28,.08,.050],[-.22,.13,.032],[-.31,.16,.023]]){
      k.ball([size,size*.43,size*.66],[x,waterLevel-bedDepth(x,z)+.003,z],'#99aaa2',{out:false,lo:[7,4],rot:[0,x*9,0]})
    }
    for(let i=0;i<11;i++){
      const a=i*2.4
      k.leaf([-.40+.036*Math.cos(a),.016,-.16+.025*Math.sin(a)],.09+.014*(i%5),a,1.1,'#849858',{out:false,w:.4})
    }
    for(const [x,z,s] of [[-.18,-.07,.053],[-.26,-.024,.037]]){
      const leaf=new THREE.CircleGeometry(s,18,.38,5.83)
      k.add(leaf,[x,waterLevel+.004,z],'#92b274',{rot:[-Math.PI/2,0,.32],out:false})
      leaf.dispose()
    }
  })
}
// Elliptical routes stay inside the shallow shelf. The tangent sets the heading at every turn.
const fishRoutes = [
  {cx:.025, cz:.018, rx:.19, rz:.10, speed:.52, phase:.3},
  {cx:-.018, cz:-.025, rx:.13, rz:.16, speed:-.42, phase:2.1},
  {cx:.025, cz:.030, rx:.22, rz:.12, speed:.35, phase:4.3}
]
// One translucent profile avoids highlights and overlapping body/tail shadows.
function fishProfile(){
  const shape=new THREE.Shape()
  shape.moveTo(0,-.030)
  shape.bezierCurveTo(.015,-.022,.014,-.003,.004,.018)
  shape.lineTo(.012,.032)
  shape.quadraticCurveTo(0,.028,-.012,.032)
  shape.lineTo(-.004,.018)
  shape.bezierCurveTo(-.014,-.003,-.015,-.022,0,-.030)
  return new THREE.ShapeGeometry(shape,8).rotateX(-Math.PI/2)
}
function PondFish({route,geometry}){
  const body=useRef(), shadow=useRef()
  useFrame(({clock})=>{
    const t=clock.elapsedTime, a=t*route.speed+route.phase
    const x=route.cx+route.rx*Math.cos(a), z=route.cz+route.rz*Math.sin(a)
    const depth=bedDepth(x,z)
    body.current.position.set(x,waterLevel-depth*(.36+.09*Math.sin(a)),z)
    body.current.rotation.y=Math.atan2(-route.rx*Math.sin(a)*route.speed,route.rz*Math.cos(a)*route.speed)
      +.095*Math.sin(t*5+route.phase)
    shadow.current.opacity=(.27-.9*depth)*(.45+.55*T.day)
  })
  return <mesh ref={body} geometry={geometry} renderOrder={1}>
    <meshBasicMaterial ref={shadow} color="#254d64" transparent depthWrite={false}/>
  </mesh>
}
export function BakeryPond(){
  useLayoutEffect(()=>{pondOpening.value=.46**2;return ()=>{pondOpening.value=0}},[])
  const surface=useMemo(()=>{
    const outline=new THREE.Shape()
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36,r=.956*shoreShape(a)
      const x=.46*r*Math.cos(a), z=.435*r*Math.sin(a)
      if(i===0)outline.moveTo(x,-z)
      else outline.lineTo(x,-z)
    }
    return new THREE.ShapeGeometry(outline).rotateX(-Math.PI/2)
  },[])
  const padShadows=useMemo(()=>[[-.16,-.05,.05],[-.24,-.006,.035]].map(([x,z,r])=>{
    const shadow=new THREE.CircleGeometry(r,22).rotateX(-Math.PI/2)
    const vertices=shadow.attributes.position
    for(let i=0;i<vertices.count;i++){
      const px=x+vertices.getX(i),pz=z+vertices.getZ(i)
      vertices.setXYZ(i,px,waterLevel-bedDepth(px,pz)+.003,pz)
    }
    return shadow
  }),[])
  const profile=useMemo(fishProfile,[])
  const geo=useMemo(basin,[]), plants=useMemo(bankside,[]), ripple=useRef(), water=useRef()
  useFrame(({clock})=>{
    water.current.color.lerpColors(moonlitWater, daylightWater, T.day)
    const phase=(clock.elapsedTime%6)/2
    ripple.current.visible=phase<1
    if(phase<1){
      ripple.current.scale.setScalar(.35+phase)
      ripple.current.material.opacity=.3*Math.sin(Math.PI*phase)
    }
  })
  return <group name="bakery-pond"><Basis n={pondBank} fwd={pondForward}><group scale={[.83,1,.83]} rotation-y={-.18}>
    <mesh geometry={geo}><meshBasicMaterial ref={water} vertexColors side={THREE.DoubleSide}/></mesh>
    <mesh renderOrder={2} geometry={surface} position-y={waterLevel}>
      <meshStandardMaterial color="#83c2e4" transparent opacity={.085} roughness={.28} depthWrite={false}/>
    </mesh>
    {padShadows.map((geometry,i)=><mesh key={i} geometry={geometry} renderOrder={1}>
      <meshBasicMaterial color="#335f73" opacity={.23} transparent depthWrite={false}/>
    </mesh>)}
    {fishRoutes.map(route=><PondFish key={route.phase} route={route} geometry={profile}/>)}
    <primitive object={plants}/>
    <mesh renderOrder={3} ref={ripple} position={[.11,waterLevel+.002,-.02]} rotation-x={-Math.PI/2}><ringGeometry args={[.07,.074,32]}/><meshBasicMaterial color="#c8dfc4" transparent depthWrite={false}/></mesh>
  </group></Basis></group>
}

import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3,MathUtils} from 'three'
import {compose} from '../props/kit.js'
import {HOME} from '../home/state.js'
import {atObj} from '../game/prompt/anchors.js'
import {R} from '../world.js'
import {studioSpot,studioFacing,crossesMarketFence,inSquare} from './square.js'
import layout from './studioLayout.json' with {type:'json'}
import {entersWater} from './playerWater.js'
import {pondBank} from './bakeryPondSite.js'
import {MarketCalico} from './MarketCalico.jsx'
import {poseOnGround} from './gatePose.js'

const handleDistance=.391, parkedTilt=.48, heldTilt=.22
const timber='#ad7048', honey='#dba265'
function trolley(){
  return compose(k=>{
    for(const z of [-.079,.079]){
      k.box([.62,.024,.023],[.075,.119,z],timber)
      k.stick([.019,.09],[.35,.119,z],'#8a583e',{rot:[0,0,Math.PI/2]})
    }
    for(let i=0;i<6;i++) k.box([.057,.021,.23],[-.18+i*.061,.150,0],i%2?honey:'#cc905b')
    k.box([.222,.112,.157],[-.070,.216,0],'#c89a63')
    for(let i=0;i<4;i++)k.box([.229,.008,.165],[-.070,.174+i*.025,0],'#a97d51',{out:false})
    k.box([.238,.024,.174],[-.070,.28,0],honey)
    k.box([.103,.018,.165],[-.032,.302,.007],'#596f94')
    k.box([.104,.067,.012],[-.032,.278,.089],'#526a8f')
    k.box([.103,.006,.014],[-.032,.258,.094],'#acb9c6',{out:false})

  })
}
function wheel(){
  return compose(k=>{
    k.ring(.094,.013,[0,0,0],timber)
    k.ring(.102,.005,[0,0,0],'#605555')
    for(let i=0;i<4;i++) k.box([.011,.166,.012],[0,0,0],honey,{rot:[0,0,i*Math.PI/4]})
    k.ball(.019,[0,0,0],'#75564a')
  })
}
const bushes=layout.props.filter(p=>p.id==='flowerBush').map(p=>({
  n:studioSpot(p.x,p.z),r:.16*p.scale
}))
const clearOf=(n,other,r)=>n.distanceToSquared(other)>(r/R)**2
function freeForCart(n){
  return inSquare(n,1.12) && clearOf(n,pondBank,.62)
    && bushes.every(b=>clearOf(n,b.n,b.r+.18))
    && HOME.colliders.every(c=>clearOf(n,c.n,c.r*R+.18))
}
export function GateDelivery(){
  const root=useRef(), grips=useRef(), wheels=useRef(), chassis=useRef()
  const left=useRef(), right=useRef(), stand=useRef()
  const parkingLegs=useMemo(()=>compose(k=>{
    for(const z of [-.079,.079]) k.box([.027,1,.023],[0,-.5,z],timber)
  }),[])
  const shadow=useMemo(()=>compose(k=>k.shadow(.53,.32)),[])
  const body=useMemo(trolley,[]), rim=useMemo(wheel,[])
  const otherRim=useMemo(()=>rim.clone(),[rim])
  const cart=useMemo(()=>({
    n:studioSpot(1.47,2.16),f:studioFacing(1.47,2.16,.18),spin:0,
    next:new Vector3(),lastHeading:new Vector3()
  }),[])
  useEffect(()=>{
    const release=p=>{if(p?.moveTrolley===push){p.moveTrolley=null;p.cartGrips=null}}
    function push(p,previous){
      if(p.h>.06||p.marketSeat||p.n.distanceToSquared(cart.n)>(.85/R)**2){
        release(p);return
      }
      const next=cart.next.copy(p.n).addScaledVector(p.fwd,handleDistance/R).normalize()
      if(!freeForCart(next)||crossesMarketFence(cart.n,next)||entersWater(cart.n,next)){
        p.n.copy(previous);p.fwd.copy(cart.lastHeading);p.target=null;p.move=0
        return
      }
      cart.spin+=(next.dot(p.fwd)-cart.n.dot(p.fwd))*R/.102
      cart.n.copy(next)
      cart.f.crossVectors(cart.n,p.fwd).normalize()
      cart.lastHeading.copy(p.fwd)
    }
    function offer(consider){
      const p=HOME.P
      if(!p||HOME.inside||HOME.alt||HOME.busy||p.marketSeat||p.h>.06||!root.current)return
      const moving=p.moveTrolley===push
      const handle=cart.next.crossVectors(cart.n,cart.f).multiplyScalar(handleDistance/R).add(cart.n).normalize()
      const distance=p.n.distanceTo(handle)*R
      if(!moving && distance>.38)return
      consider({kind:'ext',id:moving?'park-delivery-trolley':'push-delivery-trolley',icon:'hand',
        verb:moving?'Park':'Push',name:'the trolley',at:atObj(grips.current,.09),act:()=>{
          if(moving){release(p);return}
          // Place her behind the handles and point her toward the load.
          const stand=new Vector3().crossVectors(cart.n,cart.f).multiplyScalar(handleDistance/R).add(cart.n).normalize()
          if(crossesMarketFence(p.n,stand)||entersWater(p.n,stand))return
          p.n.copy(stand);p.fwd.copy(cart.n).projectOnPlane(stand).normalize();p.face.copy(p.fwd)
          cart.lastHeading.copy(p.fwd);p.target=null;p.cartGrips={L:left.current,R:right.current};p.moveTrolley=push
        }},moving?0:distance,.40)
    }
    HOME.near.push(offer)
    return ()=>{release(HOME.P);HOME.near=HOME.near.filter(f=>f!==offer)}
  },[cart])
  useFrame((_,dt)=>{
    if((HOME.inside||HOME.alt)&&HOME.P?.moveTrolley){HOME.P.moveTrolley=null;HOME.P.cartGrips=null}
    poseOnGround(root.current,cart.n,cart.f,.008)
    chassis.current.rotation.z=MathUtils.damp(chassis.current.rotation.z,HOME.P?.cartGrips?.R===right.current ? heldTilt : parkedTilt,10,dt)
    const tilt=chassis.current.rotation.z
    const legTop=.105+.23*Math.sin(tilt)+.014*Math.cos(tilt)
    stand.current.position.set(-.055+.23*Math.cos(tilt)-.014*Math.sin(tilt),legTop,0)
    stand.current.scale.y=legTop*MathUtils.clamp((tilt-heldTilt)/(parkedTilt-heldTilt),.3,1)
    wheels.current.rotation.z=cart.spin
  },-1)
  return <group name="gate-delivery-draft">
    <MarketCalico/>
    <group ref={root} name="delivery-trolley">
      <primitive object={shadow}/>
      <primitive ref={stand} object={parkingLegs} scale-y={.20}/>
      <group ref={chassis} position={[-.055,.105,0]} rotation-z={parkedTilt}>
        <group position={[.055,-.105,0]}>
          <primitive object={body}/>
          <group ref={grips} position={[.35,.119,0]}>
            <group ref={left} position={[0,0,-.079]}/>
            <group ref={right} position={[0,0,.079]}/>
          </group>
        </group>
      </group>
      <group ref={wheels} position={[-.055,.105,0]}>
        <primitive object={rim} position={[0,0,.132]}/>
        <primitive object={otherRim} position={[0,0,-.132]}/>
      </group>
    </group>
  </group>
}

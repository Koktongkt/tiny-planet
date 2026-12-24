import React,{useRef,useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {Object3D,Color,Vector3} from 'three'
import {ACT} from '../act.js'
import {G} from '../game/store.js'
import {T} from '../common.jsx'
import {calmer} from './activity.js'
import {fieldResponse,poseResponse} from './fieldResponse.js'

const vertical=new Vector3(0,1,0)
// One reusable mesh at the source. End before the item reaches the satchel.
export function FieldResponse(){
  const root=useRef(),mesh=useRef(),source=useRef(),effect=useRef(),rareDay=useRef(-1)
  const part=useMemo(()=>new Object3D(),[]),color=useMemo(()=>new Color(),[])
  useFrame(()=>{
    const a=ACT.stow,m=mesh.current,g=root.current
    if(!m||!g)return
    if(!a?.gripped||!a.sp?.pos||a.frame.t>=a.plan.deposit){
      g.visible=false;source.current=effect.current=null
      return
    }
    if(a!==source.current){
      source.current=a
      const result=effect.current=fieldResponse(a.sp,a.plan,{day:G.s.day,rain:T.rain,night:T.night,rareDay:rareDay.current,calm:calmer(G.s.settings)})
      if(!result){g.visible=false;return}
      if(result.rare)rareDay.current=G.s.day
      g.position.copy(a.sp.pos)
      g.quaternion.setFromUnitVectors(vertical,part.position.copy(g.position).normalize())
      m.count=result.count
      for(let i=0;i<m.count;i++)m.setColorAt(i,color.set(result.palette[result.type==='wings'?Math.floor(i/2):i%3]))
      m.instanceColor.needsUpdate=true
    }
    const fx=effect.current
    if(!fx)return
    const u=Math.min(1,Math.max(0,(a.frame.t-a.plan.contact)/(a.plan.deposit-a.plan.contact)) / (fx.rare?.95:.69))
    g.visible=u>0&&u<1
    if(!g.visible)return
    const size=Math.min(1,u*8,(1-u)*5)
    for(let i=0;i<m.count;i++){
      poseResponse(part,fx,i,u,size)
      part.updateMatrix()
      m.setMatrixAt(i,part.matrix)
    }
    m.instanceMatrix.needsUpdate=true
  })
  return <group ref={root} visible={false}>
    <instancedMesh ref={mesh} args={[null,null,5]} frustumCulled={false} raycast={()=>{}}>
      <octahedronGeometry args={[1,0]}/><meshBasicMaterial toneMapped={false}/>
    </instancedMesh>
  </group>
}

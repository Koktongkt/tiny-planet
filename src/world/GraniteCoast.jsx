import React,{useMemo,useRef} from 'react'
import * as T from 'three'
import {useFrame} from '@react-three/fiber'
import {compose} from '../props/kit.js'
import {R,SEA_W,wind} from '../world.js'
import {skerries} from './harbourPlan.js'
import {WATER_DROP} from './shoreSetting.js'

const water=R+SEA_W-WATER_DROP

// Tilted top, split shoulder and darker waterline. Keep all pieces in the one
// harbour batch, with a shared tide height independent of the sea floor.
function ledge(k,seed,x,z,w,h,d,colour){
 const points=[],idx=[],size=9
 for(const [y,scale] of [[-.47,.86],[.065,1],[.19,.98],[.72,.86],[1,.56]]){
  for(let i=0;i<size;i++){
   const a=i*2*Math.PI/size+.08*Math.sin(i*3+seed)
   const s=scale*(.96+.12*Math.cos(i*7.3+seed))
   const ax=Math.cos(a)*s,az=Math.sin(a)*s
   points.push(x+w*(ax-.15*y),h*(y+Math.max(0,y-.2)*(.35*ax+.18*az+.13*Math.sin(i*3+seed))),z+d*az)
  }
 }
 for(let j=0;j<4;j++)for(let i=0;i<size;i++){
   const a=j*size+i,b=j*size+(i+1)%size
   idx.push(a,a+size,b,b,a+size,b+size)
 }
 for(let i=1;i<size-1;i++)idx.push(4*size,4*size+1+i,4*size+i)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 const flat=g.toNonIndexed(),normal=flat.attributes.normal.clone()
 flat.computeVertexNormals()
 for(let i=0;i<normal.array.length;i++)flat.attributes.normal.array[i]=.72*flat.attributes.normal.array[i]+.28*normal.array[i]
 flat.normalizeNormals()
 k.add(flat,[0,0,0],colour,{shade:.5,hi:.105,out:true})
}
function granite(){
 return compose(k=>skerries.forEach(({n,fwd,s},i)=>{
  const m=new T.Matrix4().makeBasis(n.clone().cross(fwd),n,fwd)
  m.scale(new T.Vector3(s,s,s)).setPosition(n.clone().multiplyScalar(water))
  k.within(m,()=>{
   ledge(k,i,0,0,.94,.56+.23*Math.sin(i*2+.7),.68,['#bfc7ce','#d0d1cc','#bbc2c8'][i%3])
   if(s>.16){
    ledge(k,i+3,.63,.49,.45,.34,.38,'#d0d2d1')
    ledge(k,i+7,-.57,.55,.32,.23,.24,'#a6b2bc')
   }
  })
 }))
}

// A brief fan of spray at a few exposed ledges. Instances are dormant
// between sets. Distribute takeoff times and follow a ballistic arc.
function Spray(){
 const ref=useRef()
 const {bursts,tmp}=useMemo(()=>({
  tmp:new T.Object3D(),
  bursts:[0,2,4,5].map((index,i)=>{
   const {n,s}=skerries[index],south=new T.Vector3(0,-1,0).projectOnPlane(n).normalize()
   const side=n.clone().cross(south)
   const origin=n.clone().multiplyScalar(water-.007).addScaledVector(south,s*.92)
   return {n,side,south,origin,offset:i*1.87+.23,period:6.1+i*.71}
  })
 }),[])
 useFrame(()=>{
  let count=0
  for(const {n,side,south,origin,offset,period} of bursts){
   const phase=(wind.time.value+offset)%period
   if(phase>.94)continue
   for(let j=0;j<13;j++){
    const t=phase-.021*j,life=.44+.16*Math.cos(j*2.34)
    if(t<=0||t>=life)continue
    const u=t/life,sz=(.008+.005*Math.sin(4.23*j))*Math.sin(Math.PI*u)**.48
    tmp.position.copy(origin).addScaledVector(n,1.88*t*(life-t))
      .addScaledVector(side,(.028+.115*u)*Math.sin(j*2.4))
      .addScaledVector(south,.063*u*Math.cos(j*1.15)-.046*u)
    tmp.scale.setScalar(sz);tmp.updateMatrix()
    ref.current.setMatrixAt(count++,tmp.matrix)
   }
  }
  ref.current.count=count
  ref.current.instanceMatrix.needsUpdate=count>0
 })
 return <instancedMesh ref={ref} args={[null,null,52]} frustumCulled={false}>
  <sphereGeometry args={[1,6,4]}/><meshBasicMaterial color="#ddf6f5" transparent opacity={.76} depthWrite={false}/>
 </instancedMesh>
}
export function GraniteCoast(){
 const outcrops=useMemo(granite,[])
 return <><primitive object={outcrops}/><Spray/></>
}

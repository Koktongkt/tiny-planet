import {useEffect,useMemo} from 'react'
import {Vector3} from 'three'
import {actors} from './blockers.js'

// For animated wildlife in a Frame or Basis, resolve in planet coordinates
// then return the accepted horizontal position to the local animation.
export function useGroundBody(radius){
  const n=useMemo(()=>new Vector3(),[])
  useEffect(()=>()=>{actors.remove(n)},[n])
  return (obj,active)=>{
    if(!active||!obj.parent){actors.remove(n);return}
    const frame=obj.parent
    n.copy(obj.position).applyQuaternion(frame.quaternion).add(frame.position)
    const distance=n.length()
    n.normalize()
    if(actors.place(n,n,radius)){
      n.multiplyScalar(distance).sub(frame.position).applyQuaternion(frame.quaternion.clone().invert())
      obj.position.x=n.x;obj.position.z=n.z
    }
  }
}

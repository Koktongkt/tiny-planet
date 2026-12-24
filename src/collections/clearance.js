import {Vector3} from 'three'

// The find has a uniform scale. Transform the head into its local space so a
// turned branch or inclined bundle keeps its narrow side towards the player.
export function faceClearance(){
  const face=new Vector3(), point=new Vector3(), direction=new Vector3()
  return function separate(object,box,center,radius,forward,up,slide,out){
    object.worldToLocal(face.copy(center))
    const localRadius=radius/object.getWorldScale(point).x
    box.clampPoint(face,point)
    const d=point.distanceTo(face)
    if(d>=localRadius)return false
    object.localToWorld(out.copy(point)).sub(center)
    if(d<.0001 || (slide && out.dot(up)<0)){
      // The closest-point normal is undefined inside a box. Slide forward,
      // also avoiding a downward correction that would bury upright stalks.
      object.worldToLocal(direction.copy(center).add(forward)).sub(face).normalize()
      let lo=0,hi=box.getSize(point).length()+2*localRadius
      for(let i=0;i<10;i++){
        const mid=(lo+hi)*.5
        point.copy(face).addScaledVector(direction,-mid)
        if(box.distanceToPoint(point)<localRadius)lo=mid
        else hi=mid
      }
      out.copy(forward).multiplyScalar(hi*radius/localRadius)
    }else out.setLength(radius-out.length())
    object.getWorldPosition(point).add(out)
    object.parent.worldToLocal(object.position.copy(point))
    return true
  }
}

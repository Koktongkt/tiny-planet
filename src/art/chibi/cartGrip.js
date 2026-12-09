import {Vector3,Quaternion} from 'three'

const target=new Vector3(), tip=new Vector3(), origin=new Vector3(), localHand=new Vector3()
const current=new Vector3(), desired=new Vector3(), parentInverse=new Quaternion(), correction=new Quaternion()
// Aim the articulated arm at the actual moving grip after the gait and idle layers.
export function holdCartGrips(bones,spec,grips){
  for(const side of ['L','R']){
    grips[side].getWorldPosition(target)
    reachHand(bones,spec,side,target)
  }
}
export function reachHand(bones,spec,side,worldTarget){
  const shoulder=bones['up'+side], elbow=bones['fo'+side]
  localHand.copy(spec['hd'+side]).sub(spec['el'+side])
  for(let i=0;i<4;i++){
    for(const joint of [elbow,shoulder]){
      tip.copy(localHand);elbow.localToWorld(tip)
      joint.getWorldPosition(origin)
      joint.parent.getWorldQuaternion(parentInverse).invert()
      current.subVectors(tip,origin).normalize().applyQuaternion(parentInverse)
      desired.subVectors(worldTarget,origin).normalize().applyQuaternion(parentInverse)
      joint.quaternion.premultiply(correction.setFromUnitVectors(current,desired))
    }
  }
}

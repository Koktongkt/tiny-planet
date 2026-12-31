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
  // The forearm is a child of the upper arm. Only these two joints move
  // during the solve, so update their shared ancestors once per reach.
  const direct=elbow.parent===shoulder
  if(direct)shoulder.parent.updateWorldMatrix(true,false)
  for(let i=0;i<4;i++){
    for(let j=0;j<2;j++){
      const joint=j===0?elbow:shoulder
      if(direct){
        shoulder.updateWorldMatrix(false,false)
        elbow.updateWorldMatrix(false,false)
        tip.copy(localHand).applyMatrix4(elbow.matrixWorld)
        origin.setFromMatrixPosition(joint.matrixWorld)
        // Use the same decomposition as getWorldQuaternion, including scale.
        joint.parent.matrixWorld.decompose(current,parentInverse,desired)
      }else{
        // A custom rig may have extra pivots between the joints.
        elbow.localToWorld(tip.copy(localHand))
        joint.getWorldPosition(origin)
        joint.parent.getWorldQuaternion(parentInverse)
      }
      parentInverse.invert()
      current.subVectors(tip,origin).normalize().applyQuaternion(parentInverse)
      desired.subVectors(worldTarget,origin).normalize().applyQuaternion(parentInverse)
      joint.quaternion.premultiply(correction.setFromUnitVectors(current,desired))
    }
  }
}

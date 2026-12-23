import {stationLevel} from './stationFloor.js'
import {Matrix4, Vector3} from 'three'
import {R, height} from '../world.js'

const side = new Vector3(), tangent = new Vector3(), axes = new Matrix4()
export function poseOnGround(obj,n,forward,lift) {
  tangent.copy(forward).projectOnPlane(n).normalize()
  side.crossVectors(n,tangent)
  obj.position.copy(n).multiplyScalar(R+(stationLevel(n)??height(n))+lift)
  obj.quaternion.setFromRotationMatrix(axes.makeBasis(side,n,tangent))
}

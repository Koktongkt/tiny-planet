import { Vector3 } from 'three'
import { reachHand } from '../art/chibi/cartGrip.js'

// Source and bag anchors are world points. Solve after the player's authored action.
// Caller owns the vectors and the model. Reuse one solver per actor.
export function makeGrip() {
  const palm = new Vector3(), target = new Vector3(), offset = new Vector3()
  const sides = ['R','L']
  function read(B,S,side) {
    return B['fo'+side].localToWorld(palm.subVectors(S['hd'+side],S['el'+side]))
  }
  return function solve(B,S,plan,frame,source,bag,halfSpan,out,carry) {
    const both = plan.hand === 'both'
    let worst = 0
    out.set(0,0,0)
    for (let i=0; i<(both?2:1); i++) {
      const side = both ? sides[i] : plan.hand
      offset.set(both ? (i ? -halfSpan : halfSpan) : 0,0,0)
      if (both) {
        B.root.parent.updateWorldMatrix(true,false)
        offset.transformDirection(B.root.parent.matrixWorld).multiplyScalar(halfSpan)
      }
      target.copy(source).add(offset).lerp(read(B,S,side),1-frame.reach)
      if (carry && frame.t>=plan.contact) target.lerp(palm.copy(carry).add(offset),1-frame.reach)
      if (frame.store) target.lerp(palm.copy(bag).add(offset),frame.store)
      if (frame.release) target.lerp(read(B,S,side),frame.release)
      if (frame.reach || frame.store || carry) {
        for (let pass=0;pass<5;pass++) reachHand(B,S,side,target)
      }
      read(B,S,side)
      worst = Math.max(worst,palm.distanceTo(target))
      out.add(palm.sub(offset))
    }
    if (both) out.multiplyScalar(.5)
    return worst
  }
}

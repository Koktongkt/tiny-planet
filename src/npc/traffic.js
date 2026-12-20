import {Vector3} from 'three'
import {R} from '../world.js'
import {CART_REACH} from '../world/farmYard.js'

const side=new Vector3(),offset=new Vector3(),probe=new Vector3()
const width=.34
// Scan the length of the cart, including the shafts. Start yielding well
// before contact, keep the same side until the handles have gone past.
export function cartTraffic(owner,next,heading,walkers,valid,dt){
  const start=owner.n
  if(!start)return false
  const pushing=owner.st.cart==='push'
  if(pushing)(owner.cartHeading??=new Vector3()).copy(heading).projectOnPlane(start).normalize()
  for(const other of walkers){
    if((!pushing && other.st.cart!=='push') || other===owner || !other.n || !other.ready || other.st.quayHidden || other.st.forestHidden ||
       other.st.millHidden || start.distanceToSquared(other.n)>(1.28/R)**2)continue
    const cart=pushing?owner:other
    if(cart.st.cart!=='push'||!cart.cartHeading)continue
    const axis=cart.cartHeading
    side.crossVectors(cart.n,axis).normalize()
    offset.subVectors(pushing?other.n:next,cart.n).multiplyScalar(R)
    const z=offset.dot(axis),x=offset.dot(side)
    if(z<-.12||z>CART_REACH+.78||Math.abs(x)>=width)continue
    if(pushing){
      if(z>.05 && z<CART_REACH+.41 && Math.abs(x)<.305 && other.st.move>.01){
        next.copy(start)
        return true
      }
      continue
    }
    const step=Math.min(.035,dt*.36)
    const current=start.dot(side)*R
    if(owner.yieldCart!==cart || Math.abs(current)>.1){
      owner.yieldCart=cart
      owner.yieldSide=current<0?-1:1
    }
    for(let i=0;i<2;i++){
      const sign=i?-owner.yieldSide:owner.yieldSide
      const gap=width-sign*current
      // Test the verge as well as this step, so a lamp or the water's
      // edge on one side sends the pedestrian to the other side.
      if(gap>0 && !valid(probe.copy(start).addScaledVector(side,sign*gap/R).normalize()))continue
      if(gap<.012){
        // Walk alongside instead of stopping and trying to cut back across the wheels.
        probe.copy(next).addScaledVector(side,(sign*width-x)/R).normalize()
      }else probe.copy(start).addScaledVector(side,sign*Math.min(step,gap)/R).normalize()
      if(!valid(probe))continue
      owner.yieldSide=sign
      next.copy(probe)
      return true
    }
  }
  return false
}

import {Matrix4,Vector3} from 'three'
import {R,height} from '../world.js'
import {SLOTS} from '../world/square.js'
import {STORE_BACK,STORE_FRONT,storeTop} from '../world/storeFit.js'
import {makeProp} from '../props/kit.js'
import {reachHand} from '../art/chibi/cartGrip.js'
import {ease} from '../animation/beeMotion.js'
import {counterX} from './visits.js'
import {HOME_S} from './layout.js'

// The same basket moves from her arms to the counter in planet coordinates.
export function honeyDelivery(parent){
  const basket=makeProp('honey-delivery')
  parent.add(basket)
  const {n,fwd,scale}=SLOTS.store,right=new Vector3().crossVectors(n,fwd).normalize()
  const counter=new Matrix4().makeBasis(right,n,fwd)
  const pos=n.clone().multiplyScalar(R+height(n)+.012+storeTop(HOME_S)*scale*HOME_S)
    .addScaledVector(right,counterX).addScaledVector(fwd,(STORE_BACK+STORE_FRONT)*.5*scale*HOME_S)
  const hand=new Vector3(),tip=new Vector3()
  let grip=0,bow=0
  function hold(B,S){
    if(grip){
      for(const side of ['L','R']){
        basket.localToWorld(hand.set(side==='L'?-.066:.066,.039,.005))
        B['fo'+side].localToWorld(tip.subVectors(S['hd'+side],S['el'+side]))
        tip.lerp(hand,grip)
        reachHand(B,S,side,tip)
      }
    }
    B.chest.rotation.x+=.22*bow
    B.head.rotation.x+=.16*bow
  }
  function update(st,walk){
    const {delivered,mode,time}=walk
    const trip=walk.id==='delivery'
    const t=trip&&mode==='perform'?time:delivered?6:0
    const put=delivered?1:ease((t-.35)/1.65)
    bow=ease((t-2.5)/.65)*(1-ease((t-3.45)/.7))
    grip=trip?1-ease((t-2)/.6):0
    st.honeyPose=trip?hold:null
    basket.visible=trip||delivered
    if(!basket.visible)return
    const o=st.obj
    basket.position.set(0,.158+.004*Math.sin(st.phase*2)*st.move,.116)
      .applyQuaternion(o.quaternion).add(o.position).lerp(pos,put)
    basket.position.addScaledVector(n,.042*Math.sin(put*Math.PI))
    basket.quaternion.copy(o.quaternion).slerp(end,put)
  }
  const end=basket.quaternion.clone().setFromRotationMatrix(counter).multiply(
    basket.quaternion.clone().setFromAxisAngle(new Vector3(0,1,0),Math.PI))
  return update
}

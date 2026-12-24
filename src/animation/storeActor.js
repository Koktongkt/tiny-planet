import {MathUtils,Vector3} from 'three'
import {beat,duration} from './masaru.js'
import {storeTravel,shopClock,ledgerStart,jobs,receiveItem,serveItem} from './storeWork.js'

const up=new Vector3(0,1,0),forward=new Vector3()
// world: {n, quaternion} in the live game, so he feels the wind and sees people
// in planet space. The studio leaves it out and keeps its flat stage.
export function stepKeeper(st,root,shop,t,dt,world=null){
  const name=shop.name,delivery=name==='delivery'
  const travel=storeTravel(name,t)
  const ds=Math.abs(travel-storeTravel(name,Math.max(0,t-dt)))
  shop.t=t
  shop.yaw=delivery?Math.PI/2*(1-MathUtils.smoothstep(t,3.95,4.84)):name==='serve'?-.19:0
  root.position.set(delivery?travel-.332:0,0,delivery?0:travel)
  root.rotation.y=shop.yaw
  st.act=name in ledgerStart?'ledger':delivery?'carry':name
  st.t=t
  st.actionTime=shopClock(name,t)
  const end=jobs[name]??duration[name]
  st.actW=name==='straighten'||(name in ledgerStart&&travel>-.125)?0:beat(t,0,.46,end-.52,end)
  st.seatSurface=null
  st.pilot.advance(st,ds,dt)
  forward.set(Math.sin(shop.yaw),0,Math.cos(shop.yaw))
  st.stepIdle(dt,false,false,null,true)
  if(world)forward.applyQuaternion(world.quaternion)
  st.motionDriver.step(st,dt,world?world.n:up,forward,true,true,false,false,'clear')
  return ds
}
export function customerPose(shop){
  const palm=new Vector3()
  return (B,S)=>{
    receiveItem(shop,B,S)
    B.foL.localToWorld(palm.subVectors(S.hdL,S.elL))
    serveItem(shop,palm)
  }
}

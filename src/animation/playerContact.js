import {Vector3, Quaternion, Euler} from 'three'
import {remaining} from './playerPlay.js'
import {contact} from './villagerWalk.js'
import {requiredDrop} from '../physics/support.js'

const clamp = (x,r)=>Math.max(-r,Math.min(r,x))
const tau = Math.PI*2
const scale = .89
const foot = side=>({side,anchor:new Vector3(),locked:false,target:new Vector3()})

// A short central stance fits her boot and leg length. Anchor in the
// traveller's parent space so rotation of the planet never moves a plant.
export function makePlayerContact(){
  const feet = [foot('L'),foot('R')]
  const inverse = new Quaternion(), local = new Vector3(), rot = new Quaternion()
  const e = new Euler(), hips = new Quaternion(), hipPos = new Vector3()
  return (B,st,L)=>{
    const frame=st.footFrame
    const flow=L.flow
    const stop=L.play?.id==='skid'?L.play:null
    const time=stop?.time||0
    const settle=stop?Math.min(1,Math.max(0,(.83-time)/.27)):0
    const m=Math.max(settle*.5,st.stepK || 0,(flow?.closing || 0)*.41)
    if(!frame || !st.stepLength || m<.015 || st.act || st.air>.002 || L.skid || L.skip || st.furniture?.k>.001){
      for(const f of feet) f.locked=false
      return
    }
    const run=st.runK || 0, ground=st.footGround
    const strength=Math.min(1,m*2.4)
    const a=-B.shLn.position.y, b=-B.ftL.position.y, leg=a+b
    const step=st.stepLength/scale
    const support=Math.min(.48,leg*.36/step)
    inverse.copy(frame.quaternion).invert()
    let drop=0
    for(const f of feet){
      const left=f.side==='L'
      const phase=st.phase/tau+(left?0:.5)+support/2
      const u=phase-Math.floor(phase)
      contact(f,u,support,step,leg*(.20+.17*run)*m)
      // Smoothly limit swing reach without compressing the planted segment.
      const edge=step*support
      const swing=Math.max(0,(u-support)/(1-support))
      if(swing>0) f.z=-edge*Math.cos(Math.PI*swing)-Math.min(.026,step*.23)*Math.sin(tau*swing)
      if(flow && swing>0){
        // Shorten the free leg through a pivot. Bring it under the hip on release.
        f.z*=1-.34*Math.abs(flow.turn)-.49*flow.closing
        f.y+=(.013*flow.closing+.008*Math.abs(flow.turn))*Math.sin(Math.PI*swing)
      }
      const x=B['th'+f.side].position.x
      f.target.set(x,0,f.z+.004)
      if(u<support){
        if(!f.locked) f.anchor.copy(f.target).multiplyScalar(scale).applyQuaternion(frame.quaternion).add(frame.position)
        local.copy(f.anchor).sub(frame.position).applyQuaternion(inverse).divideScalar(scale)
        if(local.distanceToSquared(f.target)<.0025){
          f.target.x=x+clamp(local.x-x,.017)
          f.target.z=.004+clamp(local.z-.004,.048)
        }
      }
      f.locked=u<support
      f.z=f.target.z-.004
      // Lead foot lands first. Follow with a shorter, lower closing step.
      // Once planted, subtract the actual coasting distance from the target.
      let roll=0,blend=0
      if(settle){
        const first=left===(stop.side<0)
        const u=Math.min(1,Math.max(0,first?time/.205:(time-.205)/.325))
        const lift=Math.sin(Math.PI*u)**2
        const from=first?-.036:-.045,to=first?.006+remaining(stop,Math.max(time,.205))/scale:-.004
        blend=Math.min(1,time/.065)*settle
        const z=from+(to-from)*u*u*(3-2*u)
        f.z+=(z-f.z)*blend
        f.y+=((first?.031:.019)*lift-f.y)*blend
        f.target.z=f.z+.004
        f.locked=false
        roll=first?-.19*Math.sin(Math.PI*u):.29*(1-u)
      }
      const floor=ground ? clamp(ground.height(f.target.z,x),.022) : 0
      const push=Math.sin(tau*swing)*Math.max(0,1-2*swing)
      f.pitch=.65*push*m*(1-blend)+roll*blend
      f.roll=0
      if(ground && Math.abs(floor)>.0001){
        f.pitch+=clamp(ground.pitch(f.target.z,x),.26)
        f.roll=clamp(ground.roll(f.target.z,x),.18)
      }
      f.y+=floor+.032*Math.abs(Math.sin(f.pitch))
      drop=Math.max(drop,requiredDrop(leg,f,1))
    }
    // Smooth back to the authored idle. Keep her torso lean above the hips.
    const lean=B.root.rotation.x*strength
    B.chest.rotation.x+=lean
    B.root.rotation.x-=lean
    B.root.position.y+=(-Math.min(.027,drop+.003)-B.root.position.y)*strength
    B.hips.rotation.x*=1-strength
    B.hips.rotation.z*=1-strength
    B.hips.rotation.y*=1-strength
    if(flow){
      B.hips.position.x+=flow.shift*strength
      B.hips.rotation.y+=.075*Math.sin(st.phase)*flow.weight*strength
      B.root.position.y-=flow.sink*strength
    }
    if(settle){
      const compression=Math.exp(-(((time-.235)/.075)**2))+.65*Math.exp(-(((time-.55)/.09)**2))
      B.root.position.y-=.005*compression
      B.hips.position.x+=stop.side*.006*Math.sin(time*10)*settle
    }
    B.hips.scale.lerp(local.setScalar(1),strength)
    hips.copy(B.hips.quaternion).invert()
    for(const f of feet){
      const thigh=B['th'+f.side], shin=B['sh'+f.side+'n'], boot=B['ft'+f.side]
      hipPos.copy(thigh.position).applyQuaternion(B.hips.quaternion).add(B.hips.position)
      const h=hipPos.y+B.root.position.y-.044-f.y
      const z=f.target.z-hipPos.z, dx=f.target.x-hipPos.x
      const knee=Math.acos(clamp((h*h+z*z+dx*dx-a*a-b*b-.000018)/(2*Math.hypot(a,.003)*Math.hypot(b,.003)),1))
      const upper=-Math.atan2(z,h)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))+Math.atan2(.003,a)
      const lower=knee-Math.atan2(.003,a)-Math.atan2(.003,b)
      const tilt=Math.atan2(dx,h)
      rot.setFromEuler(e.set(upper,0,tilt,'ZXY')).premultiply(hips)
      thigh.quaternion.slerp(rot,strength)
      shin.rotation.x+=(lower-shin.rotation.x)*strength
      rot.setFromEuler(e.set(upper+lower,0,tilt,'ZXY')).invert()
      hips.setFromEuler(e.set(f.pitch,0,f.roll,'XYZ'))
      boot.quaternion.slerp(rot.multiply(hips),strength)
      hips.copy(B.hips.quaternion).invert()
    }
  }
}

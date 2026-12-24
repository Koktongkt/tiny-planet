import {Vector3} from 'three'

const ease = x => x<=0 ? 0 : x>=1 ? 1 : x*x*(3-2*x)
const clamp = (x,max) => Math.min(max,Math.max(-max,x))
export const lead=.16, recovery=.22

// Apply after life and arm IK. All targets are in world space, including the
// moving bag. Use the neck parent so slopes, turning and torso bends count once.
export function pickupFocus(){
  const target=new Vector3(), v=new Vector3()
  return function focus(head,life,plan,frame,seconds,source,held,bag){
    const eye=ease((seconds+lead)/.085)*(1-ease((seconds-plan.duration-.03)/.15))
    if(seconds<=-lead || seconds>=plan.duration+recovery)return
    const follow=ease((seconds+lead-.045)/.21)*(1-ease((seconds-plan.duration)/recovery))
    const handoff=ease((frame.t-plan.contact)/.05)
    target.copy(source).lerp(held,handoff).lerp(bag,ease((frame.store-.3)/.6))
    head.parent.worldToLocal(v.copy(target)).sub(head.position)
    const h=head.rotation
    // Pitch and yaw in the rig's XYZ order. Leave fine tracking to the eyes.
    const down=Math.atan2(-v.y,Math.max(.02,v.z))
    const side=Math.atan2(v.x,Math.hypot(v.y,v.z))
    const pitch=Math.max(-.24,Math.min(.79,down-.25))
    const yaw=clamp(side*.85,.50)
    h.x+=(pitch-h.x)*follow
    h.y+=(yaw-h.y)*follow
    h.z*=1-.72*follow
    life.gx+=(clamp((side-h.y)*3.4,1)-life.gx)*eye
    life.gy+=(clamp((h.x-down)*3.5,1.24)-life.gy)*eye
  }
}

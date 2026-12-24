import {Vector3} from 'three'
export const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Knee flexion, forward lean, wrist height, wrist depth, prop offset and carry height.
export const fits={
  mushroom:[1.02,.29,.132,.098,.045,.182],
  flower:[.94,.27,.145,.096,.042,.193],
  wood:[1.02,.27,.138,.096,.058,.177],
  berries:[.32,.14,.215,.091,.014,.234],
  shell:[.76,.23,.167,.094,.023,.201],
  rice:[.48,.16,.198,.088,.034,.213],
  honey:[.32,.14,.217,.087,.028,.231],
  crystal:[.78,.21,.169,.092,.025,.201]
}
const sides=['R','L']
export function stance(){
  const ankle=new Vector3()
  return function plant(B,S,plan,t,ground=0){
    const [flex,torso]=fits[plan.item]
    const safe=plan.kind && plan.kind!=='baseline'
    const lean=safe ? .095+.19*ground : torso+ground*(.57-torso)
    const depth=smooth(t/plan.contact)*(1-smooth((t-plan.contact-.025)/(.91-plan.contact)))
    const rise=safe ? smooth(t/plan.contact)*(1-smooth((t-plan.contact)/.27)) : depth
    const knee=(flex+ground*(1.26-flex))*depth
    // Shift over the balls of the feet for distant and low targets. Undo
    // the added pitch at both ankles before anchoring the soles.
    const shift=(plan.shift||0)*rise*.23
    B.root.position.set(0,0,0)
    B.root.rotation.set(shift,0,0)
    B.hips.rotation.set(lean*rise,0,0)
    B.chest.rotation.set((safe?.045:.115)*rise,0,0)
    for(const side of sides){
      B['th'+side].rotation.set(-knee-lean*rise,0,0)
      B['sh'+side+'n'].rotation.set(knee*2.07,0,0)
      B['ft'+side].rotation.set(-knee*1.07-shift,0,0)
    }
    // Equal sagittal bends on both sides. Cancel ankle travel in rig space.
    B.ftR.getWorldPosition(ankle)
    B.root.parent.worldToLocal(ankle)
    B.root.position.subVectors(S.anR,ankle)
  }
}

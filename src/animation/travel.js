import {walkProfile} from '../art/chibi/villagerWalk.js'
import { requiredDrop } from '../physics/support.js'

// Shoulder twist, lateral weight, compression, turn anticipation, follow-through.
const profiles = {
  Ren: [.115,.035,.022,.34,.018],
  Momo: [.17,.094,.058,.48,.055],
  Shizuka: [.068,.022,.012,.29,.012],
  Tetsuo: [.135,.061,.055,.27,.032],
  Ume: [.063,.047,.024,.19,.013],
  Sachi: [.104,.044,.029,.36,.022],
}
export function travelController(name, ground, reduced = false) {
  const gait=walkProfile(name,1)
  const [twist,sway,sink,look,lag] = profiles[name]??[
    gait.arm*.33,gait.sway*1.36,gait.sink,.17+gait.pace*.055,gait.lift*.21,
  ]
  const amount = reduced ? .25 : 1
  return {
    ground,
    support(left,right,leg,st) {
      const m = st.move
      // The solver multiplies target coordinates by m during starts and stops.
      if(m>0){
        left.y += this.ground.height(left.z*m,-(this.ground.stance||0))/m
        right.y += this.ground.height(right.z*m,this.ground.stance||0)/m
      }
      return Math.max(0,requiredDrop(leg,left,m),requiredDrop(leg,right,m))
        + leg*sink*m*(.5+.5*Math.cos(2*st.phase-3.6))
    },
    finish(B,st,left,right) {
      const m=st.move, phase=st.phase, turn=st.turn||0
      const width=this.ground.stance||0
      B.ftL.rotation.x+=this.ground.pitch(left.z*m,-width)
      B.ftR.rotation.x+=this.ground.pitch(right.z*m,width)
      if(this.ground.roll){
        B.ftL.rotation.z+=this.ground.roll(left.z*m,-width)
        B.ftR.rotation.z+=this.ground.roll(right.z*m,width)
      }
      const chest=B.chest.rotation, head=B.head.rotation
      chest.z += amount*(sway*Math.cos(phase-.25)*m-chest.z-.06*turn*m)
      chest.y += amount*(-twist*Math.sin(phase)*m-chest.y+.09*turn)
      chest.x += amount*(lag*Math.sin(phase*2-.8)*m*.45 + (st.brake||0)*lag)
      head.y += amount*(look-.24)*turn
      head.z = -.78*chest.z
      head.x -= amount*lag*Math.sin(phase*2-1.5)*m*.4
      // Ume's cane points down the local -Z axis when pitched forward.
      if(name==='Ume') st.tipY+=this.ground.height(.091-st.tipZ,-.095)
    },
  }
}

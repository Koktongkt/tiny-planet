import {integrate,SPR} from '../physics/springs.js'
// A light knock between two people. Direction is local: +X left, +Z ahead,
// pointing the way the body was pushed. Force is 0 to 1.
// KT picked the light .6 from .6, 1 and 1.4.
const SIZE=.6
export function bumped(st,x,z,force){
  const length=Math.hypot(x,z)||1
  st.bump={x:x/length,z:z/length,force,at:(st.bump?.at||0)+1}
}
const pulse=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a))**2
export function makeBump(reduced=false){
  const roll=SPR(),pitch=SPR(),dip=SPR()
  let seen=0,age=9,force=0
  return {
    get age(){return age},
    // Surprise for the face: wide at once, gone within a second.
    get surprise(){return age>.9?0:Math.min(1,age/.07)*(1-Math.max(0,(age-.4)/.5))*(.5+.5*force)},
    step(st,dt){
      if(!(dt>0))return
      age+=dt
      if(st.bump&&st.bump.at!==seen){
        seen=st.bump.at;age=0;force=st.bump.force
        const k=(reduced?.35:1)*SIZE*(.55+.45*force)
        pitch.v+=st.bump.z*2.2*k;roll.v-=st.bump.x*2.2*k;dip.v+=1.4*k
      }
      if(age>4){pitch.x=pitch.v=roll.x=roll.v=dip.x=dip.v=0;return}
      integrate(pitch,0,6.5,.42,dt);integrate(roll,0,6.5,.42,dt);integrate(dip,0,10,.6,dt)
    },
    // Runs before hand targets so a basket, rod or cane stays in the grip.
    pose(B,free=true,amount=1){
      if(age>4)return
      const x=pitch.x*amount,z=roll.x*amount
      B.chest.rotation.x+=x;B.chest.rotation.z+=z
      // The head arrives late, then nods a small apology.
      B.head.rotation.x+=-.35*x+.11*pulse(age,.75,1.45)*amount
      B.head.rotation.z-=.35*z
      if(B.root)B.root.rotation.x+=.45*x // the whole body rocks on the feet
      if(B.hips){B.hips.rotation.x+=.25*x;B.hips.rotation.z+=.4*z}
      if(free){
        const out=.55*Math.max(0,dip.x)*7*amount
        B.upL.rotation.z-=out;B.upR.rotation.z+=out
        B.foL.rotation.x-=out*.6;B.foR.rotation.x-=out*.6
      }
    },
  }
}

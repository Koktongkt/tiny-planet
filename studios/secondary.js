import {secondaryMotion} from '../src/animation/secondary.js'
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
const speed=t=>Math.max(0,Math.min(1,t/.32,(2.48-t)/.36))
const distance=t=>t<.32?t*t/.64:t<2.12?t-.16:2.14-Math.max(0,2.48-t)**2/.72
const hop=t=>Math.max(0,1-((t-3.16)/.22)**2)
const hz=120
// Bake at fixed physics intervals for identical scrubbing, slow motion and GIF capture.
function bake(name,pace){
  const step=secondaryMotion(name),frames=[]
  for(let i=0;i<=6*hz;i++){
    const t=i/hz
    const foot=Math.cos(4*Math.PI*distance(t)*pace)*speed(t)
    const turn=pulse(t,.48,.68,.8,1.15)-pulse(t,1.31,1.57,1.72,2.04)
    const breeze=pulse(t,3.83,4.12,4.48,4.95)*(.84+.25*Math.sin(t*21))
    const impact=name==='Momo'?pulse(t,3.37,3.4,3.47,3.63)-.7*pulse(t,2.76,2.84,2.91,3):0
    frames.push({...step(1/hz,foot,pulse(t,2.08,2.3,2.42,2.59),turn,breeze,impact)})
  }
  return frames
}
export function previewMotion(name,refined){
  let frames
  const motion={pitch:0,roll:0,cloth:0,settle:0}
  return {
    sample(st,group,t,strength){
      st.t=t
      const pilot=st.pilot
      if(!pilot)return
      const m=speed(t)
      pilot.sample(st,distance(t)*pilot.speed,m)
      const angle=smooth((t-.42)/.78)-smooth((t-1.35)/.88)
      group.rotation.y=(name==='Sachi'?-.48:.38)+(name==='Sachi'?-1:1)*angle*1.18
      if(name==='Momo')group.position.y=(refined?-.78:.10)+.067*hop(t)
      if(!refined)return
      frames??=bake(name,pilot.speed/pilot.stride)
      const f=frames[Math.round(t*hz)],k=strength*(st.lessMotion?.25:1)
      motion.pitch=f.pitch*k
      motion.roll=f.roll*k
      motion.cloth=f.cloth*k
      motion.settle=f.settle*k
    },
    body(B){
      B.chest.rotation.x+=motion.settle*.19
      B.head.rotation.x-=motion.settle*.10
      B.head.rotation.z-=motion.roll*.105
      B.chest.rotation.z+=motion.roll*.074
      if(name==='Momo'){
        const compress=Math.max(0,motion.settle)
        B.root.position.y-=.013*compress
        for(const side of ['L','R']){
          B['th'+side].rotation.x-=.38*compress
          B['sh'+side+'n'].rotation.x+=.76*compress
          B['ft'+side].rotation.x-=.38*compress
          B['up'+side].rotation.z+=(side==='L'?-1:1)*.44*compress
        }
      }
    },
    basket(item,y){
      item.rotation.x=.17*motion.pitch
      item.rotation.z=.1*motion.roll
      item.position.y=y-.009*motion.settle
    },
    dress(r){
      const {pitch,roll,cloth}=motion
      if(r.hair){r.hair.rotation.x+=.033*pitch;r.hair.rotation.z+=.038*roll}
      if(r.hat)r.hat.rotation.set(-.23+.13*pitch,0,-.035+.10*roll)
      if(r.cap)r.cap.rotation.set(.13*pitch,0,.14*roll)
      if(r.knot)r.knot.rotation.set(.69*cloth,.34+.51*roll,.22*pitch)
      if(r.apron)r.apron.rotation.set(-.105*Math.abs(cloth),0,.008*roll)
      if(name==='Shizuka'){
        if(r.leftSleeve)r.leftSleeve.rotation.x=.26*cloth-.09*pitch
        if(r.rightSleeve)r.rightSleeve.rotation.x=.21*cloth+.09*pitch
      }
    },
  }
}

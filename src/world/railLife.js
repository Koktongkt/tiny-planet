// Seconds at rest. The first and last .52 s are for the doors.
export const dwellSeconds=8
const smooth=x=>{const k=Math.max(0,Math.min(1,x));return k*k*(3-2*k)}
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)))

// Signed time since the nearest arrival, including the approach over the loop seam.
// No random draws from the terrain generator and no timers to reset on a seek.
export function platformLife(tour,time,index,night,out={}){
  const relative=time-tour.legs[index].start
  const lap=Math.round(relative/tour.period)
  const t=relative-lap*tour.period
  const quiet=night>.5, d=tour.dwell
  const greeting=lap===0 || (lap+index)%3===0
  const alert=lap===0 || (lap*3+index)%5<2
  out.turn=pulse(t,-2.65,-1.3,.3,1.9)+pulse(t,d-1,d+.6,d+2,d+3.3)
  out.wave=greeting&&!quiet?pulse(t,d-.85,d-.3,d+1.25,d+1.9):0
  out.nod=quiet&&greeting?pulse(t,-.6,.04,.18,.89):0
  out.wake=quiet&&alert?pulse(t,-1.9,-.9,.7,2):0
  out.sleep=quiet?1-out.wake:0
  out.duck=!quiet&&alert?pulse(t,-1.85,-1.61,-1.55,-1.31):0
  out.flight=!quiet&&alert?pulse(t,-1.51,.94,d+5,d+9):0
  out.spread=!quiet&&alert?pulse(t,-1.59,-1.25,d+8.76,d+9.12):0
  out.flap=Math.sin((t+1.51)*19)*.79
  out.returning=t>d+3
  return out
}

// Sample the unwrapped wheel clock so the audio keeps the same cadence over longitude zero.
export function railwayMix(tour,time,night){
  const distance=tour.travel(time)
  const speed=Math.max(0,Math.min(1,(tour.travel(time+.05)-tour.travel(time-.05))/.115))
  let remaining=0
  const t=((time%tour.period)+tour.period)%tour.period
  for(const leg of tour.legs){
    const elapsed=t-leg.start
    if(elapsed>=0 && elapsed<tour.dwell){remaining=tour.dwell-elapsed;break}
  }
  return {trainSpeed:speed,rail:{time,remaining,night,beat:Math.floor(distance/.285)}}
}

export function railwayCues(prev,next){
  const cues=[]
  if(!prev || next.time<=prev.time || next.time-prev.time>.6)return cues
  if(prev.beat!==next.beat)cues.push('chuff')
  if(prev.remaining===0 && next.remaining>0)cues.push('open')
  if(prev.remaining>1.45 && next.remaining<=1.45)cues.push('depart')
  if(prev.remaining>.52 && next.remaining<=.52)cues.push('close')
  return cues
}
